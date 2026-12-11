import { MapPin, AlertTriangle, Users, Activity, Camera } from "lucide-react";
import AnimatedNumber from "../components/AnimatedNumber";
import ConstructionSite3D from "../components/ConstructionSite3D";
import { badgeClassForLevel, barColorForLevel } from "../data/mockBaselines";

export default function ZoneOverviewView({ zones, detections, onSelectZone }) {
  const highRiskCount = zones.filter((z) => z.level === "High").length;
  const totalWorkers = zones.reduce((acc, z) => acc + z.workers, 0);
  const totalHazards = zones.reduce((acc, z) => acc + z.hazards, 0);

  return (
    <>
      <section className="page-hero">
        <div>
          <h1 className="page-hero-title">Zone Overview</h1>
          <p className="page-hero-subtitle">
            Interactive site map and per-sector risk levels, crew counts, and camera feeds.
          </p>
        </div>
        <div className="page-hero-meta">
          <span className="status-badge badge-neutral">{zones.length} Active Sectors</span>
        </div>
      </section>

      <section className="kpi-grid">
        <div className="kpi-card">
          <div className="kpi-top">
            <span className="kpi-label">Total Zones</span>
            <div className="kpi-icon accent"><MapPin size={16} /></div>
          </div>
          <div className="kpi-value-row">
            <span className="kpi-value"><AnimatedNumber value={zones.length} /></span>
          </div>
          <div className="kpi-foot text-muted">Monitored sectors</div>
        </div>

        <div className="kpi-card">
          <div className="kpi-top">
            <span className="kpi-label">High-Risk Zones</span>
            <div className="kpi-icon danger"><AlertTriangle size={16} /></div>
          </div>
          <div className="kpi-value-row">
            <span className="kpi-value"><AnimatedNumber value={highRiskCount} /></span>
          </div>
          <div className="kpi-foot text-danger">Zone A &amp; Zone E</div>
        </div>

        <div className="kpi-card">
          <div className="kpi-top">
            <span className="kpi-label">Workers On-Site</span>
            <div className="kpi-icon safe"><Users size={16} /></div>
          </div>
          <div className="kpi-value-row">
            <span className="kpi-value"><AnimatedNumber value={totalWorkers} /></span>
          </div>
          <div className="kpi-foot text-safe">Across all zones</div>
        </div>

        <div className="kpi-card">
          <div className="kpi-top">
            <span className="kpi-label">Active Hazards</span>
            <div className="kpi-icon warn"><Activity size={16} /></div>
          </div>
          <div className="kpi-value-row">
            <span className="kpi-value"><AnimatedNumber value={totalHazards} /></span>
          </div>
          <div className="kpi-foot text-warn">Flagged across sectors</div>
        </div>
      </section>

      {/* Interactive 3D Site Map */}
      <div style={{ marginBottom: 20 }}>
        <ConstructionSite3D
          zones={zones}
          detections={detections}
          onSelectZone={onSelectZone}
          compact
        />
      </div>

      {/* Zone Cards Grid */}
      <section className="zones-grid">
        {zones.map((z) => (
          <div
            key={z.id}
            className="zone-card"
            onClick={() => onSelectZone(z)}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") onSelectZone(z);
            }}
          >
            <div className="zone-card-top">
              <div
                className={`zone-id-badge ${badgeClassForLevel(z.level)}`}
              >
                {z.id}
              </div>
              <span className={`status-badge ${badgeClassForLevel(z.level)}`}>
                {z.level} • {z.riskScore}/100
              </span>
            </div>

            <h4 className="zone-name">{z.name}</h4>

            <div className="zone-stats-row">
              <span><Users size={13} /> {z.workers} workers</span>
              <span><AlertTriangle size={13} /> {z.hazards} hazards</span>
            </div>

            <div className="progress-track">
              <div
                className="progress-fill"
                style={{
                  width: `${z.riskScore}%`,
                  background: barColorForLevel(z.level),
                }}
              />
            </div>

            <p className="zone-camera-label">
              <Camera size={12} /> {z.camera}
            </p>
          </div>
        ))}
      </section>
    </>
  );
}
