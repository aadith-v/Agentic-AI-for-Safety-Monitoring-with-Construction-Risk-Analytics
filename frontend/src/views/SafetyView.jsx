import { useState } from "react";
import {
  CheckCircle2,
  AlertTriangle,
  Users,
  HardHat,
  ShieldAlert,
  Check,
  Bot,
} from "lucide-react";
import AnimatedNumber from "../components/AnimatedNumber";
import { badgeClassForLevel, severityTone } from "../data/mockBaselines";

export default function SafetyView({
  result,
  ppeRate,
  violations,
  workers,
  safetyScore,
  alerts,
  isLiveUpload,
  onToast,
}) {
  const [resolvedState, setResolvedState] = useState({ token: result, indices: [] });
  const resolvedIndexes = resolvedState.token === result ? resolvedState.indices : [];

  const details = result?.safety?.details;
  const hardhatTotal = (details?.hardhats ?? 0) + (details?.no_hardhats ?? 0);
  const vestTotal = (details?.safety_vests ?? 0) + (details?.no_vests ?? 0);

  const ppeBreakdown = [
    {
      label: "Hard Hats",
      pct: hardhatTotal > 0 ? Math.round((details.hardhats / hardhatTotal) * 100) : 97,
      source: hardhatTotal > 0 ? "Detected" : "Sample baseline",
      Icon: HardHat,
    },
    {
      label: "Safety Vests",
      pct: vestTotal > 0 ? Math.round((details.safety_vests / vestTotal) * 100) : 94,
      source: vestTotal > 0 ? "Detected" : "Sample baseline",
      Icon: ShieldAlert,
    },
    {
      label: "Safety Boots",
      pct: 91,
      source: "Sample baseline",
      Icon: CheckCircle2,
    },
    {
      label: "Protective Gloves",
      pct: 85,
      source: "Sample baseline",
      Icon: AlertTriangle,
    },
  ];

  const handleResolveOne = (idx, label) => {
    if (!resolvedIndexes.includes(idx)) {
      setResolvedState({ token: result, indices: [...resolvedIndexes, idx] });
    }
    onToast(`Resolved: ${label}`);
  };

  const handleAcknowledgeAll = () => {
    setResolvedState({ token: result, indices: alerts.map((_, idx) => idx) });
    onToast("All active safety alerts acknowledged.");
  };

  const openAlertsCount = alerts.filter((_, idx) => !resolvedIndexes.includes(idx)).length;

  return (
    <>
      <section className="page-hero">
        <div>
          <h1 className="page-hero-title">Safety Intelligence</h1>
          <p className="page-hero-subtitle">
            Worker PPE adherence, active violation alerts, and safety agent recommendations.
          </p>
        </div>
        <div className="page-hero-meta">
          <span className={`status-badge ${isLiveUpload ? "badge-safe" : "badge-warn"}`}>
            {isLiveUpload ? "Live Vision Metrics" : "Sample Telemetry"}
          </span>
        </div>
      </section>

      <section className="kpi-grid">
        <div className="kpi-card">
          <div className="kpi-top">
            <span className="kpi-label">PPE Compliance</span>
            <div className={`kpi-icon ${ppeRate >= 90 ? "safe" : "warn"}`}><CheckCircle2 size={16} /></div>
          </div>
          <div className="kpi-value-row">
            <span className="kpi-value"><AnimatedNumber value={ppeRate} suffix="%" /></span>
          </div>
          <div className={`kpi-foot ${ppeRate >= 90 ? "text-safe" : "text-warn"}`}>
            {ppeRate >= 90 ? "Above 90% target" : "Below 90% target"}
          </div>
        </div>

        <div className="kpi-card">
          <div className="kpi-top">
            <span className="kpi-label">Active Violations</span>
            <div className={`kpi-icon ${openAlertsCount > 0 ? "danger" : "safe"}`}><AlertTriangle size={16} /></div>
          </div>
          <div className="kpi-value-row">
            <span className="kpi-value"><AnimatedNumber value={violations} /></span>
            <span className="kpi-unit">logged</span>
          </div>
          <div className="kpi-foot text-danger">{openAlertsCount} awaiting sign-off</div>
        </div>

        <div className="kpi-card">
          <div className="kpi-top">
            <span className="kpi-label">Workers Monitored</span>
            <div className="kpi-icon accent"><Users size={16} /></div>
          </div>
          <div className="kpi-value-row">
            <span className="kpi-value"><AnimatedNumber value={workers} /></span>
          </div>
          <div className="kpi-foot text-muted">Active headcount in view</div>
        </div>

        <div className="kpi-card">
          <div className="kpi-top">
            <span className="kpi-label">Safety Score</span>
            <div className={`kpi-icon ${safetyScore >= 80 ? "safe" : "warn"}`}><HardHat size={16} /></div>
          </div>
          <div className="kpi-value-row">
            <span className="kpi-value"><AnimatedNumber value={safetyScore} /></span>
            <span className="kpi-unit">/ 100</span>
          </div>
          <div className={`kpi-foot ${safetyScore >= 80 ? "text-safe" : "text-warn"}`}>
            {safetyScore >= 80 ? "Optimal standard" : "Attention required"}
          </div>
        </div>
      </section>

      <section className="surface-grid-two">
        <div className="panel">
          <div className="panel-header">
            <div>
              <h3 className="panel-title">PPE Compliance by Equipment</h3>
              <p className="panel-subtitle">Adherence rates across monitored gear categories</p>
            </div>
            <span className="status-badge badge-accent">Safety Agent</span>
          </div>

          <div className="ppe-list">
            {ppeBreakdown.map(({ label, pct, source, Icon }) => {
              const fillClass = pct >= 90 ? "fill-safe" : pct >= 70 ? "fill-warn" : "fill-danger";
              return (
                <div key={label}>
                  <div className="ppe-header">
                    <span className="ppe-title">
                      <Icon size={15} color="#9aa8bc" />
                      {label}
                      <span style={{ fontSize: "11px", color: "var(--text-muted)", fontWeight: 400 }}>
                        ({source})
                      </span>
                    </span>
                    <span className="ppe-pct">{pct}%</span>
                  </div>
                  <div className="progress-track">
                    <div className={`progress-fill ${fillClass}`} style={{ width: `${pct}%` }} />
                  </div>
                </div>
              );
            })}
          </div>

          <div className="agent-callout" style={{ marginTop: 22 }}>
            <div className="agent-callout-title">
              <Bot size={14} /> Safety Agent Insight
            </div>
            <p>
              {ppeRate < 90
                ? "PPE compliance is below 90%. Prioritize hardhat and vest verification at sector entry points."
                : "PPE adherence meets site targets. Continue spot checks in active concrete and haul zones."}
            </p>
          </div>
        </div>

        <div className="panel">
          <div className="panel-header">
            <div>
              <h3 className="panel-title">Active Safety Alerts</h3>
              <p className="panel-subtitle">Worker protection violations flagged for review</p>
            </div>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={handleAcknowledgeAll}
              disabled={openAlertsCount === 0}
            >
              Acknowledge All
            </button>
          </div>

          <div className="alerts-list">
            {alerts.length === 0 ? (
              <div style={{ padding: "24px 12px", textAlign: "center", color: "var(--status-safe)" }}>
                No active safety alerts detected.
              </div>
            ) : (
              alerts.map((al, idx) => {
                const isResolved = resolvedIndexes.includes(idx);
                const tone = severityTone(al.severity);
                return (
                  <div key={idx} className="list-row-card" style={{ opacity: isResolved ? 0.6 : 1 }}>
                    <div className="list-row-left">
                      <div className={`kpi-icon ${isResolved ? "safe" : tone}`}>
                        {isResolved ? <CheckCircle2 size={15} /> : <AlertTriangle size={15} />}
                      </div>
                      <div className="list-row-info">
                        <h5>{al.type}</h5>
                        <p>
                          {al.zone || "Active Sector"}
                          {al.confidence ? ` • ${Math.round(al.confidence * 100)}% confidence` : ""}
                        </p>
                      </div>
                    </div>

                    <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                      <span className={`status-badge ${isResolved ? "badge-safe" : badgeClassForLevel(al.severity)}`}>
                        {isResolved ? "Resolved" : al.severity}
                      </span>
                      {!isResolved && (
                        <button
                          type="button"
                          className="btn btn-ghost btn-sm"
                          onClick={() => handleResolveOne(idx, al.type)}
                        >
                          <Check size={13} />
                          <span>Resolve</span>
                        </button>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </section>
    </>
  );
}
