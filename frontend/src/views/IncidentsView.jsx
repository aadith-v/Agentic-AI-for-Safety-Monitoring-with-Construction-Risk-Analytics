import { useMemo, useState } from "react";
import {
  FileText,
  AlertTriangle,
  CheckCircle2,
  Activity,
  Clock,
  Check,
  Download,
} from "lucide-react";
import AnimatedNumber from "../components/AnimatedNumber";
import { badgeClassForLevel } from "../data/mockBaselines";

export default function IncidentsView({ incidents, onResolveIncident, onExportPDF }) {
  const [search, setSearch] = useState("");
  const [severityFilter, setSeverityFilter] = useState("All");
  const [statusFilter, setStatusFilter] = useState("All");

  const filtered = useMemo(() => {
    return incidents.filter((inc) => {
      const matchesSearch =
        !search.trim() ||
        inc.id.toLowerCase().includes(search.toLowerCase()) ||
        inc.type.toLowerCase().includes(search.toLowerCase()) ||
        inc.zone.toLowerCase().includes(search.toLowerCase());
      const matchesSeverity = severityFilter === "All" || inc.severity === severityFilter;
      const matchesStatus = statusFilter === "All" || inc.status === statusFilter;
      return matchesSearch && matchesSeverity && matchesStatus;
    });
  }, [incidents, search, severityFilter, statusFilter]);

  const openCount = incidents.filter((i) => i.status === "Open").length;
  const resolvedCount = incidents.filter((i) => i.status === "Resolved").length;
  const highCount = incidents.filter((i) => i.severity === "High").length;

  return (
    <>
      <section className="page-hero">
        <div>
          <h1 className="page-hero-title">Incident Reports</h1>
          <p className="page-hero-subtitle">
            Searchable incident log with severity filtering and resolution tracking.
          </p>
        </div>
        <div className="page-hero-meta">
          <span className="status-badge badge-warn">Sample Incident Log</span>
        </div>
      </section>

      <section className="kpi-grid">
        <div className="kpi-card">
          <div className="kpi-top">
            <span className="kpi-label">Logged Incidents</span>
            <div className="kpi-icon accent"><FileText size={16} /></div>
          </div>
          <div className="kpi-value-row">
            <span className="kpi-value"><AnimatedNumber value={incidents.length} /></span>
          </div>
          <div className="kpi-foot text-muted">Active register</div>
        </div>

        <div className="kpi-card">
          <div className="kpi-top">
            <span className="kpi-label">Open Incidents</span>
            <div className={`kpi-icon ${openCount > 0 ? "danger" : "safe"}`}><AlertTriangle size={16} /></div>
          </div>
          <div className="kpi-value-row">
            <span className="kpi-value"><AnimatedNumber value={openCount} /></span>
          </div>
          <div className="kpi-foot text-danger">Pending sign-off</div>
        </div>

        <div className="kpi-card">
          <div className="kpi-top">
            <span className="kpi-label">Resolved</span>
            <div className="kpi-icon safe"><CheckCircle2 size={16} /></div>
          </div>
          <div className="kpi-value-row">
            <span className="kpi-value"><AnimatedNumber value={resolvedCount} /></span>
          </div>
          <div className="kpi-foot text-safe">Closed in register</div>
        </div>

        <div className="kpi-card">
          <div className="kpi-top">
            <span className="kpi-label">High Severity</span>
            <div className="kpi-icon warn"><Activity size={16} /></div>
          </div>
          <div className="kpi-value-row">
            <span className="kpi-value"><AnimatedNumber value={highCount} /></span>
          </div>
          <div className="kpi-foot text-warn">Priority follow-up</div>
        </div>
      </section>

      <section className="panel">
        <div className="table-toolbar">
          <div className="filter-group">
            <input
              type="text"
              className="filter-input"
              placeholder="Search ID, hazard, or zone..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            <select
              className="filter-select"
              value={severityFilter}
              onChange={(e) => setSeverityFilter(e.target.value)}
              aria-label="Filter by severity"
            >
              <option value="All">All Severities</option>
              <option value="High">High</option>
              <option value="Medium">Medium</option>
              <option value="Low">Low</option>
            </select>
            <select
              className="filter-select"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              aria-label="Filter by status"
            >
              <option value="All">All Statuses</option>
              <option value="Open">Open</option>
              <option value="Resolved">Resolved</option>
            </select>
          </div>

          <button type="button" className="btn btn-primary btn-sm" onClick={onExportPDF}>
            <Download size={13} />
            <span>Export PDF</span>
          </button>
        </div>

        <div className="data-table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>ID</th>
                <th>Incident Type</th>
                <th>Zone</th>
                <th>Severity</th>
                <th>Time</th>
                <th>Status</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={7} style={{ textAlign: "center", padding: "24px", color: "var(--text-secondary)" }}>
                    No incidents match your current filters.
                  </td>
                </tr>
              ) : (
                filtered.map((inc) => (
                  <tr key={inc.id}>
                    <td><span className="incident-id">{inc.id}</span></td>
                    <td style={{ fontWeight: 500 }}>{inc.type}</td>
                    <td style={{ color: "var(--text-secondary)" }}>{inc.zone}</td>
                    <td>
                      <span className={`status-badge ${badgeClassForLevel(inc.severity)}`}>
                        {inc.severity}
                      </span>
                    </td>
                    <td style={{ color: "var(--text-secondary)", fontSize: "12.5px" }}>
                      <span style={{ display: "inline-flex", alignItems: "center", gap: 5 }}>
                        <Clock size={12} /> {inc.time}
                      </span>
                    </td>
                    <td>
                      <span className={`status-badge ${inc.status === "Open" ? "badge-danger" : "badge-safe"}`}>
                        {inc.status}
                      </span>
                    </td>
                    <td>
                      {inc.status === "Open" ? (
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          onClick={() => onResolveIncident(inc.id)}
                        >
                          <Check size={12} />
                          <span>Resolve</span>
                        </button>
                      ) : (
                        <span style={{ fontSize: "12px", color: "var(--text-muted)" }}>Signed off</span>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>
    </>
  );
}
