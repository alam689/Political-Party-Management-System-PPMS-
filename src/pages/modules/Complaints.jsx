import { useState } from "react";
import { Plus, AlertOctagon, LayoutGrid, List, UserPlus, ArrowRight, CheckCircle2, RotateCcw, Gavel } from "lucide-react";
import { ModuleLayout, StatusPill, DetailGrid, Section, ActivityLog, logEntry, ConfirmDialog } from "../../components/kit/Bits.jsx";
import DataTable from "../../components/kit/DataTable.jsx";
import Drawer from "../../components/kit/Drawer.jsx";
import FormDrawer from "../../components/kit/EntityForm.jsx";
import Kanban from "../../components/kit/Kanban.jsx";
import { useCollection } from "../../context/DataContext.jsx";
import { useToast } from "../../context/ToastContext.jsx";
import { seedComplaints, CPL_CATEGORIES, CPL_STAGES, CPL_TONE, PRIORITY_TONE } from "../../data/seed/engagement.js";
import { STAFF } from "../../data/seed/common.js";
import { fmtDateTime, relTime, todayIso, addDays } from "../../lib/format.js";

export default function Complaints() {
  const toast = useToast();
  const { items: cases, add, update } = useCollection("complaints", seedComplaints, { prefix: "CPL" });
  const [view, setView] = useState("board");
  const [open, setOpen] = useState(null);
  const [form, setForm] = useState(null);
  const [assignFor, setAssignFor] = useState(null);
  const [confirm, setConfirm] = useState(null);

  const openCases = cases.filter((c) => c.status !== "Resolved" && c.status !== "Closed");
  const monthKey = todayIso().slice(0, 7);
  const resolved = cases.filter((c) => c.status === "Resolved" || c.status === "Closed");
  const kpis = [
    { label: "Open", value: openCases.length, sub: `${openCases.filter((c) => c.priority === "High").length} high priority`, tone: "amber" },
    { label: "Investigating", value: cases.filter((c) => c.status === "Investigation").length, sub: "in review" },
    { label: "Resolved", value: resolved.length, sub: `${resolved.filter((c) => (c.resolvedAt || "").startsWith(monthKey)).length} this month`, tone: "green" },
    { label: "SLA Breaches", value: openCases.filter((c) => addDays(c.at.slice(0, 10), c.sla) < todayIso()).length, sub: "past 7-day target", tone: "rose" },
  ];
  const current = open ? cases.find((c) => c.id === open) : null;
  const log = (id, text) => update(id, (c) => ({ ...c, log: [...(c.log || []), logEntry(text)] }));
  const move = (id, status) => { update(id, (c) => ({ ...c, status, resolvedAt: status === "Resolved" ? new Date().toISOString() : c.resolvedAt, log: [...(c.log || []), logEntry(`Stage → ${status}`)] })); };

  const fields = [
    { key: "subject", label: "Subject", type: "text", required: true, span: 2 },
    { key: "category", label: "Category", type: "select", options: CPL_CATEGORIES, required: true },
    { key: "priority", label: "Priority", type: "select", options: ["Low", "Medium", "High"], required: true, default: "Medium" },
    { key: "area", label: "Area (thana, district)", type: "text", required: true },
    { key: "desk", label: "Desk", type: "select", options: ["District desk", "Central grievance cell", "Wing secretariat"], required: true, default: "District desk" },
    { key: "submittedBy", label: "Submitted by", type: "text", required: true },
    { key: "anonymous", label: "Keep submitter anonymous", type: "checkbox" },
    { key: "detail", label: "Details", type: "textarea", span: 2, rows: 4, required: true },
  ];
  const assignFields = [{ key: "assignee", label: "Assign to", type: "select", options: STAFF, required: true }, { key: "note", label: "Instruction", type: "textarea", span: 2 }];

  const columns = [
    { key: "subject", label: "Case", render: (c) => <><b>{c.subject}</b><span className="cell-sub">{c.id} · {c.category}</span></> },
    { key: "area", label: "Area" },
    { key: "submittedBy", label: "From", render: (c) => (c.anonymous ? <span className="muted">Anonymous</span> : c.submittedBy) },
    { key: "priority", label: "Priority", render: (c) => <StatusPill value={c.priority} map={PRIORITY_TONE} /> },
    { key: "assignee", label: "Assignee", render: (c) => c.assignee || <span className="muted">Unassigned</span> },
    { key: "at", label: "Age", render: (c) => relTime(c.at) },
    { key: "status", label: "Stage", render: (c) => <StatusPill value={c.status} map={CPL_TONE} /> },
  ];

  return (
    <ModuleLayout moduleKey="complaints" kpis={kpis} actions={<button className="btn btn-primary" onClick={() => setForm({})}><Plus size={15} /> New case</button>}>
      <nav className="seg-tabs" style={{ marginBottom: 18, display: "inline-flex" }}>
        {[["board", "Board"], ["list", `All cases (${cases.length})`]].map(([k, l]) => <button key={k} className={view === k ? "active" : ""} onClick={() => setView(k)}>{l}</button>)}
      </nav>
      {view === "board" && <Kanban columns={CPL_STAGES.map((s) => ({ key: s, label: s, tone: CPL_TONE[s] }))} cards={cases} onMove={(id, status) => { move(id, status); toast(`Moved to ${status}`); }} onOpen={(c) => setOpen(c.id)}
        renderCard={(c) => <><b>{c.subject}</b><span className="muted" style={{ fontSize: 12 }}>{c.area}</span><div className="kc-meta"><StatusPill value={c.priority} map={PRIORITY_TONE} /><span>{c.assignee || "Unassigned"}</span><span>· {relTime(c.at)}</span></div></>} />}
      {view === "list" && <section className="panel"><div className="panel-head"><h3><List size={17} /> Case Register</h3></div>
        <DataTable columns={columns} rows={cases} searchKeys={["subject", "id", "area", "submittedBy", "detail"]} filters={[{ key: "category", label: "Category", options: CPL_CATEGORIES }, { key: "status", label: "Stage", options: CPL_STAGES }, { key: "priority", label: "Priority", options: ["Low", "Medium", "High"] }, { key: "desk", label: "Desk" }]} onRowClick={(c) => setOpen(c.id)} defaultSort={{ key: "at", dir: "desc" }} /></section>}

      {current && (
        <Drawer title={current.subject} subtitle={`${current.id} · ${current.category} · ${current.desk} · submitted ${fmtDateTime(current.at)}`} badge={<StatusPill value={current.status} map={CPL_TONE} />} onClose={() => setOpen(null)}
          meta={<><StatusPill value={current.priority} map={PRIORITY_TONE} /><span className="drawer-meta-text">{current.area} · from {current.anonymous ? "Anonymous" : current.submittedBy}</span>{current.assignee && <span className="pill tone-blue">{current.assignee}</span>}</>}
          footer={<>
            {current.status !== "Closed" && <button className="btn btn-ghost" onClick={() => setAssignFor(current)}><UserPlus size={15} /> {current.assignee ? "Reassign" : "Assign"}</button>}
            {current.category === "Misconduct report" && current.status === "Investigation" && <button className="btn btn-ghost danger" onClick={() => setConfirm({ title: "Refer to disciplinary committee", text: "A disciplinary record will be opened against the member named in this report.", tone: "danger", withReason: true, onConfirm: (r) => { log(current.id, `Referred to disciplinary committee: ${r}`); toast("Referred to disciplinary committee", "amber"); } })}><Gavel size={15} /> Disciplinary</button>}
            <span className="drawer-foot-spacer" />
            {current.status === "Assigned" && <button className="btn btn-primary" onClick={() => move(current.id, "Investigation")}><ArrowRight size={15} /> Start investigation</button>}
            {current.status === "Investigation" && <button className="btn btn-primary" onClick={() => setConfirm({ title: "Resolve case", text: "Record the outcome. The submitter will be notified.", withReason: true, reasonLabel: "Outcome", confirmLabel: "Resolve", onConfirm: (r) => { update(current.id, (c) => ({ ...c, status: "Resolved", outcome: r, resolvedAt: new Date().toISOString(), log: [...(c.log || []), logEntry(`Resolved: ${r}`)] })); toast("Case resolved"); } })}><CheckCircle2 size={15} /> Resolve</button>}
            {current.status === "Resolved" && <button className="btn btn-primary" onClick={() => move(current.id, "Closed")}><CheckCircle2 size={15} /> Close with feedback</button>}
            {current.status === "Closed" && <button className="btn btn-ghost" onClick={() => move(current.id, "Investigation")}><RotateCcw size={15} /> Reopen</button>}
          </>}
        >
          <div className="timeline">{CPL_STAGES.map((s, i) => { const cur = CPL_STAGES.indexOf(current.status); return <div key={s} className={`tl-item ${i < cur ? "done" : i === cur ? "current" : "next"}`}><span className="tl-dot">{i + 1}</span><div className="tl-body"><b>{s}</b></div></div>; })}</div>
          <Section title="Details"><p style={{ fontSize: 13.5, lineHeight: 1.55 }}>{current.detail}</p></Section>
          <div style={{ marginTop: 14 }}><DetailGrid rows={[["Category", current.category], ["Desk", current.desk], ["SLA", `${current.sla} days`], ["Outcome", current.outcome]]} /></div>
          <Section title="Case notes" style={{ marginTop: 14 }}><ActivityLog items={current.log || []} compose onCompose={(t) => log(current.id, t)} /></Section>
        </Drawer>
      )}
      {form && <FormDrawer title="New case" fields={fields} onClose={() => setForm(null)} submitLabel="Submit case" onSubmit={(v) => { const c = add({ ...v, district: v.area.split(",").pop().trim(), status: "Submitted", assignee: "", at: new Date().toISOString(), sla: 7, outcome: "", log: [logEntry("Case submitted")] }); setForm(null); setOpen(c.id); toast("Case submitted — acknowledgement sent"); }} />}
      {assignFor && <FormDrawer title={`Assign ${assignFor.id}`} fields={assignFields} onClose={() => setAssignFor(null)} submitLabel="Assign" onSubmit={(v) => { update(assignFor.id, (c) => ({ ...c, assignee: v.assignee, status: c.status === "Submitted" ? "Assigned" : c.status, log: [...(c.log || []), logEntry(`Assigned to ${v.assignee}${v.note ? ` — ${v.note}` : ""}`)] })); setAssignFor(null); toast(`Assigned to ${v.assignee}`); }} />}
      <ConfirmDialog open={!!confirm} {...(confirm || {})} onConfirm={(r) => { confirm.onConfirm(r); setConfirm(null); }} onCancel={() => setConfirm(null)} />
    </ModuleLayout>
  );
}
