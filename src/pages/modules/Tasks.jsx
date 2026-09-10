import { useMemo, useState } from "react";
import { Plus, ListTodo, LayoutGrid, List, User, Check, Square, CheckSquare, Pencil, Trash2, MessageSquare } from "lucide-react";
import { ModuleLayout, StatusPill, DetailGrid, Section, ActivityLog, logEntry } from "../../components/kit/Bits.jsx";
import DataTable from "../../components/kit/DataTable.jsx";
import Drawer from "../../components/kit/Drawer.jsx";
import FormDrawer from "../../components/kit/EntityForm.jsx";
import Kanban from "../../components/kit/Kanban.jsx";
import { useCollection } from "../../context/DataContext.jsx";
import { useToast } from "../../context/ToastContext.jsx";
import { seedTasks, TASK_STATUS, TASK_TONE, TASK_PRIORITY_TONE } from "../../data/seed/operations.js";
import { STAFF } from "../../data/seed/common.js";
import { fmtDate, todayIso, addDays } from "../../lib/format.js";

const ME = "Shafiqul Alam";

export default function Tasks() {
  const toast = useToast();
  const { items: tasks, add, update, remove } = useCollection("tasks", seedTasks, { prefix: "TSK" });
  const [view, setView] = useState("board");
  const [open, setOpen] = useState(null);
  const [form, setForm] = useState(null);
  const [checkText, setCheckText] = useState("");

  const today = todayIso();
  const openTasks = tasks.filter((t) => t.status !== "Done");
  const kpis = [
    { label: "Open Tasks", value: openTasks.length, sub: `${tasks.length} total` },
    { label: "Due Today", value: openTasks.filter((t) => t.due === today).length, sub: "deadline", tone: "amber" },
    { label: "Completed", value: tasks.filter((t) => t.status === "Done").length, sub: "done", tone: "green" },
    { label: "Overdue", value: openTasks.filter((t) => t.due < today).length, sub: "past due", tone: "rose" },
  ];
  const current = open ? tasks.find((t) => t.id === open) : null;
  const rows = useMemo(() => (view === "mine" ? tasks.filter((t) => t.assignee === ME) : tasks), [tasks, view]);

  const fields = [
    { key: "title", label: "Task", type: "text", required: true, span: 2 },
    { key: "assignee", label: "Assignee", type: "select", options: STAFF, allowCustom: true, required: true, default: ME },
    { key: "priority", label: "Priority", type: "select", options: ["Low", "Medium", "High", "Urgent"], required: true, default: "Medium" },
    { key: "due", label: "Due", type: "date", required: true, default: addDays(todayIso(), 7) },
    { key: "module", label: "Related module", type: "select", options: ["Members", "Committees", "Campaigns", "Finance", "Elections", "Events", "Documents", "Volunteers", "Marketplace", "Other"], default: "Other" },
    { key: "desc", label: "Details", type: "textarea", span: 2 },
  ];
  const columns = [
    { key: "title", label: "Task", render: (t) => <><b style={{ textDecoration: t.status === "Done" ? "line-through" : "none" }}>{t.title}</b><span className="cell-sub">{t.id} · {t.module}</span></> },
    { key: "assignee", label: "Assignee" },
    { key: "priority", label: "Priority", render: (t) => <StatusPill value={t.priority} map={TASK_PRIORITY_TONE} /> },
    { key: "due", label: "Due", render: (t) => <span style={{ color: t.status !== "Done" && t.due < today ? "var(--tone-rose)" : undefined }}>{fmtDate(t.due)}</span> },
    { key: "checklist", label: "Checklist", render: (t) => (t.checklist.length ? `${t.checklist.filter((c) => c.done).length}/${t.checklist.length}` : "—"), sortValue: (t) => t.checklist.length },
    { key: "status", label: "Status", render: (t) => <StatusPill value={t.status} map={TASK_TONE} /> },
  ];

  return (
    <ModuleLayout moduleKey="tasks" kpis={kpis} actions={<button className="btn btn-primary" onClick={() => setForm({})}><Plus size={15} /> New task</button>}>
      <nav className="seg-tabs" style={{ marginBottom: 18, display: "inline-flex" }}>
        {[["board", "Board"], ["list", `All (${tasks.length})`], ["mine", `My tasks (${tasks.filter((t) => t.assignee === ME && t.status !== "Done").length})`]].map(([k, l]) => <button key={k} className={view === k ? "active" : ""} onClick={() => setView(k)}>{l}</button>)}
      </nav>
      {view === "board" && <Kanban columns={TASK_STATUS.map((s) => ({ key: s, label: s, tone: TASK_TONE[s] }))} cards={tasks} onMove={(id, status) => { update(id, (t) => ({ ...t, status, log: [...(t.log || []), logEntry(`Moved to ${status}`)] })); }} onOpen={(t) => setOpen(t.id)}
        renderCard={(t) => <><b>{t.title}</b><div className="kc-meta"><StatusPill value={t.priority} map={TASK_PRIORITY_TONE} /><span><User size={11} /> {t.assignee.split(" ")[0]}</span><span style={{ color: t.status !== "Done" && t.due < today ? "var(--tone-rose)" : undefined }}>· {fmtDate(t.due)}</span></div></>} />}
      {(view === "list" || view === "mine") && <section className="panel"><div className="panel-head"><h3><ListTodo size={17} /> Task List</h3></div><DataTable columns={columns} rows={rows} searchKeys={["title", "assignee", "module", "desc"]} filters={[{ key: "status", label: "Status", options: TASK_STATUS }, { key: "priority", label: "Priority", options: ["Low", "Medium", "High", "Urgent"] }, { key: "assignee", label: "Assignee" }]} onRowClick={(t) => setOpen(t.id)} defaultSort={{ key: "due", dir: "asc" }} selectable bulk={(ids, clear) => <button className="btn btn-primary" onClick={() => { ids.forEach((id) => update(id, { status: "Done" })); toast(`${ids.length} tasks completed`); clear(); }}><Check size={14} /> Mark done</button>} /></section>}

      {current && (
        <Drawer title={current.title} subtitle={`${current.id} · ${current.module} · assigned to ${current.assignee}`} badge={<StatusPill value={current.status} map={TASK_TONE} />} onClose={() => setOpen(null)}
          meta={<><StatusPill value={current.priority} map={TASK_PRIORITY_TONE} /><span className="drawer-meta-text">Due {fmtDate(current.due)}{current.status !== "Done" && current.due < today ? " — overdue" : ""}</span></>}
          footer={<>
            <button className="btn btn-ghost" onClick={() => setForm(current)}><Pencil size={15} /> Edit</button>
            <button className="btn btn-ghost danger" onClick={() => { remove(current.id); setOpen(null); toast("Task deleted", "rose"); }}><Trash2 size={15} /> Delete</button>
            <span className="drawer-foot-spacer" />
            {current.status !== "Done" ? <button className="btn btn-primary" onClick={() => { update(current.id, (t) => ({ ...t, status: "Done", log: [...(t.log || []), logEntry("Completed")] })); toast("Task completed"); }}><Check size={15} /> Complete</button> : <button className="btn btn-ghost" onClick={() => update(current.id, { status: "To do" })}>Reopen</button>}
          </>}
        >
          {current.desc && <Section title="Details"><p style={{ fontSize: 13.5, lineHeight: 1.55 }}>{current.desc}</p></Section>}
          <Section title="Checklist" style={{ marginTop: 14 }}>
            <div className="mini-list">{current.checklist.map((c, i) => <button key={i} className="mini-item" style={{ textAlign: "left" }} onClick={() => update(current.id, (t) => ({ ...t, checklist: t.checklist.map((x, k) => (k === i ? { ...x, done: !x.done } : x)) }))}>{c.done ? <CheckSquare size={16} style={{ color: "var(--tone-green)" }} /> : <Square size={16} style={{ color: "var(--text-faint)" }} />}<span className="grow" style={{ textDecoration: c.done ? "line-through" : "none" }}>{c.text}</span></button>)}</div>
            <div className="act-compose" style={{ marginTop: 8 }}><input value={checkText} onChange={(e) => setCheckText(e.target.value)} placeholder="Add checklist item…" onKeyDown={(e) => { if (e.key === "Enter" && checkText.trim()) { update(current.id, (t) => ({ ...t, checklist: [...t.checklist, { text: checkText.trim(), done: false }] })); setCheckText(""); } }} /><button className="btn btn-primary" disabled={!checkText.trim()} onClick={() => { update(current.id, (t) => ({ ...t, checklist: [...t.checklist, { text: checkText.trim(), done: false }] })); setCheckText(""); }}><Plus size={13} /></button></div>
          </Section>
          <Section title="Status" style={{ marginTop: 14 }}><div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>{TASK_STATUS.map((s) => <button key={s} className={`chip ${current.status === s ? "active" : ""}`} style={{ "--tc": `var(--tone-${TASK_TONE[s]})` }} onClick={() => update(current.id, { status: s })}>{s}</button>)}</div></Section>
          <Section title="Comments & activity" style={{ marginTop: 14 }}><ActivityLog items={current.log || []} compose onCompose={(t) => update(current.id, (x) => ({ ...x, log: [...(x.log || []), logEntry(t)] }))} /></Section>
        </Drawer>
      )}
      {form && <FormDrawer title={form.id ? "Edit task" : "New task"} fields={fields} initial={form} onClose={() => setForm(null)} onSubmit={(v) => { if (form.id) update(form.id, v); else { const t = add({ ...v, status: "To do", checklist: [], comments: [], log: [logEntry(`Assigned to ${v.assignee}`)] }); setOpen(t.id); } setForm(null); toast("Task saved — assignee notified"); }} />}
    </ModuleLayout>
  );
}
