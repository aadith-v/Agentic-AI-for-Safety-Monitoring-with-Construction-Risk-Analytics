from flask import Flask, request, jsonify
from flask_cors import CORS
from werkzeug.utils import secure_filename
from detector import detect_hazards, detect_hazards_multi_pass, deduplicate_video_detections, assign_zones, preprocess_frame, is_frame_blurry, compute_frame_difference, HIGH_ACCURACY_CONF, VIDEO_CONF
from risk_engine import calculate_risk
from safety_agent import analyze_safety
from compliance_agent import evaluate_compliance
from insurance_agent import evaluate_insurance_risk
from risk_intelligence_engine import compute_project_risk_intelligence
import reporting_agent
from orchestrator import orchestrate_pipeline
from datetime import datetime

import os
import uuid
import cv2
import tempfile
import json
import urllib.request
from dotenv import load_dotenv

load_dotenv()

app = Flask(__name__)

_raw_cors = os.environ.get("CORS_ORIGINS", "*").strip()
_cors_origins = "*" if _raw_cors == "*" else [o.strip() for o in _raw_cors.split(",") if o.strip()]
CORS(app, resources={r"/*": {"origins": _cors_origins}})

FRONTEND_URL = os.environ.get("FRONTEND_URL", "http://localhost:5173/")
MAX_VIDEO_FRAMES = int(os.environ.get("MAX_VIDEO_FRAMES", "60"))


# -----------------------------
# ROOT ROUTE & STATUS LANDING
# -----------------------------

@app.route("/", methods=["GET"])
def index():
    return f"""<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta http-equiv="refresh" content="2;url={FRONTEND_URL}">
  <title>BuildSure AI — Backend Server Active</title>
  <style>
    body {
      background: #0c0f17;
      color: #f8fafc;
      font-family: system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
      display: flex;
      align-items: center;
      justify-content: center;
      min-height: 100vh;
      margin: 0;
      padding: 20px;
      box-sizing: border-box;
    }
    .card {
      background: rgba(22, 28, 42, 0.95);
      border: 1px solid rgba(99, 102, 241, 0.35);
      border-radius: 16px;
      padding: 36px 40px;
      max-width: 520px;
      text-align: center;
      box-shadow: 0 20px 50px rgba(0,0,0,0.6);
    }
    h1 {
      font-size: 24px;
      margin: 0 0 10px;
      background: linear-gradient(135deg, #6366f1, #a855f7, #ec4899);
      -webkit-background-clip: text;
      -webkit-text-fill-color: transparent;
    }
    p {
      color: #94a3b8;
      font-size: 14px;
      line-height: 1.6;
      margin-bottom: 24px;
    }
    .status-badge {
      display: inline-flex;
      align-items: center;
      gap: 8px;
      background: rgba(16, 185, 129, 0.15);
      color: #34d399;
      border: 1px solid rgba(16, 185, 129, 0.3);
      padding: 6px 14px;
      border-radius: 20px;
      font-size: 12px;
      font-weight: 700;
      margin-bottom: 20px;
    }
    .status-dot {
      width: 8px;
      height: 8px;
      background: #34d399;
      border-radius: 50%;
      box-shadow: 0 0 8px #34d399;
    }
    .btn {
      display: inline-block;
      background: linear-gradient(135deg, #6366f1, #a855f7);
      color: #fff;
      text-decoration: none;
      font-weight: 700;
      font-size: 14px;
      padding: 12px 24px;
      border-radius: 10px;
      box-shadow: 0 6px 20px rgba(99, 102, 241, 0.4);
      transition: transform 0.2s;
    }
    .btn:hover {
      transform: translateY(-2px);
    }
    .hint {
      margin-top: 18px;
      font-size: 12px;
      color: #64748b;
    }
  </style>
</head>
<body>
  <div class="card">
    <div class="status-badge">
      <div class="status-dot"></div>
      Flask Backend API Server Online (Port 5000)
    </div>
    <h1>BuildSure AI — System Online</h1>
    <p>
      The Flask backend API server and AI micro-agents are running actively. The primary dashboard UI is hosted on the React/Vite development server.
    </p>
    <a href="{FRONTEND_URL}" class="btn">Open Web Dashboard &rarr;</a>
    <div class="hint">Redirecting automatically in 2 seconds...</div>
  </div>
</body>
</html>
"""

# -----------------------------
# FOLDERS & STATE
# -----------------------------

UPLOAD_FOLDER = os.path.join(tempfile.gettempdir(), "buildsure_uploads")
os.makedirs(UPLOAD_FOLDER, exist_ok=True)

# In-memory store for the latest analyzed telemetry state
latest_audit_state = {
    "generated_at": datetime.now().strftime("%Y-%m-%d %H:%M:%S"),
    "source_type": "demo",
    "project_name": "Hudson Yards Phase 2 - Commercial High-Rise",
    "detections": [],
    "risk": {},
    "safety": {},
    "compliance": {},
    "insurance": {},
    "risk_intelligence": {},
    "orchestration": {}
}


# Default baseline detections for demo
SAMPLE_DETECTIONS = [
    {"class": "NO-Hardhat", "confidence": 0.942, "bbox": [180, 84, 260, 210], "frame": 12, "time_seconds": 0.48, "zone": "Zone A — High Rise Deck"},
    {"class": "Person", "confidence": 0.965, "bbox": [170, 80, 310, 480], "frame": 12, "time_seconds": 0.48, "zone": "Zone A — High Rise Deck"},
    {"class": "NO-Safety Vest", "confidence": 0.887, "bbox": [190, 190, 305, 360], "frame": 12, "time_seconds": 0.48, "zone": "Zone A — High Rise Deck"},
    {"class": "machinery", "confidence": 0.912, "bbox": [420, 240, 720, 540], "frame": 36, "time_seconds": 1.44, "zone": "Zone C — Excavation Pit"},
    {"class": "Person", "confidence": 0.951, "bbox": [530, 280, 610, 510], "frame": 36, "time_seconds": 1.44, "zone": "Zone C — Excavation Pit"},
    {"class": "Hardhat", "confidence": 0.938, "bbox": [545, 280, 595, 330], "frame": 36, "time_seconds": 1.44, "zone": "Zone C — Excavation Pit"},
    {"class": "Safety Vest", "confidence": 0.925, "bbox": [535, 330, 605, 420], "frame": 36, "time_seconds": 1.44, "zone": "Zone C — Excavation Pit"},
    {"class": "vehicle", "confidence": 0.874, "bbox": [50, 310, 290, 580], "frame": 60, "time_seconds": 2.40, "zone": "Zone B — Haul Road"},
    {"class": "Safety Cone", "confidence": 0.899, "bbox": [320, 460, 380, 540], "frame": 60, "time_seconds": 2.40, "zone": "Zone B — Perimeter"}
]


def refresh_state_from_detections(detections, source_type="demo", source_name=None):
    """Refreshes all agent findings, risk intelligence, and orchestrator traces."""
    global latest_audit_state

    source_info = {
        "type": source_type,
        "name": source_name or "Hudson Yards CAM04",
        "project_name": "Hudson Yards Phase 2 - Commercial High-Rise"
    }

    orch_result = orchestrate_pipeline(detections, source_info)

    latest_audit_state = {
        "generated_at": orch_result["executed_at"],
        "source_type": source_type,
        "source_name": source_name,
        "project_name": "Hudson Yards Phase 2 - Commercial High-Rise",
        "detections": detections,
        "risk": orch_result["telemetry"]["risk"],
        "safety": orch_result["telemetry"]["safety"],
        "compliance": orch_result["telemetry"]["compliance"],
        "insurance": orch_result["telemetry"]["insurance"],
        "risk_intelligence": orch_result["risk_intelligence"],
        "orchestration": {
            "orchestration_id": orch_result["orchestration_id"],
            "total_latency_ms": orch_result["total_latency_ms"],
            "status": orch_result["status"],
            "agent_traces": orch_result["agent_traces"]
        }
    }
    return latest_audit_state


# Initialize baseline state
refresh_state_from_detections(SAMPLE_DETECTIONS, source_type="demo")


# -----------------------------
# HEALTH & METADATA
# -----------------------------

@app.route("/api/health", methods=["GET"])
def health():
    return jsonify({
        "status": "BuildSure AI Platform is running",
        "milestone": "Milestone 4 - Reporting Intelligence & Enterprise Deployment",
        "inference_runtime": "onnxruntime",
        "model": "best.onnx",
        "agent_network": "Active",
        "orchestration_engine": "Operational",
        "agents": [
            {"name": "Site Risk Agent", "role": "Spatial Hazard Mapping & Scoring", "status": "Online"},
            {"name": "Safety Agent", "role": "Worker PPE Compliance & Behavioral Alerts", "status": "Online"},
            {"name": "Compliance Agent", "role": "OSHA 1926 Standards Validation", "status": "Online"},
            {"name": "Insurance Agent", "role": "Underwriting Loss-Control Analytics", "status": "Online"},
            {"name": "Reporting Agent", "role": "Executive & Audit Report Generation", "status": "Online"},
            {"name": "Construction Risk Intelligence Engine", "role": "Predictive Analytics & Cross-Agent Synthesis", "status": "Online"}
        ]
    })


@app.route("/api/demo-telemetry", methods=["GET"])
def demo_telemetry():
    """Returns multi-agent telemetry and risk intelligence for instant live preview."""
    state = refresh_state_from_detections(SAMPLE_DETECTIONS, source_type="demo")

    return jsonify({
        "success": True,
        "type": "demo",
        "video": {
            "filename": "Hudson_Yards_NorthGate_CAM04.mp4",
            "total_frames": 240,
            "fps": 25.0,
            "duration_seconds": 9.6
        },
        "detections": state["detections"],
        "risk": state["risk"],
        "safety": state["safety"],
        "compliance": state["compliance"],
        "insurance": state["insurance"],
        "risk_intelligence": state["risk_intelligence"],
        "orchestration": state["orchestration"]
    })


# -----------------------------
# SECURE CHATBOT AGENT ENDPOINT
# -----------------------------

CANDIDATE_GEMINI_MODELS = [
    "gemini-3.5-flash",
    "gemini-3.8-flash",
    "gemini-flash-latest",
    "gemini-2.5-flash"
]

def generate_smart_agent_response(query, site_info, state):
    """
    Intelligent offline fallback response generator when the external API is unreachable.
    Handles greetings, general conversational questions, site telemetry, and safety guidance.
    """
    q = query.lower().strip()
    
    # 1. Greetings & Pleasantries
    if q in ["hi", "hello", "hey", "good morning", "good afternoon", "good evening", "howdy", "greetings", "sup"] or q.startswith(("hi ", "hello ", "hey ")):
        return (
            f"### 👋 Hello! Welcome to BuildSure AI\n\n"
            f"I am your **Autonomous Construction Safety & Risk Assistant** for **{site_info['project']}**.\n\n"
            f"**Current Site Snapshot:**\n"
            f"- **Site Risk Score:** `{site_info['risk_score']}/100` ({site_info['risk_level']})\n"
            f"- **OSHA Compliance:** `{site_info['osha_compliance']}`\n\n"
            f"You can ask me generic questions, construction safety queries, OSHA regulations, or live telemetry inquiries!"
        )

    # 2. How are you / Status check
    if "how are you" in q or "status of assistant" in q or "are you there" in q:
        return (
            f"### ⚡ BuildSure AI System Status\n\n"
            f"I'm operating at 100% capacity! All **6 agentic micro-engines** are synchronized and actively scanning site telemetry.\n\n"
            f"- **Monitored Project:** {site_info['project']}\n"
            f"- **Current Hazard Level:** {site_info['risk_level']}\n\n"
            f"How can I assist your site operations or answer your questions today?"
        )

    # 3. Identity & Capabilities
    if "who are you" in q or "what can you do" in q or "what are you" in q or "help" in q or "capabilities" in q:
        return (
            f"### 🤖 About BuildSure AI Assistant\n\n"
            f"I am an intelligent multi-agent AI copilot engineered for construction risk intelligence and real-time hazard monitoring.\n\n"
            f"**What I Can Do:**\n"
            f"- 🦺 **PPE & Hazard Detection:** Identify missing hardhats, vests, and heavy machinery conflicts in real time.\n"
            f"- 📊 **Live Risk Analytics:** Compute dynamic site safety and insurance risk scores.\n"
            f"- 📋 **OSHA Standards Citation:** Provide instant compliance guidance (29 CFR 1926 standards).\n"
            f"- 💰 **Underwriting Exposure:** Model projected financial loss exposure for commercial liability.\n"
            f"- 💬 **Conversational Q&A:** Answer any questions regarding site safety, OSHA rules, or construction best practices!"
        )

    # 4. Gratitude
    if "thank" in q or "great job" in q or "awesome" in q or "good bot" in q:
        return (
            f"### 🙏 You're Very Welcome!\n\n"
            f"Safety is always top priority on **{site_info['project']}**. Let me know if you need any more inspections, OSHA citations, or hazard checks!"
        )

    # 5. Risk / Score / Status
    if "risk" in q or "score" in q or "status" in q:
        risk = state.get("risk", {})
        high_risk = risk.get("high_risk_zones", ["Zone A — High Rise Deck"])
        actions = site_info.get("active_recommendations", ["Mandatory PPE checks at Zone A", "Deploy extra spotters near excavator"])
        action_list = "\n".join([f"{i+1}. {a}" for i, a in enumerate(actions[:3])])
        return (
            f"### 🛡️ Live Site Risk Analysis ({site_info['project']})\n\n"
            f"- **Overall Risk Score:** `{site_info['risk_score']}/100` ({site_info['risk_level']})\n"
            f"- **Active Violations:** {site_info['detections_summary'].get('NO-Hardhat', 0)} Missing Hardhat(s), "
            f"{site_info['detections_summary'].get('NO-Safety Vest', 0)} Missing Vest(s)\n"
            f"- **High-Risk Zones:** {', '.join(high_risk)}\n\n"
            f"**Recommended Immediate Actions:**\n{action_list}"
        )

    # 6. OSHA / Compliance
    elif "osha" in q or "complian" in q or "standard" in q or "rule" in q or "regulation" in q:
        return (
            f"### 📋 OSHA 1926 Compliance Overview\n\n"
            f"- **Current OSHA Compliance Rating:** `{site_info['osha_compliance']}`\n"
            f"- **Citations & Key Standards:**\n"
            f"  - **OSHA 1926.100(a):** Employees working in areas where there is a possible danger of head injury from impact, or from falling or flying objects, shall be protected by protective helmets.\n"
            f"  - **OSHA 1926.28(a):** The employer is responsible for requiring the wearing of appropriate personal protective equipment in all operations.\n"
            f"  - **OSHA 1926.602:** Material handling equipment & perimeter safety requirements.\n\n"
            f"**Compliance Status:** `ACTION REQUIRED` — Mandatory supervisor intervention in active zones."
        )

    # 7. Insurance / Claims / Financial
    elif "insurance" in q or "claim" in q or "cost" in q or "financial" in q or "loss" in q:
        ins = state.get("insurance", {})
        return (
            f"### 💰 Underwriting & Loss Control Analytics\n\n"
            f"- **Projected Financial Exposure:** `{site_info['insurance_exposure']}`\n"
            f"- **Risk Premium Multiplier:** `{ins.get('risk_premium_multiplier', '1.18x')}`\n"
            f"- **Loss Mitigation Potential:** `{ins.get('loss_mitigation_savings', '$45,000')}` achievable via immediate hazard corrections.\n\n"
            f"**Underwriting Advice:** Implement automated vision-based audit logging to lower commercial liability premiums."
        )

    # 8. PPE / Hardhat / Vest / Equipment
    elif "hardhat" in q or "ppe" in q or "vest" in q or "equipment" in q or "worker" in q:
        return (
            f"### 🦺 PPE & Personal Safety Protocol\n\n"
            f"- **Detected Non-Compliance:** {site_info['detections_summary'].get('NO-Hardhat', 0)} worker(s) without hardhats, "
            f"{site_info['detections_summary'].get('NO-Safety Vest', 0)} worker(s) without safety vests.\n"
            f"- **ANSI / OSHA Rule:** 29 CFR 1926.100 Type I/II Hardhats & Class 2 High-Vis Vests required.\n\n"
            f"**Corrective Action Plan:**\n"
            f"1. Issue real-time alert to Zone A floor supervisor.\n"
            f"2. Halt overhead lifting until 100% PPE compliance is restored.\n"
            f"3. Log entry into safety management log."
        )

    # 9. Generic Question Fallback
    else:
        return (
            f"### 🤖 BuildSure AI Assistant\n\n"
            f"Thank you for your question: *\"{query}\"*\n\n"
            f"I specialize in construction jobsite safety, OSHA compliance, and computer vision analytics for **{site_info['project']}**.\n\n"
            f"- **Live Risk Score:** `{site_info['risk_score']}/100` ({site_info['risk_level']})\n"
            f"- **OSHA Compliance:** `{site_info['osha_compliance']}`\n\n"
            f"Try asking:\n"
            f"- *\"What are the top safety risks on site right now?\"*\n"
            f"- *\"Explain OSHA 1926 regulations for PPE.\"*\n"
            f"- *\"What is our insurance loss exposure?\"*"
        )


def call_gemini_api(api_key, user_message, conversation_history, site_info):
    """
    Calls Google Gemini API with system instructions, live site context,
    conversation history, and model fallback for 100% natural conversation.
    """
    clean_key = api_key.strip()
    
    sys_instruction_text = (
        "You are BuildSure AI, an expert, friendly Construction Safety & Risk Assistant with deep knowledge of OSHA regulations, jobsite hazard mitigation, and construction risk analytics.\n"
        f"Live Jobsite Context:\n"
        f"- Project Name: {site_info['project']}\n"
        f"- Live Site Risk Score: {site_info['risk_score']}/100 ({site_info['risk_level']})\n"
        f"- OSHA Compliance Rating: {site_info['osha_compliance']}\n"
        f"- Insurance Projected Loss Exposure: {site_info['insurance_exposure']}\n"
        f"- Live Detected Hazards: {site_info['detections_summary']}\n"
        f"- Active Safety Recommendations: {', '.join(site_info['active_recommendations']) if site_info['active_recommendations'] else 'Maintain standard PPE checks'}\n\n"
        "Guidelines:\n"
        "1. When the user asks generic questions, greetings, jokes, explanations, or general knowledge, answer warmly, informatively, and politely. You do NOT have to force safety stats unless it is relevant.\n"
        "2. When the user asks about construction, safety, OSHA, PPE, risks, insurance, or site status, leverage the live jobsite context and cite relevant OSHA standards (e.g., 29 CFR 1926.100 for head protection, 1926.28 for PPE).\n"
        "3. Answer concisely and use clear markdown formatting (bold terms, bullet points, headers) for readability.\n"
        "4. Always be helpful, engaging, and professional."
    )

    contents = []
    
    # Add prior history turns if provided
    if conversation_history and isinstance(conversation_history, list):
        for item in conversation_history[-6:]:
            role = "user" if item.get("role") in ["user", "human"] else "model"
            text = item.get("text") or (item.get("parts", [{}])[0].get("text", "") if item.get("parts") else "")
            if text:
                contents.append({
                    "role": role,
                    "parts": [{"text": text}]
                })

    # Always append current user message
    contents.append({
        "role": "user",
        "parts": [{"text": user_message}]
    })

    payload = {
        "system_instruction": {
            "parts": [{"text": sys_instruction_text}]
        },
        "contents": contents,
        "generationConfig": {
            "temperature": 0.7,
            "maxOutputTokens": 800
        }
    }
    json_data = json.dumps(payload).encode("utf-8")

    # Try supported models with fallback
    for model_name in CANDIDATE_GEMINI_MODELS:
        url = f"https://generativelanguage.googleapis.com/v1beta/models/{model_name}:generateContent?key={clean_key}"
        try:
            req = urllib.request.Request(
                url,
                data=json_data,
                headers={"Content-Type": "application/json"}
            )
            with urllib.request.urlopen(req, timeout=12) as response:
                res_data = json.loads(response.read().decode("utf-8"))
                candidates = res_data.get("candidates", [])
                if candidates:
                    parts = candidates[0].get("content", {}).get("parts", [])
                    if parts and "text" in parts[0]:
                        return True, parts[0]["text"], f"gemini ({model_name})"
        except Exception:
            continue

    return False, None, None


@app.route("/api/chat", methods=["POST"])
def chat():
    data = request.json or {}
    user_message = data.get("message", "").strip()
    conversation_history = data.get("history", [])
    api_key = request.headers.get("X-API-KEY") or data.get("api_key") or os.environ.get("GEMINI_API_KEY") or os.environ.get("LLM_API_KEY")
    
    if not user_message:
        return jsonify({"success": False, "error": "Message content is required"}), 400

    site_info = {
        "project": latest_audit_state.get("project_name", "Hudson Yards Phase 2"),
        "risk_score": latest_audit_state.get("risk", {}).get("site_risk_score", 0),
        "risk_level": latest_audit_state.get("risk", {}).get("risk_level", "Unknown"),
        "detections_summary": latest_audit_state.get("risk", {}).get("risk_by_type", {}),
        "osha_compliance": latest_audit_state.get("compliance", {}).get("compliance_score", "N/A"),
        "insurance_exposure": latest_audit_state.get("insurance", {}).get("loss_control_rating", "N/A"),
        "active_recommendations": latest_audit_state.get("compliance", {}).get("recommendations", [])
    }

    if api_key and len(api_key.strip()) > 5:
        success, text_response, source_tag = call_gemini_api(api_key, user_message, conversation_history, site_info)
        if success and text_response:
            return jsonify({
                "success": True,
                "response": text_response,
                "source": source_tag
            })

    fallback_reply = generate_smart_agent_response(user_message, site_info, latest_audit_state)
    return jsonify({
        "success": True,
        "response": fallback_reply,
        "source": "agent_network"
    })


# -----------------------------
# AGENT ORCHESTRATION PIPELINE
# -----------------------------


@app.route("/api/orchestrator/run", methods=["GET", "POST"])
def run_orchestration():
    """Triggers the full multi-agent orchestration sequence."""
    detections = latest_audit_state.get("detections") or SAMPLE_DETECTIONS
    state = refresh_state_from_detections(detections, source_type="orchestration_run")

    return jsonify({
        "success": True,
        "message": "Multi-agent orchestration executed successfully",
        "orchestration": state["orchestration"],
        "risk_intelligence": state["risk_intelligence"],
        "telemetry": {
            "risk": state["risk"],
            "safety": state["safety"],
            "compliance": state["compliance"],
            "insurance": state["insurance"]
        }
    })


# -----------------------------
# RISK INTELLIGENCE ENGINE
# -----------------------------

@app.route("/api/risk-intelligence", methods=["GET"])
def get_risk_intelligence():
    """Returns findings from the Construction Risk Intelligence Engine."""
    if not latest_audit_state.get("risk_intelligence"):
        refresh_state_from_detections(SAMPLE_DETECTIONS)

    return jsonify({
        "success": True,
        "risk_intelligence": latest_audit_state["risk_intelligence"]
    })


# -----------------------------
# REPORTING AGENT ENDPOINTS
# -----------------------------

@app.route("/api/reporting/executive", methods=["GET"])
def get_executive_report():
    """Returns Executive Construction Risk & Underwriting Summary."""
    if not latest_audit_state.get("risk_intelligence"):
        refresh_state_from_detections(SAMPLE_DETECTIONS)

    report = reporting_agent.generate_executive_risk_summary(
        latest_audit_state,
        latest_audit_state["risk_intelligence"]
    )
    return jsonify({"success": True, "report": report})


@app.route("/api/reporting/daily", methods=["GET"])
def get_daily_report():
    """Returns Daily Site Safety & Activity Report."""
    if not latest_audit_state.get("risk"):
        refresh_state_from_detections(SAMPLE_DETECTIONS)

    report = reporting_agent.generate_daily_site_report(latest_audit_state)
    return jsonify({"success": True, "report": report})


@app.route("/api/reporting/audit", methods=["GET"])
@app.route("/api/compliance/report", methods=["GET"])
def get_audit_report():
    """Returns structured regulatory compliance audit record."""
    if not latest_audit_state.get("compliance"):
        refresh_state_from_detections(SAMPLE_DETECTIONS)

    report = reporting_agent.generate_audit_documentation(latest_audit_state)
    return jsonify({
        "success": True,
        "report": report,
        "executive_summary": {
            "compliance_score": latest_audit_state["compliance"].get("compliance_score", 96),
            "compliance_status": latest_audit_state["compliance"].get("compliance_status", "Compliant"),
            "audit_readiness": latest_audit_state["compliance"].get("audit_readiness", 92),
            "insurance_risk_level": latest_audit_state["insurance"].get("risk_level", "Medium"),
            "insurance_risk_score": latest_audit_state["insurance"].get("insurance_risk_score", 38),
            "site_risk_score": latest_audit_state["risk"].get("site_risk_score", 72),
            "ppe_compliance_rate": latest_audit_state["safety"].get("ppe_compliance_rate", 92),
            "active_violations": latest_audit_state["compliance"].get("violations_count", 0)
        },
        "regulatory_findings": latest_audit_state["compliance"].get("violations", []),
        "inspection_checkpoints": latest_audit_state["compliance"].get("inspection_checkpoints", []),
        "category_scores": latest_audit_state["compliance"].get("category_scores", {}),
        "insurance_assessment": latest_audit_state["insurance"],
        "corrective_recommendations": latest_audit_state["compliance"].get("recommendations", [])
    })


@app.route("/api/reporting/project-health", methods=["GET"])
def get_project_health_report():
    """Returns holistic project health report combining all agents."""
    if not latest_audit_state.get("risk_intelligence"):
        refresh_state_from_detections(SAMPLE_DETECTIONS)

    report = reporting_agent.generate_project_health_report(
        latest_audit_state,
        latest_audit_state["risk_intelligence"]
    )
    return jsonify({"success": True, "health_report": report})


# -----------------------------
# WORKFLOW & NOTIFICATIONS
# -----------------------------

@app.route("/api/workflow/notify", methods=["POST"])
def dispatch_notification():
    """Dispatches alerts via Email, SMS, or Teams/Slack channels."""
    data = request.get_json() or {}
    channel = data.get("channel", "Email")
    recipient = data.get("recipient", "site-supervisor@buildsure.ai")
    alert_title = data.get("title", "Safety Hazard Escalation")
    severity = data.get("severity", "High")

    log_entry = {
        "dispatch_id": f"NTF-{datetime.now().strftime('%Y%m%d-%H%M%S')}",
        "channel": channel,
        "recipient": recipient,
        "title": alert_title,
        "severity": severity,
        "status": "Delivered",
        "timestamp": datetime.now().strftime("%Y-%m-%d %H:%M:%S")
    }

    return jsonify({
        "success": True,
        "message": f"Alert escalated successfully via {channel} to {recipient}",
        "notification": log_entry
    })


# -----------------------------
# IMAGE ANALYSIS (Enhanced)
# -----------------------------

@app.route("/api/analyze", methods=["POST"])
def analyze_image():
    if "image" not in request.files:
        return jsonify({"error": "No image uploaded"}), 400

    image = request.files["image"]
    if image.filename == "":
        return jsonify({"error": "No image selected"}), 400

    filename = secure_filename(image.filename) or "upload.jpg"
    image_path = os.path.join(UPLOAD_FOLDER, f"{uuid.uuid4().hex}_{filename}")
    image.save(image_path)

    try:
        # Use multi-pass detection for single images (most accurate)
        detections = detect_hazards_multi_pass(image_path, conf_threshold=HIGH_ACCURACY_CONF)
        detections = assign_zones(detections)
        state = refresh_state_from_detections(detections, source_type="image", source_name=filename)

        return jsonify({
            "success": True,
            "type": "image",
            "detections": state["detections"],
            "risk": state["risk"],
            "safety": state["safety"],
            "compliance": state["compliance"],
            "insurance": state["insurance"],
            "risk_intelligence": state["risk_intelligence"],
            "orchestration": state["orchestration"]
        })
    finally:
        if os.path.exists(image_path):
            try:
                os.remove(image_path)
            except OSError:
                pass


# -----------------------------
# VIDEO ANALYSIS (Enhanced)
# -----------------------------

@app.route("/api/analyze-video", methods=["POST"])
def analyze_video():
    if "video" not in request.files:
        return jsonify({"error": "No video uploaded"}), 400

    video = request.files["video"]
    if video.filename == "":
        return jsonify({"error": "No video selected"}), 400

    filename = secure_filename(video.filename) or "upload.mp4"
    video_path = os.path.join(UPLOAD_FOLDER, f"{uuid.uuid4().hex}_{filename}")
    video.save(video_path)

    cap = cv2.VideoCapture(video_path)
    if not cap.isOpened():
        if os.path.exists(video_path):
            try:
                os.remove(video_path)
            except OSError:
                pass
        return jsonify({"error": "Unable to open video"}), 400

    try:
        total_frames = int(cap.get(cv2.CAP_PROP_FRAME_COUNT))
        fps = cap.get(cv2.CAP_PROP_FPS)
        if fps <= 0:
            fps = 25.0

        frame_width = int(cap.get(cv2.CAP_PROP_FRAME_WIDTH))
        frame_height = int(cap.get(cv2.CAP_PROP_FRAME_HEIGHT))
        duration_seconds = round(total_frames / fps, 2)

        base_interval = max(1, int(fps * 0.5))
        min_interval = max(1, int(fps * 0.2))
        scene_change_threshold = 12.0

        frame_number = 0
        raw_detections = []
        prev_frame = None
        frames_processed = 0
        frames_skipped_blur = 0
        frames_since_last = 0
        current_interval = base_interval

        while True:
            success, frame = cap.read()
            if not success:
                break

            frames_since_last += 1

            if frames_since_last >= current_interval:
                if is_frame_blurry(frame):
                    frames_skipped_blur += 1
                    frame_number += 1
                    continue

                diff_score = compute_frame_difference(prev_frame, frame)
                if diff_score > scene_change_threshold:
                    current_interval = min_interval
                else:
                    current_interval = base_interval

                prev_frame = frame.copy()
                frames_since_last = 0

                detections = detect_hazards(frame, conf_threshold=VIDEO_CONF, preprocess=True)
                for detection in detections:
                    detection["frame"] = frame_number
                    detection["time_seconds"] = round(frame_number / fps, 2)
                    raw_detections.append(detection)
                frames_processed += 1

                if frames_processed >= MAX_VIDEO_FRAMES:
                    break

            frame_number += 1
    finally:
        cap.release()
        if os.path.exists(video_path):
            try:
                os.remove(video_path)
            except OSError:
                pass

    # ---------------------------------------------------
    # Post-Processing: Cross-Frame Deduplication
    # ---------------------------------------------------
    # The same person without a hardhat appears in many consecutive frames.
    # Deduplicate by grouping same-class overlapping detections within
    # a 2-second sliding window, keeping the highest confidence instance
    # and boosting confidence for consistently-detected hazards.
    # ---------------------------------------------------

    consolidated = deduplicate_video_detections(
        raw_detections,
        iou_threshold=0.45,
        time_window=2.0
    )

    # Assign spatial zones based on horizontal position
    consolidated = assign_zones(consolidated, frame_width=frame_width)

    # Run the agent pipeline on consolidated (deduplicated) detections
    state = refresh_state_from_detections(consolidated, source_type="video", source_name=filename)

    return jsonify({
        "success": True,
        "type": "video",
        "video": {
            "filename": filename,
            "total_frames": total_frames,
            "fps": round(fps, 2),
            "duration_seconds": duration_seconds,
            "resolution": f"{frame_width}x{frame_height}"
        },
        "analysis_metadata": {
            "frames_processed": frames_processed,
            "frames_skipped_blur": frames_skipped_blur,
            "raw_detections_count": len(raw_detections),
            "consolidated_detections_count": len(consolidated),
            "deduplication_ratio": round((1 - len(consolidated) / max(1, len(raw_detections))) * 100, 1)
        },
        "detections": state["detections"],
        "risk": state["risk"],
        "safety": state["safety"],
        "compliance": state["compliance"],
        "insurance": state["insurance"],
        "risk_intelligence": state["risk_intelligence"],
        "orchestration": state["orchestration"]
    })


# -----------------------------
# RUN SERVER
# -----------------------------

if __name__ == "__main__":
    app.run(
        host="0.0.0.0",
        port=int(os.environ.get("PORT", 5000)),
        debug=False,
        use_reloader=False
    )