<<<<<<< HEAD
import { Plus, Settings2, Network, Layers, ListOrdered, GitBranch } from "lucide-react";
import { Breadcrumb, PageHeader, KpiStrip, Panel } from "../components/ui.jsx";
import { useToast } from "../context/ToastContext.jsx";
import {
  SCOPES, COMMITTEE_TYPES, POSITIONS, NATIONAL_ORGANOGRAM, LIFECYCLE,
} from "../data/committees.js";
=======
import { useMemo, useState } from "react";
import { Plus, Settings2, Network, Layers, ListOrdered, GitBranch, UserMinus, UserPlus, ArrowRight, RefreshCw, Trash2, Pencil } from "lucide-react";
import { Panel } from "../components/ui.jsx";
import { ModuleLayout, StatusPill, DetailGrid, Section, ActivityLog, logEntry, ConfirmDialog, ProgressBar } from "../components/kit/Bits.jsx";
import DataTable from "../components/kit/DataTable.jsx";
import Drawer from "../components/kit/Drawer.jsx";
import FormDrawer from "../components/kit/EntityForm.jsx";
import SearchableSelect from "../components/SearchableSelect.jsx";
import { useCollection } from "../context/DataContext.jsx";
import { useToast } from "../context/ToastContext.jsx";
import { SCOPES, POSITIONS, NATIONAL_ORGANOGRAM, LIFECYCLE } from "../data/committees.js";
import { seedCommittees, seedCommitteeTypes, LIFECYCLE_TONE } from "../data/seed/committees.js";
import { seedMembers } from "../data/seed/members.js";
import { WING_NAMES } from "../data/seed/common.js";
import { fmtDate, addDays, todayIso, pct } from "../lib/format.js";
>>>>>>> 4279b1af1c3f1080bd8607165dfaaea1156e63b7

const ACCENT = "var(--brand)";

function OrgNode({ node, level = 0 }) {
  return (
    <li className="org-branch">
      <div className={`org-card lvl${Math.min(level, 2)}`}><div className="role">{node.role}</div><div className="name">{node.name}</div></div>
      {node.children?.length > 0 && <ul className="org-children">{node.children.map((c, i) => <OrgNode key={i} node={c} level={level + 1} />)}</ul>}
    </li>
  );
}

/* Build a tree from a committee's positions: head → secretaries → members */
function committeeTree(c) {
  const order = (p) => POSITIONS.find((x) => x.name === p)?.order ?? 99;
  const ps = [...c.positions].sort((a, b) => order(a.position) - order(b.position));
  const head = ps[0];
  const secs = ps.slice(1).filter((p) => /Secretary|President|Chair/.test(p.position) && !/Member/.test(p.position));
  const rest = ps.slice(1).filter((p) => !secs.includes(p));
  const leaf = (p) => ({ role: p.position, name: p.holder || "Vacant" });
  return { role: head?.position || "Head", name: head?.holder || "Vacant", children: [...secs.map(leaf), ...(rest.length ? [{ role: `${rest.length} members`, name: rest.filter((p) => p.holder).length + " filled", children: rest.slice(0, 6).map(leaf) }] : [])] };
}

export default function Committees() {
  const toast = useToast();
<<<<<<< HEAD
=======
  const { items: committees, add, update, remove } = useCollection("committees", seedCommittees, { prefix: "CMT" });
  const { items: types, add: addType, update: updateType } = useCollection("committeeTypes", seedCommitteeTypes, { prefix: "CTY" });
  const { items: members } = useCollection("members", seedMembers, { prefix: "BD" });
  const [view, setView] = useState("register");
  const [open, setOpen] = useState(null);
  const [dtab, setDtab] = useState("overview");
  const [creating, setCreating] = useState(false);
  const [editType, setEditType] = useState(null);
  const [confirm, setConfirm] = useState(null);
  const [assign, setAssign] = useState({});
  const [orgSel, setOrgSel] = useState("");

  const totalPos = committees.reduce((s, c) => s + c.positions.length, 0);
  const filledPos = committees.reduce((s, c) => s + c.positions.filter((p) => p.holder).length, 0);
  const soon = addDays(todayIso(), 90);
  const renewalDue = committees.filter((c) => c.status === "In Tenure" && c.tenureEnd <= soon || c.status === "Renewal Due").length;
  const kpis = [
    { label: "Committee Types", value: types.length, sub: "configurable" },
    { label: "Committees", value: committees.length.toLocaleString(), sub: `${committees.filter((c) => c.status === "In Tenure").length} in tenure` },
    { label: "Positions Filled", value: `${pct(filledPos, totalPos)}%`, sub: `${totalPos - filledPos} vacant`, tone: "green" },
    { label: "Renewal Due", value: renewalDue, sub: "within 90 days", tone: "amber" },
  ];

  const current = open ? committees.find((c) => c.id === open) : null;
  const log = (id, text) => update(id, (c) => ({ ...c, log: [...(c.log || []), logEntry(text)] }));
  const nameOf = (id) => committees.find((c) => c.id === id)?.name || "—";
  const memberOpts = useMemo(() => members.filter((m) => m.status === "Active").map((m) => `${m.name} (${m.id})`), [members]);

  const setHolder = (idx, value) => {
    const m = members.find((x) => value.endsWith(`(${x.id})`));
    update(current.id, (c) => ({ ...c, positions: c.positions.map((p, i) => (i === idx ? { ...p, holder: m ? m.name : value.replace(/\s*\(.*\)$/, ""), memberId: m ? m.id : "", since: todayIso() } : p)), log: [...(c.log || []), logEntry(`${m ? m.name : value} appointed as ${c.positions[idx].position}`)] }));
    setAssign((a) => ({ ...a, [idx]: "" }));
    toast("Position filled");
  };
  const vacate = (idx) => update(current.id, (c) => ({ ...c, positions: c.positions.map((p, i) => (i === idx ? { ...p, holder: "", memberId: "", since: "" } : p)), log: [...(c.log || []), logEntry(`${c.positions[idx].holder} vacated ${c.positions[idx].position}`)] }));
  const advance = (c) => {
    const i = LIFECYCLE.indexOf(c.status);
    const next = LIFECYCLE[Math.min(i + 1, LIFECYCLE.length - 1)];
    update(c.id, (x) => ({ ...x, status: next, log: [...(x.log || []), logEntry(`Lifecycle: ${x.status} → ${next}`)] }));
    toast(`Committee moved to ${next}`);
  };
  const renew = (c) => {
    const yrs = types.find((t) => t.name === c.type)?.tenureYears || 3;
    const start = todayIso();
    update(c.id, (x) => ({ ...x, status: "In Tenure", tenureStart: start, tenureEnd: `${Number(start.slice(0, 4)) + yrs}${start.slice(4)}`, log: [...(x.log || []), logEntry(`Reconstituted for ${yrs} years`)] }));
    toast("Committee reconstituted");
  };

  const newFields = [
    { key: "name", label: "Committee name", type: "text", required: true, span: 2 },
    { key: "type", label: "Committee type", type: "select", options: types.map((t) => t.name), required: true },
    { key: "wing", label: "Organisation", type: "select", options: WING_NAMES, default: "Main Party" },
    { key: "area", label: "Area (district / thana / institution)", type: "text", required: true },
    { key: "parent", label: "Parent committee", type: "select", options: committees.map((c) => c.name) },
    { key: "tenureStart", label: "Tenure start", type: "date", required: true, default: todayIso() },
    { key: "sanctioned", label: "Sanctioned size", type: "number", min: 3, default: 11 },
  ];
  const typeFields = [
    { key: "name", label: "Type name", type: "text", required: true, span: 2 },
    { key: "scope", label: "Scope", type: "select", options: SCOPES, required: true },
    { key: "tenureYears", label: "Tenure (years)", type: "number", min: 1, max: 7, required: true, default: 3 },
    { key: "approver", label: "Approving authority", type: "text", required: true },
    { key: "sanctioned", label: "Default size", type: "number", min: 3, default: 11 },
    { key: "positions", label: "Allowed positions", type: "multiselect", options: POSITIONS.map((p) => p.name), span: 2, required: true },
  ];

  const columns = [
    { key: "name", label: "Committee", render: (c) => <><b>{c.name}</b><span className="cell-sub">{c.id} · {c.type}</span></> },
    { key: "scope", label: "Scope", render: (c) => <span className="ref-chip">{c.scope}</span> },
    { key: "wing", label: "Organisation" },
    { key: "parent", label: "Parent", render: (c) => <span className="muted">{nameOf(c.parent)}</span>, sortValue: (c) => nameOf(c.parent) },
    { key: "tenureEnd", label: "Tenure ends", render: (c) => fmtDate(c.tenureEnd) },
    { key: "filled", label: "Filled", render: (c) => { const f = c.positions.filter((p) => p.holder).length; return <div className="check-progress"><ProgressBar value={f} max={c.positions.length} /><small>{f}/{c.positions.length}</small></div>; }, sortValue: (c) => c.positions.filter((p) => p.holder).length / c.positions.length },
    { key: "status", label: "Status", render: (c) => <StatusPill value={c.status} map={LIFECYCLE_TONE} /> },
  ];

  const orgCommittee = committees.find((c) => c.id === orgSel) || committees[0];

>>>>>>> 4279b1af1c3f1080bd8607165dfaaea1156e63b7
  return (
    <ModuleLayout moduleKey="committees" kpis={kpis} actions={
      <>
        <button className="btn btn-ghost" onClick={() => setView("config")}><Settings2 size={15} /> Configure</button>
        <button className="btn btn-primary" onClick={() => setCreating(true)}><Plus size={15} /> New Committee</button>
      </>
    }>
      <nav className="seg-tabs" style={{ marginBottom: 18, display: "inline-flex" }}>
        {[["register", "Register"], ["organogram", "Organogram"], ["config", "Configuration"]].map(([k, l]) => <button key={k} className={view === k ? "active" : ""} onClick={() => setView(k)}>{l}</button>)}
      </nav>

<<<<<<< HEAD
      <PageHeader
        icon={Network}
        accent={ACCENT}
        title="Committees & Organogram"
        subtitle="Metadata-driven structure: Committee Type × Administrative Scope × Position hierarchy — from National down to Ward and Unit, plus every wing and affiliate."
        actions={
          <>
            <button className="btn btn-ghost" onClick={() => toast("Opening committee configuration…", { tone: "info" })}>
              <Settings2 size={15} /> Configure
            </button>
            <button className="btn btn-primary" onClick={() => toast("The “New Committee” wizard opens here.", { tone: "info" })}>
              <Plus size={15} /> New Committee
            </button>
          </>
        }
      />
=======
      {view === "register" && (
        <section className="panel">
          <div className="panel-head"><h3><Network size={17} /> Committee Register</h3><span className="pill tone-teal">National → Unit</span></div>
          <DataTable columns={columns} rows={committees} searchKeys={["name", "id", "area", "type"]} searchPlaceholder="Search committee, area, type…"
            filters={[{ key: "scope", label: "Scope", options: SCOPES }, { key: "status", label: "Status", options: LIFECYCLE }, { key: "wing", label: "Organisation" }]}
            onRowClick={(c) => { setOpen(c.id); setDtab("overview"); }} defaultSort={{ key: "name", dir: "asc" }} />
        </section>
      )}
>>>>>>> 4279b1af1c3f1080bd8607165dfaaea1156e63b7

      {view === "organogram" && (
        <>
          <Panel title="National Organogram" icon={Network} style={{ marginBottom: 20 }} action={<span className="pill tone-green">Standing Committee</span>}>
            <div className="organogram"><ul className="org-tree"><OrgNode node={NATIONAL_ORGANOGRAM} /></ul></div>
          </Panel>
          <Panel title="Committee Organogram" icon={GitBranch} action={<div style={{ minWidth: 300 }}><SearchableSelect options={committees.map((c) => c.name)} value={orgCommittee?.name || ""} onChange={(v) => setOrgSel(committees.find((c) => c.name === v)?.id || "")} placeholder="Choose a committee" /></div>}>
            {orgCommittee ? <div className="organogram"><ul className="org-tree"><OrgNode node={committeeTree(orgCommittee)} /></ul></div> : <p className="muted">No committees yet.</p>}
            {orgCommittee && <div style={{ marginTop: 10 }}><button className="btn btn-ghost" onClick={() => { setOpen(orgCommittee.id); setDtab("positions"); }}>Manage positions <ArrowRight size={14} /></button></div>}
          </Panel>
        </>
      )}

<<<<<<< HEAD
      {/* Administrative scopes */}
      <Panel title="Administrative Scopes" icon={Layers} style={{ marginBottom: 20 }}
        action={<span className="pill tone-teal">National → Unit</span>}>
        <div className="chip-grid">
          {SCOPES.map((s, i) => (
            <div key={s} className="chip" style={{ "--tc": ACCENT }}>
              <span className="chip-ic"><GitBranch size={13} /></span>{s}
            </div>
          ))}
        </div>
      </Panel>

      {/* National organogram tree — full width so the tree has room */}
      <Panel title="National Organogram" icon={Network} style={{ marginBottom: 20 }}
        action={<span className="pill tone-green">Standing Committee</span>}>
        <div className="organogram">
          <ul className="org-tree">
            <OrgNode node={NATIONAL_ORGANOGRAM} />
          </ul>
        </div>
      </Panel>

      <div className="two-col">
        {/* Committee type master */}
        <Panel title="Committee Types" icon={Settings2}
          action={<button className="btn btn-ghost" style={{ padding: "6px 12px" }} onClick={() => toast("The “Add committee type” form opens here.", { tone: "info" })}><Plus size={14} /> Add type</button>}>
          <div className="table-wrap">
            <table className="data">
              <thead>
                <tr>
                  <th>Committee Type</th>
                  <th>Scope</th>
                  <th style={{ textAlign: "right" }}>Units</th>
                  <th style={{ textAlign: "right" }}>Members</th>
                </tr>
              </thead>
              <tbody>
                {COMMITTEE_TYPES.map((t) => (
                  <tr key={t.name}>
                    <td><b style={{ fontWeight: 600 }}>{t.name}</b></td>
                    <td><span className="ref-chip">{t.scope}</span></td>
                    <td style={{ textAlign: "right" }}>{t.committees.toLocaleString()}</td>
                    <td style={{ textAlign: "right" }}>{t.members.toLocaleString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
=======
      {view === "config" && (
        <>
          <Panel title="Administrative Scopes" icon={Layers} style={{ marginBottom: 20 }} action={<span className="pill tone-teal">{SCOPES.length} scopes</span>}>
            <div className="chip-grid">{SCOPES.map((s) => <div key={s} className="chip" style={{ "--tc": ACCENT }}><span className="chip-ic"><GitBranch size={13} /></span>{s} <b style={{ marginLeft: 4 }}>{committees.filter((c) => c.scope === s).length}</b></div>)}</div>
          </Panel>
          <div className="two-col">
            <Panel title="Committee Types" icon={Settings2} action={<button className="btn btn-ghost" style={{ padding: "6px 12px" }} onClick={() => setEditType({})}><Plus size={14} /> Add type</button>}>
              <div className="table-wrap"><table className="data dense"><thead><tr><th>Type</th><th>Scope</th><th>Tenure</th><th>Positions</th><th></th></tr></thead><tbody>
                {types.map((t) => <tr key={t.id}><td><b style={{ fontWeight: 600 }}>{t.name}</b><span className="cell-sub">Approved by {t.approver}</span></td><td><span className="ref-chip">{t.scope}</span></td><td>{t.tenureYears} yrs</td><td>{t.positions.length}</td><td style={{ textAlign: "right" }}><button className="icon-btn" onClick={() => setEditType(t)} aria-label="Edit"><Pencil size={14} /></button></td></tr>)}
              </tbody></table></div>
            </Panel>
            <Panel title="Position Hierarchy" icon={ListOrdered} action={<span className="pill tone-violet">{POSITIONS.length} positions</span>}>
              <div style={{ maxHeight: 420, overflowY: "auto" }}>{POSITIONS.map((p) => <div key={p.order} className="cfg-row" style={{ gridTemplateColumns: "40px 1fr" }}><span className="cfg-order">{p.order}</span><span className="cfg-name" style={{ gridColumn: "2" }}>{p.name}</span></div>)}</div>
            </Panel>
>>>>>>> 4279b1af1c3f1080bd8607165dfaaea1156e63b7
          </div>
          <Panel title="Committee Lifecycle" style={{ marginTop: 20 }}>
            <div className="chip-grid">{LIFECYCLE.map((stage, i) => <div key={stage} className="chip" style={{ "--tc": `var(--tone-${LIFECYCLE_TONE[stage]})` }}><span className="cfg-order" style={{ width: 20, height: 20, fontSize: 11 }}>{i + 1}</span>{stage} <b style={{ marginLeft: 4 }}>{committees.filter((c) => c.status === stage).length}</b></div>)}</div>
          </Panel>
        </>
      )}

      {current && (
        <Drawer title={current.name} subtitle={`${current.id} · ${current.type} · ${current.area}`} badge={<StatusPill value={current.status} map={LIFECYCLE_TONE} />} onClose={() => setOpen(null)}
          tabs={[{ key: "overview", label: "Overview" }, { key: "positions", label: "Positions", count: current.positions.length }, { key: "lifecycle", label: "Lifecycle" }, { key: "activity", label: "Activity", count: (current.log || []).length }]} tab={dtab} onTab={setDtab}
          meta={<><span className="ref-chip">{current.scope}</span><span className="pill tone-teal">{current.wing}</span><span className="drawer-meta-text">Tenure {fmtDate(current.tenureStart)} → {fmtDate(current.tenureEnd)}</span></>}
          footer={<>
            <button className="btn btn-ghost danger" onClick={() => setConfirm({ title: "Delete committee", text: "Remove this committee record permanently?", tone: "danger", onConfirm: () => { remove(current.id); setOpen(null); toast("Committee deleted", "rose"); } })}><Trash2 size={15} /> Delete</button>
            <span className="drawer-foot-spacer" />
            {current.status === "Renewal Due" || current.status === "Dissolution" ? <button className="btn btn-primary" onClick={() => renew(current)}><RefreshCw size={15} /> Reconstitute</button>
              : current.status !== "Archived" && <button className="btn btn-primary" onClick={() => advance(current)}><ArrowRight size={15} /> Advance to {LIFECYCLE[LIFECYCLE.indexOf(current.status) + 1]}</button>}
          </>}
        >
          {dtab === "overview" && (
            <>
              <DetailGrid rows={[["Type", current.type], ["Scope", current.scope], ["Area", current.area], ["Parent", nameOf(current.parent)], ["Organisation", current.wing], ["Sanctioned size", current.sanctioned], ["Positions filled", `${current.positions.filter((p) => p.holder).length} / ${current.positions.length}`], ["Approving authority", types.find((t) => t.name === current.type)?.approver || "—"]]} />
              <Section title="Sub-committees" style={{ marginTop: 16 }}>
                {committees.filter((c) => c.parent === current.id).length ? committees.filter((c) => c.parent === current.id).map((c) => <div key={c.id} className="mini-item"><Network size={15} style={{ color: "var(--primary)" }} /><div className="grow"><b>{c.name}</b><small>{c.scope} · {c.status}</small></div><button className="btn btn-ghost" onClick={() => setOpen(c.id)}>Open</button></div>) : <p className="muted">No sub-committees.</p>}
              </Section>
            </>
          )}
          {dtab === "positions" && (
            <div className="mini-list">
              {current.positions.map((p, i) => (
                <div key={i} className="mini-item" style={{ alignItems: "flex-start" }}>
                  <span className="cfg-order" style={{ width: 24, height: 24, fontSize: 11 }}>{POSITIONS.find((x) => x.name === p.position)?.order || "·"}</span>
                  <div className="grow">
                    <b>{p.position}</b>
                    {p.holder ? <small>{p.holder}{p.memberId ? ` · ${p.memberId}` : ""} · since {fmtDate(p.since)}</small> : (
                      <div style={{ display: "flex", gap: 6, marginTop: 6 }}>
                        <div style={{ flex: 1 }}><SearchableSelect options={memberOpts} value={assign[i] || ""} onChange={(v) => setAssign((a) => ({ ...a, [i]: v }))} placeholder="Search active member…" allowCustom /></div>
                        <button className="btn btn-primary" disabled={!assign[i]} onClick={() => setHolder(i, assign[i])}><UserPlus size={14} /> Appoint</button>
                      </div>
                    )}
                  </div>
                  {p.holder ? <button className="btn btn-ghost danger" onClick={() => vacate(i)}><UserMinus size={14} /> Vacate</button> : <span className="pill tone-amber">Vacant</span>}
                </div>
              ))}
            </div>
          )}
          {dtab === "lifecycle" && (
            <>
              <div className="timeline">
                {LIFECYCLE.map((s, i) => { const cur = LIFECYCLE.indexOf(current.status); return <div key={s} className={`tl-item ${i < cur ? "done" : i === cur ? "current" : "next"}`}><span className="tl-dot">{i + 1}</span><div className="tl-body"><b>{s}</b>{i === cur && <p>Current stage</p>}</div></div>; })}
              </div>
              <Section title="Tenure">
                <DetailGrid rows={[["Start", fmtDate(current.tenureStart)], ["End", fmtDate(current.tenureEnd)], ["Days remaining", Math.max(0, Math.round((new Date(current.tenureEnd) - new Date()) / 86400000))], ["Renewal alert", current.tenureEnd <= soon ? "Due within 90 days" : "Not yet"]]} />
              </Section>
            </>
          )}
          {dtab === "activity" && <ActivityLog items={current.log || []} compose onCompose={(t) => log(current.id, t)} />}
        </Drawer>
      )}

      {creating && (
        <FormDrawer title="New committee" subtitle="Formation → Approval → Effective" fields={newFields} onClose={() => setCreating(false)}
          onSubmit={(v) => {
            const t = types.find((x) => x.name === v.type);
            const yrs = t?.tenureYears || 3;
            const parent = committees.find((c) => c.name === v.parent)?.id || "";
            const c = add({ ...v, scope: t?.scope || "District", parent, status: "Formation", tenureEnd: `${Number(v.tenureStart.slice(0, 4)) + yrs}${v.tenureStart.slice(4)}`, sanctioned: Number(v.sanctioned), positions: (t?.positions || ["President", "General Secretary", "Member"]).map((position) => ({ position, holder: "", memberId: "", since: "" })), log: [logEntry("Committee proposed (Formation)")] });
            setCreating(false); setOpen(c.id); setDtab("positions"); toast("Committee created — fill its positions");
          }} />
      )}
      {editType && (
        <FormDrawer title={editType.id ? `Edit ${editType.name}` : "New committee type"} fields={typeFields} initial={editType} onClose={() => setEditType(null)}
          onSubmit={(v) => { if (editType.id) updateType(editType.id, v); else addType({ ...v, count: 0 }); setEditType(null); toast("Committee type saved"); }} />
      )}
      <ConfirmDialog open={!!confirm} {...(confirm || {})} onConfirm={(r) => { confirm.onConfirm(r); setConfirm(null); }} onCancel={() => setConfirm(null)} />
    </ModuleLayout>
  );
}
