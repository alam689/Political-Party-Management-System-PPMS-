import { useMemo, useState } from "react";
import { Plus, Award, Briefcase, UserX, TrendingUp, UserCheck, Pencil } from "lucide-react";
import { Panel } from "../../components/ui.jsx";
import { ModuleLayout, StatusPill, DetailGrid, Section, ActivityLog, logEntry, ConfirmDialog, Stub } from "../../components/kit/Bits.jsx";
import DataTable from "../../components/kit/DataTable.jsx";
import Drawer, { Avatar } from "../../components/kit/Drawer.jsx";
import FormDrawer from "../../components/kit/EntityForm.jsx";
import SearchableSelect from "../../components/SearchableSelect.jsx";
import { useCollection } from "../../context/DataContext.jsx";
import { useToast } from "../../context/ToastContext.jsx";
import { seedLeaders, seedPortfolios, LEADER_LEVELS } from "../../data/seed/leaders.js";
import { seedCommittees } from "../../data/seed/committees.js";
import { POSITIONS } from "../../data/committees.js";
import { fmtDate, todayIso } from "../../lib/format.js";

const ACCENT = "#8a6fd0";
const TONE = { Active: "green", "Term ended": "rose" };

export default function Leadership() {
  const toast = useToast();
  const { items: leaders, add, update } = useCollection("leaders", seedLeaders, { prefix: "LDR" });
  const { items: portfolios, update: updatePortfolio } = useCollection("portfolios", seedPortfolios, { prefix: "PFL" });
  const { items: committees } = useCollection("committees", seedCommittees, { prefix: "CMT" });
  const [view, setView] = useState("leaders");
  const [open, setOpen] = useState(null);
  const [dtab, setDtab] = useState("profile");
  const [form, setForm] = useState(null);
  const [confirm, setConfirm] = useState(null);
  const [pfAssign, setPfAssign] = useState({});

  const active = leaders.filter((l) => l.status === "Active");
  const avgTenure = active.length ? (active.reduce((s, l) => s + (Date.now() - new Date(l.since)) / (365.25 * 86400000), 0) / active.length).toFixed(1) : 0;
  const vacantPortfolios = portfolios.filter((p) => !p.leaderId);
  const vacantPositions = committees.flatMap((c) => c.positions.filter((p) => !p.holder).map((p) => ({ ...p, committee: c.name, cid: c.id, scope: c.scope })));
  const year = todayIso().slice(0, 4);
  const kpis = [
    { label: "Central Leaders", value: active.filter((l) => l.level === "National").length, sub: "national bodies" },
    { label: "Vacant Positions", value: vacantPortfolios.length + vacantPositions.length, sub: `${vacantPortfolios.length} portfolios · ${vacantPositions.length} committee posts`, tone: "amber" },
    { label: "Avg. Tenure", value: `${avgTenure} yrs`, sub: "current term" },
    { label: "Appointments (YTD)", value: leaders.filter((l) => (l.since || "").startsWith(year)).length, sub: "this year", tone: "green" },
  ];

  const current = open ? leaders.find((l) => l.id === open) : null;
  const log = (id, text) => update(id, (l) => ({ ...l, log: [...(l.log || []), logEntry(text)] }));

  const fields = [
    { key: "name", label: "Leader name", type: "text", required: true, span: 2 },
    { key: "memberId", label: "Member ID", type: "text", placeholder: "BD-2026137" },
    { key: "position", label: "Position", type: "select", options: POSITIONS.map((p) => p.name), required: true },
    { key: "committee", label: "Committee", type: "select", options: committees.map((c) => c.name), required: true },
    { key: "level", label: "Level", type: "select", options: LEADER_LEVELS, required: true, default: "District" },
    { key: "portfolio", label: "Portfolio", type: "select", options: portfolios.map((p) => p.name) },
    { key: "since", label: "Appointed on", type: "date", required: true, default: todayIso() },
    { key: "termEnd", label: "Term ends", type: "date", required: true },
    { key: "phone", label: "Mobile", type: "tel" },
    { key: "bio", label: "Biography", type: "textarea", span: 2, rows: 3 },
  ];

  const promote = (l, position) => { update(l.id, (x) => ({ ...x, position, history: [...(x.history || []), { position: x.position, committee: x.committee, from: x.since.slice(0, 4), to: year }], since: todayIso(), log: [...(x.log || []), logEntry(`Promoted to ${position}`)] })); toast(`${l.name} promoted to ${position}`); };
  const endTerm = (l, reason) => { update(l.id, (x) => ({ ...x, status: "Term ended", history: [...(x.history || []), { position: x.position, committee: x.committee, from: x.since.slice(0, 4), to: year }], log: [...(x.log || []), logEntry(`Term ended — ${reason}`)] })); if (l.portfolio) { const p = portfolios.find((pf) => pf.leaderId === l.id); if (p) updatePortfolio(p.id, { leaderId: "", leaderName: "" }); } toast("Term ended", "amber"); };
  const assignPortfolio = (p, leaderName) => { const l = leaders.find((x) => x.name === leaderName); if (!l) return; updatePortfolio(p.id, { leaderId: l.id, leaderName: l.name }); update(l.id, (x) => ({ ...x, portfolio: p.name, log: [...(x.log || []), logEntry(`Assigned portfolio: ${p.name}`)] })); setPfAssign((a) => ({ ...a, [p.id]: "" })); toast(`${l.name} now holds ${p.name}`); };

  const columns = [
    { key: "name", label: "Leader", render: (l) => <div className="cell-main"><Avatar name={l.name} tone={ACCENT} size={34} /><div><b>{l.name}</b><small>{l.id}{l.memberId ? ` · ${l.memberId}` : ""}</small></div></div> },
    { key: "position", label: "Position" },
    { key: "committee", label: "Committee", render: (l) => <>{l.committee}<span className="cell-sub">{l.level}</span></> },
    { key: "portfolio", label: "Portfolio", render: (l) => l.portfolio || <span className="muted">—</span> },
    { key: "since", label: "Since", render: (l) => fmtDate(l.since) },
    { key: "termEnd", label: "Term ends", render: (l) => fmtDate(l.termEnd) },
    { key: "status", label: "Status", render: (l) => <StatusPill value={l.status} map={TONE} /> },
  ];

  return (
    <ModuleLayout moduleKey="leadership" kpis={kpis} actions={<button className="btn btn-primary" onClick={() => setForm({})}><Plus size={15} /> New appointment</button>}>
      <nav className="seg-tabs" style={{ marginBottom: 18, display: "inline-flex" }}>
        {[["leaders", `Leaders (${leaders.length})`], ["portfolios", `Portfolios (${portfolios.length})`], ["vacancies", `Vacancies (${vacantPortfolios.length + vacantPositions.length})`]].map(([k, l]) => <button key={k} className={view === k ? "active" : ""} onClick={() => setView(k)}>{l}</button>)}
      </nav>

      {view === "leaders" && (
        <section className="panel">
          <div className="panel-head"><h3><Award size={17} /> Leader Directory</h3></div>
          <DataTable columns={columns} rows={leaders} searchKeys={["name", "position", "committee", "portfolio"]} filters={[{ key: "level", label: "Level", options: LEADER_LEVELS }, { key: "status", label: "Status", options: ["Active", "Term ended"] }, { key: "portfolio", label: "Portfolio" }]} onRowClick={(l) => { setOpen(l.id); setDtab("profile"); }} />
        </section>
      )}

      {view === "portfolios" && (
        <div className="tiles">
          {portfolios.map((p) => (
            <div key={p.id} className="tile" style={{ "--tc": p.leaderId ? ACCENT : "var(--tone-amber)" }}>
              <div className="tile-ic"><Briefcase size={20} /></div>
              <h4>{p.name}</h4>
              <p>{p.desc}</p>
              <div style={{ marginTop: 12 }}>
                {p.leaderId ? <div className="mini-item"><Avatar name={p.leaderName} tone={ACCENT} size={28} /><div className="grow"><b>{p.leaderName}</b><small>{p.department}</small></div><button className="btn btn-ghost" onClick={() => { updatePortfolio(p.id, { leaderId: "", leaderName: "" }); toast("Portfolio vacated", "amber"); }}>Vacate</button></div> : (
                  <div style={{ display: "flex", gap: 6 }}>
                    <div style={{ flex: 1 }}><SearchableSelect options={active.map((l) => l.name)} value={pfAssign[p.id] || ""} onChange={(v) => setPfAssign((a) => ({ ...a, [p.id]: v }))} placeholder="Assign leader…" /></div>
                    <button className="btn btn-primary" disabled={!pfAssign[p.id]} onClick={() => assignPortfolio(p, pfAssign[p.id])}><UserCheck size={14} /></button>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {view === "vacancies" && (
        <div className="two-col">
          <Panel title="Vacant portfolios" icon={Briefcase} action={<span className="pill tone-amber">{vacantPortfolios.length}</span>}>
            {vacantPortfolios.length ? <div className="mini-list">{vacantPortfolios.map((p) => <div key={p.id} className="mini-item"><Briefcase size={15} style={{ color: "var(--tone-amber)" }} /><div className="grow"><b>{p.name}</b><small>{p.department}</small></div><button className="btn btn-ghost" onClick={() => setView("portfolios")}>Assign</button></div>)}</div> : <Stub title="No vacant portfolios" />}
          </Panel>
          <Panel title="Vacant committee positions" icon={UserX} action={<span className="pill tone-amber">{vacantPositions.length}</span>}>
            <div className="mini-list" style={{ maxHeight: 520, overflowY: "auto" }}>{vacantPositions.slice(0, 40).map((p, i) => <div key={i} className="mini-item"><UserX size={15} style={{ color: "var(--tone-rose)" }} /><div className="grow"><b>{p.position}</b><small>{p.committee} · {p.scope}</small></div></div>)}</div>
          </Panel>
        </div>
      )}

      {current && (
        <Drawer title={current.name} subtitle={`${current.position} · ${current.committee}`} avatar={<Avatar name={current.name} tone={ACCENT} />} badge={<StatusPill value={current.status} map={TONE} />} onClose={() => setOpen(null)}
          tabs={[{ key: "profile", label: "Profile" }, { key: "history", label: "Term history", count: (current.history || []).length }, { key: "activity", label: "Activity", count: (current.log || []).length }]} tab={dtab} onTab={setDtab}
          meta={<><span className="ref-chip">{current.level}</span>{current.portfolio && <span className="pill tone-violet">{current.portfolio}</span>}<span className="drawer-meta-text">Term {fmtDate(current.since)} → {fmtDate(current.termEnd)}</span></>}
          footer={<>
            <button className="btn btn-ghost" onClick={() => setForm(current)}><Pencil size={15} /> Edit</button>
            <span className="drawer-foot-spacer" />
            {current.status === "Active" && <>
              <button className="btn btn-ghost danger" onClick={() => setConfirm({ title: "End term", text: `End ${current.name}'s term as ${current.position}?`, tone: "danger", withReason: true, onConfirm: (r) => endTerm(current, r) })}><UserX size={15} /> End term</button>
              <button className="btn btn-primary" onClick={() => setConfirm({ title: "Promote leader", text: "Enter the new position.", withReason: true, reasonLabel: "New position (e.g. Senior Vice President)", confirmLabel: "Promote", onConfirm: (r) => promote(current, r) })}><TrendingUp size={15} /> Promote</button>
            </>}
          </>}
        >
          {dtab === "profile" && <><DetailGrid rows={[["Member ID", current.memberId], ["Mobile", current.phone], ["Committee", current.committee], ["Level", current.level], ["Portfolio", current.portfolio], ["Appointed", fmtDate(current.since)], ["Term ends", fmtDate(current.termEnd)]]} /><Section title="Biography" style={{ marginTop: 16 }}><p style={{ fontSize: 13.5, lineHeight: 1.55 }}>{current.bio || "No biography on file."}</p></Section></>}
          {dtab === "history" && <div className="timeline">{[{ position: current.position, committee: current.committee, from: current.since.slice(0, 4), to: current.status === "Active" ? "present" : current.termEnd.slice(0, 4) }, ...[...(current.history || [])].reverse()].map((h, i) => <div key={i} className={`tl-item ${i === 0 ? "current" : "done"}`}><span className="tl-dot">{i + 1}</span><div className="tl-body"><b>{h.position}</b><p>{h.committee}</p><small>{h.from} – {h.to}</small></div></div>)}</div>}
          {dtab === "activity" && <ActivityLog items={current.log || []} compose onCompose={(t) => log(current.id, t)} />}
        </Drawer>
      )}

      {form && (
        <FormDrawer title={form.id ? `Edit ${form.name}` : "New appointment"} fields={fields} initial={form} onClose={() => setForm(null)}
          onSubmit={(v) => { if (form.id) { update(form.id, v); toast("Leader updated"); } else { const c = committees.find((x) => x.name === v.committee); add({ ...v, committeeId: c?.id || "", status: "Active", history: [], log: [logEntry(`Appointed as ${v.position}`)] }); toast("Appointment recorded"); } setForm(null); }} />
      )}
      <ConfirmDialog open={!!confirm} {...(confirm || {})} onConfirm={(r) => { confirm.onConfirm(r); setConfirm(null); }} onCancel={() => setConfirm(null)} />
    </ModuleLayout>
  );
}
