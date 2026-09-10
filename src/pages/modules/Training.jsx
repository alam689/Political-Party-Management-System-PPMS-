import { useMemo, useState } from "react";
import { Plus, GraduationCap, CalendarDays, Users, Award, CheckCircle2, BookOpen, UserPlus, QrCode } from "lucide-react";
import { Panel } from "../../components/ui.jsx";
import { ModuleLayout, StatusPill, DetailGrid, Section, ProgressBar } from "../../components/kit/Bits.jsx";
import DataTable from "../../components/kit/DataTable.jsx";
import Drawer from "../../components/kit/Drawer.jsx";
import FormDrawer from "../../components/kit/EntityForm.jsx";
import Calendar from "../../components/kit/Calendar.jsx";
import { useCollection } from "../../context/DataContext.jsx";
import { useToast } from "../../context/ToastContext.jsx";
import { seedCourses, seedSessions, seedEnrolments, COURSE_CATEGORIES, SESSION_TONE } from "../../data/seed/operations.js";
import { seedMembers } from "../../data/seed/members.js";
import { DISTRICTS } from "../../data/geo.js";
import { fmtDate, todayIso, addDays, pct } from "../../lib/format.js";

export default function Training() {
  const toast = useToast();
  const { items: courses, add: addCourse } = useCollection("courses", seedCourses, { prefix: "CRS" });
  const { items: sessions, add: addSession, update: updateSession } = useCollection("sessions", seedSessions, { prefix: "SES" });
  const { items: enrolments, add: addEnrolment, update: updateEnrolment } = useCollection("enrolments", seedEnrolments, { prefix: "ENR" });
  const { items: members } = useCollection("members", seedMembers, { prefix: "BD" });
  const [view, setView] = useState("courses");
  const [openCourse, setOpenCourse] = useState(null);
  const [openSession, setOpenSession] = useState(null);
  const [courseForm, setCourseForm] = useState(false);
  const [sessionForm, setSessionForm] = useState(null);
  const [enrolFor, setEnrolFor] = useState(null);
  const [scoreFor, setScoreFor] = useState(null);

  const today = todayIso();
  const kpis = [
    { label: "Courses", value: courses.length, sub: `${COURSE_CATEGORIES.length} categories` },
    { label: "Enrolled", value: enrolments.length, sub: `${sessions.reduce((s, x) => s + x.enrolled, 0)} seats booked` },
    { label: "Certificates", value: enrolments.filter((e) => e.certificateNo).length, sub: `${pct(enrolments.filter((e) => e.passed).length, enrolments.filter((e) => e.score !== null).length)}% pass rate`, tone: "green" },
    { label: "Upcoming Sessions", value: sessions.filter((s) => s.status === "Scheduled" && s.date >= today).length, sub: "scheduled" },
  ];
  const course = openCourse ? courses.find((c) => c.id === openCourse) : null;
  const session = openSession ? sessions.find((s) => s.id === openSession) : null;
  const sessionEnrol = session ? enrolments.filter((e) => e.sessionId === session.id) : [];

  const courseFields = [{ key: "title", label: "Course title", type: "text", required: true, span: 2 }, { key: "category", label: "Category", type: "select", options: COURSE_CATEGORIES, required: true }, { key: "level", label: "Level", type: "select", options: ["Foundation", "Intermediate", "Advanced"], required: true, default: "Foundation" }, { key: "hours", label: "Duration (hours)", type: "number", min: 1, required: true, default: 4 }, { key: "passMark", label: "Pass mark (%)", type: "number", min: 1, max: 100, default: 60 }, { key: "modulesText", label: "Modules (comma separated)", type: "text", span: 2, default: "Introduction, Practice, Assessment" }];
  const sessionFields = [{ key: "course", label: "Course", type: "select", options: courses.map((c) => c.title), required: true, span: 2 }, { key: "date", label: "Date", type: "date", required: true, default: addDays(todayIso(), 10) }, { key: "time", label: "Time", type: "time", default: "10:00" }, { key: "district", label: "District", type: "select", options: Object.values(DISTRICTS).flat().sort(), required: true }, { key: "venue", label: "Venue", type: "text", required: true }, { key: "trainer", label: "Trainer", type: "text", required: true }, { key: "capacity", label: "Capacity", type: "number", min: 1, default: 40 }];
  const enrolFields = [{ key: "member", label: "Member", type: "select", options: members.filter((m) => m.status === "Active").map((m) => `${m.name} (${m.id})`), required: true, span: 2 }];
  const scoreFields = [{ key: "score", label: "Assessment score (%)", type: "number", min: 0, max: 100, required: true }];

  const sessionColumns = [
    { key: "course", label: "Session", render: (s) => <><b>{s.course}</b><span className="cell-sub">{s.id} · {s.trainer}</span></> },
    { key: "date", label: "When", render: (s) => <>{fmtDate(s.date)}<span className="cell-sub">{s.time}</span></> },
    { key: "district", label: "Where", render: (s) => <>{s.venue}<span className="cell-sub">{s.district}</span></> },
    { key: "enrolled", label: "Seats", render: (s) => <div className="check-progress"><ProgressBar value={s.enrolled} max={s.capacity} /><small>{s.enrolled}/{s.capacity}</small></div>, sortValue: (s) => s.enrolled / s.capacity },
    { key: "attended", label: "Attended", align: "right", render: (s) => (s.status === "Completed" ? s.attended : "—") },
    { key: "status", label: "Status", render: (s) => <StatusPill value={s.status} map={SESSION_TONE} /> },
  ];
  const enrolColumns = [
    { key: "member", label: "Learner", render: (e) => <><b>{e.member}</b><span className="cell-sub">{e.memberId}</span></> },
    { key: "session", label: "Course", render: (e) => <>{e.session}<span className="cell-sub">{fmtDate(e.date)}</span></> },
    { key: "attended", label: "Attended", render: (e) => (e.attended ? <span className="pill tone-green">Yes</span> : <span className="muted">—</span>), sortValue: (e) => (e.attended ? 1 : 0) },
    { key: "score", label: "Score", align: "right", render: (e) => (e.score !== null ? `${e.score}%` : "—") },
    { key: "certificateNo", label: "Certificate", render: (e) => (e.certificateNo ? <span className="pill tone-green"><Award size={11} /> {e.certificateNo}</span> : e.attended ? <button className="btn btn-ghost" style={{ padding: "4px 9px" }} onClick={(ev) => { ev.stopPropagation(); setScoreFor(e); }}>Record score</button> : <span className="muted">—</span>) },
  ];

  return (
    <ModuleLayout moduleKey="training" kpis={kpis} actions={<><button className="btn btn-ghost" onClick={() => setSessionForm({})}><CalendarDays size={15} /> Schedule session</button><button className="btn btn-primary" onClick={() => setCourseForm(true)}><Plus size={15} /> New course</button></>}>
      <nav className="seg-tabs" style={{ marginBottom: 18, display: "inline-flex" }}>
        {[["courses", `Courses (${courses.length})`], ["calendar", "Training calendar"], ["sessions", `Sessions (${sessions.length})`], ["enrolments", `Enrolments (${enrolments.length})`]].map(([k, l]) => <button key={k} className={view === k ? "active" : ""} onClick={() => setView(k)}>{l}</button>)}
      </nav>
      {view === "courses" && <div className="tiles">{courses.map((c) => <button key={c.id} className="tile" style={{ "--tc": "var(--tone-teal)", textAlign: "left" }} onClick={() => setOpenCourse(c.id)}><div className="tile-ic"><BookOpen size={20} /></div><h4>{c.title}</h4><p>{c.category} · {c.level} · {c.hours} h</p><div style={{ display: "flex", gap: 6, marginTop: 12, flexWrap: "wrap" }}><span className="pill tone-teal">{sessions.filter((s) => s.courseId === c.id).length} sessions</span><span className="pill tone-green"><Award size={11} /> {enrolments.filter((e) => e.session === c.title && e.certificateNo).length} certified</span></div></button>)}</div>}
      {view === "calendar" && <Panel title="Training Calendar" icon={CalendarDays}><Calendar events={sessions.filter((s) => s.status !== "Cancelled").map((s) => ({ id: s.id, date: s.date, title: `${s.time} ${s.course}`, tone: SESSION_TONE[s.status] }))} onSelectEvent={(e) => setOpenSession(e.id)} onSelectDay={(d) => setSessionForm({ date: d })} /></Panel>}
      {view === "sessions" && <section className="panel"><div className="panel-head"><h3><CalendarDays size={17} /> Sessions</h3></div><DataTable columns={sessionColumns} rows={sessions} searchKeys={["course", "trainer", "venue", "district"]} filters={[{ key: "status", label: "Status", options: Object.keys(SESSION_TONE) }, { key: "district", label: "District" }]} onRowClick={(s) => setOpenSession(s.id)} defaultSort={{ key: "date", dir: "desc" }} /></section>}
      {view === "enrolments" && <section className="panel"><div className="panel-head"><h3><Users size={17} /> Learner Records</h3></div><DataTable columns={enrolColumns} rows={enrolments} searchKeys={["member", "memberId", "session", "certificateNo"]} filters={[{ key: "session", label: "Course" }, { key: "attended", label: "Attended", options: ["true", "false"] }]} defaultSort={{ key: "date", dir: "desc" }} /></section>}

      {course && (
        <Drawer title={course.title} subtitle={`${course.id} · ${course.category} · ${course.level} · ${course.hours} hours`} badge={<span className="pill tone-green">Pass mark {course.passMark}%</span>} onClose={() => setOpenCourse(null)} footer={<><span className="drawer-foot-spacer" /><button className="btn btn-primary" onClick={() => { setSessionForm({ course: course.title }); }}><CalendarDays size={15} /> Schedule session</button></>}>
          <Section title="Modules"><div className="mini-list">{course.modules.map((m, i) => <div key={i} className="mini-item"><span className="cfg-order" style={{ width: 22, height: 22, fontSize: 11 }}>{i + 1}</span><div className="grow"><b>{m}</b></div></div>)}</div></Section>
          <Section title="Sessions" style={{ marginTop: 14 }}><div className="mini-list">{sessions.filter((s) => s.courseId === course.id).map((s) => <div key={s.id} className="mini-item"><CalendarDays size={15} style={{ color: "var(--primary)" }} /><div className="grow"><b>{fmtDate(s.date)} · {s.district}</b><small>{s.trainer} · {s.enrolled}/{s.capacity} seats</small></div><StatusPill value={s.status} map={SESSION_TONE} /><button className="btn btn-ghost" onClick={() => { setOpenCourse(null); setOpenSession(s.id); }}>Open</button></div>)}{sessions.filter((s) => s.courseId === course.id).length === 0 && <p className="muted">No sessions scheduled.</p>}</div></Section>
        </Drawer>
      )}
      {session && (
        <Drawer title={session.course} subtitle={`${session.id} · ${fmtDate(session.date)} ${session.time} · ${session.venue}, ${session.district} · trainer ${session.trainer}`} badge={<StatusPill value={session.status} map={SESSION_TONE} />} onClose={() => setOpenSession(null)}
          footer={<>{session.status === "Scheduled" && <button className="btn btn-ghost" onClick={() => setEnrolFor(session)}><UserPlus size={15} /> Enrol member</button>}<span className="drawer-foot-spacer" />{session.status === "Scheduled" && <><button className="btn btn-ghost" onClick={() => { updateEnrolment; sessionEnrol.forEach((e) => updateEnrolment(e.id, { attended: true })); updateSession(session.id, { attended: sessionEnrol.length }); toast("QR attendance recorded", "blue"); }}><QrCode size={15} /> QR attendance</button><button className="btn btn-primary" onClick={() => { updateSession(session.id, { status: "Completed", attended: session.attended || sessionEnrol.filter((e) => e.attended).length }); toast("Session completed — assessments open"); }}><CheckCircle2 size={15} /> Complete session</button></>}</>}
        >
          <div className="stat-row"><div className="stat"><label>Capacity</label><b>{session.capacity}</b></div><div className="stat"><label>Enrolled</label><b>{session.enrolled}</b></div><div className="stat" style={{ "--tc": "var(--tone-green)" }}><label>Attended</label><b>{session.attended}</b></div></div>
          <Section title="Learners" style={{ marginTop: 14 }}><div className="mini-list">{sessionEnrol.map((e) => <div key={e.id} className="mini-item"><Users size={15} style={{ color: e.attended ? "var(--tone-green)" : "var(--text-faint)" }} /><div className="grow"><b>{e.member}</b><small>{e.memberId}{e.score !== null ? ` · ${e.score}%` : ""}</small></div>{e.certificateNo ? <span className="pill tone-green"><Award size={11} /> Certified</span> : e.attended ? <button className="btn btn-ghost" onClick={() => setScoreFor(e)}>Score</button> : <button className="btn btn-ghost" onClick={() => updateEnrolment(e.id, { attended: true })}>Mark present</button>}</div>)}{sessionEnrol.length === 0 && <p className="muted">No learners enrolled in this session record yet.</p>}</div></Section>
        </Drawer>
      )}
      {courseForm && <FormDrawer title="New course" fields={courseFields} onClose={() => setCourseForm(false)} onSubmit={(v) => { addCourse({ title: v.title, category: v.category, level: v.level, hours: Number(v.hours), passMark: Number(v.passMark), modules: v.modulesText.split(",").map((x) => x.trim()).filter(Boolean), certificate: true, active: true }); setCourseForm(false); toast("Course published"); }} />}
      {sessionForm && <FormDrawer title="Schedule session" fields={sessionFields} initial={sessionForm} onClose={() => setSessionForm(null)} onSubmit={(v) => { const c = courses.find((x) => x.title === v.course); const s = addSession({ ...v, courseId: c?.id || "", capacity: Number(v.capacity), enrolled: 0, attended: 0, status: "Scheduled", log: [] }); setSessionForm(null); setOpenSession(s.id); toast("Session scheduled — calendar updated"); }} />}
      {enrolFor && <FormDrawer title={`Enrol in ${enrolFor.course}`} fields={enrolFields} onClose={() => setEnrolFor(null)} submitLabel="Enrol" onSubmit={(v) => { const m = members.find((x) => v.member.endsWith(`(${x.id})`)); addEnrolment({ sessionId: enrolFor.id, session: enrolFor.course, date: enrolFor.date, member: m?.name || v.member, memberId: m?.id || "", attended: false, score: null, passed: false, certificateNo: "" }); updateSession(enrolFor.id, { enrolled: enrolFor.enrolled + 1 }); setEnrolFor(null); toast("Enrolled — confirmation sent"); }} />}
      {scoreFor && <FormDrawer title={`Assessment — ${scoreFor.member}`} fields={scoreFields} onClose={() => setScoreFor(null)} submitLabel="Record" onSubmit={(v) => { const score = Number(v.score); const c = courses.find((x) => x.title === scoreFor.session); const passed = score >= (c?.passMark || 60); updateEnrolment(scoreFor.id, { score, passed, certificateNo: passed ? `CERT-${todayIso().slice(0, 4)}-${String(enrolments.length + 100).padStart(5, "0")}` : "" }); setScoreFor(null); toast(passed ? "Passed — certificate issued" : "Recorded — below pass mark", passed ? "green" : "amber"); }} />}
    </ModuleLayout>
  );
}
