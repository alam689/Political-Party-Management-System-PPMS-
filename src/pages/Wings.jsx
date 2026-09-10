<<<<<<< HEAD
import { Plus, Flag, Users, Network, Building2 } from "lucide-react";
import { Breadcrumb, PageHeader, KpiStrip, Panel } from "../components/ui.jsx";
import { useToast } from "../context/ToastContext.jsx";
import { WINGS, AFFILIATES } from "../data/wings.js";
=======
import { useState } from "react";
import { Plus, Flag, Users, Network, Building2, Pencil, ArrowRight } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { Panel } from "../components/ui.jsx";
import { ModuleLayout, DetailGrid, Section, ActivityLog, logEntry } from "../components/kit/Bits.jsx";
import Drawer from "../components/kit/Drawer.jsx";
import FormDrawer from "../components/kit/EntityForm.jsx";
import { useCollection } from "../context/DataContext.jsx";
import { useToast } from "../context/ToastContext.jsx";
import { seedWings } from "../data/seed/wings.js";
import { seedMembers } from "../data/seed/members.js";
import { seedCommittees } from "../data/seed/committees.js";
import { num, sum } from "../lib/format.js";
>>>>>>> 4279b1af1c3f1080bd8607165dfaaea1156e63b7

const ACCENT = "var(--accent-red)";
const TONES = ["green", "blue", "violet", "amber", "rose", "teal"];

const FIELDS = [
  { key: "name", label: "Organisation name", type: "text", required: true, span: 2 },
  { key: "label", label: "Short description", type: "text", required: true, span: 2 },
  { key: "kind", label: "Type", type: "select", options: ["Wing", "Affiliate"], required: true, default: "Wing" },
  { key: "tone", label: "Colour", type: "select", options: TONES, default: "green" },
  { key: "president", label: "President / Convener", type: "text" },
  { key: "secretary", label: "General Secretary", type: "text" },
  { key: "phone", label: "Office phone", type: "tel" },
  { key: "founded", label: "Founded (year)", type: "number", min: 1900, max: 2026 },
  { key: "levels", label: "Hierarchy levels", type: "select", options: ["National", "National → District", "National → Upazila", "National → Ward"], default: "National → Ward" },
  { key: "status", label: "Status", type: "select", options: ["Active", "Dormant"], default: "Active" },
];

export default function Wings() {
  const toast = useToast();
<<<<<<< HEAD
  return (
    <div className="fade-in">
      <Breadcrumb items={[{ label: "Home", to: "/" }, { label: "Organization" }, { label: "Wings & Affiliates" }]} />

      <PageHeader
        icon={Flag}
        accent={ACCENT}
        title="Wings & Affiliates"
        subtitle="Youth, women, student, labour and professional wings — each with its own committee hierarchy from National to Ward, linked to the parent party."
        actions={<button className="btn btn-danger" onClick={() => toast("The “New Wing” setup opens here.", { tone: "info" })}><Plus size={15} /> New Wing</button>}
      />

      <KpiStrip items={KPIS} accent={ACCENT} variant="module" />

      <Panel title="Wing Organizations" icon={Flag} style={{ marginBottom: 20 }}
        action={<span className="pill tone-red">{WINGS.length} wings</span>}>
=======
  const navigate = useNavigate();
  const { items: wings, add, update } = useCollection("wings", seedWings, { prefix: "WNG" });
  const { items: members } = useCollection("members", seedMembers, { prefix: "BD" });
  const { items: committees } = useCollection("committees", seedCommittees, { prefix: "CMT" });
  const [open, setOpen] = useState(null);
  const [form, setForm] = useState(null);
  const [dtab, setDtab] = useState("overview");

  const ws = wings.filter((w) => w.kind === "Wing"), affs = wings.filter((w) => w.kind === "Affiliate");
  const kpis = [
    { label: "Wing Organisations", value: ws.length, sub: "youth, women, student…" },
    { label: "Affiliate Bodies", value: affs.length, sub: "forums & institutes" },
    { label: "Combined Members", value: `${(sum(ws, (w) => w.members) / 1e6).toFixed(2)}M`, sub: "reported across wings", delta: "+4.2%", dir: "up" },
    { label: "Wing Committees", value: num(sum(ws, (w) => w.committees)), sub: "national → ward" },
  ];
  const current = open ? wings.find((w) => w.id === open) : null;
  const wingMembers = current ? members.filter((m) => m.wing === current.name) : [];
  const wingCommittees = current ? committees.filter((c) => c.wing === current.name) : [];

  return (
    <ModuleLayout moduleKey="wings" kpis={kpis} actions={<button className="btn btn-danger" onClick={() => setForm({})}><Plus size={15} /> New Wing</button>}>
      <Panel title="Wing Organizations" icon={Flag} style={{ marginBottom: 20 }} action={<span className="pill tone-red">{ws.length} wings</span>}>
>>>>>>> 4279b1af1c3f1080bd8607165dfaaea1156e63b7
        <div className="tiles">
          {ws.map((w) => (
            <button key={w.id} className="tile" style={{ "--tc": `var(--tone-${w.tone})`, textAlign: "left" }} onClick={() => { setOpen(w.id); setDtab("overview"); }}>
              <div className="tile-ic"><Flag size={20} /></div>
              <h4>{w.name}</h4>
              <p>{w.label} · President {w.president}</p>
              <div style={{ display: "flex", gap: 8, marginTop: 12, flexWrap: "wrap" }}>
                <span className="pill" style={{ "--tc": `var(--tone-${w.tone})` }}><Users size={12} /> {num(w.members)}</span>
                <span className="pill tone-teal"><Network size={12} /> {num(w.committees)}</span>
              </div>
            </button>
          ))}
        </div>
      </Panel>
      <Panel title="Affiliate Organizations" icon={Building2} action={<span className="pill tone-violet">{affs.length} affiliates</span>}>
        <div className="chip-grid">
          {affs.map((a) => <button key={a.id} className="chip" style={{ "--tc": `var(--tone-${a.tone})` }} onClick={() => { setOpen(a.id); setDtab("overview"); }}><span className="chip-ic"><Building2 size={14} /></span><b style={{ fontWeight: 700 }}>{a.name}</b> · {a.label}</button>)}
        </div>
      </Panel>

      {current && (
        <Drawer title={current.name} subtitle={`${current.id} · ${current.kind} · ${current.label}`} badge={<span className={`pill tone-${current.status === "Active" ? "green" : "amber"}`}>{current.status}</span>} onClose={() => setOpen(null)}
          tabs={[{ key: "overview", label: "Overview" }, { key: "members", label: "Members", count: wingMembers.length }, { key: "committees", label: "Committees", count: wingCommittees.length }, { key: "activity", label: "Activity", count: (current.log || []).length }]} tab={dtab} onTab={setDtab}
          footer={<><button className="btn btn-ghost" onClick={() => setForm(current)}><Pencil size={15} /> Edit</button><span className="drawer-foot-spacer" /><button className="btn btn-primary" onClick={() => navigate("/committees")}>Committee register <ArrowRight size={15} /></button></>}
        >
          {dtab === "overview" && <>
            <div className="stat-row"><div className="stat"><label>Reported members</label><b>{num(current.members)}</b></div><div className="stat"><label>Committees</label><b>{num(current.committees)}</b></div><div className="stat"><label>In directory</label><b>{wingMembers.length}</b><small>member records tagged</small></div></div>
            <div style={{ marginTop: 16 }}><DetailGrid rows={[["President / Convener", current.president], ["General Secretary", current.secretary], ["Office phone", current.phone], ["Founded", current.founded], ["Hierarchy", current.levels], ["Type", current.kind]]} /></div>
          </>}
          {dtab === "members" && <div className="mini-list">{wingMembers.slice(0, 25).map((m) => <div key={m.id} className="mini-item"><Users size={15} style={{ color: "var(--primary)" }} /><div className="grow"><b>{m.name}</b><small>{m.id} · {m.district} · {m.status}</small></div></div>)}{wingMembers.length === 0 && <p className="muted">No member records tagged to this organisation yet.</p>}{wingMembers.length > 25 && <button className="btn btn-ghost" onClick={() => navigate("/members")}>See all {wingMembers.length} in Members</button>}</div>}
          {dtab === "committees" && <div className="mini-list">{wingCommittees.map((c) => <div key={c.id} className="mini-item"><Network size={15} style={{ color: "var(--primary)" }} /><div className="grow"><b>{c.name}</b><small>{c.scope} · {c.status} · {c.positions.filter((p) => p.holder).length}/{c.positions.length} filled</small></div></div>)}{wingCommittees.length === 0 && <p className="muted">No committee records for this organisation yet. Create them from the Committees module with organisation set to {current.name}.</p>}</div>}
          {dtab === "activity" && <ActivityLog items={current.log || []} compose onCompose={(t) => update(current.id, (w) => ({ ...w, log: [...(w.log || []), logEntry(t)] }))} />}
        </Drawer>
      )}
      {form && <FormDrawer title={form.id ? `Edit ${form.name}` : "New wing or affiliate"} fields={FIELDS} initial={form} onClose={() => setForm(null)} onSubmit={(v) => { if (form.id) update(form.id, v); else add({ ...v, members: 0, committees: 0, log: [logEntry("Organisation created")] }); setForm(null); toast("Saved"); }} />}
    </ModuleLayout>
  );
}
