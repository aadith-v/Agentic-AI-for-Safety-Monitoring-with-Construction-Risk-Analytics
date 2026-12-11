import {
  ShieldAlert,
  AlertTriangle,
  HardHat,
  Activity,
  Zap,
  BellRing,
  Download,
  Building2,
  Calendar,
  ArrowRight,
  Bot,
} from "lucide-react";
import AnimatedNumber from "../components/AnimatedNumber";
import ConstructionSite3D from "../components/ConstructionSite3D";
import ExpandableSection from "../components/ExpandableSection";
import { badgeClassForLevel, severityTone } from "../data/mockBaselines";

export default function CommandCenterView({
  result,
  zones,
  siteRiskScore,
  riskLevel,
  violations,
  ppeRate,
  activeHazards,
  alerts,
  detections,
  isLiveUpload,
  isOrchestrating,
  onRunOrchestration,
  onOpenEscalation,
  onExportPDF,
  onSelectZone,
  onNavigate,
}) {
  const riskTone = siteRiskScore >= 50 ? "danger" : siteRiskScore >= 25 ? "warn" : "safe";
  const ppeTone = ppeRate >= 90 ? "safe" : ppeRate >= 75 ? "warn" : "danger";
  const violTone = violations > 0 ? (violations >= 3 ? "danger" : "warn") : "safe";
  const hazardTone = activeHazards >= 5 ? "warn" : "accent";

  const agentTraces = result?.orchestration?.agent_traces || [];
  const predictedIncidents = result?.risk_intelligence?.predicted_incidents || [];
  const recurringPatterns = result?.risk_intelligence?.recurring_patterns || [];
  const operationalRecs = result?.risk_intelligence?.operational_recommendations || [];

  const recentEvents = (alerts && alerts.length > 0 ? alerts : []).slice(0, 6);

  return (
    <>
      {/* Top Section: Strong Heading, Short Subtitle, Status & Project Indicator */}
      <section className="page-hero">
        <div>
          <h1 className="page-hero-title">Construction Safety Overview</h1>
          <p className="page-hero-subtitle">
            Real-time site risk, PPE compliance, and multi-agent hazard monitoring across active sectors.
          </p>
        </div>

        <div className="page-hero-meta">
          <span className="meta-chip">
            <Building2 size={14} />
            <strong>{result?.project_name || "Hudson Yards Phase 2"}</strong>
          </span>
          <span className="meta-chip">
            <Calendar size={14} />
            <span>{new Date().toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" })}</span>
          </span>
          <span className={`status-badge ${isLiveUpload ? "badge-safe" : "badge-warn"}`}>
            {isLiveUpload ? "Live Media Analysis" : "Sample Telemetry"}
          </span>
        </div>
      </section>

      {/* Key Metrics (4 Essential KPIs) */}
      <section className="kpi-grid">
        <div className="kpi-card">
          <div className="kpi-top">
            <span className="kpi-label">Overall Risk Score</span>
            <div className={`kpi-icon ${riskTone}`}>
              <ShieldAlert size={16} />
            </div>
          </div>
          <div className="kpi-value-row">
            <span className="kpi-value">
              <AnimatedNumber value={siteRiskScore} />
            </span>
            <span className="kpi-unit">/ 100</span>
          </div>
          <div className={`kpi-foot text-${riskTone}`}>
            <span>{riskLevel} site exposure</span>
          </div>
        </div>

        <div className="kpi-card">
          <div className="kpi-top">
            <span className="kpi-label">Safety Violations</span>
            <div className={`kpi-icon ${violTone}`}>
              <AlertTriangle size={16} />
            </div>
          </div>
          <div className="kpi-value-row">
            <span className="kpi-value">
              <AnimatedNumber value={violations} />
            </span>
            <span className="kpi-unit">open</span>
          </div>
          <div className={`kpi-foot text-${violTone}`}>
            <span>{violations > 0 ? "Immediate PPE review" : "Zero violations active"}</span>
          </div>
        </div>

        <div className="kpi-card">
          <div className="kpi-top">
            <span className="kpi-label">PPE Compliance</span>
            <div className={`kpi-icon ${ppeTone}`}>
              <HardHat size={16} />
            </div>
          </div>
          <div className="kpi-value-row">
            <span className="kpi-value">
              <AnimatedNumber value={ppeRate} suffix="%" />
            </span>
          </div>
          <div className={`kpi-foot text-${ppeTone}`}>
            <span>{ppeRate >= 90 ? "Above 90% target" : "Below 90% target"}</span>
          </div>
        </div>

        <div className="kpi-card">
          <div className="kpi-top">
            <span className="kpi-label">Active Hazards</span>
            <div className={`kpi-icon ${hazardTone}`}>
              <Activity size={16} />
            </div>
          </div>
          <div className="kpi-value-row">
            <span className="kpi-value">
              <AnimatedNumber value={activeHazards} />
            </span>
            <span className="kpi-unit">detected</span>
          </div>
          <div className="kpi-foot text-muted">
            <span>YOLOv11 + Zone telemetry</span>
          </div>
        </div>
      </section>

      {/* Main Visual + Recent Activity Timeline */}
      <section className="surface-grid-main">
        <ConstructionSite3D
          zones={zones}
          detections={detections}
          onSelectZone={(z) => onSelectZone(z)}
        />

        <div className="panel">
          <div className="panel-header">
            <div>
              <h3 className="panel-title">Recent Safety Activity</h3>
              <p className="panel-subtitle">
                {isLiveUpload ? "Detected events from uploaded feed" : "Baseline events from monitored sectors"}
              </p>
            </div>
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => onNavigate("safety-intelligence")}
            >
              <span>View All</span>
              <ArrowRight size={13} />
            </button>
          </div>

          <div className="timeline-list">
            {recentEvents.length === 0 ? (
              <div style={{ padding: "24px 12px", textAlign: "center", color: "var(--text-secondary)" }}>
                No safety alerts flagged in the current analysis.
              </div>
            ) : (
              recentEvents.map((item, idx) => {
                const tone = severityTone(item.severity);
                return (
                  <div key={idx} className="timeline-item">
                    <div className="timeline-left">
                      <span className={`timeline-dot ${tone}`} />
                      <div className="timeline-content">
                        <h5>{item.type}</h5>
                        <p>
                          {item.zone || "Active Sector"}
                          {item.confidence ? ` • ${Math.round(item.confidence * 100)}% conf` : ""}
                        </p>
                      </div>
                    </div>
                    <span className={`status-badge ${badgeClassForLevel(item.severity)}`}>
                      {item.severity || "Alert"}
                    </span>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </section>

      {/* Quick Operations Bar */}
      <section className="command-action-bar">
        <div className="command-action-info">
          <span className="status-badge badge-safe">
            {result?.orchestration?.status || "All Agents Synchronized"}
          </span>
          <span style={{ fontSize: "12.5px", color: "var(--text-secondary)" }}>
            Pipeline ID:{" "}
            <strong className="font-mono" style={{ color: "var(--text-primary)" }}>
              {result?.orchestration?.orchestration_id || "ORCH-LIVE"}
            </strong>
            {result?.orchestration?.total_latency_ms !== undefined && (
              <> ({result.orchestration.total_latency_ms} ms)</>
            )}
          </span>
        </div>

        <div className="command-action-btns">
          <button
            type="button"
            className="btn btn-primary"
            onClick={onRunOrchestration}
            disabled={isOrchestrating}
          >
            <Zap size={14} />
            <span>{isOrchestrating ? "Syncing Agents..." : "Run Multi-Agent Pipeline"}</span>
          </button>
          <button type="button" className="btn btn-secondary" onClick={onOpenEscalation}>
            <BellRing size={14} />
            <span>Escalate Incident</span>
          </button>
          <button type="button" className="btn btn-secondary" onClick={onExportPDF}>
            <Download size={14} />
            <span>Export PDF</span>
          </button>
        </div>
      </section>

      {/* Progressive Disclosure: Deeper Multi-Agent & Predictive Details */}
      <section className="expandable-stack">
        <ExpandableSection
          title="Multi-Agent Pipeline & Fleet Health"
          subtitle="Execution status and latency across all 6 specialized BuildSure engines"
          badge={`${agentTraces.length || 6} Agents Active`}
        >
          <div className="agent-grid" style={{ marginBottom: 16 }}>
            {agentTraces.map((trace, idx) => (
              <div key={idx} className="agent-card">
                <div className="agent-card-header">
                  <span className="agent-card-name">{trace.agent}</span>
                  <span className="status-badge badge-safe">{trace.status}</span>
                </div>
                <div className="agent-metric-row">
                  <span>Efficiency</span>
                  <span className="agent-metric-val">{trace.efficiency}</span>
                </div>
                <div className="progress-track">
                  <div
                    className="progress-fill fill-safe"
                    style={{ width: trace.efficiency || "95%" }}
                  />
                </div>
                <p style={{ fontSize: "11.5px", color: "var(--text-secondary)", marginTop: 8 }}>
                  {trace.output_summary}
                </p>
              </div>
            ))}
          </div>

          {agentTraces.length > 0 && (
            <div className="data-table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Agent</th>
                    <th>Status</th>
                    <th>Latency</th>
                    <th>Efficiency</th>
                    <th>Summary</th>
                  </tr>
                </thead>
                <tbody>
                  {agentTraces.map((trace, i) => (
                    <tr key={i}>
                      <td style={{ fontWeight: 600 }}>
                        <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
                          <Bot size={14} color="#818cf8" /> {trace.agent}
                        </span>
                      </td>
                      <td>
                        <span className="status-badge badge-safe">{trace.status}</span>
                      </td>
                      <td className="font-mono">{trace.latency_ms} ms</td>
                      <td className="font-mono text-safe">{trace.efficiency}</td>
                      <td style={{ color: "var(--text-secondary)" }}>{trace.output_summary}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </ExpandableSection>

        <ExpandableSection
          title="Predictive Incident Forecast & Action Directives"
          subtitle="Probability modeling and recurring shift patterns synthesized by Risk Intelligence Engine"
          badge={`${predictedIncidents.length} Forecasts`}
        >
          <div className="forecast-grid" style={{ marginBottom: 16 }}>
            {predictedIncidents.map((item, idx) => (
              <div key={idx} className={`forecast-card ${item.severity === "High" ? "is-high" : ""}`}>
                <div className="forecast-top">
                  <h4>{item.incident_type}</h4>
                  <span className={`status-badge ${badgeClassForLevel(item.severity)}`}>
                    {item.probability}% • {item.impact_window}
                  </span>
                </div>
                <p className="forecast-factors">{item.contributing_factors}</p>
                <div className="forecast-mitigation">
                  <strong>Action:</strong> {item.mitigation}
                </div>
              </div>
            ))}
          </div>

          {(recurringPatterns.length > 0 || operationalRecs.length > 0) && (
            <div className="surface-grid-two" style={{ marginBottom: 0 }}>
              <div>
                <h4 style={{ fontSize: "13px", fontWeight: 600, marginBottom: 10 }}>
                  Recurring Site Patterns
                </h4>
                <div className="recommendation-list">
                  {recurringPatterns.map((pat, i) => (
                    <div key={i} className="list-row-card">
                      <div className="list-row-info">
                        <h5>{pat.title}</h5>
                        <p>
                          {pat.frequency} • {pat.risk_trend}
                        </p>
                      </div>
                      <span className="status-badge badge-accent">{pat.status}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div>
                <h4 style={{ fontSize: "13px", fontWeight: 600, marginBottom: 10 }}>
                  Priority Action Directives
                </h4>
                <div className="recommendation-list">
                  {operationalRecs.map((rec, i) => (
                    <div key={i} className="recommendation-row">
                      <div>
                        <span style={{ fontSize: "11.5px", fontWeight: 600, color: "#a5b4fc" }}>
                          {rec.priority} — {rec.area}
                        </span>
                        <p style={{ marginTop: 2 }}>{rec.action}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </ExpandableSection>
      </section>
    </>
  );
}
