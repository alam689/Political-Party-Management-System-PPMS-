import { useMemo, useState } from "react";
import { Plus, HeartHandshake, ClipboardList, GraduationCap, CheckCircle2, XCircle, Pencil, QrCode, Award } from "lucide-react";
import { Panel } from "../../components/ui.jsx";
import { ModuleLayout, StatusPill, DetailGrid, Section, ActivityLog, logEntry } from "../../components/kit/Bits.jsx";
import DataTable from "../../components/kit/DataTable.jsx";
import Drawer, { Avatar } from "../../components/kit/Drawer.jsx";
import FormDrawer from "../../components/kit/EntityForm.jsx";
import { BarList } from "../../components/kit/Charts.jsx";
import { useCollection } from "../../context/DataContext.jsx";
import { useToast } from "../../context/ToastContext.jsx";
import { seedVolunteers, AVAILABILITY, VOL_STATUS, VOL_STATUS_TONE, ASSIGN_TONE } from "../../data/seed/volunteers.js";
import { SKILLS } from "../../data/registration.js";
import { DISTRICTS, GENDERS } from "../../data/geo.js";
import { fmtDate, todayIso, countBy, sum } from "../../lib/format.js";

const ACCENT = "#2f8f6b";

export default function Volunteers() {
  const toast = useToast();
  const { items: vols, add, update } = useCollection("volunteers", seedVolunteers, { prefix: "VOL" });
  const [view, setView] = useState("pool");
  const [open, setOpen] = useState(null);
  const [dtab, setDtab] = useState("profile");
  const [form, setForm] = useState(null);
  const [assignFor, setAssignFor] = useState(null);

  const kpis = [
    { label: "Registered", value: vols.length, sub: "volunteers" },
    { label: "On Assignment", value: vols.filter((v) => v.status === "On assignment").length, sub: "deployed now", tone: "blue" },
    { label: "Trained", value: vols.filter((v) => v.trained).length, sub: "certified", tone: "green" },
    { label: "Hours Logged", value: sum(vols, (v) => v.hours).toLocaleString(), sub: `${vols.filter((v) => v.coordinator).length} coordinators` },
  ];
  const current = open ? vols.find((v) => v.id === open) : null;
  const allAssignments = useMemo(() => vols.flatMap((v) => v.assignments.map((a) => ({ ...a, volunteer: v.name, vid: v.id, district: v.district }))), [vols]);
  const skillCounts = useMemo(() => Object.entries(countBy(vols.flatMap((v) => v.skills), (s) => s)).sort((a, b) => b[1] - a[1]).slice(0, 8).map(([label, value]) => ({ label, value })), [vols]);
  const titles = useMemo(() => Array.from(new Set(allAssignments.map((a) => a.title))), [allAssignments]);

  const fields = [
    { key: "name", label: "Full name", type: "text", required: true, span: 2 },
    { key: "gender", label: "Gender", type: "select", options: GENDERS },
    { key: "phone", label: "Mobile", type: "tel", required: true },
    { key: "district", label: "District", type: "select", options: Object.values(DISTRICTS).flat().sort(), required: true },
    { key: "thana", label: "Thana", type: "text", required: true },
    { key: "availability", label: "Availability", type: "select", options: AVAILABILITY, required: true },
    { key: "status", label: "Status", type: "select", options: VOL_STATUS, default: "Active" },
    { key: "coordinator", label: "Field coordinator", type: "checkbox" },
    { key: "skills", label: "Skills", type: "multiselect", options: SKILLS, span: 2, max: 6 },
  ];
  const assignFields = [
    { key: "title", label: "Campaign / event", type: "select", options: titles, allowCustom: true, required: true, span: 2 },
    { key: "kind", label: "Type", type: "select", options: ["Campaign", "Event", "Training", "Relief"], required: true, default: "Campaign" },
    { key: "from", label: "From", type: "date", required: true, default: todayIso() },
    { key: "to", label: "To", type: "date", required: true, default: todayIso() },
  ];

  const setAssignment = (vid, aid, patch, text) => update(vid, (v) => {
    const assignments = v.assignments.map((a) => (a.id === aid ? { ...a, ...patch } : a));
    const hours = assignments.reduce((s, a) => s + (a.hours || 0), 0);
    const status = assignments.some((a) => a.status === "Assigned" || a.status === "Checked in") ? "On assignment" : v.status === "Inactive" ? "Inactive" : "Active";
    return { ...v, assignments, hours, status, log: [...(v.log || []), logEntry(text)] };
  });

  const columns = [
    { key: "name", label: "Volunteer", render: (v) => <div className="cell-main"><Avatar name={v.name} tone={ACCENT} size={34} /><div><b>{v.name}</b><small>{v.id} · {v.phone}</small></div></div> },
    { key: "district", label: "Location", render: (v) => <>{v.thana}<span className="cell-sub">{v.district}</span></> },
    { key: "skills", label: "Skills", sortable: false, render: (v) => <div style={{ display: "flex", gap: 4, flexWrap: "wrap" }}>{v.skills.slice(0, 3).map((s) => <span key={s} className="pill tone-teal">{s}</span>)}</div> },
    { key: "availability", label: "Availability" },
    { key: "hours", label: "Hours", align: "right", render: (v) => <span className="num">{v.hours}</span> },
    { key: "trained", label: "Trained", render: (v) => (v.trained ? <span className="pill tone-green"><Award size={11} /> Yes</span> : <span className="pill tone-amber">No</span>), sortValue: (v) => (v.trained ? 1 : 0) },
    { key: "status", label: "Status", render: (v) => <StatusPill value={v.status} map={VOL_STATUS_TONE} /> },
  ];
  const asgColumns = [
    { key: "title", label: "Assignment", render: (a) => <><b>{a.title}</b><span className="cell-sub">{a.kind}</span></> },
    { key: "volunteer", label: "Volunteer", render: (a) => <>{a.volunteer}<span className="cell-sub">{a.district}</span></> },
    { key: "from", label: "From", render: (a) => fmtDate(a.from) },
    { key: "hours", label: "Hours", align: "right" },
    { key: "status", label: "Status", render: (a) => <StatusPill value={a.status} map={ASSIGN_TONE} /> },
    { key: "act", label: "", sortable: false, align: "right", stop: true, render: (a) => a.status === "Assigned" ? <div style={{ display: "flex", gap: 4, justifyContent: "flex-end" }}><button className="btn btn-ghost" style={{ padding: "5px 9px" }} onClick={() => { setAssignment(a.vid, a.id, { status: "Checked in" }, `Checked in at ${a.title}`); toast("Checked in via QR", "blue"); }}><QrCode size={13} /> Check in</button></div>
      : a.status === "Checked in" ? <button className="btn btn-primary" style={{ padding: "5px 9px" }} onClick={() => { setAssignment(a.vid, a.id, { status: "Completed", hours: 6 }, `Completed ${a.title} (6 h)`); toast("Assignment completed — 6 hours logged"); }}><CheckCircle2 size={13} /> Complete</button> : null },
  ];

  return (
    <ModuleLayout moduleKey="volunteers" kpis={kpis} actions={<button className="btn btn-primary" onClick={() => setForm({})}><Plus size={15} /> New volunteer</button>}>
      <nav className="seg-tabs" style={{ marginBottom: 18, display: "inline-flex" }}>
        {[["pool", `Pool (${vols.length})`], ["assignments", `Assignments (${allAssignments.filter((a) => a.status !== "Completed" && a.status !== "Declined").length} open)`], ["training", "Training & skills"]].map(([k, l]) => <button key={k} className={view === k ? "active" : ""} onClick={() => setView(k)}>{l}</button>)}
      </nav>

      {view === "pool" && <section className="panel"><div className="panel-head"><h3><HeartHandshake size={17} /> Volunteer Pool</h3></div>
        <DataTable columns={columns} rows={vols} searchKeys={["name", "id", "phone", (v) => v.skills.join(" ")]} searchPlaceholder="Search name, phone, skill…" filters={[{ key: "district", label: "District" }, { key: "availability", label: "Availability", options: AVAILABILITY }, { key: "status", label: "Status", options: VOL_STATUS }]} onRowClick={(v) => { setOpen(v.id); setDtab("profile"); }} selectable bulk={(ids, clear) => <><button className="btn btn-primary" onClick={() => { setAssignFor(ids); clear(); }}><ClipboardList size={14} /> Assign to campaign / event</button></>} /></section>}

      {view === "assignments" && <section className="panel"><div className="panel-head"><h3><ClipboardList size={17} /> Assignments</h3></div>
        <DataTable columns={asgColumns} rows={allAssignments} rowKey="id" searchKeys={["title", "volunteer"]} filters={[{ key: "status", label: "Status", options: Object.keys(ASSIGN_TONE) }, { key: "kind", label: "Type" }]} defaultSort={{ key: "from", dir: "desc" }} onRowClick={(a) => { setOpen(a.vid); setDtab("assignments"); }} /></section>}

      {view === "training" && <div className="two-col">
        <Panel title="Skills in the pool" icon={Award}><BarList data={skillCounts} /></Panel>
        <Panel title="Training status" icon={GraduationCap} action={<span className="pill tone-green">{vols.filter((v) => v.trained).length} certified</span>}>
          <div className="mini-list" style={{ maxHeight: 460, overflowY: "auto" }}>
            {vols.filter((v) => !v.trained).slice(0, 30).map((v) => <div key={v.id} className="mini-item"><Avatar name={v.name} tone={ACCENT} size={28} /><div className="grow"><b>{v.name}</b><small>{v.district} · {v.availability}</small></div><button className="btn btn-ghost" onClick={() => { update(v.id, (x) => ({ ...x, trained: true, certifications: [...x.certifications, { name: "Volunteer Foundations", date: todayIso() }], log: [...(x.log || []), logEntry("Certified: Volunteer Foundations")] })); toast(`${v.name} certified`); }}><Award size={13} /> Certify</button></div>)}
          </div>
        </Panel>
      </div>}

      {current && (
        <Drawer title={current.name} subtitle={`${current.id} · ${current.thana}, ${current.district} · ${current.phone}`} avatar={<Avatar name={current.name} tone={ACCENT} />} badge={<StatusPill value={current.status} map={VOL_STATUS_TONE} />} onClose={() => setOpen(null)}
          tabs={[{ key: "profile", label: "Profile" }, { key: "assignments", label: "Assignments", count: current.assignments.length }, { key: "activity", label: "Activity", count: (current.log || []).length }]} tab={dtab} onTab={setDtab}
          meta={<>{current.skills.map((s) => <span key={s} className="pill tone-teal">{s}</span>)}{current.coordinator && <span className="pill tone-violet">Coordinator</span>}</>}
          footer={<><button className="btn btn-ghost" onClick={() => setForm(current)}><Pencil size={15} /> Edit</button><span className="drawer-foot-spacer" /><button className="btn btn-primary" onClick={() => setAssignFor([current.id])}><ClipboardList size={15} /> Assign</button></>}
        >
          {dtab === "profile" && <><div className="stat-row"><div className="stat"><label>Hours</label><b>{current.hours}</b></div><div className="stat"><label>Rating</label><b>{"★".repeat(current.rating)}</b></div><div className="stat"><label>Availability</label><b style={{ fontSize: 15 }}>{current.availability}</b></div></div><div style={{ marginTop: 16 }}><DetailGrid rows={[["Gender", current.gender], ["Mobile", current.phone], ["Trained", current.trained ? "Yes" : "No"], ["Certifications", current.certifications.map((c) => `${c.name} (${fmtDate(c.date)})`).join(", ")]]} /></div></>}
          {dtab === "assignments" && <div className="mini-list">{current.assignments.length ? [...current.assignments].reverse().map((a) => <div key={a.id} className="mini-item"><ClipboardList size={15} style={{ color: "var(--primary)" }} /><div className="grow"><b>{a.title}</b><small>{a.kind} · {fmtDate(a.from)} · {a.hours} h</small></div><StatusPill value={a.status} map={ASSIGN_TONE} />{a.status === "Assigned" && <button className="btn btn-ghost danger" onClick={() => setAssignment(current.id, a.id, { status: "Declined" }, `Declined ${a.title}`)}><XCircle size={13} /></button>}</div>) : <p className="muted">No assignments yet.</p>}</div>}
          {dtab === "activity" && <ActivityLog items={current.log || []} compose onCompose={(t) => update(current.id, (v) => ({ ...v, log: [...(v.log || []), logEntry(t)] }))} />}
        </Drawer>
      )}
      {form && <FormDrawer title={form.id ? `Edit ${form.name}` : "New volunteer"} fields={fields} initial={form} onClose={() => setForm(null)} onSubmit={(v) => { if (form.id) update(form.id, v); else add({ ...v, skills: v.skills || [], trained: false, certifications: [], hours: 0, rating: 3, assignments: [], log: [logEntry("Volunteer registered")] }); setForm(null); toast("Volunteer saved"); }} />}
      {assignFor && <FormDrawer title={`Assign ${assignFor.length} volunteer${assignFor.length > 1 ? "s" : ""}`} fields={assignFields} onClose={() => setAssignFor(null)} submitLabel="Assign" onSubmit={(v) => { assignFor.forEach((id) => update(id, (x) => ({ ...x, status: "On assignment", assignments: [...x.assignments, { id: `ASG-${Date.now().toString(36)}-${id}`, ...v, status: "Assigned", hours: 0 }], log: [...(x.log || []), logEntry(`Assigned to ${v.title}`)] }))); toast(`${assignFor.length} assigned to ${v.title} — notifications sent`); setAssignFor(null); }} />}
    </ModuleLayout>
  );
}
