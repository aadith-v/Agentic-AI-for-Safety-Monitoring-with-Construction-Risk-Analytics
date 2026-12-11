import { Scale, AlertTriangle, ShieldCheck, FileCheck, CheckCircle2, Bot } from "lucide-react";
import AnimatedNumber from "../components/AnimatedNumber";
import ExpandableSection from "../components/ExpandableSection";
import { badgeClassForLevel } from "../data/mockBaselines";

export default function ComplianceView({
  complianceScore,
  complianceStatus,
  complianceViolationsCount,
  insuranceRiskLevel,
  insuranceRiskScore,
  auditReadiness,
  checkpoints,
  categoryScores,
  complianceViolations,
  limitationNote,
}) {
  const checkpointBadge = (status = "") => {
    const s = status.toLowerCase();
    if (s.includes("non-compliant")) return "badge-danger";
    if (s.includes("warning")) return "badge-warn";
    return "badge-safe";
  };

  const categories = [
    { label: "OSHA Standards", pct: categoryScores["OSHA Standards"] ?? 98 },
    { label: "Building Safety Codes", pct: categoryScores["Building Codes"] ?? 95 },
    { label: "Environmental Regulations", pct: categoryScores["Environmental Regulations"] ?? 94 },
    { label: "Site Safety Rules", pct: categoryScores["Site Safety Rules"] ?? 91 },
  ];

  return (
    <>
      <section className="page-hero">
        <div>
          <h1 className="page-hero-title">Compliance Intelligence</h1>
          <p className="page-hero-subtitle">
            Automated OSHA 29 CFR 1926 rule validation across visual site detections.
          </p>
        </div>
        <div className="page-hero-meta">
          <span className={`status-badge ${complianceStatus === "Compliant" ? "badge-safe" : "badge-warn"}`}>
            {complianceStatus}
          </span>
        </div>
      </section>

      <section className="kpi-grid">
        <div className="kpi-card">
          <div className="kpi-top">
            <span className="kpi-label">Compliance Score</span>
            <div className={`kpi-icon ${complianceScore >= 85 ? "safe" : "warn"}`}><Scale size={16} /></div>
          </div>
          <div className="kpi-value-row">
            <span className="kpi-value"><AnimatedNumber value={complianceScore} suffix="%" /></span>
          </div>
          <div className={`kpi-foot ${complianceStatus === "Compliant" ? "text-safe" : "text-warn"}`}>
            {complianceStatus}
          </div>
        </div>

        <div className="kpi-card">
          <div className="kpi-top">
            <span className="kpi-label">Open Violations</span>
            <div className={`kpi-icon ${complianceViolationsCount > 0 ? "danger" : "safe"}`}><AlertTriangle size={16} /></div>
          </div>
          <div className="kpi-value-row">
            <span className="kpi-value"><AnimatedNumber value={complianceViolationsCount} /></span>
            <span className="kpi-unit">rules</span>
          </div>
          <div className="kpi-foot text-danger">OSHA rules triggered</div>
        </div>

        <div className="kpi-card">
          <div className="kpi-top">
            <span className="kpi-label">Insurance Exposure</span>
            <div className="kpi-icon warn"><ShieldCheck size={16} /></div>
          </div>
          <div className="kpi-value-row">
            <span className="kpi-value" style={{ fontSize: "26px" }}>{insuranceRiskLevel}</span>
            <span className="kpi-unit">{insuranceRiskScore}/100</span>
          </div>
          <div className="kpi-foot text-muted">Loss-control estimate</div>
        </div>

        <div className="kpi-card">
          <div className="kpi-top">
            <span className="kpi-label">Audit Readiness</span>
            <div className="kpi-icon safe"><FileCheck size={16} /></div>
          </div>
          <div className="kpi-value-row">
            <span className="kpi-value"><AnimatedNumber value={auditReadiness} suffix="%" /></span>
          </div>
          <div className="kpi-foot text-safe">Inspection documentation ready</div>
        </div>
      </section>

      <section className="surface-grid-two">
        {/* Regulatory Checkpoints */}
        <div className="panel">
          <div className="panel-header">
            <div>
              <h3 className="panel-title">OSHA 29 CFR 1926 Checkpoints</h3>
              <p className="panel-subtitle">Rule validation across PPE, machinery, and demarcation</p>
            </div>
            <span className="status-badge badge-accent">Rule Validated</span>
          </div>

          <div className="alerts-list" style={{ maxHeight: 420 }}>
            {checkpoints.map((cp, idx) => (
              <div key={idx} className="list-row-card">
                <div className="list-row-info">
                  <h5>{cp.checkpoint}</h5>
                  <p>{cp.detail}</p>
                </div>
                <span className={`status-badge ${checkpointBadge(cp.status)}`}>{cp.status}</span>
              </div>
            ))}
          </div>

          <div className="agent-callout">
            <div className="agent-callout-title">
              <Bot size={14} /> Compliance Agent
            </div>
            <p>
              {complianceViolationsCount > 0
                ? `${complianceViolationsCount} regulatory violation(s) flagged with corrective directives ready.`
                : "All monitored visual safety standards are currently satisfied."}
            </p>
          </div>
        </div>

        {/* Category Breakdown & Violations Register */}
        <div className="panel">
          <div className="panel-header">
            <div>
              <h3 className="panel-title">Governance Score Breakdown</h3>
              <p className="panel-subtitle">Adherence across regulatory domains</p>
            </div>
          </div>

          <div className="ppe-list" style={{ marginBottom: 22 }}>
            {categories.map(({ label, pct }) => (
              <div key={label}>
                <div className="ppe-header">
                  <span className="ppe-title">{label}</span>
                  <span className="ppe-pct">{pct}%</span>
                </div>
                <div className="progress-track">
                  <div
                    className={`progress-fill ${pct >= 85 ? "fill-safe" : pct >= 65 ? "fill-warn" : "fill-danger"}`}
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </div>
            ))}
          </div>

          <h4 style={{ fontSize: "13.5px", fontWeight: 600, marginBottom: 10 }}>
            Active Violations Register
          </h4>

          {complianceViolations.length === 0 ? (
            <div
              style={{
                padding: "18px",
                textAlign: "center",
                borderRadius: "10px",
                background: "var(--status-safe-soft)",
                border: "1px solid var(--status-safe-border)",
                color: "#5eead4",
              }}
            >
              <CheckCircle2 size={20} style={{ display: "block", margin: "0 auto 6px" }} />
              No regulatory violations currently detected.
            </div>
          ) : (
            <div className="alerts-list" style={{ maxHeight: 260 }}>
              {complianceViolations.map((v, idx) => (
                <div
                  key={idx}
                  className="list-row-card"
                  style={{ flexDirection: "column", alignItems: "flex-start", gap: 6 }}
                >
                  <div style={{ display: "flex", justifyContent: "space-between", width: "100%", alignItems: "center" }}>
                    <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
                      <span className="rule-pill">{v.rule_id}</span>
                      <span style={{ fontSize: "11.5px", color: "var(--text-secondary)" }}>{v.standard}</span>
                    </div>
                    <span className={`status-badge ${badgeClassForLevel(v.severity)}`}>{v.severity}</span>
                  </div>
                  <h5 style={{ fontSize: "13.5px", fontWeight: 600 }}>{v.title}</h5>
                  <p style={{ fontSize: "12px", color: "var(--text-secondary)" }}>{v.recommendation}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      <ExpandableSection
        title="Model & Rule Evaluation Scope"
        subtitle="Coverage boundaries of computer-vision OSHA validation"
        badge="Notice"
      >
        <p style={{ fontSize: "13px", color: "var(--text-secondary)" }}>{limitationNote}</p>
      </ExpandableSection>
    </>
  );
}
