import { useMemo, useState } from "react";
import { Plus, CalendarDays, List, QrCode, Send, ShieldCheck, CalendarCheck, CheckCircle2, XCircle, Pencil, Users } from "lucide-react";
import { Panel } from "../../components/ui.jsx";
import { ModuleLayout, StatusPill, DetailGrid, Section, ActivityLog, logEntry, ProgressBar, ConfirmDialog } from "../../components/kit/Bits.jsx";
import DataTable from "../../components/kit/DataTable.jsx";
import Drawer from "../../components/kit/Drawer.jsx";
import FormDrawer from "../../components/kit/EntityForm.jsx";
import Calendar from "../../components/kit/Calendar.jsx";
import { useCollection } from "../../context/DataContext.jsx";
import { useToast } from "../../context/ToastContext.jsx";
import { seedEvents, EVENT_TYPES, EVENT_STATUS, EVENT_TONE } from "../../data/seed/engagement.js";
import { SEGMENTS } from "../../data/seed/engagement.js";
import { DISTRICTS } from "../../data/geo.js";
import { money, fmtDate, todayIso, addDays, pct, sum } from "../../lib/format.js";

export default function Events() {
  const toast = useToast();
  const { items: events, add, update } = useCollection("events", seedEvents, { prefix: "EVT" });
  const [view, setView] = useState("calendar");
  const [open, setOpen] = useState(null);
  const [dtab, setDtab] = useState("overview");
  const [form, setForm] = useState(null);
  const [inviteFor, setInviteFor] = useState(null);
  const [confirm, setConfirm] = useState(null);
  const [agendaText, setAgendaText] = useState("");
  const [headcount, setHeadcount] = useState("");

  const today = todayIso(), soon = addDays(today, 30);
  const upcoming = events.filter((e) => e.date >= today && e.date <= soon && e.status !== "Cancelled");
  const completed = events.filter((e) => e.status === "Completed");
  const kpis = [
    { label: "Upcoming", value: upcoming.length, sub: "next 30 days" },
    { label: "Rallies", value: events.filter((e) => e.type === "Public rally" && e.status !== "Cancelled" && e.date >= today).length, sub: "scheduled" },
    { label: "Avg. Attendance", value: completed.length ? Math.round(sum(completed, (e) => e.attended) / completed.length).toLocaleString() : 0, sub: "per completed event", tone: "green" },
    { label: "Budget", value: money(sum(events.filter((e) => e.status !== "Cancelled"), (e) => e.budget)), sub: `${money(sum(events, (e) => e.spent))} spent` },
  ];
  const current = open ? events.find((e) => e.id === open) : null;
  const log = (id, text) => update(id, (e) => ({ ...e, log: [...(e.log || []), logEntry(text)] }));
  const setStatus = (e, status) => { update(e.id, (x) => ({ ...x, status, log: [...(x.log || []), logEntry(`Status → ${status}`)] })); toast(`${e.title}: ${status}`); };

  const fields = [
    { key: "title", label: "Event title", type: "text", required: true, span: 2 },
    { key: "type", label: "Type", type: "select", options: EVENT_TYPES, required: true },
    { key: "date", label: "Date", type: "date", required: true, default: addDays(todayIso(), 7) },
    { key: "time", label: "Time", type: "time", required: true, default: "10:00" },
    { key: "venue", label: "Venue", type: "text", required: true },
    { key: "district", label: "District", type: "select", options: Object.values(DISTRICTS).flat().sort(), required: true },
    { key: "organiser", label: "Organiser", type: "text", required: true, default: "Shafiqul Alam" },
    { key: "budget", label: "Budget", type: "money", min: 0, required: true },
    { key: "invited", label: "Expected invitees", type: "number", min: 0, default: 100 },
  ];
  const inviteFields = [{ key: "segment", label: "Invite segment", type: "select", options: SEGMENTS, required: true }, { key: "channel", label: "Channel", type: "select", options: ["SMS", "WhatsApp", "Email", "Push"], required: true, default: "WhatsApp" }, { key: "count", label: "Number of invitations", type: "number", min: 1, required: true, default: 200 }];

  const columns = [
    { key: "title", label: "Event", render: (e) => <><b>{e.title}</b><span className="cell-sub">{e.id} · {e.type}</span></> },
    { key: "date", label: "When", render: (e) => <>{fmtDate(e.date)}<span className="cell-sub">{e.time}</span></> },
    { key: "venue", label: "Where", render: (e) => <>{e.venue}<span className="cell-sub">{e.district}</span></> },
    { key: "organiser", label: "Organiser" },
    { key: "rsvp", label: "RSVP", render: (e) => <div className="check-progress"><ProgressBar value={e.rsvp} max={e.invited} /><small>{e.rsvp}/{e.invited}</small></div>, sortValue: (e) => e.rsvp / Math.max(1, e.invited) },
    { key: "attended", label: "Attended", align: "right", render: (e) => (e.attended ? e.attended.toLocaleString() : "—") },
    { key: "status", label: "Status", render: (e) => <StatusPill value={e.status} map={EVENT_TONE} /> },
  ];
  const calEvents = useMemo(() => events.filter((e) => e.status !== "Cancelled").map((e) => ({ id: e.id, date: e.date, title: `${e.time} ${e.title}`, tone: EVENT_TONE[e.status] })), [events]);

  return (
    <ModuleLayout moduleKey="events" kpis={kpis} actions={<button className="btn btn-primary" onClick={() => setForm({})}><Plus size={15} /> New event</button>}>
      <nav className="seg-tabs" style={{ marginBottom: 18, display: "inline-flex" }}>
        {[["calendar", "Calendar"], ["list", `All events (${events.length})`]].map(([k, l]) => <button key={k} className={view === k ? "active" : ""} onClick={() => setView(k)}>{l}</button>)}
      </nav>
      {view === "calendar" && <Panel title="Event Calendar" icon={CalendarDays}><Calendar events={calEvents} onSelectEvent={(ev) => { setOpen(ev.id); setDtab("overview"); }} onSelectDay={(d) => setForm({ date: d })} /></Panel>}
      {view === "list" && <section className="panel"><div className="panel-head"><h3><List size={17} /> Events</h3></div>
        <DataTable columns={columns} rows={events} searchKeys={["title", "venue", "district", "organiser"]} filters={[{ key: "type", label: "Type", options: EVENT_TYPES }, { key: "status", label: "Status", options: EVENT_STATUS }, { key: "district", label: "District" }]} onRowClick={(e) => { setOpen(e.id); setDtab("overview"); }} defaultSort={{ key: "date", dir: "desc" }} /></section>}

      {current && (
        <Drawer title={current.title} subtitle={`${current.id} · ${current.type} · ${fmtDate(current.date)} ${current.time} · ${current.venue}, ${current.district}`} badge={<StatusPill value={current.status} map={EVENT_TONE} />} onClose={() => setOpen(null)}
          tabs={[{ key: "overview", label: "Overview" }, { key: "agenda", label: "Agenda", count: current.agenda.length }, { key: "invites", label: "Invitations" }, { key: "attendance", label: "Attendance" }, { key: "activity", label: "Activity", count: (current.log || []).length }]} tab={dtab} onTab={setDtab}
          footer={<>
            <button className="btn btn-ghost" onClick={() => setForm(current)}><Pencil size={15} /> Edit</button>
            {current.status !== "Cancelled" && current.status !== "Completed" && <button className="btn btn-ghost danger" onClick={() => setConfirm({ title: "Cancel event", text: "Invitees will be notified.", tone: "danger", withReason: true, onConfirm: (r) => { setStatus(current, "Cancelled"); log(current.id, `Cancelled: ${r}`); } })}><XCircle size={15} /> Cancel</button>}
            <span className="drawer-foot-spacer" />
            {current.status === "Proposed" && <button className="btn btn-primary" onClick={() => setStatus(current, "Approved")}><ShieldCheck size={15} /> Approve budget</button>}
            {current.status === "Approved" && <button className="btn btn-primary" onClick={() => setStatus(current, "Scheduled")}><CalendarCheck size={15} /> Schedule & publish</button>}
            {current.status === "Scheduled" && <button className="btn btn-primary" onClick={() => { setDtab("attendance"); }}><Users size={15} /> Run attendance</button>}
          </>}
        >
          {dtab === "overview" && <><div className="stat-row"><div className="stat"><label>Invited</label><b>{current.invited.toLocaleString()}</b></div><div className="stat" style={{ "--tc": "var(--tone-blue)" }}><label>RSVP</label><b>{current.rsvp.toLocaleString()}</b><small>{pct(current.rsvp, current.invited)}%</small></div><div className="stat" style={{ "--tc": "var(--tone-green)" }}><label>Attended</label><b>{current.attended.toLocaleString()}</b></div><div className="stat"><label>Budget</label><b>{money(current.budget)}</b><small>{money(current.spent)} spent</small></div></div><div style={{ marginTop: 16 }}><DetailGrid rows={[["Organiser", current.organiser], ["Venue", current.venue], ["District", current.district], ["Type", current.type]]} /></div></>}
          {dtab === "agenda" && <><div className="mini-list">{current.agenda.map((a, i) => <div key={i} className="mini-item"><span className="cfg-order" style={{ width: 22, height: 22, fontSize: 11 }}>{i + 1}</span><div className="grow"><b>{a}</b></div><button className="btn btn-ghost danger" onClick={() => update(current.id, (e) => ({ ...e, agenda: e.agenda.filter((_, k) => k !== i) }))}><XCircle size={13} /></button></div>)}</div><div className="inline-form" style={{ marginTop: 12 }}><div className="field"><label>Add agenda item</label><div className="input"><input value={agendaText} onChange={(e) => setAgendaText(e.target.value)} placeholder="e.g. Address by the General Secretary" onKeyDown={(e) => { if (e.key === "Enter" && agendaText.trim()) { update(current.id, (x) => ({ ...x, agenda: [...x.agenda, agendaText.trim()] })); setAgendaText(""); } }} /></div></div><button className="btn btn-primary" disabled={!agendaText.trim()} onClick={() => { update(current.id, (x) => ({ ...x, agenda: [...x.agenda, agendaText.trim()] })); setAgendaText(""); }}><Plus size={14} /> Add</button></div></>}
          {dtab === "invites" && <><div className="stat-row"><div className="stat"><label>Invited</label><b>{current.invited.toLocaleString()}</b></div><div className="stat" style={{ "--tc": "var(--tone-green)" }}><label>Confirmed</label><b>{current.rsvp.toLocaleString()}</b></div><div className="stat" style={{ "--tc": "var(--tone-amber)" }}><label>No reply</label><b>{(current.invited - current.rsvp).toLocaleString()}</b></div></div><div style={{ display: "flex", gap: 8, marginTop: 14, flexWrap: "wrap" }}><button className="btn btn-primary" onClick={() => setInviteFor(current)}><Send size={14} /> Send invitations</button><button className="btn btn-ghost" onClick={() => { update(current.id, (e) => ({ ...e, rsvp: Math.min(e.invited, e.rsvp + Math.ceil((e.invited - e.rsvp) * 0.3)), log: [...(e.log || []), logEntry("Reminder sent to non-responders")] })); toast("Reminder sent; RSVPs updating", "blue"); }}>Send reminder</button></div></>}
          {dtab === "attendance" && <><div className="stat-row"><div className="stat" style={{ "--tc": "var(--tone-green)" }}><label>Checked in</label><b>{current.attended.toLocaleString()}</b><small>of {current.rsvp.toLocaleString()} confirmed</small></div></div>
            <Section title="QR check-in" style={{ marginTop: 14 }}><div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}><button className="btn btn-primary" onClick={() => { update(current.id, (e) => ({ ...e, attended: e.attended + 1 })); }}><QrCode size={14} /> Scan member card (+1)</button><button className="btn btn-ghost" onClick={() => { update(current.id, (e) => ({ ...e, attended: e.attended + 25 })); }}>Batch scan (+25)</button></div></Section>
            <Section title="Headcount entry" style={{ marginTop: 14 }}><div className="inline-form"><div className="field"><label>Total headcount</label><div className="input"><input type="number" value={headcount} onChange={(e) => setHeadcount(e.target.value)} placeholder={String(current.attended)} /></div></div><button className="btn btn-ghost" disabled={!headcount} onClick={() => { update(current.id, (e) => ({ ...e, attended: Number(headcount), log: [...(e.log || []), logEntry(`Headcount recorded: ${headcount}`)] })); setHeadcount(""); toast("Headcount saved"); }}>Save</button></div></Section>
            {current.status === "Scheduled" && <div style={{ marginTop: 14 }}><button className="btn btn-primary" onClick={() => { update(current.id, (e) => ({ ...e, status: "Completed", spent: e.spent || Math.round(e.budget * 0.9), log: [...(e.log || []), logEntry(`Completed with ${e.attended} attendees`)] })); toast("Event completed — report generated"); }}><CheckCircle2 size={14} /> Close event & generate report</button></div>}</>}
          {dtab === "activity" && <ActivityLog items={current.log || []} compose onCompose={(t) => log(current.id, t)} />}
        </Drawer>
      )}
      {form && <FormDrawer title={form.id ? `Edit ${form.title}` : "New event"} fields={fields} initial={form} onClose={() => setForm(null)} onSubmit={(v) => { const n = { ...v, budget: Number(v.budget), invited: Number(v.invited) }; if (form.id) update(form.id, n); else add({ ...n, spent: 0, status: "Proposed", rsvp: 0, attended: 0, agenda: ["Welcome and opening", "Resolutions"], log: [logEntry("Event proposed")] }); setForm(null); toast("Event saved"); }} />}
      {inviteFor && <FormDrawer title={`Invitations — ${inviteFor.title}`} fields={inviteFields} onClose={() => setInviteFor(null)} submitLabel="Send" onSubmit={(v) => { update(inviteFor.id, (e) => ({ ...e, invited: e.invited + Number(v.count), log: [...(e.log || []), logEntry(`${v.count} invitations sent via ${v.channel} to ${v.segment}`)] })); setInviteFor(null); toast(`${v.count} invitations queued on ${v.channel}`, "blue"); }} />}
      <ConfirmDialog open={!!confirm} {...(confirm || {})} onConfirm={(r) => { confirm.onConfirm(r); setConfirm(null); }} onCancel={() => setConfirm(null)} />
    </ModuleLayout>
  );
}
