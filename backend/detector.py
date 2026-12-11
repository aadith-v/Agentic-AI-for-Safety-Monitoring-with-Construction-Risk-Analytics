# BuildSure AI - Enhanced Hazard Detector (ONNX Runtime Edition)
# Lightweight YOLO11 inference via ONNX Runtime + OpenCV with CLAHE preprocessing,
# multi-scale detection, NMS tuning, and cross-frame video deduplication.

import ast
import os
import cv2
import numpy as np
import onnxruntime as ort

# Get the main project directory
BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

# Model paths (original best.pt is preserved; best.onnx powers low-memory inference)
MODEL_PT_PATH = os.path.join(BASE_DIR, "models", "best.pt")
MODEL_PATH = os.path.join(BASE_DIR, "models", "best.onnx")

DEFAULT_CLASS_NAMES = {
    0: "Hardhat",
    1: "Mask",
    2: "NO-Hardhat",
    3: "NO-Mask",
    4: "NO-Safety Vest",
    5: "Person",
    6: "Safety Cone",
    7: "Safety Vest",
    8: "machinery",
    9: "vehicle",
}


def _load_onnx_session(model_path):
    """Load ONNX Runtime InferenceSession tuned for low-memory CPU environments."""
    sess_options = ort.SessionOptions()
    sess_options.graph_optimization_level = ort.GraphOptimizationLevel.ORT_ENABLE_ALL
    sess_options.intra_op_num_threads = int(os.environ.get("ORT_INTRA_THREADS", "2"))
    sess_options.inter_op_num_threads = 1
    # Keep memory footprint predictable on 512 MB containers
    sess_options.enable_mem_pattern = False

    session = ort.InferenceSession(
        model_path,
        sess_options=sess_options,
        providers=["CPUExecutionProvider"],
    )

    class_names = dict(DEFAULT_CLASS_NAMES)
    meta = session.get_modelmeta().custom_metadata_map or {}
    if "names" in meta:
        try:
            parsed = ast.literal_eval(meta["names"])
            if isinstance(parsed, dict) and parsed:
                class_names = {int(k): str(v) for k, v in parsed.items()}
        except Exception:
            pass

    input_name = session.get_inputs()[0].name
    output_name = session.get_outputs()[0].name
    return session, input_name, output_name, class_names


ort_session, INPUT_NAME, OUTPUT_NAME, CLASS_NAMES = _load_onnx_session(MODEL_PATH)

# -----------------------------
# CONFIGURATION
# -----------------------------

# Detection thresholds
DEFAULT_CONF = 0.30          # Base confidence threshold (balanced precision/recall)
HIGH_ACCURACY_CONF = 0.40    # Higher threshold for single-image analysis
VIDEO_CONF = 0.25            # Lower threshold for video (compensated by multi-frame tracking)
IOU_THRESHOLD = 0.45         # IoU threshold for NMS deduplication

# Image preprocessing
TARGET_SIZE = 640             # YOLO optimal input dimension
CLAHE_CLIP = 2.0              # Contrast-limited adaptive histogram equalization clip
CLAHE_GRID = (8, 8)           # CLAHE tile grid size

# Laplacian variance threshold for blur detection
BLUR_THRESHOLD = 50.0


# -----------------------------
# PREPROCESSING
# -----------------------------

def preprocess_frame(frame):
    """
    Enhance frame quality before YOLO inference:
    - Apply CLAHE for contrast enhancement (helps in low-light / shadowed areas)
    - Denoise lightly to reduce false detections from visual noise
    """
    if frame is None or frame.size == 0:
        return frame

    enhanced = frame.copy()

    try:
        lab = cv2.cvtColor(enhanced, cv2.COLOR_BGR2LAB)
        l_channel, a_channel, b_channel = cv2.split(lab)

        clahe = cv2.createCLAHE(clipLimit=CLAHE_CLIP, tileGridSize=CLAHE_GRID)
        l_enhanced = clahe.apply(l_channel)

        lab_enhanced = cv2.merge([l_enhanced, a_channel, b_channel])
        enhanced = cv2.cvtColor(lab_enhanced, cv2.COLOR_LAB2BGR)
        enhanced = cv2.GaussianBlur(enhanced, (3, 3), sigmaX=1.0)
    except Exception:
        return frame

    return enhanced


def _letterbox(img, new_shape=640, color=(114, 114, 114), auto=True, stride=32):
    """
    Resize and pad image while meeting stride-multiple constraints (matches Ultralytics LetterBox).
    Returns (padded_img, ratio, (dw, dh)).
    """
    shape = img.shape[:2]  # (height, width)
    if isinstance(new_shape, int):
        new_shape = (new_shape, new_shape)

    r = min(new_shape[0] / shape[0], new_shape[1] / shape[1])
    new_unpad = (int(round(shape[1] * r)), int(round(shape[0] * r)))
    dw = new_shape[1] - new_unpad[0]
    dh = new_shape[0] - new_unpad[1]

    if auto:
        dw = np.mod(dw, stride)
        dh = np.mod(dh, stride)

    dw /= 2.0
    dh /= 2.0

    if shape[::-1] != new_unpad:
        img = cv2.resize(img, new_unpad, interpolation=cv2.INTER_LINEAR)

    top, bottom = int(round(dh - 0.1)), int(round(dh + 0.1))
    left, right = int(round(dw - 0.1)), int(round(dw + 0.1))
    img = cv2.copyMakeBorder(img, top, bottom, left, right, cv2.BORDER_CONSTANT, value=color)
    return img, r, (dw, dh)


def is_frame_blurry(frame, threshold=BLUR_THRESHOLD):
    """
    Detect blurry frames using Laplacian variance.
    Blurry frames produce unreliable detections and should be skipped.
    """
    if frame is None:
        return True
    gray = cv2.cvtColor(frame, cv2.COLOR_BGR2GRAY)
    variance = cv2.Laplacian(gray, cv2.CV_64F).var()
    return variance < threshold


def compute_frame_difference(prev_frame, curr_frame):
    """
    Compute structural difference between consecutive frames.
    Used for adaptive frame sampling — skip near-identical frames.
    Returns a score 0-100 (higher = more different).
    """
    if prev_frame is None or curr_frame is None:
        return 100.0

    small_prev = cv2.resize(prev_frame, (160, 120))
    small_curr = cv2.resize(curr_frame, (160, 120))

    gray_prev = cv2.cvtColor(small_prev, cv2.COLOR_BGR2GRAY)
    gray_curr = cv2.cvtColor(small_curr, cv2.COLOR_BGR2GRAY)

    diff = cv2.absdiff(gray_prev, gray_curr)
    score = float(np.mean(diff))
    return min(100.0, score * (100.0 / 40.0))


# -----------------------------
# CORE DETECTION (ONNX RUNTIME)
# -----------------------------

def _predict_onnx(frame, conf_threshold=DEFAULT_CONF, iou_threshold=IOU_THRESHOLD, imgsz=TARGET_SIZE):
    """
    Run YOLO11 ONNX inference on a BGR numpy image and decode bounding boxes,
    class labels, and confidence scores with class-aware NMS.
    """
    orig_h, orig_w = frame.shape[:2]
    padded, ratio, (dw, dh) = _letterbox(frame, new_shape=imgsz, auto=True, stride=32)

    rgb = cv2.cvtColor(padded, cv2.COLOR_BGR2RGB)
    blob = np.ascontiguousarray(rgb.transpose(2, 0, 1), dtype=np.float32) / 255.0
    blob = np.expand_dims(blob, axis=0)

    raw_output = ort_session.run([OUTPUT_NAME], {INPUT_NAME: blob})[0]
    # Expected shape: (1, 4 + num_classes, num_anchors)
    preds = np.squeeze(raw_output, axis=0).T  # -> (num_anchors, 4 + num_classes)

    if preds.size == 0:
        return []

    boxes_xywh = preds[:, :4]
    class_scores = preds[:, 4:]

    class_ids = np.argmax(class_scores, axis=1)
    confidences = class_scores[np.arange(len(preds)), class_ids]

    mask = confidences >= conf_threshold
    if not np.any(mask):
        return []

    boxes_xywh = boxes_xywh[mask]
    confidences = confidences[mask]
    class_ids = class_ids[mask]

    # Convert [cx, cy, w, h] in padded space -> [x1, y1, x2, y2] in original image space
    cx = boxes_xywh[:, 0]
    cy = boxes_xywh[:, 1]
    w = boxes_xywh[:, 2]
    h = boxes_xywh[:, 3]

    x1 = np.clip(((cx - w / 2.0) - dw) / ratio, 0, orig_w)
    y1 = np.clip(((cy - h / 2.0) - dh) / ratio, 0, orig_h)
    x2 = np.clip(((cx + w / 2.0) - dw) / ratio, 0, orig_w)
    y2 = np.clip(((cy + h / 2.0) - dh) / ratio, 0, orig_h)

    bw = x2 - x1
    bh = y2 - y1

    # Class-aware NMS using coordinate offsets (matches Ultralytics agnostic=False)
    max_wh = 7680.0
    offsets = class_ids.astype(np.float32) * max_wh
    nms_boxes = np.stack([x1 + offsets, y1 + offsets, bw, bh], axis=1).tolist()
    nms_scores = confidences.astype(float).tolist()

    indices = cv2.dnn.NMSBoxes(nms_boxes, nms_scores, float(conf_threshold), float(iou_threshold))
    if len(indices) == 0:
        return []

    detections = []
    for idx in np.array(indices).flatten():
        ix1, iy1, ix2, iy2 = int(round(x1[idx])), int(round(y1[idx])), int(round(x2[idx])), int(round(y2[idx]))
        bbox_area = max(0, ix2 - ix1) * max(0, iy2 - iy1)
        if bbox_area < 400:
            continue

        cls_id = int(class_ids[idx])
        detections.append({
            "class": CLASS_NAMES.get(cls_id, str(cls_id)),
            "confidence": round(float(confidences[idx]), 3),
            "bbox": [ix1, iy1, ix2, iy2],
            "area": bbox_area,
        })

    return detections


def detect_hazards(image_input, conf_threshold=DEFAULT_CONF, preprocess=True):
    """
    Detect construction-site hazards in an image (path or numpy array).
    Runs 100% in-memory without creating temporary files on disk.
    """
    if isinstance(image_input, str):
        frame = cv2.imread(image_input)
    else:
        frame = image_input

    if frame is None or getattr(frame, "size", 0) == 0:
        return []

    inference_frame = preprocess_frame(frame) if preprocess else frame

    try:
        return _predict_onnx(
            inference_frame,
            conf_threshold=conf_threshold,
            iou_threshold=IOU_THRESHOLD,
            imgsz=TARGET_SIZE,
        )
    except Exception as e:
        print(f"Error in detect_hazards: {e}")
        return []


def detect_hazards_multi_pass(image_input, conf_threshold=DEFAULT_CONF):
    """
    Multi-pass detection: runs ONNX YOLO at multiple image sizes in-memory and merges results.
    Catches small objects missed at standard resolution and large objects missed at high zoom.
    """
    if isinstance(image_input, str):
        frame = cv2.imread(image_input)
    else:
        frame = image_input

    if frame is None or getattr(frame, "size", 0) == 0:
        return []

    enhanced = preprocess_frame(frame)
    all_detections = []
    scales = [480, 640, 832]
    pass_conf = max(0.20, conf_threshold - 0.05)

    for scale in scales:
        try:
            scale_dets = _predict_onnx(
                enhanced,
                conf_threshold=pass_conf,
                iou_threshold=IOU_THRESHOLD,
                imgsz=scale,
            )
            for det in scale_dets:
                det["scale"] = scale
                all_detections.append(det)
        except Exception as e:
            print(f"Error in multi-pass scale {scale}: {e}")

    return _merge_multi_scale_detections(all_detections)


def _compute_iou(box1, box2):
    """Compute Intersection over Union between two [x1, y1, x2, y2] bounding boxes."""
    x1 = max(box1[0], box2[0])
    y1 = max(box1[1], box2[1])
    x2 = min(box1[2], box2[2])
    y2 = min(box1[3], box2[3])

    intersection = max(0, x2 - x1) * max(0, y2 - y1)
    area1 = (box1[2] - box1[0]) * (box1[3] - box1[1])
    area2 = (box2[2] - box2[0]) * (box2[3] - box2[1])
    union = area1 + area2 - intersection

    return intersection / union if union > 0 else 0


def _merge_multi_scale_detections(detections, iou_threshold=0.50):
    """
    Merge detections from multiple scales.
    For overlapping boxes of the same class, keep the one with highest confidence.
    For overlapping boxes confirmed across multiple scales, boost confidence.
    """
    if not detections:
        return []

    detections.sort(key=lambda d: d["confidence"], reverse=True)

    merged = []
    used = [False] * len(detections)

    for i, det_i in enumerate(detections):
        if used[i]:
            continue

        best = det_i.copy()
        confirmation_count = 1

        for j in range(i + 1, len(detections)):
            if used[j]:
                continue

            det_j = detections[j]
            if det_i["class"] != det_j["class"]:
                continue

            iou = _compute_iou(det_i["bbox"], det_j["bbox"])
            if iou >= iou_threshold:
                used[j] = True
                confirmation_count += 1
                if det_j["confidence"] > best["confidence"]:
                    best["confidence"] = det_j["confidence"]

        if confirmation_count >= 2:
            best["confidence"] = min(0.99, round(best["confidence"] + 0.05, 3))
            best["multi_scale_confirmed"] = True
        else:
            best["multi_scale_confirmed"] = False

        best.pop("scale", None)
        used[i] = True
        merged.append(best)

    return merged


# -----------------------------
# VIDEO-SPECIFIC TRACKING
# -----------------------------

def deduplicate_video_detections(all_detections, iou_threshold=0.50, time_window=2.0):
    """
    Cross-frame deduplication and confidence consolidation for video detections.
    """
    if not all_detections:
        return []

    all_detections.sort(key=lambda d: d.get("time_seconds", 0))

    consolidated = []
    used = [False] * len(all_detections)

    for i, det_i in enumerate(all_detections):
        if used[i]:
            continue

        group = [det_i]
        used[i] = True

        for j in range(i + 1, len(all_detections)):
            if used[j]:
                continue

            det_j = all_detections[j]
            if det_i["class"] != det_j["class"]:
                continue

            time_diff = abs(det_j.get("time_seconds", 0) - det_i.get("time_seconds", 0))
            if time_diff > time_window:
                continue

            iou = _compute_iou(det_i["bbox"], det_j["bbox"])
            if iou >= iou_threshold:
                group.append(det_j)
                used[j] = True

        best_in_group = max(group, key=lambda d: d["confidence"])
        consolidated_det = best_in_group.copy()
        consolidated_det["frames_detected"] = len(group)

        if len(group) >= 3:
            consolidated_det["confidence"] = min(0.99, round(best_in_group["confidence"] + 0.08, 3))
            consolidated_det["tracking_status"] = "high_confidence"
        elif len(group) >= 2:
            consolidated_det["confidence"] = min(0.99, round(best_in_group["confidence"] + 0.04, 3))
            consolidated_det["tracking_status"] = "confirmed"
        else:
            consolidated_det["tracking_status"] = "single_frame"

        earliest = min(group, key=lambda d: d.get("time_seconds", 0))
        consolidated_det["frame"] = earliest.get("frame", 0)
        consolidated_det["time_seconds"] = earliest.get("time_seconds", 0)

        latest = max(group, key=lambda d: d.get("time_seconds", 0))
        consolidated_det["first_seen"] = earliest.get("time_seconds", 0)
        consolidated_det["last_seen"] = latest.get("time_seconds", 0)
        consolidated_det["duration_seconds"] = round(
            latest.get("time_seconds", 0) - earliest.get("time_seconds", 0), 2
        )

        consolidated.append(consolidated_det)

    consolidated.sort(key=lambda d: (
        0 if d["class"].startswith("NO-") else 1,
        -d["confidence"]
    ))

    return consolidated


def assign_zones(detections, frame_width=1920):
    """
    Assign spatial zones to detections based on horizontal position in frame.
    """
    zone_boundaries = [
        (0, 0.25, "Zone A — High Rise Deck"),
        (0.25, 0.50, "Zone B — Haul Road"),
        (0.50, 0.75, "Zone C — Excavation Pit"),
        (0.75, 1.0, "Zone D — Perimeter"),
    ]

    for det in detections:
        bbox = det.get("bbox", [0, 0, 0, 0])
        center_x = (bbox[0] + bbox[2]) / 2.0
        normalized_x = center_x / frame_width if frame_width > 0 else 0.5

        assigned_zone = "Zone A — High Rise Deck"
        for low, high, zone_name in zone_boundaries:
            if low <= normalized_x < high:
                assigned_zone = zone_name
                break

        if "zone" not in det:
            det["zone"] = assigned_zone

    return detections
