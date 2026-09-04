import { useMemo, useState } from "react";
import { Plus, Megaphone, FileText, Package, Play, Pause, CheckCircle2, ShieldCheck, Pencil, MapPin, Send, Truck } from "lucide-react";
import { Panel } from "../../components/ui.jsx";
import { ModuleLayout, StatusPill, DetailGrid, Section, ActivityLog, logEntry, ProgressBar } from "../../components/kit/Bits.jsx";
import DataTable from "../../components/kit/DataTable.jsx";
import Drawer from "../../components/kit/Drawer.jsx";
import FormDrawer from "../../components/kit/EntityForm.jsx";
import { BarList, ColumnChart } from "../../components/kit/Charts.jsx";
import { useCollection } from "../../context/DataContext.jsx";
import { useToast } from "../../context/ToastContext.jsx";
import { seedCampaigns, CAMPAIGN_TYPES, CAMPAIGN_STATUS, CAMPAIGN_TONE, MATERIALS, ISSUE_TAGS } from "../../data/seed/campaigns.js";
import { DISTRICTS } from "../../data/geo.js";
import { money, fmtDate, todayIso, pct, sum, countBy } from "../../lib/format.js";

const ALL_DISTRICTS = Object.values(DISTRICTS).flat().sort();

export default function Campaigns() {
  const toast = useToast();
  const { items: campaigns, add, update } = useCollection("campaigns", seedCampaigns, { prefix: "CMP" });
  const [view, setView] = useState("list");
  const [open, setOpen] = useState(null);
  const [dtab, setDtab] = useState("overview");
  const [form, setForm] = useState(null);
  const [reportFor, setReportFor] = useState(null);
  const [materialFor, setMaterialFor] = useState(null);

  const running = campaigns.filter((c) => c.status === "Running");
  const allReports = useMemo(() => campaigns.flatMap((c) => c.reports.map((rp) => ({ ...rp, campaign: c.name, cid: c.id }))), [campaigns]);
  const today = todayIso();
  const kpis = [
    { label: "Active Campaigns", value: running.length, sub: `${campaigns.length} total`, tone: "green" },
    { label: "Target Areas", value: new Set(campaigns.filter((c) => c.status !== "Closed").flatMap((c) => c.targetAreas)).size, sub: "districts covered" },
    { label: "Budget Used", value: `${pct(sum(campaigns, (c) => c.spent), sum(campaigns, (c) => c.budget))}%`, sub: `of ${money(sum(campaigns, (c) => c.budget))}`, tone: "amber" },
    { label: "Field Reports", value: allReports.length, sub: `${allReports.filter((rp) => rp.date === today).length} today` },
  ];
  const current = open ? campaigns.find((c) => c.id === open) : null;
  const log = (id, text) => update(id, (c) => ({ ...c, log: [...(c.log || []), logEntry(text)] }));
  const setStatus = (c, status) => { update(c.id, (x) => ({ ...x, status, log: [...(x.log || []), logEntry(`Status → ${status}`)] })); toast(`${c.name}: ${status}`); };

  const fields = [
    { key: "name", label: "Campaign name", type: "text", required: true, span: 2 },
    { key: "type", label: "Type", type: "select", options: CAMPAIGN_TYPES, required: true },
    { key: "manager", label: "Campaign manager", type: "text", required: true },
    { key: "candidate", label: "Candidate (if any)", type: "text" },
    { key: "start", label: "Start", type: "date", required: true, default: todayIso() },
    { key: "end", label: "End", type: "date", required: true },
    { key: "budget", label: "Budget", type: "money", required: true, min: 0 },
    { key: "targetAreas", label: "Target districts", type: "multiselect", options: ALL_DISTRICTS, span: 2, required: true },
  ];
  const reportFields = [
    { key: "area", label: "Area", type: "select", options: reportFor?.targetAreas || [], allowCustom: true, required: true },
    { key: "date", label: "Date", type: "date", required: true, default: todayIso() },
    { key: "reporter", label: "Reported by", type: "text", required: true, default: "Shafiqul Alam" },
    { key: "reach", label: "People reached", type: "number", min: 0, required: true },
    { key: "doors", label: "Doors knocked", type: "number", min: 0, default: 0 },
    { key: "meetings", label: "Meetings held", type: "number", min: 0, default: 0 },
    { key: "issues", label: "Issues raised", type: "multiselect", options: ISSUE_TAGS, span: 2 },
    { key: "notes", label: "Notes", type: "textarea", span: 2 },
  ];
  const materialFields = [
    { key: "name", label: "Material", type: "select", options: MATERIALS, allowCustom: true, required: true },
    { key: "qty", label: "Quantity", type: "number", min: 1, required: true },
  ];

  const columns = [
    { key: "name", label: "Campaign", render: (c) => <><b>{c.name}</b><span className="cell-sub">{c.id} · {c.type}</span></> },
    { key: "manager", label: "Manager", render: (c) => <>{c.manager}{c.candidate && <span className="cell-sub">Candidate: {c.candidate}</span>}</> },
    { key: "targetAreas", label: "Areas", sortable: false, render: (c) => <span className="muted">{c.targetAreas.slice(0, 3).join(", ")}{c.targetAreas.length > 3 ? ` +${c.targetAreas.length - 3}` : ""}</span> },
    { key: "start", label: "Window", render: (c) => <>{fmtDate(c.start)}<span className="cell-sub">to {fmtDate(c.end)}</span></> },
    { key: "spent", label: "Budget", render: (c) => <div className="check-progress"><ProgressBar value={c.spent} max={c.budget} tone={c.spent > c.budget ? "rose" : undefined} /><small>{pct(c.spent, c.budget)}%</small></div> },
    { key: "status", label: "Status", render: (c) => <StatusPill value={c.status} map={CAMPAIGN_TONE} /> },
  ];
  const reportColumns = [
    { key: "date", label: "Date", render: (rp) => fmtDate(rp.date) },
    { key: "campaign", label: "Campaign", render: (rp) => <><b>{rp.campaign}</b><span className="cell-sub">{rp.area}</span></> },
    { key: "reporter", label: "Reporter" },
    { key: "reach", label: "Reach", align: "right", render: (rp) => <span className="num">{rp.reach.toLocaleString()}</span> },
    { key: "doors", label: "Doors", align: "right" },
    { key: "issues", label: "Issues", sortable: false, render: (rp) => <div style={{ display: "flex", gap: 4, flexWrap: "wrap" }}>{rp.issues.map((i) => <span key={i} className="pill tone-amber">{i}</span>)}</div> },
  ];

  const issueCounts = useMemo(() => Object.entries(countBy(allReports.flatMap((rp) => rp.issues), (x) => x)).sort((a, b) => b[1] - a[1]).map(([label, value]) => ({ label, value })), [allReports]);

  return (
    <ModuleLayout moduleKey="campaigns" kpis={kpis} actions={<button className="btn btn-primary" onClick={() => setForm({})}><Plus size={15} /> New campaign</button>}>
      <nav className="seg-tabs" style={{ marginBottom: 18, display: "inline-flex" }}>
        {[["list", `Campaigns (${campaigns.length})`], ["reports", `Field reports (${allReports.length})`], ["insights", "Insights"]].map(([k, l]) => <button key={k} className={view === k ? "active" : ""} onClick={() => setView(k)}>{l}</button>)}
      </nav>

      {view === "list" && <section className="panel"><div className="panel-head"><h3><Megaphone size={17} /> Campaign Register</h3></div>
        <DataTable columns={columns} rows={campaigns} searchKeys={["name", "manager", "candidate", (c) => c.targetAreas.join(" ")]} filters={[{ key: "status", label: "Status", options: CAMPAIGN_STATUS }, { key: "type", label: "Type", options: CAMPAIGN_TYPES }]} onRowClick={(c) => { setOpen(c.id); setDtab("overview"); }} defaultSort={{ key: "start", dir: "desc" }} /></section>}

      {view === "reports" && <section className="panel"><div className="panel-head"><h3><FileText size={17} /> Daily Field Reports</h3><button className="btn btn-primary" style={{ padding: "6px 12px" }} onClick={() => setReportFor(running[0] || campaigns[0])}><Send size={14} /> Submit report</button></div>
        <DataTable columns={reportColumns} rows={allReports} searchKeys={["campaign", "area", "reporter", "notes"]} filters={[{ key: "campaign", label: "Campaign" }, { key: "area", label: "Area" }]} defaultSort={{ key: "date", dir: "desc" }} onRowClick={(rp) => { setOpen(rp.cid); setDtab("reports"); }} /></section>}

      {view === "insights" && <div className="two-col">
        <Panel title="Issues raised in the field" icon={MapPin}><BarList data={issueCounts} /></Panel>
        <Panel title="Reach by campaign" icon={Megaphone}><ColumnChart data={campaigns.filter((c) => c.reports.length).map((c) => ({ label: c.name.split(" ")[0], value: sum(c.reports, (rp) => rp.reach) }))} height={220} /></Panel>
      </div>}

      {current && (
        <Drawer title={current.name} subtitle={`${current.id} · ${current.type} · managed by ${current.manager}`} badge={<StatusPill value={current.status} map={CAMPAIGN_TONE} />} onClose={() => setOpen(null)}
          tabs={[{ key: "overview", label: "Overview" }, { key: "budget", label: "Budget" }, { key: "reports", label: "Reports", count: current.reports.length }, { key: "materials", label: "Materials", count: current.materials.length }, { key: "activity", label: "Activity", count: (current.log || []).length }]} tab={dtab} onTab={setDtab}
          meta={<>{current.targetAreas.map((a) => <span key={a} className="ref-chip">{a}</span>)}</>}
          footer={<>
            <button className="btn btn-ghost" onClick={() => setForm(current)}><Pencil size={15} /> Edit</button>
            <span className="drawer-foot-spacer" />
            {current.status === "Planning" && <button className="btn btn-primary" onClick={() => setStatus(current, "Approved")}><ShieldCheck size={15} /> Approve budget</button>}
            {current.status === "Approved" && <button className="btn btn-primary" onClick={() => setStatus(current, "Running")}><Play size={15} /> Launch</button>}
            {current.status === "Running" && <><button className="btn btn-ghost" onClick={() => setStatus(current, "Paused")}><Pause size={15} /> Pause</button><button className="btn btn-primary" onClick={() => setStatus(current, "Closed")}><CheckCircle2 size={15} /> Close out</button></>}
            {current.status === "Paused" && <button className="btn btn-primary" onClick={() => setStatus(current, "Running")}><Play size={15} /> Resume</button>}
          </>}
        >
          {dtab === "overview" && <>
            <div className="stat-row">
              <div className="stat"><label>Budget</label><b>{money(current.budget)}</b><small>{money(current.spent)} spent</small></div>
              <div className="stat" style={{ "--tc": "var(--tone-blue)" }}><label>Reach</label><b>{sum(current.reports, (rp) => rp.reach).toLocaleString()}</b><small>{current.reports.length} reports</small></div>
              <div className="stat"><label>Volunteers</label><b>{current.volunteers}</b></div>
              <div className="stat"><label>Window</label><b style={{ fontSize: 14 }}>{fmtDate(current.start)}</b><small>to {fmtDate(current.end)}</small></div>
            </div>
            <div style={{ marginTop: 16 }}><DetailGrid rows={[["Candidate", current.candidate], ["Manager", current.manager], ["Type", current.type], ["Target districts", current.targetAreas.join(", ")]]} /></div>
          </>}
          {dtab === "budget" && <>
            <ProgressBar value={current.spent} max={current.budget} tone={current.spent > current.budget ? "rose" : undefined} />
            <p className="muted" style={{ margin: "6px 0 14px" }}>{money(current.spent, { compact: false })} of {money(current.budget, { compact: false })} ({pct(current.spent, current.budget)}%){current.spent > current.budget && " — over budget, approval required for further spend"}</p>
            <div className="table-wrap"><table className="data dense"><thead><tr><th>Line</th><th style={{ textAlign: "right" }}>Planned</th><th style={{ textAlign: "right" }}>Actual</th><th style={{ textAlign: "right" }}>Variance</th></tr></thead><tbody>
              {current.lines.map((l) => { const v = l.actual - l.planned; return <tr key={l.item}><td>{l.item}</td><td style={{ textAlign: "right" }}>{money(l.planned, { compact: false })}</td><td style={{ textAlign: "right" }}>{money(l.actual, { compact: false })}</td><td style={{ textAlign: "right", color: v > 0 ? "var(--tone-rose)" : "var(--tone-green)" }}>{v > 0 ? "+" : ""}{money(v, { compact: false })}</td></tr>; })}
            </tbody></table></div>
          </>}
          {dtab === "reports" && <>
            <button className="btn btn-primary" style={{ marginBottom: 12 }} onClick={() => setReportFor(current)}><Send size={14} /> Submit field report</button>
            <div className="mini-list">{[...current.reports].sort((a, b) => b.date.localeCompare(a.date)).map((rp) => <div key={rp.id} className="mini-item" style={{ alignItems: "flex-start" }}><FileText size={15} style={{ color: "var(--primary)", marginTop: 2 }} /><div className="grow"><b>{rp.area} · {fmtDate(rp.date)}</b><small>{rp.reporter} · reach {rp.reach.toLocaleString()} · {rp.doors} doors · {rp.meetings} meetings</small><p style={{ fontSize: 12.5, marginTop: 4 }}>{rp.notes}</p><div style={{ display: "flex", gap: 4, marginTop: 4, flexWrap: "wrap" }}>{rp.issues.map((i) => <span key={i} className="pill tone-amber">{i}</span>)}</div></div></div>)}{current.reports.length === 0 && <p className="muted">No reports yet.</p>}</div>
          </>}
          {dtab === "materials" && <>
            <button className="btn btn-primary" style={{ marginBottom: 12 }} onClick={() => setMaterialFor(current)}><Plus size={14} /> Add material</button>
            <div className="mini-list">{current.materials.map((m, i) => <div key={i} className="mini-item"><Package size={15} style={{ color: "var(--primary)" }} /><div className="grow"><b>{m.name}</b><small>{m.dispatched.toLocaleString()} of {m.qty.toLocaleString()} dispatched</small><div style={{ marginTop: 6 }}><ProgressBar value={m.dispatched} max={m.qty} /></div></div>{m.dispatched < m.qty && <button className="btn btn-ghost" onClick={() => { update(current.id, (c) => ({ ...c, materials: c.materials.map((x, k) => (k === i ? { ...x, dispatched: Math.min(x.qty, x.dispatched + Math.ceil(x.qty * 0.25)) } : x)), log: [...(c.log || []), logEntry(`Dispatched batch of ${m.name}`)] })); toast("Dispatch recorded"); }}><Truck size={13} /> Dispatch 25%</button>}</div>)}</div>
          </>}
          {dtab === "activity" && <ActivityLog items={current.log || []} compose onCompose={(t) => log(current.id, t)} />}
        </Drawer>
      )}

      {form && <FormDrawer title={form.id ? `Edit ${form.name}` : "New campaign"} fields={fields} initial={form} onClose={() => setForm(null)} onSubmit={(v) => { const budget = Number(v.budget); if (form.id) update(form.id, { ...v, budget }); else add({ ...v, budget, spent: 0, status: "Planning", materials: [], reports: [], volunteers: 0, lines: [["Materials & print", 0.35], ["Rallies & venues", 0.25], ["Transport", 0.15], ["Digital & media", 0.15], ["Volunteer support", 0.10]].map(([item, f]) => ({ item, planned: Math.round(budget * f), actual: 0 })), log: [logEntry("Campaign created (Planning)")] }); setForm(null); toast("Campaign saved"); }} />}
      {reportFor && <FormDrawer title={`Field report — ${reportFor.name}`} fields={reportFields} onClose={() => setReportFor(null)} submitLabel="Submit report" onSubmit={(v) => { update(reportFor.id, (c) => ({ ...c, reports: [...c.reports, { id: `RPT-${Date.now().toString(36)}`, ...v, reach: Number(v.reach), doors: Number(v.doors), meetings: Number(v.meetings), issues: v.issues || [] }], log: [...(c.log || []), logEntry(`Field report from ${v.area}`)] })); setReportFor(null); toast("Report submitted"); }} />}
      {materialFor && <FormDrawer title={`Add material — ${materialFor.name}`} fields={materialFields} onClose={() => setMaterialFor(null)} onSubmit={(v) => { update(materialFor.id, (c) => ({ ...c, materials: [...c.materials, { name: v.name, qty: Number(v.qty), dispatched: 0 }] })); setMaterialFor(null); toast("Material added"); }} />}
    </ModuleLayout>
  );
}
