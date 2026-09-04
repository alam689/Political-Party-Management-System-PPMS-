import { useMemo } from "react";
import { BarChart3, Users, Network, Landmark, Megaphone, Sparkles, MapPin, TrendingUp } from "lucide-react";
import { Panel } from "../../components/ui.jsx";
import { ModuleLayout } from "../../components/kit/Bits.jsx";
import { LineChart, ColumnChart, Donut, BarList } from "../../components/kit/Charts.jsx";
import { useCollection } from "../../context/DataContext.jsx";
import { seedMembers } from "../../data/seed/members.js";
import { seedCommittees } from "../../data/seed/committees.js";
import { seedCampaigns } from "../../data/seed/campaigns.js";
import { seedVolunteers } from "../../data/seed/volunteers.js";
import { seedDonations } from "../../data/seed/operations.js";
import { seedEvents } from "../../data/seed/engagement.js";
import { SCOPES } from "../../data/committees.js";
import { DIVISIONS } from "../../data/geo.js";
import { money, pct, sum, countBy, uniq, todayIso } from "../../lib/format.js";

export default function Analytics() {
  const { items: members } = useCollection("members", seedMembers, { prefix: "BD" });
  const { items: committees } = useCollection("committees", seedCommittees, { prefix: "CMT" });
  const { items: campaigns } = useCollection("campaigns", seedCampaigns, { prefix: "CMP" });
  const { items: volunteers } = useCollection("volunteers", seedVolunteers, { prefix: "VOL" });
  const { items: donations } = useCollection("donations", seedDonations, { prefix: "DON" });
  const { items: payments } = useCollection("payments", () => [], { prefix: "PAY" });
  const { items: events } = useCollection("events", seedEvents, { prefix: "EVT" });

  const year = todayIso().slice(0, 4);
  const active = members.filter((m) => m.status === "Active");
  const churnRisk = pct(members.filter((m) => m.status === "Active" && !m.feePaid).length + members.filter((m) => m.status === "Expired").length, members.length);
  const monthlyFunds = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep"].map((label, i) => { const m = `${year}-${String(i + 1).padStart(2, "0")}`; return { label, value: sum(donations.filter((d) => d.date.startsWith(m) && d.status !== "Refunded"), (d) => d.amount) + sum(payments.filter((p) => (p.date || "").startsWith(m)), (p) => p.amount) + sum(members.flatMap((mm) => mm.payments || []).filter((p) => (p.date || "").startsWith(m)), (p) => p.amount) }; });
  const growth = useMemo(() => { const years = uniq(members.map((m) => m.joined)).sort(); let cum = 0; return years.map((y) => { cum += members.filter((m) => m.joined === y).length; return { label: y, value: cum }; }); }, [members]);
  const byDivision = DIVISIONS.map((d) => ({ label: d, value: members.filter((m) => m.division === d).length }));
  const coverage = SCOPES.map((s) => { const cs = committees.filter((c) => c.scope === s); const total = sum(cs, (c) => c.positions.length); return { label: s, value: pct(sum(cs, (c) => c.positions.filter((p) => p.holder).length), total) }; }).filter((x) => x.value > 0);
  const reach = sum(campaigns.flatMap((c) => c.reports), (r) => r.reach);
  const regional = DIVISIONS.map((d) => { const ms = members.filter((m) => m.division === d); const cs = committees.filter((c) => c.area === d || DIVISIONS.includes(c.area) ? c.area === d : false); return { division: d, members: ms.length, active: ms.filter((m) => m.status === "Active").length, feeCompliance: pct(ms.filter((m) => m.feePaid).length, ms.length), volunteers: volunteers.filter((v) => ms.some((m) => m.district === v.district)).length, committees: committees.filter((c) => ms.some((m) => m.district === c.area) || c.area === d).length, events: events.filter((e) => ms.some((m) => m.district === e.district)).length }; });
  const insights = [
    churnRisk > 20 ? `Churn risk is ${churnRisk}%: ${members.filter((m) => !m.feePaid && m.status === "Active").length} active members have unpaid fees. A renewal reminder campaign to the "Fee due" segment is recommended.` : `Churn risk is contained at ${churnRisk}%.`,
    (() => { const worst = [...coverage].sort((a, b) => a.value - b.value)[0]; return worst ? `${worst.label} committees have the lowest positions-filled rate (${worst.value}%). Prioritise appointments there before the next convention cycle.` : ""; })(),
    (() => { const best = [...regional].sort((a, b) => b.feeCompliance - a.feeCompliance)[0]; const low = [...regional].sort((a, b) => a.feeCompliance - b.feeCompliance)[0]; return `Fee compliance ranges from ${low.feeCompliance}% (${low.division}) to ${best.feeCompliance}% (${best.division}); replicate ${best.division}'s collection drive.`; })(),
    (() => { const top = Object.entries(countBy(campaigns.flatMap((c) => c.reports.flatMap((r) => r.issues)), (x) => x)).sort((a, b) => b[1] - a[1])[0]; return top ? `"${top[0]}" is the most reported field issue (${top[1]} reports). Consider a policy statement and a targeted survey.` : ""; })(),
    `Projected fund collection for next month: ${money(Math.round(sum(monthlyFunds.slice(-3), (m) => m.value) / 3 * 1.04))} (3-month average with 4% trend).`,
  ].filter(Boolean);

  const kpis = [
    { label: "Member Growth", value: `+${pct(members.filter((m) => m.joined === year).length, Math.max(1, members.length - members.filter((m) => m.joined === year).length))}%`, sub: "year to date", delta: `${members.filter((m) => m.joined === year).length} new`, dir: "up" },
    { label: "Fund Collection", value: money(sum(monthlyFunds, (m) => m.value)), sub: "fees + donations YTD", tone: "green" },
    { label: "Campaign Reach", value: reach >= 1e6 ? `${(reach / 1e6).toFixed(1)}M` : reach.toLocaleString(), sub: `${campaigns.filter((c) => c.status === "Running").length} live campaigns` },
    { label: "Churn Risk", value: `${churnRisk}%`, sub: "AI forecast (fee lapse + expiry)", tone: churnRisk > 20 ? "rose" : "amber" },
  ];

  return (
    <ModuleLayout moduleKey="analytics" kpis={kpis}>
      <Panel title="AI insights" icon={Sparkles} style={{ marginBottom: 20 }} action={<span className="pill tone-violet">generated from live data</span>}>
        <div className="mini-list">{insights.map((t, i) => <div key={i} className="mini-item" style={{ alignItems: "flex-start" }}><Sparkles size={15} style={{ color: "var(--tone-violet)", marginTop: 2 }} /><span className="grow" style={{ fontSize: 13.5, lineHeight: 1.5 }}>{t}</span></div>)}</div>
      </Panel>
      <div className="grid-2" style={{ marginBottom: 20 }}>
        <Panel title="Cumulative membership by year joined" icon={TrendingUp}><LineChart data={growth} height={200} /></Panel>
        <Panel title={`Fund collection — ${year}`} icon={Landmark}><ColumnChart data={monthlyFunds} height={200} format={(v) => money(v)} /></Panel>
      </div>
      <div className="grid-3" style={{ marginBottom: 20 }}>
        <Panel title="Members by division" icon={MapPin}><BarList data={byDivision} /></Panel>
        <Panel title="Members by category" icon={Users}><Donut data={Object.entries(countBy(members, (m) => m.category)).map(([label, value]) => ({ label, value }))} centerLabel="members" /></Panel>
        <Panel title="Committee positions filled by scope" icon={Network}><BarList data={coverage} format={(v) => `${v}%`} max={100} /></Panel>
      </div>
      <Panel title="Regional performance" icon={BarChart3}>
        <div className="table-wrap"><table className="data dense"><thead><tr><th>Division</th><th style={{ textAlign: "right" }}>Members</th><th style={{ textAlign: "right" }}>Active</th><th style={{ textAlign: "right" }}>Fee compliance</th><th style={{ textAlign: "right" }}>Volunteers</th><th style={{ textAlign: "right" }}>Events</th><th>Health</th></tr></thead><tbody>
          {regional.map((r) => <tr key={r.division}><td><b style={{ fontWeight: 600 }}>{r.division}</b></td><td style={{ textAlign: "right" }}>{r.members}</td><td style={{ textAlign: "right" }}>{r.active}</td><td style={{ textAlign: "right" }}>{r.feeCompliance}%</td><td style={{ textAlign: "right" }}>{r.volunteers}</td><td style={{ textAlign: "right" }}>{r.events}</td><td style={{ minWidth: 140 }}><div className="progress"><span style={{ width: `${Math.round((r.feeCompliance + pct(r.active, Math.max(1, r.members))) / 2)}%` }} /></div></td></tr>)}
        </tbody></table></div>
      </Panel>
    </ModuleLayout>
  );
}
