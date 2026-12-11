import {
  AlertTriangle,
  Activity,
  Camera,
  ShieldAlert,
  UploadCloud,
  Trash2,
  Eye,
  Bot,
} from "lucide-react";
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
import {
  buildRiskDistribution,
  chartTooltipStyle,
  badgeClassForLevel,
} from "../data/mockBaselines";

export default function SiteRiskView({
  result,
  file,
  fileType,
  previewUrl,
  analyzing,
  fileInputRef,
  onRemoveMedia,
  onAnalyze,
  activeRisks,
  highRiskZones,
  hazardsDetected,
  siteRiskScore,
  detections,
  isLiveUpload,
}) {
  const distributionData = buildRiskDistribution(
    isLiveUpload ? result?.risk?.risk_by_type : null
  );
  const riskLevel = result?.risk?.risk_level || (siteRiskScore >= 50 ? "High" : "Medium");

  return (
    <>
      <section className="page-hero">
        <div>
          <h1 className="page-hero-title">Site Risk Dashboard</h1>
          <p className="page-hero-subtitle">
            Upload construction images or video feeds for YOLOv11 hazard detection and risk scoring.
          </p>
        </div>
        <div className="page-hero-meta">
          <span className={`status-badge ${isLiveUpload ? "badge-safe" : "badge-warn"}`}>
            {isLiveUpload ? `Analyzed: ${file?.name || result?.source_name || "Uploaded Media"}` : "Sample Baseline"}
          </span>
        </div>
      </section>

      <section className="kpi-grid">
        <div className="kpi-card">
          <div className="kpi-top">
            <span className="kpi-label">Active Risks</span>
            <div className="kpi-icon danger"><AlertTriangle size={16} /></div>
          </div>
          <div className="kpi-value-row">
            <span className="kpi-value"><AnimatedNumber value={activeRisks} /></span>
            <span className="kpi-unit">flagged</span>
          </div>
          <div className="kpi-foot text-danger">High &amp; medium exposure</div>
        </div>

        <div className="kpi-card">
          <div className="kpi-top">
            <span className="kpi-label">High-Risk Sectors</span>
            <div className="kpi-icon warn"><Activity size={16} /></div>
          </div>
          <div className="kpi-value-row">
            <span className="kpi-value"><AnimatedNumber value={highRiskZones} /></span>
            <span className="kpi-unit">zones</span>
          </div>
          <div className="kpi-foot text-warn">Priority monitoring</div>
        </div>

        <div className="kpi-card">
          <div className="kpi-top">
            <span className="kpi-label">Objects Detected</span>
            <div className="kpi-icon accent"><Camera size={16} /></div>
          </div>
          <div className="kpi-value-row">
            <span className="kpi-value"><AnimatedNumber value={hazardsDetected} /></span>
            <span className="kpi-unit">items</span>
          </div>
          <div className="kpi-foot text-muted">YOLOv11 inference</div>
        </div>

        <div className="kpi-card">
          <div className="kpi-top">
            <span className="kpi-label">Site Risk Score</span>
            <div className={`kpi-icon ${siteRiskScore >= 50 ? "danger" : "safe"}`}>
              <ShieldAlert size={16} />
            </div>
          </div>
          <div className="kpi-value-row">
            <span className="kpi-value"><AnimatedNumber value={siteRiskScore} /></span>
            <span className="kpi-unit">/ 100</span>
          </div>
          <div className={`kpi-foot ${siteRiskScore >= 50 ? "text-danger" : "text-safe"}`}>
            {riskLevel} risk level
          </div>
        </div>
      </section>

      <section className="surface-grid-asymmetric">
        {/* Vision Feed & Upload Controls */}
        <div className="panel">
          <div className="panel-header">
            <div>
              <h3 className="panel-title"><Camera size={16} /> Hazard Detection Feed</h3>
              <p className="panel-subtitle">Single-image multi-pass or adaptive video frame inspection</p>
            </div>
            <span className="status-badge badge-safe">YOLOv11 Ready</span>
          </div>

          <div className="vision-screen">
            <div className="vision-overlay-badge">
              {previewUrl ? (fileType === "video" ? "VIDEO FEED" : "IMAGE CAPTURE") : "CAM-02 • TOWER DECK"}
            </div>

            {previewUrl && (
              <button
                type="button"
                className="vision-remove-pill"
                onClick={onRemoveMedia}
                title="Remove current media"
              >
                <Trash2 size={12} />
                <span>Clear Media</span>
              </button>
            )}

            {previewUrl ? (
              fileType === "video" ? (
                <video className="media-preview-element" src={previewUrl} controls autoPlay loop muted />
              ) : (
                <img className="media-preview-element" src={previewUrl} alt="Uploaded site feed" />
              )
            ) : (
              <div className="vision-placeholder">
                <div className="vision-icon-wrap"><Eye size={22} /></div>
                <h4>Upload Site Image or Video</h4>
                <p>Select site footage to detect missing PPE, machinery proximity, and zone hazards.</p>
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={() => fileInputRef.current?.click()}
                >
                  <UploadCloud size={14} />
                  <span>Choose File</span>
                </button>
              </div>
            )}

            <div className="vision-footer-bar">
              <span>Model: <b>YOLOv11</b></span>
              <span>Detections: <b>{hazardsDetected}</b></span>
              <span>Risk: <b>{siteRiskScore}/100</b></span>
            </div>
          </div>

          {file && (
            <div className="upload-actions-bar">
              <div className="upload-file-meta">
                <span className="file-type-badge">{fileType === "video" ? "VIDEO" : "IMAGE"}</span>
                <span className="file-name-label" title={file.name}>
                  {file.name} ({(file.size / (1024 * 1024)).toFixed(1)} MB)
                </span>
              </div>
              <div className="upload-btn-group">
                <button
                  type="button"
                  className="btn btn-danger btn-sm"
                  onClick={onRemoveMedia}
                  disabled={analyzing}
                >
                  <Trash2 size={13} />
                  <span>Remove</span>
                </button>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={analyzing}
                >
                  <UploadCloud size={13} />
                  <span>Change</span>
                </button>
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  onClick={onAnalyze}
                  disabled={analyzing}
                >
                  <span>{analyzing ? "Analyzing..." : "Run Hazard Detection"}</span>
                </button>
              </div>
            </div>
          )}

          {result?.analysis_metadata && (
            <div className="video-meta-strip">
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <span style={{ fontSize: "12.5px", fontWeight: 600 }}>Video Tracking Pipeline</span>
                <span className="status-badge badge-safe">
                  {result.analysis_metadata.deduplication_ratio}% Noise Reduced
                </span>
              </div>
              <div className="video-meta-grid">
                <div className="video-meta-cell">
                  <span>Frames Processed</span>
                  <strong>{result.analysis_metadata.frames_processed}</strong>
                </div>
                <div className="video-meta-cell">
                  <span>Blur Skipped</span>
                  <strong>{result.analysis_metadata.frames_skipped_blur}</strong>
                </div>
                <div className="video-meta-cell">
                  <span>Unique Events</span>
                  <strong>{result.analysis_metadata.consolidated_detections_count}</strong>
                </div>
              </div>
            </div>
          )}

          <div className="agent-callout">
            <div className="agent-callout-title">
              <Bot size={14} /> Site Risk Agent
            </div>
            <p>
              {detections.some((d) => d.class?.includes("NO-"))
                ? "Unprotected personnel detected in active zones. Enforce immediate PPE verification."
                : "No critical PPE omissions detected in the currently inspected frame."}
            </p>
          </div>
        </div>

        {/* Chart + Recent Detections */}
        <div className="panel">
          <div className="panel-header">
            <div>
              <h3 className="panel-title">Risk Distribution</h3>
              <p className="panel-subtitle">
                {isLiveUpload ? "Calculated from current detection output" : "Sample baseline hazard breakdown"}
              </p>
            </div>
          </div>

          <div style={{ height: 220 }}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={distributionData} layout="vertical" margin={{ left: 8, right: 16 }}>
                <XAxis type="number" stroke="#66758c" tick={{ fontSize: 11, fill: "#9aa8bc" }} />
                <YAxis
                  dataKey="type"
                  type="category"
                  stroke="#66758c"
                  tick={{ fontSize: 11.5, fill: "#f3f6fa" }}
                  width={118}
                />
                <Tooltip contentStyle={chartTooltipStyle} />
                <Bar dataKey="count" radius={[0, 6, 6, 0]} barSize={18}>
                  {distributionData.map((entry, idx) => (
                    <Cell key={idx} fill={entry.color} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>

          <div style={{ marginTop: 18 }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10 }}>
              <h4 style={{ fontSize: "13.5px", fontWeight: 600 }}>Detected Objects</h4>
              <span className="font-mono" style={{ fontSize: "11.5px", color: "var(--text-muted)" }}>
                {detections.length} items
              </span>
            </div>

            <div className="alerts-list" style={{ maxHeight: 240 }}>
              {detections.map((d, idx) => {
                const isViolation = d.class?.includes("NO-");
                return (
                  <div key={idx} className="list-row-card">
                    <div className="list-row-left">
                      <div className={`kpi-icon ${isViolation ? "danger" : "warn"}`}>
                        <AlertTriangle size={14} />
                      </div>
                      <div className="list-row-info">
                        <h5>{(d.class || "Unknown").replace("NO-", "Missing ")}</h5>
                        <p>
                          {d.zone || "Zone A"}
                          {d.time_seconds !== undefined && ` • ${d.time_seconds}s`}
                          {d.frames_detected && ` • ${d.frames_detected} frames`}
                        </p>
                      </div>
                    </div>
                    <span className={`status-badge ${badgeClassForLevel(isViolation ? "High" : "Medium")}`}>
                      {Math.round((d.confidence || 0) * 100)}%
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
