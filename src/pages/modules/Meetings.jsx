import { useMemo, useState } from "react";
import { Plus, CalendarCheck, List, ListTodo, Check, Lock, FileText, Users, QrCode, XCircle, Pencil } from "lucide-react";
import { Panel } from "../../components/ui.jsx";
import { ModuleLayout, StatusPill, DetailGrid, Section, ActivityLog, logEntry, ConfirmDialog } from "../../components/kit/Bits.jsx";
import DataTable from "../../components/kit/DataTable.jsx";
import Drawer from "../../components/kit/Drawer.jsx";
import FormDrawer from "../../components/kit/EntityForm.jsx";
import Calendar from "../../components/kit/Calendar.jsx";
import { useCollection } from "../../context/DataContext.jsx";
import { useToast } from "../../context/ToastContext.jsx";
import { seedMeetings, MTG_STATUS, MTG_TONE } from "../../data/seed/engagement.js";
import { seedCommittees } from "../../data/seed/committees.js";
import { STAFF } from "../../data/seed/common.js";
import { fmtDate, todayIso, addDays } from "../../lib/format.js";

export default function Meetings() {
  const toast = useToast();
  const { items: meetings, add, update } = useCollection("meetings", seedMeetings, { prefix: "MTG" });
  const { items: committees } = useCollection("committees", seedCommittees, { prefix: "CMT" });
  const [view, setView] = useState("calendar");
  const [open, setOpen] = useState(null);
  const [dtab, setDtab] = useState("agenda");
  const [form, setForm] = useState(null);
  const [actionFor, setActionFor] = useState(null);
  const [agendaFor, setAgendaFor] = useState(null);
  const [confirm, setConfirm] = useState(null);
  const [minutes, setMinutes] = useState("");
  const [attendeeName, setAttendeeName] = useState("");

  const today = todayIso();
  const allActions = useMemo(() => meetings.flatMap((m) => m.actions.map((a) => ({ ...a, meeting: m.title, mid: m.id }))), [meetings]);
  const kpis = [
    { label: "Scheduled", value: meetings.filter((m) => m.status === "Scheduled" && m.date >= today && m.date <= addDays(today, 30)).length, sub: "next 30 days" },
    { label: "Minutes Pending", value: meetings.filter((m) => m.status === "Held" || m.status === "Minutes drafted").length, sub: "to approve / circulate", tone: "amber" },
    { label: "Action Items", value: allActions.filter((a) => a.status === "Open").length, sub: "open" },
    { label: "Overdue", value: allActions.filter((a) => a.status === "Open" && a.due < today).length, sub: "past due date", tone: "rose" },
  ];
  const current = open ? meetings.find((m) => m.id === open) : null;
  const present = current ? current.attendees.filter((a) => a.present).length : 0;
  const log = (id, text) => update(id, (m) => ({ ...m, log: [...(m.log || []), logEntry(text)] }));

  const fields = [
    { key: "title", label: "Meeting title", type: "text", required: true, span: 2 },
    { key: "committee", label: "Committee / body", type: "select", options: committees.map((c) => c.name), allowCustom: true, required: true, span: 2 },
    { key: "date", label: "Date", type: "date", required: true, default: addDays(todayIso(), 3) },
    { key: "time", label: "Time", type: "time", required: true, default: "11:00" },
    { key: "mode", label: "Mode", type: "select", options: ["In person", "Online", "Hybrid"], required: true, default: "In person" },
    { key: "venue", label: "Venue / link", type: "text", required: true },
    { key: "chair", label: "Chair", type: "select", options: STAFF, allowCustom: true, required: true },
    { key: "quorum", label: "Quorum", type: "number", min: 1, default: 5 },
  ];
  const actionFields = [{ key: "text", label: "Action item", type: "text", required: true, span: 2 }, { key: "owner", label: "Owner", type: "select", options: STAFF, allowCustom: true, required: true }, { key: "due", label: "Due", type: "date", required: true, default: addDays(todayIso(), 7) }];
  const agendaFields = [{ key: "item", label: "Agenda item", type: "text", required: true, span: 2 }, { key: "presenter", label: "Presenter", type: "text", required: true, default: "Secretary" }];

  const columns = [
    { key: "title", label: "Meeting", render: (m) => <><b>{m.title}</b><span className="cell-sub">{m.id} · {m.committee}</span></> },
    { key: "date", label: "When", render: (m) => <>{fmtDate(m.date)}<span className="cell-sub">{m.time} · {m.mode}</span></> },
    { key: "chair", label: "Chair" },
    { key: "attendees", label: "Attendance", render: (m) => `${m.attendees.filter((a) => a.present).length} / ${m.attendees.length}`, sortValue: (m) => m.attendees.filter((a) => a.present).length },
    { key: "actions", label: "Actions", align: "right", render: (m) => `${m.actions.filter((a) => a.status === "Open").length} open`, sortValue: (m) => m.actions.length },
    { key: "status", label: "Status", render: (m) => <StatusPill value={m.status} map={MTG_TONE} /> },
  ];
  const actionColumns = [
    { key: "text", label: "Action", render: (a) => <><b>{a.text}</b><span className="cell-sub">{a.meeting}</span></> },
    { key: "owner", label: "Owner" },
    { key: "due", label: "Due", render: (a) => <span style={{ color: a.status === "Open" && a.due < today ? "var(--tone-rose)" : undefined }}>{fmtDate(a.due)}</span> },
    { key: "status", label: "Status", render: (a) => <StatusPill value={a.status} map={{ Open: "amber", Done: "green" }} /> },
    { key: "act", label: "", sortable: false, align: "right", stop: true, render: (a) => a.status === "Open" ? <button className="btn btn-primary" style={{ padding: "4px 9px" }} onClick={() => { update(a.mid, (m) => ({ ...m, actions: m.actions.map((x) => (x.id === a.id ? { ...x, status: "Done" } : x)) })); toast("Action completed"); }}><Check size={13} /> Done</button> : null },
  ];

  return (
    <ModuleLayout moduleKey="meetings" kpis={kpis} actions={<button className="btn btn-primary" onClick={() => setForm({})}><Plus size={15} /> Schedule meeting</button>}>
      <nav className="seg-tabs" style={{ marginBottom: 18, display: "inline-flex" }}>
        {[["calendar", "Schedule"], ["list", `Meetings (${meetings.length})`], ["actions", `Action items (${allActions.filter((a) => a.status === "Open").length} open)`]].map(([k, l]) => <button key={k} className={view === k ? "active" : ""} onClick={() => setView(k)}>{l}</button>)}
      </nav>
      {view === "calendar" && <Panel title="Meeting Schedule" icon={CalendarCheck}><Calendar events={meetings.filter((m) => m.status !== "Cancelled").map((m) => ({ id: m.id, date: m.date, title: `${m.time} ${m.title}`, tone: MTG_TONE[m.status] }))} onSelectEvent={(e) => { setOpen(e.id); setDtab("agenda"); }} onSelectDay={(d) => setForm({ date: d })} /></Panel>}
      {view === "list" && <section className="panel"><div className="panel-head"><h3><List size={17} /> Meetings</h3></div><DataTable columns={columns} rows={meetings} searchKeys={["title", "committee", "chair", "venue"]} filters={[{ key: "status", label: "Status", options: MTG_STATUS }, { key: "committee", label: "Committee" }]} onRowClick={(m) => { setOpen(m.id); setDtab("agenda"); }} defaultSort={{ key: "date", dir: "desc" }} /></section>}
      {view === "actions" && <section className="panel"><div className="panel-head"><h3><ListTodo size={17} /> Action Items</h3></div><DataTable columns={actionColumns} rows={allActions} searchKeys={["text", "owner", "meeting"]} filters={[{ key: "owner", label: "Owner" }, { key: "status", label: "Status", options: ["Open", "Done"] }]} defaultSort={{ key: "due", dir: "asc" }} /></section>}

      {current && (
        <Drawer title={current.title} subtitle={`${current.id} · ${current.committee} · ${fmtDate(current.date)} ${current.time} · ${current.venue}`} badge={<StatusPill value={current.status} map={MTG_TONE} />} onClose={() => setOpen(null)}
          tabs={[{ key: "agenda", label: "Agenda", count: current.agenda.length }, { key: "attendance", label: "Attendance", count: present }, { key: "minutes", label: "Minutes" }, { key: "actions", label: "Actions", count: current.actions.length }, { key: "activity", label: "Activity" }]} tab={dtab} onTab={setDtab}
          meta={<><span className="pill tone-teal">Chair: {current.chair}</span><span className={`pill tone-${present >= current.quorum ? "green" : "amber"}`}>Quorum {present}/{current.quorum}</span><span className="ref-chip">{current.mode}</span></>}
          footer={<>
            <button className="btn btn-ghost" onClick={() => setForm(current)}><Pencil size={15} /> Edit</button>
            {current.status === "Scheduled" && <button className="btn btn-ghost danger" onClick={() => setConfirm({ title: "Cancel meeting", tone: "danger", withReason: true, onConfirm: (r) => { update(current.id, { status: "Cancelled" }); log(current.id, `Cancelled: ${r}`); } })}><XCircle size={15} /> Cancel</button>}
            <span className="drawer-foot-spacer" />
            {current.status === "Scheduled" && <button className="btn btn-primary" onClick={() => { update(current.id, { status: "Held" }); log(current.id, "Meeting held"); setDtab("minutes"); }}><Check size={15} /> Mark held</button>}
            {current.status === "Held" && <button className="btn btn-primary" disabled={!(minutes || current.minutes).trim()} onClick={() => { update(current.id, { status: "Minutes drafted", minutes: minutes || current.minutes }); log(current.id, "Minutes drafted"); toast("Minutes saved as draft"); }}><FileText size={15} /> Save minutes</button>}
            {current.status === "Minutes drafted" && <button className="btn btn-primary" disabled={present < current.quorum} title={present < current.quorum ? "Quorum not met" : ""} onClick={() => setConfirm({ title: "Approve minutes", text: "Approved minutes are locked; later changes must be recorded as addenda. They will be circulated to all attendees.", onConfirm: () => { update(current.id, { status: "Minutes approved" }); log(current.id, "Minutes approved and circulated"); toast("Minutes approved and circulated"); } })}><Lock size={15} /> Approve & circulate</button>}
          </>}
        >
          {dtab === "agenda" && <><button className="btn btn-ghost" style={{ marginBottom: 12 }} onClick={() => setAgendaFor(current)}><Plus size={14} /> Add item</button><div className="mini-list">{current.agenda.map((a, i) => <div key={i} className="mini-item" style={{ alignItems: "flex-start" }}><span className="cfg-order" style={{ width: 22, height: 22, fontSize: 11 }}>{i + 1}</span><div className="grow"><b>{a.item}</b><small>Presenter: {a.presenter}</small>{a.decision ? <p style={{ fontSize: 12.5, marginTop: 4, color: "var(--primary)" }}>Decision: {a.decision}</p> : current.status !== "Scheduled" && current.status !== "Minutes approved" && <div className="act-compose" style={{ marginTop: 6 }}><input placeholder="Record decision…" onKeyDown={(e) => { if (e.key === "Enter" && e.target.value.trim()) { const d = e.target.value.trim(); update(current.id, (m) => ({ ...m, agenda: m.agenda.map((x, k) => (k === i ? { ...x, decision: d } : x)) })); } }} /></div>}</div></div>)}</div></>}
          {dtab === "attendance" && <><div className="inline-form" style={{ marginBottom: 12 }}><div className="field"><label>Add attendee</label><div className="input"><input value={attendeeName} onChange={(e) => setAttendeeName(e.target.value)} placeholder="Name" /></div></div><button className="btn btn-ghost" disabled={!attendeeName.trim()} onClick={() => { update(current.id, (m) => ({ ...m, attendees: [...m.attendees, { name: attendeeName.trim(), present: false }] })); setAttendeeName(""); }}><Plus size={14} /> Add</button><button className="btn btn-primary" onClick={() => { update(current.id, (m) => ({ ...m, attendees: m.attendees.map((a) => ({ ...a, present: true })) })); toast("All checked in via QR", "blue"); }}><QrCode size={14} /> QR roll-call</button></div><div className="mini-list">{current.attendees.map((a, i) => <div key={i} className="mini-item"><Users size={15} style={{ color: a.present ? "var(--tone-green)" : "var(--text-faint)" }} /><div className="grow"><b>{a.name}</b></div><button className={`btn ${a.present ? "btn-primary" : "btn-ghost"}`} style={{ padding: "4px 10px" }} onClick={() => update(current.id, (m) => ({ ...m, attendees: m.attendees.map((x, k) => (k === i ? { ...x, present: !x.present } : x)) }))}>{a.present ? "Present" : "Absent"}</button></div>)}</div></>}
          {dtab === "minutes" && (current.status === "Minutes approved" ? <Section title="Approved minutes" action={<span className="pill tone-green"><Lock size={11} /> Locked</span>}><p style={{ fontSize: 13.5, lineHeight: 1.6, whiteSpace: "pre-wrap" }}>{current.minutes}</p></Section> : <div className="field"><label>Minutes {current.status === "Scheduled" && "(available after the meeting is held)"}</label><div className="input multiline"><textarea rows={10} disabled={current.status === "Scheduled"} value={minutes || current.minutes} onChange={(e) => setMinutes(e.target.value)} placeholder="Record proceedings, decisions and resolutions…" /></div></div>)}
          {dtab === "actions" && <><button className="btn btn-ghost" style={{ marginBottom: 12 }} onClick={() => setActionFor(current)}><Plus size={14} /> Add action item</button><div className="mini-list">{current.actions.map((a) => <div key={a.id} className="mini-item"><ListTodo size={15} style={{ color: a.status === "Done" ? "var(--tone-green)" : "var(--tone-amber)" }} /><div className="grow"><b style={{ textDecoration: a.status === "Done" ? "line-through" : "none" }}>{a.text}</b><small>{a.owner} · due {fmtDate(a.due)}</small></div>{a.status === "Open" ? <button className="btn btn-primary" style={{ padding: "4px 9px" }} onClick={() => update(current.id, (m) => ({ ...m, actions: m.actions.map((x) => (x.id === a.id ? { ...x, status: "Done" } : x)) }))}><Check size={13} /> Done</button> : <span className="pill tone-green">Done</span>}</div>)}{current.actions.length === 0 && <p className="muted">No action items.</p>}</div></>}
          {dtab === "activity" && <ActivityLog items={current.log || []} compose onCompose={(t) => log(current.id, t)} />}
        </Drawer>
      )}
      {form && <FormDrawer title={form.id ? `Edit ${form.title}` : "Schedule meeting"} fields={fields} initial={form} onClose={() => setForm(null)} onSubmit={(v) => { const n = { ...v, quorum: Number(v.quorum) }; if (form.id) update(form.id, n); else { const m = add({ ...n, status: "Scheduled", attendees: [], agenda: [{ item: "Confirmation of previous minutes", presenter: "Secretary", decision: "" }, { item: "Any other business", presenter: "Chair", decision: "" }], minutes: "", actions: [], log: [logEntry("Scheduled; invitations sent")] }); setOpen(m.id); setDtab("agenda"); } setForm(null); toast("Meeting saved — attendees notified"); }} />}
      {actionFor && <FormDrawer title="Add action item" fields={actionFields} onClose={() => setActionFor(null)} onSubmit={(v) => { update(actionFor.id, (m) => ({ ...m, actions: [...m.actions, { id: `ACT-${Date.now().toString(36)}`, ...v, status: "Open" }] })); setActionFor(null); toast("Action assigned — owner notified"); }} />}
      {agendaFor && <FormDrawer title="Add agenda item" fields={agendaFields} onClose={() => setAgendaFor(null)} onSubmit={(v) => { update(agendaFor.id, (m) => ({ ...m, agenda: [...m.agenda.slice(0, -1), { ...v, decision: "" }, m.agenda[m.agenda.length - 1]] })); setAgendaFor(null); }} />}
      <ConfirmDialog open={!!confirm} {...(confirm || {})} onConfirm={(r) => { confirm.onConfirm(r); setConfirm(null); }} onCancel={() => setConfirm(null)} />
    </ModuleLayout>
  );
}
