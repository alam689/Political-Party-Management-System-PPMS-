import { useMemo, useState } from "react";
import { Plus, Vote, MapPin, Users, Siren, BarChart3, RefreshCw, CheckCircle2, ShieldCheck, QrCode, ArrowUpRight, Pencil } from "lucide-react";
import { Panel } from "../../components/ui.jsx";
import { ModuleLayout, StatusPill, DetailGrid, Section, ActivityLog, logEntry, ProgressBar } from "../../components/kit/Bits.jsx";
import DataTable from "../../components/kit/DataTable.jsx";
import Drawer from "../../components/kit/Drawer.jsx";
import FormDrawer from "../../components/kit/EntityForm.jsx";
import { ColumnChart, Donut, BarList } from "../../components/kit/Charts.jsx";
import { useCollection } from "../../context/DataContext.jsx";
import { useToast } from "../../context/ToastContext.jsx";
import { seedConstituencies, seedAgents, seedIncidents, INCIDENT_TYPES, SEVERITY_TONE, INCIDENT_TONE, CONST_STATUS_TONE } from "../../data/seed/elections.js";
import { num, pct, sum, fmtDateTime, todayIso } from "../../lib/format.js";

export default function Elections() {
  const toast = useToast();
  const { items: cons, add: addCon, update: updateCon } = useCollection("constituencies", seedConstituencies, { prefix: "CON" });
  const { items: agents, add: addAgent, update: updateAgent } = useCollection("agents", seedAgents, { prefix: "AGT" });
  const { items: incidents, add: addIncident, update: updateIncident } = useCollection("incidents", seedIncidents, { prefix: "INC" });
  const [view, setView] = useState("dashboard");
  const [open, setOpen] = useState(null);
  const [dtab, setDtab] = useState("overview");
  const [form, setForm] = useState(null);
  const [agentForm, setAgentForm] = useState(null);
  const [incidentForm, setIncidentForm] = useState(false);
  const [resultFor, setResultFor] = useState(null);

  const booths = sum(cons, (c) => c.booths), assigned = sum(cons, (c) => c.agentsAssigned);
  const openInc = incidents.filter((i) => i.status !== "Resolved");
  const kpis = [
    { label: "Constituencies", value: cons.length, sub: `${cons.filter((c) => c.status === "Counted").length} counted` },
    { label: "Polling Centres", value: num(sum(cons, (c) => c.centres)), sub: `${num(booths)} booths` },
    { label: "Booth Coverage", value: `${pct(assigned, booths * 2)}%`, sub: `${num(assigned)} agents assigned`, tone: "green" },
    { label: "Open Incidents", value: openInc.length, sub: `${openInc.filter((i) => i.severity === "High").length} high severity`, tone: openInc.length ? "rose" : "green" },
  ];
  const current = open ? cons.find((c) => c.id === open) : null;
  const polling = cons.filter((c) => c.status === "Polling" || c.status === "Counted");
  const hourly = useMemo(() => [8, 10, 12, 14, 16].map((h, i) => ({ label: `${h}:00`, value: polling.length ? Math.round(sum(polling, (c) => c.hourly[i]?.value || 0) / polling.length) : 0 })), [polling]);
  const counted = cons.filter((c) => c.status === "Counted");
  const won = counted.filter((c) => c.ours > c.rival).length;

  const simulate = () => {
    cons.filter((c) => c.status === "Ready").slice(0, 3).forEach((c) => updateCon(c.id, { status: "Polling", turnoutPct: 12, hourly: [{ label: "8:00", value: 4 }, { label: "10:00", value: 12 }] }));
    cons.filter((c) => c.status === "Polling").forEach((c) => { const t = Math.min(85, c.turnoutPct + 9); updateCon(c.id, { turnoutPct: t, hourly: [...c.hourly, { label: `${8 + c.hourly.length * 2}:00`, value: t }].slice(-5) }); });
    toast("Hourly turnout update received from polling agents", "blue");
  };

  const conFields = [
    { key: "name", label: "Constituency (e.g. Dhaka-7)", type: "text", required: true },
    { key: "district", label: "District", type: "text", required: true },
    { key: "division", label: "Division", type: "text", required: true },
    { key: "candidate", label: "Candidate", type: "text", required: true },
    { key: "voters", label: "Registered voters", type: "number", min: 1, required: true },
    { key: "centres", label: "Polling centres", type: "number", min: 1, required: true },
    { key: "booths", label: "Booths", type: "number", min: 1, required: true },
  ];
  const agentFields = [
    { key: "name", label: "Agent name", type: "text", required: true },
    { key: "phone", label: "Mobile", type: "tel", required: true },
    { key: "constituency", label: "Constituency", type: "select", options: cons.map((c) => c.name), required: true },
    { key: "centre", label: "Polling centre", type: "text", required: true },
    { key: "booth", label: "Booth", type: "text", required: true, default: "Booth 1" },
    { key: "trained", label: "Training completed", type: "checkbox" },
  ];
  const incidentFields = [
    { key: "constituency", label: "Constituency", type: "select", options: cons.map((c) => c.name), required: true },
    { key: "centre", label: "Polling centre", type: "text", required: true },
    { key: "type", label: "Incident type", type: "select", options: INCIDENT_TYPES, required: true },
    { key: "severity", label: "Severity", type: "select", options: ["Low", "Medium", "High"], required: true, default: "Medium" },
    { key: "reporter", label: "Reported by", type: "text", required: true, default: "Polling agent (app)" },
    { key: "note", label: "Details", type: "textarea", span: 2 },
  ];
  const resultFields = [
    { key: "ours", label: "Votes for our candidate", type: "number", min: 0, required: true },
    { key: "rival", label: "Votes for nearest rival", type: "number", min: 0, required: true },
    { key: "turnoutPct", label: "Turnout %", type: "number", min: 0, max: 100, required: true },
  ];

  const conColumns = [
    { key: "name", label: "Constituency", render: (c) => <><b>{c.name}</b><span className="cell-sub">{c.district} · {c.division}</span></> },
    { key: "candidate", label: "Candidate" },
    { key: "voters", label: "Voters", align: "right", render: (c) => <span className="num">{num(c.voters)}</span> },
    { key: "centres", label: "Centres / Booths", align: "right", render: (c) => <span className="num">{c.centres} / {num(c.booths)}</span> },
    { key: "agentsAssigned", label: "Agent coverage", render: (c) => <div className="check-progress"><ProgressBar value={c.agentsAssigned} max={c.booths * 2} /><small>{pct(c.agentsAssigned, c.booths * 2)}%</small></div>, sortValue: (c) => c.agentsAssigned / (c.booths * 2) },
    { key: "turnoutPct", label: "Turnout", align: "right", render: (c) => (c.turnoutPct ? `${c.turnoutPct}%` : "—") },
    { key: "status", label: "Status", render: (c) => <StatusPill value={c.status} map={CONST_STATUS_TONE} /> },
  ];
  const agentColumns = [
    { key: "name", label: "Agent", render: (a) => <><b>{a.name}</b><span className="cell-sub">{a.id} · {a.phone}</span></> },
    { key: "constituency", label: "Constituency" },
    { key: "centre", label: "Centre / Booth", render: (a) => <>{a.centre}<span className="cell-sub">{a.booth}</span></> },
    { key: "trained", label: "Trained", render: (a) => (a.trained ? <span className="pill tone-green">Yes</span> : <span className="pill tone-amber">No</span>), sortValue: (a) => (a.trained ? 1 : 0) },
    { key: "credential", label: "Credential", render: (a) => (a.credential ? <span className="pill tone-green"><QrCode size={11} /> Issued</span> : <button className="btn btn-ghost" style={{ padding: "4px 9px" }} onClick={(e) => { e.stopPropagation(); updateAgent(a.id, { credential: true, trained: true }); toast("QR credential issued"); }}>Issue</button>), sortValue: (a) => (a.credential ? 1 : 0) },
    { key: "checkedIn", label: "Election day", render: (a) => (a.checkedIn ? <span className="pill tone-blue">Checked in</span> : <span className="muted">—</span>), sortValue: (a) => (a.checkedIn ? 1 : 0) },
  ];
  const incColumns = [
    { key: "at", label: "Time", render: (i) => fmtDateTime(i.at) },
    { key: "constituency", label: "Where", render: (i) => <><b>{i.constituency}</b><span className="cell-sub">{i.centre}</span></> },
    { key: "type", label: "Incident", render: (i) => <>{i.type}<span className="cell-sub">{i.note}</span></> },
    { key: "severity", label: "Severity", render: (i) => <StatusPill value={i.severity} map={SEVERITY_TONE} /> },
    { key: "status", label: "Status", render: (i) => <StatusPill value={i.status} map={INCIDENT_TONE} /> },
    { key: "act", label: "", sortable: false, align: "right", stop: true, render: (i) => i.status !== "Resolved" ? <div style={{ display: "flex", gap: 4, justifyContent: "flex-end" }}>{i.status === "Open" && <button className="btn btn-ghost" style={{ padding: "4px 9px" }} onClick={() => { updateIncident(i.id, { status: "Escalated" }); toast("Escalated to control room", "amber"); }}><ArrowUpRight size={13} /> Escalate</button>}<button className="btn btn-primary" style={{ padding: "4px 9px" }} onClick={() => { updateIncident(i.id, { status: "Resolved" }); toast("Incident resolved"); }}><CheckCircle2 size={13} /> Resolve</button></div> : null },
  ];

  return (
    <ModuleLayout moduleKey="elections" kpis={kpis} actions={<><button className="btn btn-ghost" onClick={() => setIncidentForm(true)}><Siren size={15} /> Report incident</button><button className="btn btn-primary" onClick={() => setForm({})}><Plus size={15} /> Add constituency</button></>}>
      <nav className="seg-tabs" style={{ marginBottom: 18, display: "inline-flex" }}>
        {[["dashboard", "Election-day dashboard"], ["constituencies", `Constituencies (${cons.length})`], ["agents", `Polling agents (${agents.length})`], ["incidents", `Incidents (${openInc.length} open)`], ["results", `Results (${counted.length})`]].map(([k, l]) => <button key={k} className={view === k ? "active" : ""} onClick={() => setView(k)}>{l}</button>)}
      </nav>

      {view === "dashboard" && <>
        <div className="grid-3" style={{ marginBottom: 20 }}>
          <Panel title="Turnout by hour (avg. of polling constituencies)" icon={BarChart3} action={<button className="btn btn-ghost" style={{ padding: "5px 10px" }} onClick={simulate}><RefreshCw size={13} /> Pull hourly update</button>}>
            <ColumnChart data={hourly} format={(v) => `${v}%`} height={200} />
          </Panel>
          <Panel title="Booth coverage" icon={Users}><Donut data={[{ label: "Booths with 2 agents", value: Math.round(assigned / 2), color: "var(--tone-green)" }, { label: "Booths with 1 agent", value: Math.round(assigned * 0.15), color: "var(--tone-amber)" }, { label: "Uncovered", value: Math.max(0, booths - Math.round(assigned / 2) - Math.round(assigned * 0.15)), color: "var(--tone-rose)" }]} centerLabel="booths" /></Panel>
          <Panel title="Status of constituencies" icon={MapPin}><BarList data={["Preparing", "Ready", "Polling", "Counted"].map((s) => ({ label: s, value: cons.filter((c) => c.status === s).length }))} /></Panel>
        </div>
        <Panel title="Live incidents" icon={Siren} action={<span className={`pill tone-${openInc.length ? "rose" : "green"}`}>{openInc.length} open</span>}>
          <DataTable columns={incColumns} rows={incidents.filter((i) => i.status !== "Resolved")} searchKeys={["constituency", "type", "centre"]} defaultSort={{ key: "at", dir: "desc" }} pageSize={6} emptyTitle="No open incidents" emptyText="Agents report incidents from the mobile app; they appear here in real time." />
        </Panel>
      </>}

      {view === "constituencies" && <section className="panel"><div className="panel-head"><h3><MapPin size={17} /> Constituency Register</h3></div>
        <DataTable columns={conColumns} rows={cons} searchKeys={["name", "district", "candidate"]} filters={[{ key: "division", label: "Division" }, { key: "status", label: "Status", options: Object.keys(CONST_STATUS_TONE) }]} onRowClick={(c) => { setOpen(c.id); setDtab("overview"); }} defaultSort={{ key: "no", dir: "asc" }} /></section>}

      {view === "agents" && <section className="panel"><div className="panel-head"><h3><Users size={17} /> Polling Agents</h3><button className="btn btn-primary" style={{ padding: "6px 12px" }} onClick={() => setAgentForm({})}><Plus size={14} /> Assign agent</button></div>
        <DataTable columns={agentColumns} rows={agents} searchKeys={["name", "phone", "constituency", "centre"]} filters={[{ key: "constituency", label: "Constituency" }, { key: "trained", label: "Trained", options: ["true", "false"] }]} selectable bulk={(ids, clear) => <><button className="btn btn-primary" onClick={() => { ids.forEach((id) => updateAgent(id, { credential: true, trained: true })); toast(`${ids.length} credentials issued`); clear(); }}><QrCode size={14} /> Issue credentials</button><button className="btn btn-ghost" onClick={() => { ids.forEach((id) => updateAgent(id, { checkedIn: true })); toast(`${ids.length} agents checked in`, "blue"); clear(); }}><ShieldCheck size={14} /> Check in</button></>} /></section>}

      {view === "incidents" && <section className="panel"><div className="panel-head"><h3><Siren size={17} /> Incident Log</h3><button className="btn btn-primary" style={{ padding: "6px 12px" }} onClick={() => setIncidentForm(true)}><Plus size={14} /> Report</button></div>
        <DataTable columns={incColumns} rows={incidents} searchKeys={["constituency", "type", "centre", "reporter"]} filters={[{ key: "severity", label: "Severity", options: ["Low", "Medium", "High"] }, { key: "status", label: "Status", options: Object.keys(INCIDENT_TONE) }]} defaultSort={{ key: "at", dir: "desc" }} /></section>}

      {view === "results" && <>
        <div className="stat-row" style={{ marginBottom: 20 }}>
          <div className="stat" style={{ "--tc": "var(--tone-green)" }}><label>Won</label><b>{won}</b><small>of {counted.length} counted</small></div>
          <div className="stat" style={{ "--tc": "var(--tone-rose)" }}><label>Lost</label><b>{counted.length - won}</b></div>
          <div className="stat"><label>Votes for us</label><b>{num(sum(counted, (c) => c.ours))}</b></div>
          <div className="stat"><label>Avg. turnout</label><b>{counted.length ? Math.round(sum(counted, (c) => c.turnoutPct) / counted.length) : 0}%</b></div>
        </div>
        <section className="panel"><div className="panel-head"><h3><Vote size={17} /> Result Board</h3></div>
          <DataTable columns={[{ key: "name", label: "Constituency", render: (c) => <><b>{c.name}</b><span className="cell-sub">{c.candidate}</span></> }, { key: "turnoutPct", label: "Turnout", render: (c) => `${c.turnoutPct}%` }, { key: "ours", label: "Us", align: "right", render: (c) => <span className="num">{num(c.ours)}</span> }, { key: "rival", label: "Rival", align: "right", render: (c) => <span className="num">{num(c.rival)}</span> }, { key: "margin", label: "Margin", align: "right", render: (c) => <b style={{ color: c.ours > c.rival ? "var(--tone-green)" : "var(--tone-rose)" }}>{c.ours > c.rival ? "+" : ""}{num(c.ours - c.rival)}</b>, sortValue: (c) => c.ours - c.rival }, { key: "res", label: "Result", render: (c) => (c.status === "Counted" ? <span className={`pill tone-${c.ours > c.rival ? "green" : "rose"}`}>{c.ours > c.rival ? "Won" : "Lost"}</span> : <button className="btn btn-ghost" style={{ padding: "4px 9px" }} onClick={(e) => { e.stopPropagation(); setResultFor(c); }}>Enter result</button>), sortable: false }]} rows={cons.filter((c) => c.status === "Counted" || c.status === "Polling")} searchKeys={["name", "candidate"]} defaultSort={{ key: "margin", dir: "desc" }} /></section>
      </>}

      {current && (
        <Drawer title={current.name} subtitle={`${current.id} · ${current.district}, ${current.division} · candidate ${current.candidate}`} badge={<StatusPill value={current.status} map={CONST_STATUS_TONE} />} onClose={() => setOpen(null)}
          tabs={[{ key: "overview", label: "Overview" }, { key: "agents", label: "Agents", count: agents.filter((a) => a.constituencyId === current.id).length }, { key: "activity", label: "Activity" }]} tab={dtab} onTab={setDtab}
          footer={<><button className="btn btn-ghost" onClick={() => setForm(current)}><Pencil size={15} /> Edit</button><span className="drawer-foot-spacer" />{current.status === "Preparing" && <button className="btn btn-primary" onClick={() => { updateCon(current.id, { status: "Ready" }); toast("Constituency ready"); }}><ShieldCheck size={15} /> Mark ready</button>}{current.status === "Polling" && <button className="btn btn-primary" onClick={() => setResultFor(current)}><Vote size={15} /> Enter result</button>}</>}
        >
          {dtab === "overview" && <><div className="stat-row"><div className="stat"><label>Voters</label><b>{num(current.voters)}</b></div><div className="stat"><label>Centres</label><b>{current.centres}</b><small>{num(current.booths)} booths</small></div><div className="stat" style={{ "--tc": "var(--tone-green)" }}><label>Coverage</label><b>{pct(current.agentsAssigned, current.booths * 2)}%</b><small>{num(current.agentsAssigned)} agents</small></div><div className="stat"><label>Turnout</label><b>{current.turnoutPct || 0}%</b></div></div>{current.hourly.length > 0 && <div style={{ marginTop: 16 }}><ColumnChart data={current.hourly} format={(v) => `${v}%`} height={160} /></div>}{current.status === "Counted" && <div style={{ marginTop: 16 }}><DetailGrid rows={[["Our votes", num(current.ours)], ["Rival votes", num(current.rival)], ["Margin", num(current.ours - current.rival)], ["Result", current.ours > current.rival ? "Won" : "Lost"]]} /></div>}</>}
          {dtab === "agents" && <div className="mini-list">{agents.filter((a) => a.constituencyId === current.id).map((a) => <div key={a.id} className="mini-item"><Users size={15} style={{ color: "var(--primary)" }} /><div className="grow"><b>{a.name}</b><small>{a.centre} · {a.booth} · {a.phone}</small></div>{a.credential ? <span className="pill tone-green">Credentialed</span> : <span className="pill tone-amber">No credential</span>}</div>)}{agents.filter((a) => a.constituencyId === current.id).length === 0 && <p className="muted">No agents assigned to this constituency yet.</p>}</div>}
          {dtab === "activity" && <ActivityLog items={current.log || []} compose onCompose={(t) => updateCon(current.id, (c) => ({ ...c, log: [...(c.log || []), logEntry(t)] }))} />}
        </Drawer>
      )}

      {form && <FormDrawer title={form.id ? `Edit ${form.name}` : "Add constituency"} fields={conFields} initial={form} onClose={() => setForm(null)} onSubmit={(v) => { const n = { ...v, voters: Number(v.voters), centres: Number(v.centres), booths: Number(v.booths) }; if (form.id) updateCon(form.id, n); else addCon({ ...n, no: cons.length + 1, agentsAssigned: 0, status: "Preparing", turnoutPct: 0, ours: 0, rival: 0, hourly: [], log: [] }); setForm(null); toast("Saved"); }} />}
      {agentForm && <FormDrawer title="Assign polling agent" fields={agentFields} onClose={() => setAgentForm(null)} onSubmit={(v) => { const c = cons.find((x) => x.name === v.constituency); addAgent({ ...v, constituencyId: c?.id || "", credential: false, checkedIn: false, status: "Assigned", log: [] }); if (c) updateCon(c.id, { agentsAssigned: c.agentsAssigned + 1 }); setAgentForm(null); toast("Agent assigned"); }} />}
      {incidentForm && <FormDrawer title="Report incident" fields={incidentFields} onClose={() => setIncidentForm(false)} submitLabel="Report" onSubmit={(v) => { const c = cons.find((x) => x.name === v.constituency); addIncident({ ...v, at: new Date().toISOString(), constituencyId: c?.id || "", status: v.severity === "High" ? "Escalated" : "Open", log: [] }); setIncidentForm(false); toast(v.severity === "High" ? "High-severity incident escalated to control room" : "Incident logged", v.severity === "High" ? "rose" : "blue"); }} />}
      {resultFor && <FormDrawer title={`Result — ${resultFor.name}`} fields={resultFields} onClose={() => setResultFor(null)} submitLabel="Publish result" onSubmit={(v) => { updateCon(resultFor.id, { status: "Counted", ours: Number(v.ours), rival: Number(v.rival), turnoutPct: Number(v.turnoutPct), log: [...(resultFor.log || []), logEntry(`Result published: ${v.ours} vs ${v.rival}`)] }); setResultFor(null); toast("Result published"); }} />}
    </ModuleLayout>
  );
}
