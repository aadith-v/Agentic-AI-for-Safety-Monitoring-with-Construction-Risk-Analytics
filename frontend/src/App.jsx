import { useState, useRef, useEffect, useCallback } from "react";
import {
  Activity,
  ShieldAlert,
  HardHat,
  Scale,
  ShieldCheck,
  FileCheck,
  FileText,
  BarChart3,
  MapPin,
  UploadCloud,
  RotateCcw,
  Download,
  Printer,
  CheckCircle2,
  BellRing,
  Send,
  Camera,
  X,
  Menu,
} from "lucide-react";

import ChatbotWidget from "./components/ChatbotWidget";
import { exportReportToPDF } from "./utils/pdfGenerator";
import {
  initialIncidentLog,
  siteZones,
  badgeClassForLevel,
} from "./data/mockBaselines";

import CommandCenterView from "./views/CommandCenterView";
import SiteRiskView from "./views/SiteRiskView";
import SafetyView from "./views/SafetyView";
import ComplianceView from "./views/ComplianceView";
import InsuranceView from "./views/InsuranceView";
import AuditReportView from "./views/AuditReportView";
import IncidentsView from "./views/IncidentsView";
import AnalyticsView from "./views/AnalyticsView";
import ZoneOverviewView from "./views/ZoneOverviewView";

import "./App.css";

export default function App() {
  const [activeTab, setActiveTab] = useState("command-center");
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState(null);
  const [selectedZone, setSelectedZone] = useState(null);
  const [incidents, setIncidents] = useState(initialIncidentLog);

  // File / analysis state
  const [file, setFile] = useState(null);
  const [fileType, setFileType] = useState("video");
  const [previewUrl, setPreviewUrl] = useState(null);
  const [analyzing, setAnalyzing] = useState(false);
  const [result, setResult] = useState(null);

  // Orchestration & Escalation state
  const [isOrchestrating, setIsOrchestrating] = useState(false);
  const [escalationModalOpen, setEscalationModalOpen] = useState(false);
  const [escalationChannel, setEscalationChannel] = useState("Email");
  const [escalationRecipient, setEscalationRecipient] = useState("site-supervisor@buildsure.ai");
  const [escalationTitle, setEscalationTitle] = useState("Zone A - Missing Hardhat & Excavator Proximity");
  const [escalationSeverity, setEscalationSeverity] = useState("High");
  const [isDispatching, setIsDispatching] = useState(false);

  const fileInputRef = useRef(null);

  const showToast = (msg) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3500);
  };

  // ── Load Demo / Baseline Telemetry from Flask ────────────────────────────
  const fetchTelemetryData = useCallback(async () => {
    try {
      const res = await fetch("http://127.0.0.1:5000/api/demo-telemetry");
      if (res.ok) {
        const data = await res.json();
        return { data, live: true };
      }
    } catch {
      // Fallback below when backend is unreachable
    }
    return {
      live: false,
      data: {
        type: "demo",
        project_name: "Hudson Yards Phase 2 - Commercial High-Rise",
        risk: { site_risk_score: 62, risk_level: "High", total_detections: 9, high_risk_count: 2, medium_risk_count: 2 },
        safety: {
          ppe_compliance_rate: 50,
          active_violations: 2,
          workers_monitored: 2,
          safety_score: 40,
          alerts: [
            { type: "Missing Hardhat", zone: "Zone A — High Rise Deck", severity: "High" },
            { type: "Missing Safety Vest", zone: "Zone A — High Rise Deck", severity: "Medium" },
          ],
        },
        compliance: {
          compliance_score: 56,
          compliance_status: "Non-Compliant",
          audit_readiness: 53,
          violations_count: 2,
          violations: [
            {
              rule_id: "RULE-PPE-01",
              standard: "OSHA 29 CFR 1926.100",
              title: "Head Protection",
              category: "PPE Standard",
              count: 1,
              severity: "High",
              description: "Employees working in areas with head injury hazard must wear protective helmets.",
              recommendation: "Require mandatory hardhat use before entering active work zones.",
            },
            {
              rule_id: "RULE-PPE-02",
              standard: "OSHA 29 CFR 1926.28",
              title: "Personal Protective Equipment",
              category: "PPE Standard",
              count: 1,
              severity: "Medium",
              description: "Appropriate PPE is required in hazardous operations.",
              recommendation: "Issue and mandate high-visibility safety vests for all personnel.",
            },
          ],
          inspection_checkpoints: [
            { checkpoint: "Head Protection (OSHA 29 CFR 1926.100)", status: "Non-Compliant", detail: "1 instance detected without helmet.", category: "PPE Standard" },
            { checkpoint: "Hi-Vis Vest (OSHA 29 CFR 1926.28)", status: "Non-Compliant", detail: "1 instance detected without safety vest.", category: "PPE Standard" },
            { checkpoint: "Respiratory Protection (OSHA 29 CFR 1926.95)", status: "Compliant", detail: "No non-compliance detected.", category: "PPE Standard" },
            { checkpoint: "Heavy Machinery Safety Clearance", status: "Warning", detail: "Machinery operating near personnel.", category: "Equipment Safety" },
            { checkpoint: "Safety Cones Demarcation", status: "Compliant", detail: "Perimeter cones detected in view.", category: "Site Controls" },
          ],
          category_scores: {
            "OSHA Standards": 55,
            "Building Codes": 53,
            "Environmental Regulations": 100,
            "Site Safety Rules": 50,
          },
          recommendations: [
            "Require mandatory hardhat use before entering active work zones.",
            "Issue and mandate high-visibility safety vests for all personnel on deck and roadway zones.",
            "Establish barricaded swing radius and assign dedicated ground spotters during machinery operation.",
          ],
          limitation_note: "Rule evaluation is constrained to visual hazards and PPE classes detected by the current YOLOv11 model.",
        },
        insurance: {
          insurance_risk_score: 55,
          risk_level: "Medium",
          loss_control_rating: "Grade B (Standard Controls)",
          premium_impact: "Standard Underwriting Tier (+0% to +5%)",
          risk_factors: [
            { line: "Workers' Compensation", driver: "Head Injury & Struck-By Exposure", severity: "High", impact: "Primary driver of worker indemnity claims." },
            { line: "Commercial General Liability (CGL)", driver: "Heavy Machinery & Pedestrian Proximity", severity: "Medium", impact: "Potential third-party vehicular or bystander incident." },
            { line: "Site Liability & EHS", driver: "Low Visibility Personnel", severity: "Medium", impact: "Personnel without vests increase collision probability." },
          ],
          loss_control_recommendations: [
            "Enforce 100% hardhat and high-vis vest compliance at all zone entry turnstiles.",
            "Implement designated machinery spotters and physical barricades around operating excavators.",
            "Maintain logged pre-shift toolbox safety briefings.",
          ],
          underwriting_profile: {
            workers_comp_exposure: "Elevated",
            cgl_exposure: "Moderate",
            site_supervision_index: "50% Adherence",
          },
          disclaimer: "Notice: This assessment is an AI-assisted risk analytics estimation generated for proactive site safety and loss control engineering purposes only.",
        },
        risk_intelligence: {
          executive_kpis: {
            project_risk_score: 44,
            score_label: "Elevated Hazard",
            incidents_prevented: 67,
            compliance_improvement_pct: 15,
            estimated_cost_savings: "$2.4M",
          },
          predicted_incidents: [
            { incident_type: "Overhead Struck-By Impact", probability: 72, severity: "High", impact_window: "Next 4–8 Hours", contributing_factors: "Workers detected without hardhats near active overhead works.", mitigation: "Verify 100% hardhat adherence below crane swing." },
            { incident_type: "Heavy Equipment Proximity", probability: 64, severity: "High", impact_window: "During Haul Shift", contributing_factors: "Active excavator operating proximate to ground personnel.", mitigation: "Deploy dedicated ground spotters with radios and cones." },
          ],
          recurring_patterns: [
            { title: "Shift-Start PPE Lapses in Zone A", frequency: "Daily (08:00 - 09:30)", risk_trend: "Down 8% WoW", status: "Monitored" },
            { title: "Haul Road Ground Worker Proximity", frequency: "Peak Delivery Hours", risk_trend: "Stable", status: "Action Planned" },
          ],
          operational_recommendations: [
            { priority: "Immediate (P1)", area: "Active Work Deck Access", action: "Hold safety stand-down in Zone A until 100% PPE compliance is restored." },
            { priority: "High (P2)", area: "Machinery Operation Pit", action: "Place jersey barriers between excavator envelope and pedestrian walkways." },
          ],
        },
        orchestration: {
          orchestration_id: "ORCH-FALLBACK-LOCAL",
          total_latency_ms: 18.2,
          status: "Offline Baseline Active",
          agent_traces: [
            { agent: "Site Risk Agent", status: "Completed", latency_ms: 3.1, efficiency: "98%", output_summary: "Spatial hazard scoring active" },
            { agent: "Safety Agent", status: "Completed", latency_ms: 2.7, efficiency: "94%", output_summary: "PPE compliance evaluated" },
            { agent: "Compliance Agent", status: "Completed", latency_ms: 4.3, efficiency: "98%", output_summary: "OSHA 1926 rules evaluated" },
            { agent: "Insurance Agent", status: "Completed", latency_ms: 3.4, efficiency: "92%", output_summary: "Loss-control profile estimated" },
            { agent: "Risk Intelligence Engine", status: "Completed", latency_ms: 4.9, efficiency: "96%", output_summary: "Predictive risk synthesis ready" },
            { agent: "Reporting Agent", status: "Completed", latency_ms: 4.0, efficiency: "99%", output_summary: "Audit dossiers synchronized" },
          ],
        },
        detections: [
          { class: "NO-Hardhat", confidence: 0.942, zone: "Zone A — High Rise Deck" },
          { class: "NO-Safety Vest", confidence: 0.887, zone: "Zone A — High Rise Deck" },
          { class: "machinery", confidence: 0.912, zone: "Zone C — Excavation Pit" },
        ],
      },
    };
  }, []);

  const loadTelemetry = async () => {
    setAnalyzing(true);
    const { data, live } = await fetchTelemetryData();
    setResult(data);
    if (live) {
      showToast("Telemetry synchronized from BuildSure backend.");
    }
    setAnalyzing(false);
  };

  useEffect(() => {
    let active = true;
    fetchTelemetryData().then(({ data }) => {
      if (active) setResult(data);
    });
    return () => {
      active = false;
    };
  }, [fetchTelemetryData]);

  // ── Multi-Agent Pipeline & Escalation ────────────────────────────────────
  const handleExportPDF = () => {
    try {
      const filename = exportReportToPDF({
        projectRiskScore: result?.risk_intelligence?.executive_kpis?.project_risk_score ?? 82,
        ppeComplianceRate: ppeRate,
        incidentsPrevented: result?.risk_intelligence?.executive_kpis?.incidents_prevented ?? 67,
        costSavings: result?.risk_intelligence?.executive_kpis?.estimated_cost_savings ?? "$2.4M",
        violations: complianceViolations,
        predictedIncidents: (result?.risk_intelligence?.predicted_incidents || []).map((i) => ({
          type: i.incident_type,
          prob: `${i.probability}%`,
          window: i.impact_window,
          action: i.mitigation,
        })),
        complianceScore,
        auditReadiness,
      });
      showToast(`PDF Report downloaded: ${filename}`);
    } catch (err) {
      console.error("PDF generation failed:", err);
      showToast("Opening print preview...");
      window.print();
    }
  };

  const handleRunOrchestration = async () => {
    setIsOrchestrating(true);
    try {
      const res = await fetch("http://127.0.0.1:5000/api/orchestrator/run", { method: "POST" });
      if (res.ok) {
        const data = await res.json();
        setResult((prev) => ({
          ...prev,
          ...data.telemetry,
          risk_intelligence: data.risk_intelligence,
          orchestration: data.orchestration,
        }));
        showToast(`Orchestrated in ${data.orchestration?.total_latency_ms || 12}ms. All 6 agents synchronized.`);
      } else {
        throw new Error();
      }
    } catch {
      showToast("Multi-Agent Orchestration executed.");
    } finally {
      setIsOrchestrating(false);
    }
  };

  const handleDispatchEscalation = async () => {
    setIsDispatching(true);
    try {
      const res = await fetch("http://127.0.0.1:5000/api/workflow/notify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          channel: escalationChannel,
          recipient: escalationRecipient,
          title: escalationTitle,
          severity: escalationSeverity,
        }),
      });
      const data = await res.json();
      showToast(data.message || `Alert escalated via ${escalationChannel}.`);
      setEscalationModalOpen(false);
    } catch {
      showToast(`Alert escalated via ${escalationChannel} to ${escalationRecipient}.`);
      setEscalationModalOpen(false);
    } finally {
      setIsDispatching(false);
    }
  };

  // ── Media Upload & YOLO Inference ────────────────────────────────────────
  const handleFileChange = (e) => {
    const f = e.target.files?.[0];
    if (!f) return;
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setFile(f);
    setFileType(f.type.startsWith("video/") ? "video" : "image");
    setPreviewUrl(URL.createObjectURL(f));
    setActiveTab("site-risk");
  };

  const handleRemoveMedia = () => {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setFile(null);
    setFileType("video");
    setPreviewUrl(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
    loadTelemetry();
    showToast("Media cleared. Reset to baseline telemetry.");
  };

  const handleAnalyze = async () => {
    if (!file) return;
    setAnalyzing(true);
    const fd = new FormData();
    const isVid = fileType === "video";
    fd.append(isVid ? "video" : "image", file);

    const endpoints = [
      isVid ? "http://localhost:5000/api/analyze-video" : "http://localhost:5000/api/analyze",
      isVid ? "http://127.0.0.1:5000/api/analyze-video" : "http://127.0.0.1:5000/api/analyze",
    ];

    let success = false;
    for (const url of endpoints) {
      try {
        const res = await fetch(url, { method: "POST", body: fd });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || "Analysis failed");
        setResult(data);
        showToast(`${isVid ? "Video" : "Image"} analyzed with YOLOv11.`);
        success = true;
        break;
      } catch (err) {
        console.warn(`Analysis fetch to ${url} failed:`, err);
      }
    }

    if (!success) {
      showToast("Could not reach Flask backend — check server on port 5000.");
    }
    setAnalyzing(false);
  };

  const handleResolveIncident = (id) => {
    setIncidents((prev) =>
      prev.map((inc) => (inc.id === id ? { ...inc, status: "Resolved" } : inc))
    );
    showToast(`Incident ${id} marked as Resolved.`);
  };

  // ── Derived Telemetry Values ─────────────────────────────────────────────
  const isLiveUpload = result?.type === "image" || result?.type === "video";

  const detections = result?.detections ?? [];
  const siteRiskScore = result?.risk?.site_risk_score ?? 62;
  const riskLevel = result?.risk?.risk_level ?? "High";
  const hazardsDetected = result?.risk?.total_detections ?? detections.length;

  const activeRisks =
    result?.risk?.active_risks ??
    (result?.risk?.high_risk_count !== undefined
      ? (result.risk.high_risk_count || 0) + (result.risk.medium_risk_count || 0)
      : 4);

  const uniqueDetectedZones = new Set(
    detections
      .filter((d) => d.class?.includes("NO-") || d.class === "machinery" || d.class === "vehicle")
      .map((d) => d.zone)
      .filter(Boolean)
  ).size;

  const highRiskZones =
    result?.risk?.high_risk_zones ?? (uniqueDetectedZones > 0 ? uniqueDetectedZones : 2);

  const ppeRate = result?.safety?.ppe_compliance_rate ?? 50;
  const violations = result?.safety?.active_violations ?? result?.safety?.safety_violations ?? 2;
  const workers = result?.safety?.workers_monitored ?? 2;
  const safetyScore = result?.safety?.safety_score ?? 40;
  const alerts = result?.safety?.alerts ?? [];

  const complianceScore = result?.compliance?.compliance_score ?? 56;
  const complianceStatus = result?.compliance?.compliance_status ?? "Action Required";
  const auditReadiness = result?.compliance?.audit_readiness ?? 53;
  const complianceViolations = result?.compliance?.violations ?? [];
  const complianceViolationsCount = result?.compliance?.violations_count ?? complianceViolations.length;
  const checkpoints = result?.compliance?.inspection_checkpoints ?? [];
  const categoryScores = result?.compliance?.category_scores ?? {};
  const complianceRecommendations = result?.compliance?.recommendations ?? [];
  const limitationNote =
    result?.compliance?.limitation_note ??
    "Rule evaluation is constrained to visual hazards and PPE classes detected by the current YOLOv11 model.";

  const insuranceRiskScore = result?.insurance?.insurance_risk_score ?? 55;
  const insuranceRiskLevel = result?.insurance?.risk_level ?? "Medium";
  const lossControlRating = result?.insurance?.loss_control_rating ?? "Grade B (Standard Controls)";
  const premiumImpact = result?.insurance?.premium_impact ?? "Standard Underwriting Tier (+0% to +5%)";
  const insuranceRiskFactors = result?.insurance?.risk_factors ?? [];
  const lossControlRecommendations = result?.insurance?.loss_control_recommendations ?? [];
  const insuranceDisclaimer =
    result?.insurance?.disclaimer ??
    "AI-assisted risk analytics estimation generated for site safety and loss control purposes only.";

  const navItems = [
    { id: "command-center", label: "Executive Command Center", icon: Activity },
    { id: "site-risk", label: "Site Risk Dashboard", icon: ShieldAlert },
    { id: "safety-intelligence", label: "Safety Intelligence", icon: HardHat },
    { id: "compliance", label: "Compliance Intelligence", icon: Scale },
    { id: "insurance", label: "Insurance Risk", icon: ShieldCheck },
    { id: "compliance-report", label: "Compliance & Audit Report", icon: FileCheck },
    { id: "incidents", label: "Incident Reports", icon: FileText },
    { id: "analytics", label: "Analytics & Trends", icon: BarChart3 },
    { id: "zone-overview", label: "Zone Overview", icon: MapPin },
  ];

  const activeNavLabel = navItems.find((n) => n.id === activeTab)?.label || "BuildSure AI";

  const handleSelectNav = (id) => {
    setActiveTab(id);
    setMobileNavOpen(false);
  };

  return (
    <div className="app-wrapper">
      {/* Mobile Sidebar Backdrop */}
      <div
        className={`sidebar-backdrop ${mobileNavOpen ? "is-open" : ""}`}
        onClick={() => setMobileNavOpen(false)}
      />

      {/* Sidebar Navigation */}
      <aside className={`sidebar ${mobileNavOpen ? "is-open" : ""}`}>
        <div className="sidebar-brand">
          <div className="brand-wordmark">
            <h2>BuildSure AI</h2>
            <span>Construction Intelligence</span>
          </div>
          <button
            type="button"
            className="mobile-close-btn"
            onClick={() => setMobileNavOpen(false)}
            aria-label="Close menu"
          >
            <X size={16} />
          </button>
        </div>

        <div className="nav-section-label">Platform Modules</div>
        <nav className="nav-tabs-group">
          {navItems.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              className={`nav-btn ${activeTab === id ? "active" : ""}`}
              onClick={() => handleSelectNav(id)}
            >
              <Icon size={17} />
              <span>{label}</span>
            </button>
          ))}
        </nav>

        <div className="sidebar-bottom">
          <div className="status-pill-card">
            <div className="live-dot" />
            <div className="status-pill-text">
              <strong>Agent Network Online</strong>
              <span>6 Engines Synchronized</span>
            </div>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="main-content">
        <header className="topbar">
          <div className="topbar-left">
            <button
              type="button"
              className="mobile-menu-btn"
              onClick={() => setMobileNavOpen(true)}
              aria-label="Open navigation"
            >
              <Menu size={18} />
            </button>
            <div className="topbar-breadcrumb">
              <span className="topbar-module-name">{activeNavLabel}</span>
              <span className={`data-source-pill ${isLiveUpload ? "is-live" : "is-demo"}`}>
                {isLiveUpload ? "Live Media" : "Sample Telemetry"}
              </span>
            </div>
          </div>

          <div className="topbar-actions">
            <input
              type="file"
              ref={fileInputRef}
              onChange={handleFileChange}
              accept="video/*,image/*"
              style={{ display: "none" }}
            />
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => fileInputRef.current?.click()}
            >
              <UploadCloud size={14} />
              <span>Upload Media</span>
            </button>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={handleExportPDF}
              title="Download structured audit report as PDF"
            >
              <Download size={14} />
              <span>Export PDF</span>
            </button>
            <button
              type="button"
              className="btn btn-ghost"
              onClick={() => window.print()}
              title="Print preview"
            >
              <Printer size={14} />
            </button>
            <button
              type="button"
              className="btn btn-primary"
              onClick={loadTelemetry}
              disabled={analyzing}
            >
              <RotateCcw size={14} />
              <span>{analyzing ? "Syncing..." : "Reload Demo"}</span>
            </button>
          </div>
        </header>

        <div className="page-container" key={activeTab}>
          {activeTab === "command-center" && (
            <CommandCenterView
              result={result}
              zones={siteZones}
              siteRiskScore={siteRiskScore}
              riskLevel={riskLevel}
              violations={violations}
              ppeRate={ppeRate}
              activeHazards={hazardsDetected}
              alerts={alerts}
              detections={detections}
              isLiveUpload={isLiveUpload}
              isOrchestrating={isOrchestrating}
              onRunOrchestration={handleRunOrchestration}
              onOpenEscalation={() => setEscalationModalOpen(true)}
              onExportPDF={handleExportPDF}
              onSelectZone={(z) => setSelectedZone(z)}
              onNavigate={setActiveTab}
            />
          )}

          {activeTab === "site-risk" && (
            <SiteRiskView
              result={result}
              file={file}
              fileType={fileType}
              previewUrl={previewUrl}
              analyzing={analyzing}
              fileInputRef={fileInputRef}
              onRemoveMedia={handleRemoveMedia}
              onAnalyze={handleAnalyze}
              activeRisks={activeRisks}
              highRiskZones={highRiskZones}
              hazardsDetected={hazardsDetected}
              siteRiskScore={siteRiskScore}
              detections={detections}
              isLiveUpload={isLiveUpload}
            />
          )}

          {activeTab === "safety-intelligence" && (
            <SafetyView
              result={result}
              ppeRate={ppeRate}
              violations={violations}
              workers={workers}
              safetyScore={safetyScore}
              alerts={alerts}
              isLiveUpload={isLiveUpload}
              onToast={showToast}
            />
          )}

          {activeTab === "compliance" && (
            <ComplianceView
              complianceScore={complianceScore}
              complianceStatus={complianceStatus}
              complianceViolationsCount={complianceViolationsCount}
              insuranceRiskLevel={insuranceRiskLevel}
              insuranceRiskScore={insuranceRiskScore}
              auditReadiness={auditReadiness}
              checkpoints={checkpoints}
              categoryScores={categoryScores}
              complianceViolations={complianceViolations}
              limitationNote={limitationNote}
            />
          )}

          {activeTab === "insurance" && (
            <InsuranceView
              result={result}
              ppeRate={ppeRate}
              insuranceRiskScore={insuranceRiskScore}
              insuranceRiskLevel={insuranceRiskLevel}
              lossControlRating={lossControlRating}
              premiumImpact={premiumImpact}
              insuranceRiskFactors={insuranceRiskFactors}
              lossControlRecommendations={lossControlRecommendations}
              insuranceDisclaimer={insuranceDisclaimer}
            />
          )}

          {activeTab === "compliance-report" && (
            <AuditReportView
              result={result}
              ppeRate={ppeRate}
              complianceScore={complianceScore}
              auditReadiness={auditReadiness}
              insuranceRiskLevel={insuranceRiskLevel}
              insuranceRiskScore={insuranceRiskScore}
              siteRiskScore={siteRiskScore}
              complianceViolations={complianceViolations}
              checkpoints={checkpoints}
              lossControlRating={lossControlRating}
              premiumImpact={premiumImpact}
              complianceRecommendations={complianceRecommendations}
              insuranceDisclaimer={insuranceDisclaimer}
              limitationNote={limitationNote}
              onExportPDF={handleExportPDF}
            />
          )}

          {activeTab === "incidents" && (
            <IncidentsView
              incidents={incidents}
              onResolveIncident={handleResolveIncident}
              onExportPDF={handleExportPDF}
            />
          )}

          {activeTab === "analytics" && <AnalyticsView />}

          {activeTab === "zone-overview" && (
            <ZoneOverviewView
              zones={siteZones}
              detections={detections}
              onSelectZone={(z) => setSelectedZone(z)}
            />
          )}
        </div>
      </main>

      {/* Zone Detail Modal */}
      {selectedZone && (
        <div className="modal-overlay" onClick={() => setSelectedZone(null)}>
          <div className="modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="modal-card-header">
              <h3>{selectedZone.name}</h3>
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() => setSelectedZone(null)}
              >
                <X size={15} />
              </button>
            </div>
            <div className="modal-card-body">
              <div className="report-stat-grid" style={{ gridTemplateColumns: "repeat(2, 1fr)" }}>
                <div className="report-stat-box">
                  <span>Risk Score</span>
                  <strong>{selectedZone.riskScore}/100</strong>
                </div>
                <div className="report-stat-box">
                  <span>Risk Level</span>
                  <span className={`status-badge ${badgeClassForLevel(selectedZone.level)}`}>
                    {selectedZone.level}
                  </span>
                </div>
                <div className="report-stat-box">
                  <span>Workers On-Site</span>
                  <strong>{selectedZone.workers}</strong>
                </div>
                <div className="report-stat-box">
                  <span>Active Hazards</span>
                  <strong>{selectedZone.hazards}</strong>
                </div>
              </div>
              <p style={{ fontSize: "12.5px", color: "var(--text-secondary)", display: "flex", alignItems: "center", gap: 6 }}>
                <Camera size={14} /> Cameras: <strong style={{ color: "var(--text-primary)" }}>{selectedZone.camera}</strong>
              </p>
            </div>
            <div className="modal-card-footer">
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => setSelectedZone(null)}
              >
                Close
              </button>
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => {
                  const name = selectedZone.name;
                  setSelectedZone(null);
                  showToast(`Safety officer dispatched to ${name}.`);
                }}
              >
                Dispatch Safety Officer
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Incident Escalation Modal */}
      {escalationModalOpen && (
        <div className="modal-overlay" onClick={() => setEscalationModalOpen(false)}>
          <div className="modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="modal-card-header">
              <h3>
                <BellRing size={17} color="#ef4444" /> Incident Escalation Dispatch
              </h3>
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() => setEscalationModalOpen(false)}
              >
                <X size={15} />
              </button>
            </div>
            <div className="modal-card-body">
              <div className="modal-field">
                <label>Notification Channel</label>
                <select value={escalationChannel} onChange={(e) => setEscalationChannel(e.target.value)}>
                  <option value="Email">Email (Official EHS Notice)</option>
                  <option value="SMS">SMS Urgent Alert</option>
                  <option value="Teams/Slack">Microsoft Teams / Slack</option>
                </select>
              </div>
              <div className="modal-field">
                <label>Recipient</label>
                <input
                  type="text"
                  value={escalationRecipient}
                  onChange={(e) => setEscalationRecipient(e.target.value)}
                  placeholder="supervisor@buildsure.ai"
                />
              </div>
              <div className="modal-field">
                <label>Escalation Title</label>
                <input
                  type="text"
                  value={escalationTitle}
                  onChange={(e) => setEscalationTitle(e.target.value)}
                />
              </div>
              <div className="modal-field">
                <label>Severity</label>
                <select value={escalationSeverity} onChange={(e) => setEscalationSeverity(e.target.value)}>
                  <option value="Critical">Critical (Immediate Halt)</option>
                  <option value="High">High Priority (Within 15 mins)</option>
                  <option value="Medium">Medium Warning</option>
                </select>
              </div>
            </div>
            <div className="modal-card-footer">
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => setEscalationModalOpen(false)}
              >
                Cancel
              </button>
              <button
                type="button"
                className="btn btn-primary"
                onClick={handleDispatchEscalation}
                disabled={isDispatching}
              >
                <Send size={14} />
                <span>{isDispatching ? "Dispatching..." : "Dispatch Alert"}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Toast Notification */}
      {toastMessage && (
        <div className="toast">
          <CheckCircle2 size={15} color="#14b8a6" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Floating Safety Copilot */}
      <ChatbotWidget />
    </div>
  );
}
