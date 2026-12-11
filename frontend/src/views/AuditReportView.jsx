import { Download, Printer, CheckCircle2, Info } from "lucide-react";
import { badgeClassForLevel } from "../data/mockBaselines";

export default function AuditReportView({
  result,
  ppeRate,
  complianceScore,
  auditReadiness,
  insuranceRiskLevel,
  insuranceRiskScore,
  siteRiskScore,
  complianceViolations,
  checkpoints,
  lossControlRating,
  premiumImpact,
  complianceRecommendations,
  insuranceDisclaimer,
  limitationNote,
  onExportPDF,
}) {
  const checkpointBadge = (status = "") => {
    const s = status.toLowerCase();
    if (s.includes("non-compliant")) return "badge-danger";
    if (s.includes("warning")) return "badge-warn";
    return "badge-safe";
  };

  return (
    <>
      <section className="page-hero">
        <div>
          <h1 className="page-hero-title">Compliance &amp; Audit Report</h1>
          <p className="page-hero-subtitle">
            Structured regulatory documentation ready for PDF export or formal inspection review.
          </p>
        </div>
        <div className="page-hero-meta">
          <button type="button" className="btn btn-primary" onClick={onExportPDF}>
            <Download size={14} />
            <span>Download PDF</span>
          </button>
          <button type="button" className="btn btn-secondary" onClick={() => window.print()}>
            <Printer size={14} />
            <span>Print Preview</span>
          </button>
        </div>
      </section>

      <div className="report-document">
        <div className="report-header-section">
          <div className="report-title-area">
            <h2>BuildSure AI — Regulatory Compliance &amp; Risk Audit</h2>
            <p>
              Project: {result?.project_name || "Hudson Yards Phase 2 — Commercial High-Rise"}
            </p>
          </div>
          <div className="report-meta-box">
            <strong>REP-AUDIT-2026-M4</strong>
            <span>Generated: {new Date().toLocaleDateString()} {new Date().toLocaleTimeString()}</span>
          </div>
        </div>

        <div className="report-section">
          <h3>Executive Summary</h3>
          <div className="report-stat-grid">
            <div className="report-stat-box">
              <span>Compliance Score</span>
              <strong style={{ color: complianceScore >= 80 ? "var(--status-safe)" : "var(--status-warn)" }}>
                {complianceScore}%
              </strong>
            </div>
            <div className="report-stat-box">
              <span>Audit Readiness</span>
              <strong style={{ color: "var(--status-safe)" }}>{auditReadiness}%</strong>
            </div>
            <div className="report-stat-box">
              <span>Insurance Estimate</span>
              <strong style={{ color: insuranceRiskScore > 50 ? "var(--status-danger)" : "var(--status-warn)" }}>
                {insuranceRiskLevel}
              </strong>
            </div>
            <div className="report-stat-box">
              <span>Site Risk Score</span>
              <strong style={{ color: siteRiskScore >= 50 ? "var(--status-danger)" : "var(--status-safe)" }}>
                {siteRiskScore}/100
              </strong>
            </div>
          </div>
        </div>

        <div className="report-section">
          <h3>1. OSHA 29 CFR 1926 Violations</h3>
          {complianceViolations.length === 0 ? (
            <p style={{ fontSize: "13px", color: "var(--status-safe)" }}>
              No regulatory violations logged for the current inspection window.
            </p>
          ) : (
            <div className="data-table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Rule ID</th>
                    <th>Standard</th>
                    <th>Violation</th>
                    <th>Severity</th>
                    <th>Corrective Directive</th>
                  </tr>
                </thead>
                <tbody>
                  {complianceViolations.map((v, idx) => (
                    <tr key={idx}>
                      <td><span className="rule-pill">{v.rule_id}</span></td>
                      <td style={{ fontWeight: 600 }}>{v.standard}</td>
                      <td>{v.title}</td>
                      <td>
                        <span className={`status-badge ${badgeClassForLevel(v.severity)}`}>
                          {v.severity}
                        </span>
                      </td>
                      <td style={{ color: "var(--text-secondary)" }}>{v.recommendation}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="report-section">
          <h3>2. Checkpoint Verification</h3>
          <div className="alerts-list" style={{ maxHeight: "none" }}>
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
        </div>

        <div className="report-section">
          <h3>3. Insurance Underwriting Profile (Estimated)</h3>
          <div className="list-row-card" style={{ flexDirection: "column", alignItems: "stretch", gap: 8 }}>
            <div style={{ display: "flex", justifyContent: "space-between", flexWrap: "wrap", gap: 8 }}>
              <span style={{ fontSize: "13px", color: "var(--text-secondary)" }}>
                Loss Control Rating: <strong style={{ color: "var(--text-primary)" }}>{lossControlRating}</strong>
              </span>
              <span style={{ fontSize: "13px", color: "var(--text-secondary)" }}>
                Premium Impact: <strong style={{ color: "#a5b4fc" }}>{premiumImpact}</strong>
              </span>
            </div>
            <div style={{ fontSize: "12.5px", color: "var(--text-secondary)" }}>
              Workers&apos; Comp: <strong style={{ color: "var(--text-primary)" }}>{result?.insurance?.underwriting_profile?.workers_comp_exposure ?? "Elevated"}</strong>
              {" • "}
              CGL: <strong style={{ color: "var(--text-primary)" }}>{result?.insurance?.underwriting_profile?.cgl_exposure ?? "Moderate"}</strong>
              {" • "}
              Supervision Index: <strong style={{ color: "var(--text-primary)" }}>{result?.insurance?.underwriting_profile?.site_supervision_index ?? `${ppeRate}%`}</strong>
            </div>
          </div>
        </div>

        <div className="report-section">
          <h3>4. Corrective Action Plan</h3>
          <div className="recommendation-list">
            {complianceRecommendations.map((rec, idx) => (
              <div key={idx} className="recommendation-row">
                <CheckCircle2 size={15} color="#14b8a6" style={{ flexShrink: 0, marginTop: 2 }} />
                <span>{rec}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="notice-banner">
          <Info size={16} color="#f59e0b" style={{ flexShrink: 0, marginTop: 2 }} />
          <span>
            <strong>Scope Notice:</strong> {insuranceDisclaimer} {limitationNote}
          </span>
        </div>
      </div>
    </>
  );
}
