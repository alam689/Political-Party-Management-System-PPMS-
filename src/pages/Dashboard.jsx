import { useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { CalendarDays, Zap, Users, Landmark, Network, Flag, UserPlus, HandCoins, Megaphone, AlertTriangle, ListTodo, CalendarCheck, Store } from "lucide-react";
import { KpiStrip, Panel, Delta } from "../components/ui.jsx";
import { useCollection } from "../context/DataContext.jsx";
import { useRegistrations } from "../context/RegistrationContext.jsx";
import { seedMembers } from "../data/seed/members.js";
import { seedCommittees } from "../data/seed/committees.js";
import { seedWings } from "../data/seed/wings.js";
import { seedCampaigns } from "../data/seed/campaigns.js";
import { seedDonations, seedTasks } from "../data/seed/operations.js";
import { seedComplaints, seedEvents } from "../data/seed/engagement.js";
import { seedOrders } from "../data/seed/marketplace.js";
import { SCOPES } from "../data/committees.js";
import { money, sum, pct, relTime, todayIso, num, addDays } from "../lib/format.js";

export default function Dashboard() {
  const navigate = useNavigate();
  const { apps } = useRegistrations();
  const { items: members } = useCollection("members", seedMembers, { prefix: "BD" });
  const { items: committees } = useCollection("committees", seedCommittees, { prefix: "CMT" });
  const { items: wings } = useCollection("wings", seedWings, { prefix: "WNG" });
  const { items: campaigns } = useCollection("campaigns", seedCampaigns, { prefix: "CMP" });
  const { items: donations } = useCollection("donations", seedDonations, { prefix: "DON" });
  const { items: payments } = useCollection("payments", () => [], { prefix: "PAY" });
  const { items: complaints } = useCollection("complaints", seedComplaints, { prefix: "CPL" });
  const { items: tasks } = useCollection("tasks", seedTasks, { prefix: "TSK" });
  const { items: events } = useCollection("events", seedEvents, { prefix: "EVT" });
  const { items: orders } = useCollection("orders", seedOrders, { prefix: "ORD" });

  const today = todayIso(), month = today.slice(0, 7);
  const raised = sum(donations.filter((d) => d.status !== "Refunded"), (d) => d.amount) + sum(payments, (p) => p.amount);
  const reach = sum(campaigns.flatMap((c) => c.reports), (r) => r.reach);
  const kpis = [
    { label: "Total Members", value: num(members.length), sub: `${members.filter((m) => m.status === "Active").length} active`, delta: `+${members.filter((m) => m.joined === today.slice(0, 4)).length} this year`, dir: "up" },
    { label: "Active Committees", value: num(committees.filter((c) => c.status === "In Tenure").length), sub: `${committees.length} registered`, delta: `${committees.filter((c) => c.status === "Renewal Due").length} renewals due`, dir: "up" },
    { label: "Funds Raised (YTD)", value: money(raised), sub: `${new Set(donations.map((d) => d.donorId)).size} donors`, delta: `${donations.filter((d) => d.status === "Flagged").length} flagged`, dir: "up" },
    { label: "Campaign Reach", value: reach >= 1e6 ? `${(reach / 1e6).toFixed(1)}M` : num(reach), sub: `${campaigns.filter((c) => c.status === "Running").length} campaigns running`, delta: `${sum(campaigns, (c) => c.reports.length)} reports`, dir: "up" },
  ];

  const activity = useMemo(() => {
    const items = [];
    apps.slice(0, 3).forEach((a) => items.push({ icon: UserPlus, tone: "blue", title: `${a.form.fullName} applied for membership`, sub: `Registration · ${a.status} · ${a.form.pDistrict}`, at: a.submittedAt, to: "/members/registration" }));
    committees.filter((c) => c.status === "Renewal Due").slice(0, 2).forEach((c) => items.push({ icon: Network, tone: "amber", title: `${c.name} renewal due`, sub: `Committees · tenure ends ${c.tenureEnd}`, at: c.tenureEnd, to: "/committees" }));
    donations.filter((d) => d.status === "Flagged").slice(0, 2).forEach((d) => items.push({ icon: HandCoins, tone: "rose", title: `${money(d.amount, { compact: false })} donation flagged`, sub: `Donations · ${d.flags[0]}`, at: d.date, to: "/donations" }));
    campaigns.filter((c) => c.status === "Running").slice(0, 2).forEach((c) => items.push({ icon: Megaphone, tone: "green", title: `Campaign '${c.name}' running`, sub: `Campaigns · ${c.targetAreas.length} districts · ${pct(c.spent, c.budget)}% budget used`, at: c.start, to: "/campaigns" }));
    complaints.filter((c) => c.priority === "High" && c.status !== "Closed").slice(0, 2).forEach((c) => items.push({ icon: AlertTriangle, tone: "rose", title: c.subject, sub: `Complaints · ${c.status} · ${c.area}`, at: c.at, to: "/complaints" }));
    orders.filter((o) => o.status === "Placed").slice(0, 1).forEach((o) => items.push({ icon: Store, tone: "amber", title: `New marketplace order ${o.id}`, sub: `Marketplace · ${o.shop} · ${money(o.total, { compact: false })}`, at: o.at, to: "/marketplace" }));
    return items.sort((a, b) => String(b.at).localeCompare(String(a.at))).slice(0, 7);
  }, [apps, committees, donations, campaigns, complaints, orders]);

  const coverage = SCOPES.map((s) => { const cs = committees.filter((c) => c.scope === s); const total = sum(cs, (c) => c.positions.length); return { label: s, value: sum(cs, (c) => c.positions.filter((p) => p.holder).length), total }; }).filter((x) => x.total > 0).slice(0, 6);
  const feeMonth = sum(payments.filter((p) => (p.date || "").startsWith(month) && p.purpose === "Membership fee"), (p) => p.amount) + sum(members.flatMap((m) => m.payments || []).filter((p) => (p.date || "").startsWith(month)), (p) => p.amount);
  const feeTarget = Math.max(1, sum(members.filter((m) => !m.feePaid), (m) => m.feeAmount) + feeMonth);
  const myTasks = tasks.filter((t) => t.status !== "Done" && t.due <= addDays(today, 7));
  const upcoming = events.filter((e) => e.date >= today && e.status !== "Cancelled").sort((a, b) => a.date.localeCompare(b.date)).slice(0, 4);

  return (
    <div className="fade-in">
      <div className="greeting">
        <div>
          <h1>Good afternoon, Shafiqul 👋</h1>
          <div className="date"><CalendarDays size={15} />{new Date().toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long", year: "numeric" })} · Central Secretariat</div>
        </div>
        <button className="btn btn-primary" onClick={() => navigate("/register?mode=admin")}><Zap size={15} /> Register a member</button>
      </div>

      <KpiStrip items={kpis} />

      <div className="two-col">
        <Panel title="Needs attention" action={<span className="pill tone-teal">Live</span>}>
          <ul>
            {activity.map((a, i) => (
              <li key={i} className="feed-row" style={{ "--tc": `var(--tone-${a.tone})`, cursor: "pointer" }} onClick={() => navigate(a.to)}>
                <div className="feed-ic"><a.icon size={16} /></div>
                <div className="feed-body"><b>{a.title}</b><p>{a.sub}</p></div>
                <span className="feed-time">{relTime(a.at)}</span>
              </li>
            ))}
          </ul>
        </Panel>

        <div style={{ display: "grid", gap: 20 }}>
          <Panel title="Committee Coverage" icon={Network}>
            <ul style={{ display: "grid", gap: 14 }}>
              {coverage.map((c) => (
                <li key={c.label}>
                  <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12.5, marginBottom: 6 }}><span style={{ color: "var(--text-muted)" }}>{c.label}</span><b style={{ fontSize: 12.5 }}>{c.value} / {c.total} positions</b></div>
                  <div className="progress"><span style={{ width: `${pct(c.value, c.total)}%` }} /></div>
                </li>
              ))}
            </ul>
          </Panel>
          <Panel title="Fee Collection" icon={Landmark}>
            <div style={{ display: "flex", alignItems: "baseline", gap: 10 }}><span className="kpi-value" style={{ fontSize: 28 }}>{money(feeMonth)}</span><Delta value={`${pct(feeMonth, feeTarget)}%`} dir="up" /></div>
            <p style={{ fontSize: 12.5, color: "var(--text-muted)", marginTop: 4 }}>Collected this month · {members.filter((m) => !m.feePaid).length} members still due</p>
            <div className="progress" style={{ marginTop: 12 }}><span style={{ width: `${pct(feeMonth, feeTarget)}%` }} /></div>
          </Panel>
        </div>
      </div>

      <div className="two-col" style={{ marginTop: 22 }}>
        <Panel title="Tasks due this week" icon={ListTodo} action={<button className="pill tone-amber" onClick={() => navigate("/tasks")}>{myTasks.length} open</button>}>
          <div className="mini-list">{myTasks.slice(0, 5).map((t) => <div key={t.id} className="mini-item"><ListTodo size={15} style={{ color: t.due < today ? "var(--tone-rose)" : "var(--tone-amber)" }} /><div className="grow"><b>{t.title}</b><small>{t.assignee} · due {t.due}</small></div></div>)}{myTasks.length === 0 && <p className="muted">Nothing due this week.</p>}</div>
        </Panel>
        <Panel title="Upcoming events" icon={CalendarCheck} action={<button className="pill tone-blue" onClick={() => navigate("/events")}>calendar</button>}>
          <div className="mini-list">{upcoming.map((e) => <div key={e.id} className="mini-item"><CalendarDays size={15} style={{ color: "var(--primary)" }} /><div className="grow"><b>{e.title}</b><small>{e.date} {e.time} · {e.venue}, {e.district} · {e.rsvp} confirmed</small></div></div>)}{upcoming.length === 0 && <p className="muted">No upcoming events.</p>}</div>
        </Panel>
      </div>

      <div style={{ marginTop: 22 }}>
        <Panel title="Wings at a Glance" icon={Flag} action={<button className="pill tone-red" onClick={() => navigate("/wings")}>{wings.filter((w) => w.kind === "Wing").length} wings</button>}>
          <div className="chip-grid">
            {wings.filter((w) => w.kind === "Wing").map((w) => (
              <button key={w.id} className="chip" style={{ "--tc": `var(--tone-${w.tone})` }} onClick={() => navigate("/wings")}><span className="chip-ic"><Users size={14} /></span>{w.name} · <b style={{ fontWeight: 700 }}>{num(w.members)}</b></button>
            ))}
          </div>
        </Panel>
      </div>
    </div>
  );
}
