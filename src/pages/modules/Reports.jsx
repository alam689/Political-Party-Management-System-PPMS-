import { useMemo, useState } from "react";
import { PieChart, Play, FileDown, Clock, Plus, Trash2, Printer } from "lucide-react";
import { Panel } from "../../components/ui.jsx";
import { ModuleLayout, StatusPill } from "../../components/kit/Bits.jsx";
import DataTable from "../../components/kit/DataTable.jsx";
import Drawer from "../../components/kit/Drawer.jsx";
import FormDrawer from "../../components/kit/EntityForm.jsx";
import { useCollection } from "../../context/DataContext.jsx";
import { useToast } from "../../context/ToastContext.jsx";
import { seedMembers } from "../../data/seed/members.js";
import { seedCommittees } from "../../data/seed/committees.js";
import { seedCampaigns } from "../../data/seed/campaigns.js";
import { seedVolunteers } from "../../data/seed/volunteers.js";
import { seedDonations, seedTransactions } from "../../data/seed/operations.js";
import { seedEvents, seedComplaints } from "../../data/seed/engagement.js";
import { seedConstituencies } from "../../data/seed/elections.js";
import { money, fmtDate, fmtDateTime, downloadCsv, groupBy, sum, pct, todayIso, addDays } from "../../lib/format.js";

const CATALOGUE = [
  { key: "members-district", module: "Membership", name: "Membership by district", desc: "Members, active share and fee compliance per district." },
  { key: "renewals-due", module: "Membership", name: "Renewals due", desc: "Active members with unpaid fees, with amount outstanding." },
  { key: "expiry", module: "Membership", name: "Membership expiry", desc: "Expired and suspended members by wing." },
  { key: "committee-vacancies", module: "Committees", name: "Committee vacancies", desc: "Every vacant position by committee and scope." },
  { key: "committee-tenure", module: "Committees", name: "Tenure expiry", desc: "Committees whose tenure ends within 180 days." },
  { key: "election-coverage", module: "Elections", name: "Booth coverage", desc: "Agents assigned versus booths per constituency." },
  { key: "donations-donor", module: "Finance", name: "Donations by donor", desc: "Year-to-date giving per donor with limit usage." },
  { key: "expense-cost-centre", module: "Finance", name: "Expenses by cost centre", desc: "Paid expenses grouped by committee / cost centre." },
  { key: "campaign-spend", module: "Campaigns", name: "Campaign spend", desc: "Budget, spend and reach for every campaign." },
  { key: "event-attendance", module: "Events", name: "Event attendance", desc: "Invited, confirmed and attended per event." },
  { key: "volunteer-hours", module: "Volunteers", name: "Volunteer hours", desc: "Hours logged and assignments per volunteer." },
  { key: "complaints-sla", module: "Complaints", name: "Complaint resolution", desc: "Cases by stage with SLA status." },
];

export default function Reports() {
  const toast = useToast();
  const { items: members } = useCollection("members", seedMembers, { prefix: "BD" });
  const { items: committees } = useCollection("committees", seedCommittees, { prefix: "CMT" });
  const { items: campaigns } = useCollection("campaigns", seedCampaigns, { prefix: "CMP" });
  const { items: volunteers } = useCollection("volunteers", seedVolunteers, { prefix: "VOL" });
  const { items: donations } = useCollection("donations", seedDonations, { prefix: "DON" });
  const { items: txns } = useCollection("transactions", seedTransactions, { prefix: "TXN" });
  const { items: events } = useCollection("events", seedEvents, { prefix: "EVT" });
  const { items: complaints } = useCollection("complaints", seedComplaints, { prefix: "CPL" });
  const { items: cons } = useCollection("constituencies", seedConstituencies, { prefix: "CON" });
  const { items: schedules, add: addSchedule, remove: removeSchedule } = useCollection("reportSchedules", () => [{ id: "SCH-0001", report: "Renewals due", frequency: "Weekly (Monday)", recipients: "Finance Secretary, District desks", format: "Excel", lastRun: addDays(todayIso(), -3) }, { id: "SCH-0002", report: "Committee vacancies", frequency: "Monthly (1st)", recipients: "Organising Secretary", format: "PDF", lastRun: addDays(todayIso(), -20) }], { prefix: "SCH" });
  const { items: runs, add: addRun } = useCollection("reportRuns", () => [], { prefix: "RUN" });
  const [module, setModule] = useState("All");
  const [result, setResult] = useState(null);
  const [schedForm, setSchedForm] = useState(false);

  const build = (key) => {
    const today = todayIso();
    switch (key) {
      case "members-district": return { columns: [["district", "District"], ["members", "Members"], ["active", "Active"], ["feePaid", "Fees paid"], ["compliance", "Compliance"]], rows: Object.entries(groupBy(members, (m) => m.district)).map(([district, ms]) => ({ district, members: ms.length, active: ms.filter((m) => m.status === "Active").length, feePaid: ms.filter((m) => m.feePaid).length, compliance: `${pct(ms.filter((m) => m.feePaid).length, ms.length)}%` })).sort((a, b) => b.members - a.members) };
      case "renewals-due": return { columns: [["id", "Member ID"], ["name", "Name"], ["phone", "Mobile"], ["district", "District"], ["wing", "Organisation"], ["amount", "Outstanding"]], rows: members.filter((m) => m.status === "Active" && !m.feePaid).map((m) => ({ id: m.id, name: m.name, phone: m.phone, district: m.district, wing: m.wing, amount: money(m.feeAmount, { compact: false }) })) };
      case "expiry": return { columns: [["wing", "Organisation"], ["expired", "Expired"], ["suspended", "Suspended"], ["pending", "Pending"]], rows: Object.entries(groupBy(members, (m) => m.wing)).map(([wing, ms]) => ({ wing, expired: ms.filter((m) => m.status === "Expired").length, suspended: ms.filter((m) => m.status === "Suspended").length, pending: ms.filter((m) => m.status === "Pending").length })) };
      case "committee-vacancies": return { columns: [["committee", "Committee"], ["scope", "Scope"], ["position", "Vacant position"], ["status", "Committee status"]], rows: committees.flatMap((c) => c.positions.filter((p) => !p.holder).map((p) => ({ committee: c.name, scope: c.scope, position: p.position, status: c.status }))) };
      case "committee-tenure": return { columns: [["committee", "Committee"], ["scope", "Scope"], ["tenureEnd", "Tenure ends"], ["days", "Days left"]], rows: committees.filter((c) => c.tenureEnd <= addDays(today, 180)).map((c) => ({ committee: c.name, scope: c.scope, tenureEnd: fmtDate(c.tenureEnd), days: Math.round((new Date(c.tenureEnd) - new Date()) / 86400000) })).sort((a, b) => a.days - b.days) };
      case "election-coverage": return { columns: [["name", "Constituency"], ["booths", "Booths"], ["agents", "Agents"], ["coverage", "Coverage"], ["status", "Status"]], rows: cons.map((c) => ({ name: c.name, booths: c.booths, agents: c.agentsAssigned, coverage: `${pct(c.agentsAssigned, c.booths * 2)}%`, status: c.status })) };
      case "donations-donor": return { columns: [["donor", "Donor"], ["type", "Type"], ["gifts", "Gifts"], ["total", "Total"]], rows: Object.entries(groupBy(donations.filter((d) => d.status !== "Refunded"), (d) => d.donor)).map(([donor, ds]) => ({ donor, type: ds[0].donorType, gifts: ds.length, total: money(sum(ds, (d) => d.amount), { compact: false }), n: sum(ds, (d) => d.amount) })).sort((a, b) => b.n - a.n) };
      case "expense-cost-centre": return { columns: [["committee", "Cost centre"], ["count", "Transactions"], ["total", "Paid"]], rows: Object.entries(groupBy(txns.filter((t) => t.type === "Expense" && t.status === "Paid"), (t) => t.committee)).map(([committee, ts]) => ({ committee, count: ts.length, total: money(sum(ts, (t) => t.amount), { compact: false }) })) };
      case "campaign-spend": return { columns: [["name", "Campaign"], ["status", "Status"], ["budget", "Budget"], ["spent", "Spent"], ["used", "Used"], ["reach", "Reach"]], rows: campaigns.map((c) => ({ name: c.name, status: c.status, budget: money(c.budget, { compact: false }), spent: money(c.spent, { compact: false }), used: `${pct(c.spent, c.budget)}%`, reach: sum(c.reports, (r) => r.reach) })) };
      case "event-attendance": return { columns: [["title", "Event"], ["date", "Date"], ["invited", "Invited"], ["rsvp", "Confirmed"], ["attended", "Attended"], ["status", "Status"]], rows: events.map((e) => ({ title: e.title, date: fmtDate(e.date), invited: e.invited, rsvp: e.rsvp, attended: e.attended, status: e.status })) };
      case "volunteer-hours": return { columns: [["name", "Volunteer"], ["district", "District"], ["assignments", "Assignments"], ["hours", "Hours"], ["trained", "Trained"]], rows: volunteers.map((v) => ({ name: v.name, district: v.district, assignments: v.assignments.length, hours: v.hours, trained: v.trained ? "Yes" : "No" })).sort((a, b) => b.hours - a.hours) };
      case "complaints-sla": return { columns: [["id", "Case"], ["subject", "Subject"], ["status", "Stage"], ["assignee", "Assignee"], ["sla", "SLA"]], rows: complaints.map((c) => ({ id: c.id, subject: c.subject, status: c.status, assignee: c.assignee || "—", sla: c.status === "Resolved" || c.status === "Closed" ? "Met" : addDays(c.at.slice(0, 10), c.sla) < today ? "Breached" : "On track" })) };
      default: return { columns: [], rows: [] };
    }
  };

  const run = (def) => { const r = build(def.key); setResult({ def, ...r, at: new Date().toISOString() }); addRun({ report: def.name, at: new Date().toISOString(), rows: r.rows.length, by: "Shafiqul Alam" }); };
  const filtered = CATALOGUE.filter((c) => module === "All" || c.module === module);
  const kpis = [
    { label: "Report Types", value: CATALOGUE.length, sub: "in catalogue" },
    { label: "Generated", value: runs.length, sub: "this session" },
    { label: "Scheduled", value: schedules.length, sub: "auto-runs" },
    { label: "Exports", value: "CSV · PDF", sub: "Excel via CSV" },
  ];
  const schedFields = [{ key: "report", label: "Report", type: "select", options: CATALOGUE.map((c) => c.name), required: true, span: 2 }, { key: "frequency", label: "Frequency", type: "select", options: ["Daily 07:00", "Weekly (Monday)", "Monthly (1st)", "Quarterly"], required: true }, { key: "format", label: "Format", type: "select", options: ["PDF", "Excel", "CSV"], required: true, default: "PDF" }, { key: "recipients", label: "Recipients", type: "text", required: true, span: 2, placeholder: "Roles or email addresses" }];

  return (
    <ModuleLayout moduleKey="reports" kpis={kpis} actions={<button className="btn btn-primary" onClick={() => setSchedForm(true)}><Plus size={15} /> Schedule report</button>}>
      <nav className="seg-tabs" style={{ marginBottom: 18, display: "inline-flex" }}>{["All", "Membership", "Committees", "Elections", "Finance", "Campaigns", "Events", "Volunteers", "Complaints"].map((m) => <button key={m} className={module === m ? "active" : ""} onClick={() => setModule(m)}>{m}</button>)}</nav>
      <div className="tiles" style={{ marginBottom: 20 }}>{filtered.map((c) => <button key={c.key} className="tile" style={{ "--tc": "var(--tone-violet)", textAlign: "left" }} onClick={() => run(c)}><div className="tile-ic"><PieChart size={20} /></div><h4>{c.name}</h4><p>{c.desc}</p><div className="tile-foot"><span>{c.module}</span><Play size={14} /></div></button>)}</div>
      <div className="two-col">
        <Panel title="Scheduled reports" icon={Clock} action={<span className="pill tone-teal">{schedules.length}</span>}><div className="mini-list">{schedules.map((s) => <div key={s.id} className="mini-item"><Clock size={15} style={{ color: "var(--primary)" }} /><div className="grow"><b>{s.report} · {s.frequency}</b><small>{s.format} to {s.recipients} · last run {fmtDate(s.lastRun)}</small></div><button className="btn btn-ghost danger" onClick={() => { removeSchedule(s.id); toast("Schedule removed", "rose"); }}><Trash2 size={13} /></button></div>)}</div></Panel>
        <Panel title="Recent runs" icon={Play}><div className="mini-list">{[...runs].slice(0, 8).map((r) => <div key={r.id} className="mini-item"><Play size={14} style={{ color: "var(--tone-green)" }} /><div className="grow"><b>{r.report}</b><small>{r.rows} rows · {r.by} · {fmtDateTime(r.at)}</small></div></div>)}{runs.length === 0 && <p className="muted">Run a report from the catalogue to see it here.</p>}</div></Panel>
      </div>

      {result && (
        <Drawer title={result.def.name} subtitle={`${result.def.module} · ${result.rows.length} rows · generated ${fmtDateTime(result.at)}`} badge={<StatusPill value="Ready" map={{ Ready: "green" }} />} onClose={() => setResult(null)} width={860}
          footer={<><button className="btn btn-ghost" onClick={() => window.print()}><Printer size={15} /> Print / PDF</button><span className="drawer-foot-spacer" /><button className="btn btn-primary" onClick={() => downloadCsv(`${result.def.key}-${todayIso()}.csv`, result.rows, result.columns.map(([key, label]) => ({ key, label })))}><FileDown size={15} /> Export CSV</button></>}
        >
          <DataTable columns={result.columns.map(([key, label]) => ({ key, label, align: typeof result.rows[0]?.[key] === "number" ? "right" : "left" }))} rows={result.rows.map((r, i) => ({ ...r, __id: i }))} rowKey="__id" searchKeys={result.columns.map(([k]) => k)} pageSize={15} dense />
        </Drawer>
      )}
      {schedForm && <FormDrawer title="Schedule a report" fields={schedFields} onClose={() => setSchedForm(false)} onSubmit={(v) => { addSchedule({ ...v, lastRun: "" }); setSchedForm(false); toast("Schedule saved"); }} />}
    </ModuleLayout>
  );
}
