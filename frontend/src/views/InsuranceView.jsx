import { ShieldCheck, Users, Activity, CheckCircle2, Info, Bot } from "lucide-react";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  Cell,
} from "recharts";
import AnimatedNumber from "../components/AnimatedNumber";
import ExpandableSection from "../components/ExpandableSection";
import { badgeClassForLevel, chartTooltipStyle } from "../data/mockBaselines";

export default function InsuranceView({
  result,
  ppeRate,
  insuranceRiskScore,
  insuranceRiskLevel,
  lossControlRating,
  premiumImpact,
  insuranceRiskFactors,
  lossControlRecommendations,
  insuranceDisclaimer,
}) {
  const factorChartData = insuranceRiskFactors.map((f) => ({
    name: f.line.replace("Commercial General Liability (CGL)", "CGL").replace("Workers' Compensation", "Workers' Comp"),
    score: f.severity === "High" ? 82 : f.severity === "Medium" ? 54 : 28,
    color: f.severity === "High" ? "#ef4444" : f.severity === "Medium" ? "#f59e0b" : "#14b8a6",
  }));

  return (
    <>
      <section className="page-hero">
        <div>
          <h1 className="page-hero-title">Insurance Risk</h1>
          <p className="page-hero-subtitle">
            AI-assisted loss-control estimates and underwriting risk drivers based on site telemetry.
          </p>
        </div>
        <div className="page-hero-meta">
          <span className="status-badge badge-warn">AI-Assisted Estimate</span>
        </div>
      </section>

      <div className="rating-banner">
        <div>
          <h4>{lossControlRating}</h4>
          <p>
            Estimated Underwriting Impact: <strong style={{ color: "var(--text-primary)" }}>{premiumImpact}</strong>
          </p>
        </div>
        <span className={`status-badge ${badgeClassForLevel(insuranceRiskLevel)}`}>
          {insuranceRiskLevel} Risk Exposure
        </span>
      </div>

      <section className="kpi-grid">
        <div className="kpi-card">
          <div className="kpi-top">
            <span className="kpi-label">Insurance Risk Score</span>
            <div className={`kpi-icon ${insuranceRiskScore > 50 ? "danger" : "warn"}`}><ShieldCheck size={16} /></div>
          </div>
          <div className="kpi-value-row">
            <span className="kpi-value"><AnimatedNumber value={insuranceRiskScore} /></span>
            <span className="kpi-unit">/ 100</span>
          </div>
          <div className={`kpi-foot ${insuranceRiskScore > 50 ? "text-danger" : "text-safe"}`}>
            {insuranceRiskLevel} estimated exposure
          </div>
        </div>

        <div className="kpi-card">
          <div className="kpi-top">
            <span className="kpi-label">Workers&apos; Comp Exposure</span>
            <div className="kpi-icon danger"><Users size={16} /></div>
          </div>
          <div className="kpi-value-row">
            <span className="kpi-value" style={{ fontSize: "26px" }}>
              {result?.insurance?.underwriting_profile?.workers_comp_exposure ?? "Elevated"}
            </span>
          </div>
          <div className="kpi-foot text-warn">PPE violation dependent</div>
        </div>

        <div className="kpi-card">
          <div className="kpi-top">
            <span className="kpi-label">CGL Exposure</span>
            <div className="kpi-icon warn"><Activity size={16} /></div>
          </div>
          <div className="kpi-value-row">
            <span className="kpi-value" style={{ fontSize: "26px" }}>
              {result?.insurance?.underwriting_profile?.cgl_exposure ?? "Moderate"}
            </span>
          </div>
          <div className="kpi-foot text-muted">Equipment proximity factor</div>
        </div>

        <div className="kpi-card">
          <div className="kpi-top">
            <span className="kpi-label">Supervision Index</span>
            <div className="kpi-icon safe"><CheckCircle2 size={16} /></div>
          </div>
          <div className="kpi-value-row">
            <span className="kpi-value" style={{ fontSize: "26px" }}>
              {result?.insurance?.underwriting_profile?.site_supervision_index ?? `${ppeRate}%`}
            </span>
          </div>
          <div className="kpi-foot text-safe">Control baseline</div>
        </div>
      </section>

      <section className="surface-grid-two">
        <div className="panel">
          <div className="panel-header">
            <div>
              <h3 className="panel-title">Estimated Exposure by Coverage Line</h3>
              <p className="panel-subtitle">Relative severity modeled by Insurance Agent</p>
            </div>
          </div>

          <div style={{ height: 190, marginBottom: 16 }}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={factorChartData} layout="vertical" margin={{ left: 8, right: 16 }}>
                <XAxis type="number" domain={[0, 100]} stroke="#66758c" tick={{ fontSize: 11, fill: "#9aa8bc" }} />
                <YAxis
                  dataKey="name"
                  type="category"
                  stroke="#66758c"
                  tick={{ fontSize: 11.5, fill: "#f3f6fa" }}
                  width={125}
                />
                <Tooltip contentStyle={chartTooltipStyle} />
                <Bar dataKey="score" name="Exposure Index" radius={[0, 6, 6, 0]} barSize={18}>
                  {factorChartData.map((entry, idx) => (
                    <Cell key={idx} fill={entry.color} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>

          <div className="factors-grid">
            {insuranceRiskFactors.map((f, idx) => (
              <div key={idx} className="factor-card">
                <div className="factor-header">
                  <span className="factor-line">{f.line}</span>
                  <span className={`status-badge ${badgeClassForLevel(f.severity)}`}>{f.severity}</span>
                </div>
                <h4 className="factor-driver">{f.driver}</h4>
                <p className="factor-impact">{f.impact}</p>
              </div>
            ))}
          </div>
        </div>

        <div className="panel">
          <div className="panel-header">
            <div>
              <h3 className="panel-title">Loss-Control Recommendations</h3>
              <p className="panel-subtitle">Targeted mitigations to qualify for underwriting credits</p>
            </div>
          </div>

          <div className="recommendation-list" style={{ marginBottom: 18 }}>
            {lossControlRecommendations.map((rec, idx) => (
              <div key={idx} className="recommendation-row">
                <CheckCircle2 size={15} color="#14b8a6" style={{ flexShrink: 0, marginTop: 2 }} />
                <span>{rec}</span>
              </div>
            ))}
          </div>

          <div className="agent-callout" style={{ marginTop: 0 }}>
            <div className="agent-callout-title">
              <Bot size={14} /> Insurance Agent Summary
            </div>
            <p>
              Rated <strong>{lossControlRating}</strong>. Resolving open hardhat and vest alerts reduces primary Workers&apos; Compensation loss drivers.
            </p>
          </div>
        </div>
      </section>

      <ExpandableSection
        title="Estimation & Underwriting Disclaimer"
        subtitle="Important scope note regarding AI-generated insurance analytics"
        badge="Advisory"
      >
        <div className="notice-banner" style={{ marginTop: 0 }}>
          <Info size={16} color="#f59e0b" style={{ flexShrink: 0, marginTop: 2 }} />
          <span>{insuranceDisclaimer}</span>
        </div>
      </ExpandableSection>
    </>
  );
}
