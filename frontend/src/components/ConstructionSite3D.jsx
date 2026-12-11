import { useEffect, useRef, useState } from "react";
import { Camera, AlertTriangle, Users, ArrowUpRight } from "lucide-react";

/**
 * Lightweight 2.5D Isometric Construction Site Twin
 * - Crisp SVG architectural geometry + subtle CSS motion (crane jib, excavator, scan)
 * - Ultra-lightweight canvas ambient dust particles (respects prefers-reduced-motion)
 * - Interactive zone pads synced with zone risk levels & live detection badges
 */
export default function ConstructionSite3D({
  zones = [],
  detections = [],
  onSelectZone,
  compact = false,
}) {
  const canvasRef = useRef(null);
  const [hoveredZoneId, setHoveredZoneId] = useState(null);
  const [selectedId, setSelectedId] = useState("A");

  const activeZoneId = hoveredZoneId || selectedId;
  const activeZone = zones.find((z) => z.id === activeZoneId) || zones[0];

  // Count live detections matching each zone letter if present
  const getLiveZoneCount = (zoneId) => {
    if (!detections?.length) return 0;
    return detections.filter((d) => {
      const z = (d.zone || "").toUpperCase();
      return z.includes(`ZONE ${zoneId}`);
    }).length;
  };

  const getLevelTokens = (level) => {
    if (level === "High" || level === "Critical") {
      return {
        stroke: "#ef4444",
        fill: "rgba(239, 68, 68, 0.16)",
        fillActive: "rgba(239, 68, 68, 0.28)",
        dot: "#ef4444",
        badgeClass: "badge-danger",
      };
    }
    if (level === "Medium") {
      return {
        stroke: "#f59e0b",
        fill: "rgba(245, 158, 11, 0.14)",
        fillActive: "rgba(245, 158, 11, 0.26)",
        dot: "#f59e0b",
        badgeClass: "badge-warn",
      };
    }
    return {
      stroke: "#14b8a6",
      fill: "rgba(20, 184, 166, 0.12)",
      fillActive: "rgba(20, 184, 166, 0.24)",
      dot: "#14b8a6",
      badgeClass: "badge-safe",
    };
  };

  // Ambient floating dust motes on lightweight canvas
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const prefersReduced =
      typeof window !== "undefined" &&
      window.matchMedia &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (prefersReduced) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let animationFrameId;
    const resize = () => {
      const rect = canvas.parentElement?.getBoundingClientRect();
      if (!rect) return;
      canvas.width = rect.width;
      canvas.height = rect.height;
    };
    resize();
    window.addEventListener("resize", resize);

    const particles = Array.from({ length: 24 }, () => ({
      x: Math.random() * (canvas.width || 800),
      y: Math.random() * (canvas.height || 360),
      r: 0.9 + Math.random() * 1.4,
      vx: 0.12 + Math.random() * 0.22,
      vy: -0.08 - Math.random() * 0.16,
      alpha: 0.14 + Math.random() * 0.28,
    }));

    const render = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      for (const p of particles) {
        p.x += p.vx;
        p.y += p.vy;
        if (p.x > canvas.width + 8) p.x = -8;
        if (p.y < -8) p.y = canvas.height + 8;

        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(226, 232, 240, ${p.alpha})`;
        ctx.fill();
      }
      animationFrameId = requestAnimationFrame(render);
    };

    animationFrameId = requestAnimationFrame(render);
    return () => {
      cancelAnimationFrame(animationFrameId);
      window.removeEventListener("resize", resize);
    };
  }, []);

  // Coordinate mapping for 6 isometric zone pads
  const zoneGeometry = {
    A: {
      points: "225,112 365,64 495,118 355,168",
      labelPos: { x: 358, y: 118 },
      pinPos: { x: 358, y: 95 },
    },
    E: {
      points: "498,122 615,172 485,224 368,173",
      labelPos: { x: 492, y: 173 },
      pinPos: { x: 492, y: 152 },
    },
    C: {
      points: "345,176 476,229 338,284 208,229",
      labelPos: { x: 342, y: 231 },
      pinPos: { x: 342, y: 210 },
    },
    B: {
      points: "92,162 218,116 340,169 202,223",
      labelPos: { x: 214, y: 169 },
      pinPos: { x: 214, y: 152 },
    },
    D: {
      points: "488,233 616,181 710,223 582,277",
      labelPos: { x: 598, y: 230 },
      pinPos: { x: 598, y: 212 },
    },
    F: {
      points: "204,238 334,292 222,336 96,282",
      labelPos: { x: 214, y: 288 },
      pinPos: { x: 214, y: 270 },
    },
  };

  return (
    <div className={`site-3d-shell ${compact ? "is-compact" : ""}`}>
      {/* Ambient lighting & floating particles */}
      <div className="site-3d-ambient" aria-hidden="true" />
      <canvas ref={canvasRef} className="site-3d-particles" aria-hidden="true" />

      {/* Top Overlay Header */}
      <div className="site-3d-topbar">
        <div className="site-3d-title-wrap">
          <span className="site-3d-eyebrow">INTERACTIVE SITE TWIN</span>
          <span className="site-3d-sub">Select a sector to inspect hazards and camera coverage</span>
        </div>
        <div className="site-3d-legend">
          <span className="legend-dot safe">Low</span>
          <span className="legend-dot warn">Medium</span>
          <span className="legend-dot danger">High</span>
        </div>
      </div>

      {/* Isometric Construction Site SVG */}
      <div className="site-3d-stage">
        <svg
          viewBox="0 0 800 370"
          className="site-3d-svg"
          role="img"
          aria-label="Interactive isometric construction site risk overview"
        >
          <defs>
            <linearGradient id="slabGrad" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#16202e" />
              <stop offset="100%" stopColor="#0c121b" />
            </linearGradient>
            <linearGradient id="towerWallLeft" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#2a364a" />
              <stop offset="100%" stopColor="#182130" />
            </linearGradient>
            <linearGradient id="towerWallRight" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#1e2838" />
              <stop offset="100%" stopColor="#111824" />
            </linearGradient>
            <linearGradient id="craneBeam" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#f59e0b" />
              <stop offset="100%" stopColor="#d97706" />
            </linearGradient>
            <radialGradient id="beaconGlow" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#ef4444" stopOpacity="0.45" />
              <stop offset="100%" stopColor="#ef4444" stopOpacity="0" />
            </radialGradient>
          </defs>

          {/* Outer Blueprint Base Platform (3D Extruded Slab) */}
          <polygon
            points="65,168 370,48 738,205 432,348"
            fill="url(#slabGrad)"
            stroke="rgba(255,255,255,0.09)"
            strokeWidth="1.2"
          />
          {/* Slab Thickness Edge */}
          <polygon
            points="65,168 432,348 432,360 65,180"
            fill="#0a0f17"
            stroke="rgba(255,255,255,0.06)"
            strokeWidth="1"
          />
          <polygon
            points="432,348 738,205 738,217 432,360"
            fill="#070b11"
            stroke="rgba(255,255,255,0.06)"
            strokeWidth="1"
          />

          {/* Subtle Isometric Grid Lines */}
          <g stroke="rgba(148, 163, 184, 0.07)" strokeWidth="0.8">
            <line x1="142" y1="138" x2="508" y2="312" />
            <line x1="220" y1="108" x2="586" y2="278" />
            <line x1="296" y1="78" x2="662" y2="242" />
            <line x1="158" y1="214" x2="462" y2="88" />
            <line x1="248" y1="258" x2="554" y2="128" />
            <line x1="340" y1="302" x2="646" y2="167" />
          </g>

          {/* Interactive Zone Pads */}
          {zones.map((z) => {
            const geom = zoneGeometry[z.id];
            if (!geom) return null;
            const tok = getLevelTokens(z.level);
            const isSelected = activeZoneId === z.id;
            const liveHits = getLiveZoneCount(z.id);

            return (
              <g
                key={z.id}
                className={`iso-zone-pad ${isSelected ? "is-selected" : ""}`}
                onMouseEnter={() => setHoveredZoneId(z.id)}
                onMouseLeave={() => setHoveredZoneId(null)}
                onClick={() => {
                  setSelectedId(z.id);
                  if (onSelectZone) onSelectZone(z);
                }}
                style={{ cursor: "pointer" }}
              >
                <polygon
                  points={geom.points}
                  fill={isSelected ? tok.fillActive : tok.fill}
                  stroke={tok.stroke}
                  strokeWidth={isSelected ? 2 : 1.1}
                  strokeDasharray={isSelected ? "none" : "4 3"}
                  style={{ transition: "fill 0.2s ease, stroke-width 0.2s ease" }}
                />

                {/* Pulsing radar ring for High-risk or live detection zones */}
                {(z.level === "High" || liveHits > 0) && (
                  <circle
                    cx={geom.labelPos.x}
                    cy={geom.labelPos.y}
                    r="16"
                    fill="none"
                    stroke={tok.stroke}
                    strokeWidth="1.2"
                    className="iso-pulse-ring"
                  />
                )}
              </g>
            );
          })}

          {/* ── 3D Architectural Elements ─────────────────────────────────── */}

          {/* ZONE A: High-Rise Steel Frame Structure */}
          <g className="iso-structure" pointerEvents="none">
            {/* Level 1-3 Core */}
            <polygon points="315,118 365,98 415,119 365,139" fill="#1e293b" stroke="#475569" strokeWidth="1" />
            <polygon points="315,118 365,139 365,92 315,71" fill="url(#towerWallLeft)" stroke="#475569" strokeWidth="1" />
            <polygon points="365,139 415,119 415,72 365,92" fill="url(#towerWallRight)" stroke="#475569" strokeWidth="1" />
            {/* Steel Floor Slabs */}
            <polygon points="315,71 365,51 415,72 365,92" fill="#293548" stroke="#64748b" strokeWidth="1" />
            <polygon points="315,94 365,114 415,94" fill="none" stroke="rgba(148,163,184,0.35)" strokeWidth="0.9" />
            {/* Exposed Steel Columns on Top Deck */}
            <line x1="322" y1="68" x2="322" y2="48" stroke="#94a3b8" strokeWidth="1.6" />
            <line x1="365" y1="86" x2="365" y2="66" stroke="#94a3b8" strokeWidth="1.6" />
            <line x1="408" y1="69" x2="408" y2="49" stroke="#94a3b8" strokeWidth="1.6" />
            <line x1="365" y1="53" x2="365" y2="33" stroke="#94a3b8" strokeWidth="1.6" />
            <polyline points="322,48 365,66 408,49" fill="none" stroke="#64748b" strokeWidth="1.1" />
          </g>

          {/* ZONE E: Scaffolding Rig */}
          <g pointerEvents="none" opacity="0.92">
            <line x1="472" y1="168" x2="472" y2="124" stroke="#94a3b8" strokeWidth="1.5" />
            <line x1="504" y1="181" x2="504" y2="137" stroke="#94a3b8" strokeWidth="1.5" />
            <line x1="536" y1="167" x2="536" y2="123" stroke="#94a3b8" strokeWidth="1.5" />
            <polyline points="472,146 504,159 536,145" fill="none" stroke="#f59e0b" strokeWidth="1.4" />
            <polyline points="472,126 504,139 536,125" fill="none" stroke="#f59e0b" strokeWidth="1.4" />
          </g>

          {/* ZONE C: Excavation Pit + Animated Excavator */}
          <g pointerEvents="none">
            {/* Recessed Pit Walls */}
            <polygon points="282,226 346,200 408,226 344,253" fill="#090d14" stroke="#f59e0b" strokeWidth="1" strokeDasharray="3 2" />
            <polygon points="282,226 346,200 346,214 282,240" fill="#171e2b" />
            <polygon points="346,200 408,226 408,240 346,214" fill="#111722" />
            {/* Animated Excavator */}
            <g className="iso-excavator" transform="translate(338, 224)">
              {/* Tracks */}
              <rect x="-14" y="2" width="28" height="7" rx="3" fill="#334155" stroke="#64748b" strokeWidth="0.8" />
              {/* Cab */}
              <rect x="-9" y="-10" width="17" height="12" rx="2" fill="#f59e0b" />
              <rect x="-5" y="-8" width="7" height="6" rx="1" fill="#0f172a" />
              {/* Articulated Boom */}
              <g className="iso-excavator-arm">
                <polyline points="6,-5 22,-18 31,-4" fill="none" stroke="#fbbf24" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
                <path d="M29,-4 L35,1 L28,3 Z" fill="#94a3b8" />
              </g>
            </g>
          </g>

          {/* ZONE B: Haul Road + Animated Service Vehicle & Cones */}
          <g pointerEvents="none">
            <line x1="138" y1="176" x2="275" y2="124" stroke="rgba(148,163,184,0.28)" strokeWidth="1.2" strokeDasharray="6 4" />
            {/* Safety Cones */}
            <polygon points="182,190 186,180 190,190" fill="#f97316" />
            <polygon points="244,166 248,156 252,166" fill="#f97316" />
            {/* Animated Haul Vehicle */}
            <g className="iso-vehicle">
              <polygon points="0,0 16,-7 26,-2 10,5" fill="#38bdf8" stroke="#0284c7" strokeWidth="0.8" />
              <polygon points="0,0 10,5 10,11 0,6" fill="#0369a1" />
              <polygon points="10,5 26,-2 26,4 10,11" fill="#075985" />
            </g>
          </g>

          {/* ZONE F: Concrete Batching Silo */}
          <g pointerEvents="none">
            <ellipse cx="204" cy="278" rx="14" ry="7" fill="#1e293b" stroke="#475569" strokeWidth="1" />
            <rect x="190" y="250" width="28" height="28" fill="#263348" stroke="#475569" strokeWidth="0.9" />
            <ellipse cx="204" cy="250" rx="14" ry="7" fill="#334155" stroke="#64748b" strokeWidth="1" />
          </g>

          {/* Animated Tower Crane */}
          <g className="iso-crane-base" transform="translate(274, 114)" pointerEvents="none">
            {/* Mast */}
            <line x1="0" y1="0" x2="0" y2="-86" stroke="#f59e0b" strokeWidth="3.2" />
            <line x1="-4" y1="-15" x2="4" y2="-15" stroke="#fbbf24" strokeWidth="1" />
            <line x1="-4" y1="-35" x2="4" y2="-35" stroke="#fbbf24" strokeWidth="1" />
            <line x1="-4" y1="-55" x2="4" y2="-55" stroke="#fbbf24" strokeWidth="1" />
            <line x1="-4" y1="-75" x2="4" y2="-75" stroke="#fbbf24" strokeWidth="1" />

            {/* Slewing Jib Assembly */}
            <g className="iso-crane-jib" transform="translate(0, -86)">
              {/* Counter-jib + counterweight */}
              <line x1="-46" y1="8" x2="112" y2="-18" stroke="url(#craneBeam)" strokeWidth="3" strokeLinecap="round" />
              <rect x="-44" y="4" width="14" height="10" rx="1.5" fill="#475569" />
              {/* Mast apex & stay cables */}
              <polygon points="-4,0 0,-16 4,0" fill="#fbbf24" />
              <line x1="0" y1="-15" x2="-42" y2="7" stroke="rgba(251, 191, 36, 0.55)" strokeWidth="1" />
              <line x1="0" y1="-15" x2="96" y2="-15" stroke="rgba(251, 191, 36, 0.55)" strokeWidth="1" />
              {/* Trolley & Hook Cable */}
              <g className="iso-crane-trolley">
                <rect x="54" y="-12" width="10" height="5" rx="1" fill="#e2e8f0" />
                <line x1="59" y1="-7" x2="59" y2="28" stroke="#cbd5e1" strokeWidth="1" strokeDasharray="2 1" />
                <rect x="55" y="28" width="8" height="6" rx="1" fill="#f59e0b" />
              </g>
              {/* Aviation Warning Beacon */}
              <circle cx="0" cy="-17" r="7" fill="url(#beaconGlow)" className="iso-beacon" />
              <circle cx="0" cy="-17" r="2.2" fill="#ef4444" />
            </g>
          </g>

          {/* Zone Pins / Labels */}
          {zones.map((z) => {
            const geom = zoneGeometry[z.id];
            if (!geom) return null;
            const tok = getLevelTokens(z.level);
            const isSelected = activeZoneId === z.id;
            return (
              <g
                key={`pin-${z.id}`}
                pointerEvents="none"
                transform={`translate(${geom.pinPos.x}, ${geom.pinPos.y})`}
              >
                <rect
                  x="-16"
                  y="-12"
                  width="32"
                  height="20"
                  rx="6"
                  fill={isSelected ? tok.stroke : "#0f1622"}
                  stroke={tok.stroke}
                  strokeWidth="1.2"
                />
                <text
                  x="0"
                  y="2"
                  textAnchor="middle"
                  fontSize="10.5"
                  fontWeight="700"
                  fontFamily="Space Grotesk, sans-serif"
                  fill={isSelected ? "#080b10" : "#f3f6fa"}
                >
                  Z-{z.id}
                </text>
              </g>
            );
          })}
        </svg>
      </div>

      {/* Floating Zone Inspection HUD */}
      {activeZone && (
        <div className="site-3d-hud">
          <div className="hud-main">
            <div className="hud-zone-header">
              <span className={`hud-status-pill ${getLevelTokens(activeZone.level).badgeClass}`}>
                {activeZone.level} Risk • {activeZone.riskScore}/100
              </span>
              <h4>{activeZone.name}</h4>
            </div>
            <div className="hud-metrics">
              <span>
                <Users size={13} /> {activeZone.workers} workers
              </span>
              <span>
                <AlertTriangle size={13} /> {activeZone.hazards} hazards
              </span>
              <span>
                <Camera size={13} /> {activeZone.camera}
              </span>
            </div>
          </div>

          {onSelectZone && (
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => onSelectZone(activeZone)}
            >
              <span>Inspect Zone</span>
              <ArrowUpRight size={14} />
            </button>
          )}
        </div>
      )}
    </div>
  );
}
