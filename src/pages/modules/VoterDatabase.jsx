import { useMemo, useState } from "react";
import { Plus, UserCheck, ShieldAlert, MapPin, Tag, UserPlus, Pencil, Phone } from "lucide-react";
import { Panel } from "../../components/ui.jsx";
import { ModuleLayout, StatusPill, DetailGrid, Section, ActivityLog, logEntry } from "../../components/kit/Bits.jsx";
import DataTable from "../../components/kit/DataTable.jsx";
import Drawer, { Avatar } from "../../components/kit/Drawer.jsx";
import FormDrawer from "../../components/kit/EntityForm.jsx";
import { BarList, Donut, ColumnChart } from "../../components/kit/Charts.jsx";
import { useCollection } from "../../context/DataContext.jsx";
import { useToast } from "../../context/ToastContext.jsx";
import { seedVoters, SUPPORT, SUPPORT_TONE } from "../../data/seed/voters.js";
import { seedConstituencies } from "../../data/seed/elections.js";
import { ISSUE_TAGS } from "../../data/seed/campaigns.js";
import { GENDERS } from "../../data/geo.js";
import { pct, fmtDate, todayIso, countBy, uniq } from "../../lib/format.js";

const ACCENT = "#67b0e6";

export default function VoterDatabase() {
  const toast = useToast();
  const { items: voters, add, update } = useCollection("voters", seedVoters, { prefix: "VTR" });
  const { items: cons } = useCollection("constituencies", seedConstituencies, { prefix: "CON" });
  const [view, setView] = useState("list");
  const [open, setOpen] = useState(null);
  const [form, setForm] = useState(null);
  const [canvassFor, setCanvassFor] = useState(null);

  const kpis = [
    { label: "Voters Tracked", value: voters.length.toLocaleString(), sub: `${uniq(voters.map((v) => v.constituency)).length} constituencies` },
    { label: "Strong Support", value: `${pct(voters.filter((v) => v.support === "Strong").length, voters.length)}%`, sub: "of tracked voters", tone: "green" },
    { label: "Swing", value: `${pct(voters.filter((v) => v.support === "Swing").length, voters.length)}%`, sub: "undecided — priority for canvassing", tone: "amber" },
    { label: "Contacted", value: `${pct(voters.filter((v) => v.lastContact).length, voters.length)}%`, sub: `${voters.filter((v) => !v.lastContact).length} never contacted` },
  ];
  const current = open ? voters.find((v) => v.id === open) : null;
  const byCon = useMemo(() => uniq(voters.map((v) => v.constituency)).map((c) => { const vs = voters.filter((v) => v.constituency === c); return { label: c, Strong: vs.filter((v) => v.support === "Strong").length, Lean: vs.filter((v) => v.support === "Lean").length, Swing: vs.filter((v) => v.support === "Swing").length, Opposed: vs.filter((v) => v.support === "Opposed").length }; }), [voters]);
  const issues = useMemo(() => Object.entries(countBy(voters.flatMap((v) => v.issues), (x) => x)).sort((a, b) => b[1] - a[1]).map(([label, value]) => ({ label, value })), [voters]);
  const setSupport = (v, support) => { update(v.id, (x) => ({ ...x, support, lastContact: todayIso(), log: [...(x.log || []), logEntry(`Support level set to ${support}`)] })); toast(`Marked ${support}`); };

  const fields = [
    { key: "name", label: "Name", type: "text", required: true, span: 2 },
    { key: "gender", label: "Gender", type: "select", options: GENDERS },
    { key: "age", label: "Age", type: "number", min: 18, max: 110, required: true },
    { key: "constituency", label: "Constituency", type: "select", options: cons.map((c) => c.name), required: true },
    { key: "centre", label: "Polling centre", type: "text", required: true },
    { key: "booth", label: "Booth", type: "text", default: "Booth 1" },
    { key: "area", label: "Area / ward", type: "text" },
    { key: "support", label: "Support level", type: "select", options: SUPPORT, default: "Unknown" },
    { key: "previous", label: "Previous vote", type: "select", options: ["Us", "Rival", "Did not vote", "Unknown"], default: "Unknown" },
    { key: "issues", label: "Issues that matter", type: "multiselect", options: ISSUE_TAGS, span: 2 },
  ];
  const canvassFields = [{ key: "canvasser", label: "Canvasser", type: "text", required: true, default: "Shafiqul Alam" }, { key: "note", label: "Instruction", type: "textarea", span: 2, default: "Door-to-door visit before the weekend; record support level and issues." }];

  const columns = [
    { key: "name", label: "Voter", render: (v) => <div className="cell-main"><Avatar name={v.name} tone={ACCENT} size={32} /><div><b>{v.name}</b><small>{v.id} · {v.gender}, {v.age}</small></div></div> },
    { key: "constituency", label: "Constituency", render: (v) => <>{v.constituency}<span className="cell-sub">{v.centre} · {v.booth}</span></> },
    { key: "area", label: "Area" },
    { key: "support", label: "Support", render: (v) => <StatusPill value={v.support} map={SUPPORT_TONE} /> },
    { key: "issues", label: "Issues", sortable: false, render: (v) => <div style={{ display: "flex", gap: 4, flexWrap: "wrap" }}>{v.issues.map((i) => <span key={i} className="pill tone-amber">{i}</span>)}</div> },
    { key: "lastContact", label: "Last contact", render: (v) => (v.lastContact ? <>{fmtDate(v.lastContact)}<span className="cell-sub">{v.canvasser}</span></> : <span className="muted">Never</span>) },
  ];

  return (
    <ModuleLayout moduleKey="voters" kpis={kpis} actions={<button className="btn btn-primary" onClick={() => setForm({})}><Plus size={15} /> Add voter</button>}>
      <div className="note-box violet" style={{ margin: "0 0 18px" }}><ShieldAlert size={16} /> Legal basis: voter data is held under the constituency coordinator role only. Exports are disabled and every access is audited. Confirm local election and data-protection rules before importing lists.</div>
      <nav className="seg-tabs" style={{ marginBottom: 18, display: "inline-flex" }}>
        {[["list", `Voters (${voters.length})`], ["map", "Support map"], ["issues", "Issue tracker"]].map(([k, l]) => <button key={k} className={view === k ? "active" : ""} onClick={() => setView(k)}>{l}</button>)}
      </nav>

      {view === "list" && <section className="panel"><div className="panel-head"><h3><UserCheck size={17} /> Voter Information</h3></div>
        <DataTable columns={columns} rows={voters} searchKeys={["name", "id", "area", "centre"]} filters={[{ key: "constituency", label: "Constituency" }, { key: "support", label: "Support", options: SUPPORT }, { key: "previous", label: "Previous vote" }]} onRowClick={(v) => setOpen(v.id)} selectable bulk={(ids, clear) => <><button className="btn btn-primary" onClick={() => { setCanvassFor(ids); clear(); }}><UserPlus size={14} /> Assign canvasser</button><button className="btn btn-ghost" onClick={() => { ids.forEach((id) => update(id, (x) => ({ ...x, support: "Swing", log: [...(x.log || []), logEntry("Tagged swing (bulk)")] }))); toast(`${ids.length} tagged as swing`, "amber"); clear(); }}><Tag size={14} /> Tag swing</button></>} /></section>}

      {view === "map" && <div className="two-col">
        <Panel title="Support by constituency" icon={MapPin}><ColumnChart data={byCon} height={240} series={[{ key: "Strong", color: "var(--tone-green)" }, { key: "Lean", color: "var(--tone-teal)" }, { key: "Swing", color: "var(--tone-amber)" }, { key: "Opposed", color: "var(--tone-rose)" }]} /></Panel>
        <Panel title="Overall support" icon={UserCheck}><Donut data={SUPPORT.map((s) => ({ label: s, value: voters.filter((v) => v.support === s).length, color: `var(--tone-${SUPPORT_TONE[s]})` }))} centerLabel="voters" /></Panel>
      </div>}

      {view === "issues" && <div className="two-col">
        <Panel title="Issues by frequency" icon={Tag}><BarList data={issues} /></Panel>
        <Panel title="Previous election behaviour" icon={UserCheck}><BarList data={["Us", "Rival", "Did not vote", "Unknown"].map((p) => ({ label: p, value: voters.filter((v) => v.previous === p).length }))} /></Panel>
      </div>}

      {current && (
        <Drawer title={current.name} subtitle={`${current.id} · ${current.constituency} · ${current.centre}, ${current.booth}`} avatar={<Avatar name={current.name} tone={ACCENT} />} badge={<StatusPill value={current.support} map={SUPPORT_TONE} />} onClose={() => setOpen(null)}
          footer={<><button className="btn btn-ghost" onClick={() => setForm(current)}><Pencil size={15} /> Edit</button><span className="drawer-foot-spacer" /><button className="btn btn-primary" onClick={() => { update(current.id, (x) => ({ ...x, lastContact: todayIso(), canvasser: "Shafiqul Alam", log: [...(x.log || []), logEntry("Contact logged (phone)")] })); toast("Contact logged"); }}><Phone size={15} /> Log contact</button></>}
        >
          <Section title="Support level"><div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>{SUPPORT.map((s) => <button key={s} className={`chip ${current.support === s ? "active" : ""}`} style={{ "--tc": `var(--tone-${SUPPORT_TONE[s]})` }} onClick={() => setSupport(current, s)}>{s}</button>)}</div></Section>
          <div style={{ marginTop: 14 }}><DetailGrid rows={[["Gender / age", `${current.gender}, ${current.age}`], ["Area", current.area], ["Previous vote", current.previous], ["Issues", current.issues.join(", ")], ["Last contact", current.lastContact ? `${fmtDate(current.lastContact)} by ${current.canvasser}` : "Never"]]} /></div>
          <Section title="Activity" style={{ marginTop: 14 }}><ActivityLog items={current.log || []} compose onCompose={(t) => update(current.id, (x) => ({ ...x, log: [...(x.log || []), logEntry(t)] }))} /></Section>
        </Drawer>
      )}
      {form && <FormDrawer title={form.id ? `Edit ${form.name}` : "Add voter"} fields={fields} initial={form} onClose={() => setForm(null)} onSubmit={(v) => { const c = cons.find((x) => x.name === v.constituency); const n = { ...v, age: Number(v.age), issues: v.issues || [], constituencyId: c?.id || "", district: c?.district || "" }; if (form.id) update(form.id, n); else add({ ...n, lastContact: "", canvasser: "", log: [logEntry("Voter record created")] }); setForm(null); toast("Saved"); }} />}
      {canvassFor && <FormDrawer title={`Assign canvasser to ${canvassFor.length} voters`} fields={canvassFields} onClose={() => setCanvassFor(null)} submitLabel="Assign" onSubmit={(v) => { canvassFor.forEach((id) => update(id, (x) => ({ ...x, canvasser: v.canvasser, log: [...(x.log || []), logEntry(`Assigned to ${v.canvasser}: ${v.note}`)] }))); toast(`${canvassFor.length} voters assigned to ${v.canvasser}`); setCanvassFor(null); }} />}
    </ModuleLayout>
  );
}
