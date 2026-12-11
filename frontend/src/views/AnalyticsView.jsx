import { TrendingUp, TrendingDown, Activity, CheckCircle2 } from "lucide-react";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from "recharts";
import AnimatedNumber from "../components/AnimatedNumber";
import { sampleWeeklyRisk, chartTooltipStyle } from "../data/mockBaselines";

export default function AnalyticsView() {
  const avgRisk = Math.round(
    sampleWeeklyRisk.reduce((acc, d) => acc + d.risk, 0) / sampleWeeklyRisk.length
  );
  const avgPpe = Math.round(
    sampleWeeklyRisk.reduce((acc, d) => acc + d.ppe, 0) / sampleWeeklyRisk.length
  );
  const totalIncidents = sampleWeeklyRisk.reduce((acc, d) => acc + d.incidents, 0);

  return (
    <>
      <section className="page-hero">
        <div>
          <h1 className="page-hero-title">Analytics &amp; Trends</h1>
          <p className="page-hero-subtitle">
            Weekly risk score progression, PPE adherence, and daily incident frequency.
          </p>
        </div>
        <div className="page-hero-meta">
          <span className="status-badge badge-warn">7-Day Historical Sample</span>
        </div>
      </section>

      <section className="kpi-grid">
        <div className="kpi-card">
          <div className="kpi-top">
            <span className="kpi-label">Avg Risk Score (7d)</span>
            <div className="kpi-icon warn"><TrendingUp size={16} /></div>
          </div>
          <div className="kpi-value-row">
            <span className="kpi-value"><AnimatedNumber value={avgRisk} /></span>
            <span className="kpi-unit">/ 100</span>
          </div>
          <div className="kpi-foot text-warn">+6 vs prior week</div>
        </div>

        <div className="kpi-card">
          <div className="kpi-top">
            <span className="kpi-label">Avg PPE Compliance</span>
            <div className="kpi-icon safe"><TrendingDown size={16} /></div>
          </div>
          <div className="kpi-value-row">
            <span className="kpi-value"><AnimatedNumber value={avgPpe} suffix="%" /></span>
          </div>
          <div className="kpi-foot text-safe">+3% vs prior week</div>
        </div>

        <div className="kpi-card">
          <div className="kpi-top">
            <span className="kpi-label">Total Incidents (7d)</span>
            <div className="kpi-icon danger"><Activity size={16} /></div>
          </div>
          <div className="kpi-value-row">
            <span className="kpi-value"><AnimatedNumber value={totalIncidents} /></span>
          </div>
          <div className="kpi-foot text-safe">-2 vs prior week</div>
        </div>

        <div className="kpi-card">
          <div className="kpi-top">
            <span className="kpi-label">Best Safety Day</span>
            <div className="kpi-icon safe"><CheckCircle2 size={16} /></div>
          </div>
          <div className="kpi-value-row">
            <span className="kpi-value">Wed</span>
          </div>
          <div className="kpi-foot text-safe">Risk score: 44/100</div>
        </div>
      </section>

      <section className="surface-grid-two">
        <div className="panel">
          <div className="panel-header">
            <div>
              <h3 className="panel-title">Risk Score vs. PPE Compliance</h3>
              <p className="panel-subtitle">7-day daily comparison</p>
            </div>
          </div>

          <div style={{ height: 280 }}>
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={sampleWeeklyRisk} margin={{ top: 8, right: 12, left: -12, bottom: 0 }}>
                <defs>
                  <linearGradient id="areaRiskGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#ef4444" stopOpacity={0.28} />
                    <stop offset="95%" stopColor="#ef4444" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="areaPpeGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#14b8a6" stopOpacity={0.28} />
                    <stop offset="95%" stopColor="#14b8a6" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" />
                <XAxis dataKey="day" stroke="#66758c" tick={{ fontSize: 11.5, fill: "#9aa8bc" }} />
                <YAxis domain={[0, 100]} stroke="#66758c" tick={{ fontSize: 11.5, fill: "#9aa8bc" }} />
                <Tooltip contentStyle={chartTooltipStyle} />
                <Legend wrapperStyle={{ fontSize: "12px", paddingTop: "8px" }} />
                <Area
                  type="monotone"
                  dataKey="risk"
                  name="Risk Score"
                  stroke="#ef4444"
                  strokeWidth={2.2}
                  fill="url(#areaRiskGrad)"
                />
                <Area
                  type="monotone"
                  dataKey="ppe"
                  name="PPE Compliance %"
                  stroke="#14b8a6"
                  strokeWidth={2.2}
                  fill="url(#areaPpeGrad)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="panel">
          <div className="panel-header">
            <div>
              <h3 className="panel-title">Daily Incident Frequency</h3>
              <p className="panel-subtitle">Logged safety events per day</p>
            </div>
          </div>

          <div style={{ height: 280 }}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={sampleWeeklyRisk} margin={{ top: 8, right: 12, left: -12, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" />
                <XAxis dataKey="day" stroke="#66758c" tick={{ fontSize: 11.5, fill: "#9aa8bc" }} />
                <YAxis allowDecimals={false} stroke="#66758c" tick={{ fontSize: 11.5, fill: "#9aa8bc" }} />
                <Tooltip contentStyle={chartTooltipStyle} />
                <Legend wrapperStyle={{ fontSize: "12px", paddingTop: "8px" }} />
                <Bar
                  dataKey="incidents"
                  name="Incidents"
                  fill="#6366f1"
                  radius={[5, 5, 0, 0]}
                  barSize={26}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </section>
    </>
  );
}
