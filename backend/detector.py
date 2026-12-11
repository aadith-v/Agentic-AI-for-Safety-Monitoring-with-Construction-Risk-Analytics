# BuildSure AI - Enhanced Hazard Detector
# Improved YOLO inference with preprocessing, multi-scale detection,
# NMS tuning, and confidence-boosted detection pipeline.

import os
import cv2
import numpy as np
from ultralytics import YOLO

# Get the main project directory
BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

# Path to trained YOLO model
MODEL_PATH = os.path.join(BASE_DIR, "models", "best.pt")

# Load trained model
model = YOLO(MODEL_PATH)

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
        # Convert to LAB color space for illumination-independent enhancement
        lab = cv2.cvtColor(enhanced, cv2.COLOR_BGR2LAB)
        l_channel, a_channel, b_channel = cv2.split(lab)

        # Apply CLAHE to the L (lightness) channel only
        clahe = cv2.createCLAHE(clipLimit=CLAHE_CLIP, tileGridSize=CLAHE_GRID)
        l_enhanced = clahe.apply(l_channel)

        # Merge back and convert to BGR
        lab_enhanced = cv2.merge([l_enhanced, a_channel, b_channel])
        enhanced = cv2.cvtColor(lab_enhanced, cv2.COLOR_LAB2BGR)

        # Light Gaussian denoise (sigma=1) to reduce sensor noise without losing edges
        enhanced = cv2.GaussianBlur(enhanced, (3, 3), sigmaX=1.0)

    except Exception:
        # If preprocessing fails, return original frame
        return frame

    return enhanced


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
        return 100.0  # Force processing if no previous frame

    # Resize to small dimensions for fast comparison
    small_prev = cv2.resize(prev_frame, (160, 120))
    small_curr = cv2.resize(curr_frame, (160, 120))

    gray_prev = cv2.cvtColor(small_prev, cv2.COLOR_BGR2GRAY)
    gray_curr = cv2.cvtColor(small_curr, cv2.COLOR_BGR2GRAY)

    # Absolute difference
    diff = cv2.absdiff(gray_prev, gray_curr)
    score = float(np.mean(diff))

    # Normalize to 0-100 scale
    return min(100.0, score * (100.0 / 40.0))


# -----------------------------
# CORE DETECTION
# -----------------------------

def detect_hazards(image_input, conf_threshold=DEFAULT_CONF, preprocess=True):
    """
    Detect construction-site hazards in an image (path or numpy array).
    Runs 100% in-memory without creating temporary files on disk.
    
    Args:
        image_input: File path (str) or cv2/numpy BGR image array
        conf_threshold: Minimum confidence for detections
        preprocess: Whether to apply CLAHE image preprocessing
    
    Returns:
        List of detection dicts with class, confidence, bbox, area
    """
    if isinstance(image_input, str):
        frame = cv2.imread(image_input)
    else:
        frame = image_input

    if frame is None or getattr(frame, "size", 0) == 0:
        return []

    if preprocess:
        inference_frame = preprocess_frame(frame)
    else:
        inference_frame = frame

    try:
        try:
            results = model.predict(
                source=inference_frame,
                conf=conf_threshold,
                iou=IOU_THRESHOLD,
                imgsz=TARGET_SIZE,
                verbose=False
            )
        except Exception:
            results = model.predict(
                source=inference_frame,
                conf=conf_threshold,
                iou=IOU_THRESHOLD,
                imgsz=TARGET_SIZE,
                device="cpu",
                verbose=False
            )

        detections = []
        for result in results:
            for box in result.boxes:
                class_id = int(box.cls[0])
                confidence = float(box.conf[0])
                class_name = model.names[class_id]
                x1, y1, x2, y2 = map(int, box.xyxy[0])
                bbox_area = (x2 - x1) * (y2 - y1)

                detections.append({
                    "class": class_name,
                    "confidence": round(confidence, 3),
                    "bbox": [x1, y1, x2, y2],
                    "area": bbox_area
                })

        detections = [d for d in detections if d["area"] >= 400]
        return detections
    except Exception as e:
        print(f"Error in detect_hazards: {e}")
        return []


def detect_hazards_multi_pass(image_input, conf_threshold=DEFAULT_CONF):
    """
    Multi-pass detection: runs YOLO at multiple image sizes in-memory and merges results.
    Catches small objects missed at standard resolution and large objects missed at high zoom.
    Runs 100% in-memory without creating temporary files on disk.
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

    for scale in scales:
        try:
            try:
                results = model.predict(
                    source=enhanced,
                    conf=max(0.20, conf_threshold - 0.05),
                    iou=IOU_THRESHOLD,
                    imgsz=scale,
                    verbose=False
                )
            except Exception:
                results = model.predict(
                    source=enhanced,
                    conf=max(0.20, conf_threshold - 0.05),
                    iou=IOU_THRESHOLD,
                    imgsz=scale,
                    device="cpu",
                    verbose=False
                )

            for result in results:
                for box in result.boxes:
                    class_id = int(box.cls[0])
                    confidence = float(box.conf[0])
                    class_name = model.names[class_id]
                    x1, y1, x2, y2 = map(int, box.xyxy[0])
                    bbox_area = (x2 - x1) * (y2 - y1)

                    if bbox_area >= 400:
                        all_detections.append({
                            "class": class_name,
                            "confidence": round(confidence, 3),
                            "bbox": [x1, y1, x2, y2],
                            "area": bbox_area,
                            "scale": scale
                        })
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

    # Sort by confidence descending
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

            # Only merge same class
            if det_i["class"] != det_j["class"]:
                continue

            iou = _compute_iou(det_i["bbox"], det_j["bbox"])
            if iou >= iou_threshold:
                used[j] = True
                confirmation_count += 1
                # Take the higher confidence
                if det_j["confidence"] > best["confidence"]:
                    best["confidence"] = det_j["confidence"]

        # Confidence boost: if detected at multiple scales, increase confidence slightly
        if confirmation_count >= 2:
            best["confidence"] = min(0.99, round(best["confidence"] + 0.05, 3))
            best["multi_scale_confirmed"] = True
        else:
            best["multi_scale_confirmed"] = False

        # Remove internal tracking fields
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
    
    Problem: The same worker without a hardhat is detected in frame 10, 11, 12, etc.
    This results in duplicate violations for the same hazard.
    
    Solution: Group detections of the same class with overlapping bounding boxes
    within a time window, keep the highest confidence instance, and boost
    confidence for consistently-detected hazards.
    """
    if not all_detections:
        return []

    # Sort by time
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

            # Must be same class
            if det_i["class"] != det_j["class"]:
                continue

            # Must be within the time window
            time_diff = abs(det_j.get("time_seconds", 0) - det_i.get("time_seconds", 0))
            if time_diff > time_window:
                continue

            # Must have overlapping bounding boxes
            iou = _compute_iou(det_i["bbox"], det_j["bbox"])
            if iou >= iou_threshold:
                group.append(det_j)
                used[j] = True

        # Consolidate group into a single detection
        best_in_group = max(group, key=lambda d: d["confidence"])
        consolidated_det = best_in_group.copy()

        # Track how many frames confirmed this detection
        consolidated_det["frames_detected"] = len(group)

        # Confidence boost for multi-frame consistency
        if len(group) >= 3:
            consolidated_det["confidence"] = min(0.99, round(best_in_group["confidence"] + 0.08, 3))
            consolidated_det["tracking_status"] = "high_confidence"
        elif len(group) >= 2:
            consolidated_det["confidence"] = min(0.99, round(best_in_group["confidence"] + 0.04, 3))
            consolidated_det["tracking_status"] = "confirmed"
        else:
            consolidated_det["tracking_status"] = "single_frame"

        # Use the earliest frame and time for the detection
        earliest = min(group, key=lambda d: d.get("time_seconds", 0))
        consolidated_det["frame"] = earliest.get("frame", 0)
        consolidated_det["time_seconds"] = earliest.get("time_seconds", 0)

        # Record the time range this hazard was visible
        latest = max(group, key=lambda d: d.get("time_seconds", 0))
        consolidated_det["first_seen"] = earliest.get("time_seconds", 0)
        consolidated_det["last_seen"] = latest.get("time_seconds", 0)
        consolidated_det["duration_seconds"] = round(
            latest.get("time_seconds", 0) - earliest.get("time_seconds", 0), 2
        )

        consolidated.append(consolidated_det)

    # Sort final results: hazards (NO-*) first, then by confidence descending
    consolidated.sort(key=lambda d: (
        0 if d["class"].startswith("NO-") else 1,
        -d["confidence"]
    ))

    return consolidated


def assign_zones(detections, frame_width=1920):
    """
    Assign spatial zones to detections based on horizontal position in frame.
    This provides zone-level hazard mapping even without a site map.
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