/* Small shared pieces: status pills, detail grid, confirm dialog, timeline,
   module page layout, empty stub, section header. */
import { useState } from "react";
import { createPortal } from "react-dom";
import { AlertTriangle } from "lucide-react";
import { Breadcrumb, PageHeader, KpiStrip } from "../ui.jsx";
import { MODULE_BY_KEY } from "../../data/modules.js";
import { fmtDateTime } from "../../lib/format.js";

export function Pill({ tone = "teal", children, icon: Icon }) {
  return <span className={`pill tone-${tone}`}>{Icon && <Icon size={12} />}{children}</span>;
}

export function StatusPill({ value, map = {} }) {
  return <span className={`pill tone-${map[value] || "teal"}`}>{value}</span>;
}

export function DetailGrid({ rows, columns = 2 }) {
  const dash = (v) => (v === undefined || v === null || v === "" ? "—" : v);
  return (
    <dl className="review-grid" style={{ padding: 0, gridTemplateColumns: `repeat(${columns}, 1fr)` }}>
      {rows.filter(Boolean).map(([k, v]) => (
        <div key={k}><dt>{k}</dt><dd>{dash(v)}</dd></div>
      ))}
    </dl>
  );
}

export function Section({ title, action, children, style }) {
  return (
    <section className="review-section" style={style}>
      <header><h4>{title}</h4>{action}</header>
      <div style={{ padding: "12px 14px" }}>{children}</div>
    </section>
  );
}

export function Stub({ icon: Icon, title, text, action }) {
  return (
    <div className="stub" style={{ padding: "30px 12px" }}>
      {Icon && <div className="stub-ic"><Icon size={24} /></div>}
      <h3>{title}</h3>
      {text && <p>{text}</p>}
      {action && <div style={{ marginTop: 12 }}>{action}</div>}
    </div>
  );
}

/* Activity / audit log list */
export function ActivityLog({ items = [], compose, onCompose }) {
  const [note, setNote] = useState("");
  return (
    <div className="activity">
      {[...items].reverse().map((n, i) => (
        <div key={i} className={`act-row ${n.type || "internal"}`}>
          <span className="act-dot" />
          <div>
            <p>{n.text}</p>
            <small>{n.by || "System"} · {fmtDateTime(n.at)}</small>
          </div>
        </div>
      ))}
      {items.length === 0 && <p style={{ fontSize: 13, color: "var(--text-faint)" }}>No activity yet.</p>}
      {compose && (
        <div className="act-compose">
          <input value={note} onChange={(e) => setNote(e.target.value)} placeholder="Add a note…" onKeyDown={(e) => { if (e.key === "Enter" && note.trim()) { onCompose(note.trim()); setNote(""); } }} />
          <button className="btn btn-primary" onClick={() => { if (note.trim()) { onCompose(note.trim()); setNote(""); } }}>Add</button>
        </div>
      )}
    </div>
  );
}

export const logEntry = (text, by = "Shafiqul Alam", type = "internal") => ({ at: new Date().toISOString(), by, type, text });

/* Confirm dialog with optional reason field */
export function ConfirmDialog({ open, title, text, confirmLabel = "Confirm", tone = "primary", withReason = false, reasonLabel = "Reason", onConfirm, onCancel }) {
  const [reason, setReason] = useState("");
  if (!open) return null;
  return createPortal(
    <div className="modal-overlay" style={{ zIndex: 95 }} onMouseDown={onCancel}>
      <div className="modal confirm" onMouseDown={(e) => e.stopPropagation()}>
        <div className="confirm-ic"><AlertTriangle size={22} /></div>
        <h3>{title}</h3>
        {text && <p>{text}</p>}
        {withReason && (
          <textarea value={reason} onChange={(e) => setReason(e.target.value)} rows={3} placeholder={reasonLabel} autoFocus />
        )}
        <div className="confirm-actions">
          <button className="btn btn-ghost" onClick={onCancel}>Cancel</button>
          <button className={`btn ${tone === "danger" ? "btn-danger" : "btn-primary"}`} disabled={withReason && !reason.trim()} onClick={() => { onConfirm(reason.trim()); setReason(""); }}>{confirmLabel}</button>
        </div>
      </div>
    </div>,
    document.body
  );
}

/* Standard module page frame driven by the module registry */
export function ModuleLayout({ moduleKey, kpis, actions, children, title, subtitle, crumbs }) {
  const m = MODULE_BY_KEY[moduleKey];
  const accent = m?.accent || "var(--primary)";
  return (
    <div className="fade-in">
      <Breadcrumb items={crumbs || [{ label: "Home", to: "/" }, { label: m?.group || "Module" }, { label: title || m?.label }]} />
      <PageHeader icon={m?.icon} accent={accent} title={title || m?.label} subtitle={subtitle || m?.tagline} actions={actions} />
      {kpis && <KpiStrip items={kpis} accent={accent} variant="module" />}
      {children}
    </div>
  );
}

export function ProgressBar({ value, max = 100, tone }) {
  const p = max ? Math.min(100, Math.round((value / max) * 100)) : 0;
  return <div className="progress"><span style={{ width: `${p}%`, background: tone ? `var(--tone-${tone})` : undefined }} /></div>;
}
