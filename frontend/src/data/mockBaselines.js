// Baseline sample datasets & formatting helpers for BuildSure AI.
// Live image/video detections and backend agent telemetry always override these baselines where applicable.

export const sampleRiskDistribution = [
  { type: "Fall Hazards", count: 38, color: "#ef4444" },
  { type: "Equipment Risks", count: 28, color: "#f59e0b" },
  { type: "Electrical", count: 22, color: "#6366f1" },
  { type: "Environmental", count: 12, color: "#14b8a6" },
];

export const sampleWeeklyRisk = [
  { day: "Mon", risk: 52, ppe: 94, incidents: 1 },
  { day: "Tue", risk: 58, ppe: 91, incidents: 2 },
  { day: "Wed", risk: 44, ppe: 96, incidents: 0 },
  { day: "Thu", risk: 68, ppe: 85, incidents: 3 },
  { day: "Fri", risk: 60, ppe: 92, incidents: 1 },
  { day: "Sat", risk: 72, ppe: 88, incidents: 4 },
  { day: "Sun", risk: 61, ppe: 93, incidents: 1 },
];

export const initialIncidentLog = [
  { id: "INC-041", type: "Missing Hardhat", zone: "Zone A — Tower 2", severity: "High", status: "Open", time: "09:14 AM" },
  { id: "INC-040", type: "Missing Safety Vest", zone: "Zone B — Ground Deck", severity: "Medium", status: "Resolved", time: "08:52 AM" },
  { id: "INC-039", type: "Excavator Swing Hazard", zone: "Zone C — Excavation", severity: "High", status: "Open", time: "08:30 AM" },
  { id: "INC-038", type: "Unsecured Perimeter Gate", zone: "Zone A — Entry", severity: "Medium", status: "Resolved", time: "Yesterday" },
  { id: "INC-037", type: "Worker Near Live Cable", zone: "Zone D — Basement", severity: "High", status: "Resolved", time: "Yesterday" },
  { id: "INC-036", type: "Missing Safety Vest", zone: "Zone E — Scaffolding", severity: "Medium", status: "Open", time: "2 days ago" },
  { id: "INC-035", type: "No Hardhat — Crane Zone", zone: "Zone A — Crane Base", severity: "High", status: "Resolved", time: "2 days ago" },
  { id: "INC-034", type: "Missing Protective Gloves", zone: "Zone B — Concrete", severity: "Low", status: "Resolved", time: "3 days ago" },
];

export const siteZones = [
  { id: "A", name: "Zone A — Tower Deck", riskScore: 78, level: "High", workers: 42, hazards: 6, camera: "CAM-01, CAM-02" },
  { id: "B", name: "Zone B — Haul Road", riskScore: 34, level: "Low", workers: 18, hazards: 2, camera: "CAM-03" },
  { id: "C", name: "Zone C — Excavation Pit", riskScore: 65, level: "Medium", workers: 26, hazards: 5, camera: "CAM-04" },
  { id: "D", name: "Zone D — Basement & Cables", riskScore: 55, level: "Medium", workers: 20, hazards: 3, camera: "CAM-05" },
  { id: "E", name: "Zone E — Scaffolding", riskScore: 80, level: "High", workers: 31, hazards: 7, camera: "CAM-06, CAM-07" },
  { id: "F", name: "Zone F — Concrete Batching", riskScore: 22, level: "Low", workers: 14, hazards: 1, camera: "CAM-08" },
];

export const chartTooltipStyle = {
  backgroundColor: "#121822",
  border: "1px solid rgba(255, 255, 255, 0.12)",
  borderRadius: "8px",
  fontSize: "12px",
  color: "#f3f6fa",
  boxShadow: "0 10px 24px rgba(0, 0, 0, 0.45)",
};

export function severityTone(level) {
  if (level === "High" || level === "Critical") return "danger";
  if (level === "Medium" || level === "Warning") return "warn";
  return "safe";
}

export function badgeClassForLevel(level) {
  const tone = severityTone(level);
  if (tone === "danger") return "badge-danger";
  if (tone === "warn") return "badge-warn";
  return "badge-safe";
}

export function barColorForLevel(level) {
  const tone = severityTone(level);
  if (tone === "danger") return "#ef4444";
  if (tone === "warn") return "#f59e0b";
  return "#14b8a6";
}

/**
 * Converts backend risk_by_type map into sorted chart bars when live/demo analysis exists.
 */
export function buildRiskDistribution(riskByType) {
  if (!riskByType || typeof riskByType !== "object") return sampleRiskDistribution;
  const entries = Object.entries(riskByType)
    .filter(([, val]) => Number(val) > 0)
    .map(([key, val]) => ({
      type: key.replace("NO-", "Missing "),
      count: Number(val),
      color: key.startsWith("NO-")
        ? "#ef4444"
        : key === "machinery" || key === "vehicle"
          ? "#f59e0b"
          : "#6366f1",
    }))
    .sort((a, b) => b.count - a.count);

  return entries.length > 0 ? entries : sampleRiskDistribution;
}
