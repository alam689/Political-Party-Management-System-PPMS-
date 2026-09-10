import { useState } from "react";
import { Plus, ListChecks, ArrowRight, UserPlus, Check, X, Vote, Lock, Award, Fingerprint } from "lucide-react";
import { ModuleLayout, StatusPill, DetailGrid, Section, ActivityLog, logEntry, ProgressBar, ConfirmDialog } from "../../components/kit/Bits.jsx";
import DataTable from "../../components/kit/DataTable.jsx";
import Drawer from "../../components/kit/Drawer.jsx";
import FormDrawer from "../../components/kit/EntityForm.jsx";
import { BarList } from "../../components/kit/Charts.jsx";
import { useCollection } from "../../context/DataContext.jsx";
import { useToast } from "../../context/ToastContext.jsx";
import { seedInternalElections, IE_STAGES, IE_TONE, CAND_TONE, hashStr } from "../../data/seed/internalElections.js";
import { seedCommittees } from "../../data/seed/committees.js";
import { POSITIONS } from "../../data/committees.js";
import { fmtDate, fmtDateTime, pct, todayIso, addDays } from "../../lib/format.js";

export default function InternalElections() {
  const toast = useToast();
  const { items: elections, add, update } = useCollection("internalElections", seedInternalElections, { prefix: "IEL" });
  const { items: committees } = useCollection("committees", seedCommittees, { prefix: "CMT" });
  const [open, setOpen] = useState(null);
  const [dtab, setDtab] = useState("overview");
  const [form, setForm] = useState(null);
  const [nomFor, setNomFor] = useState(null);
  const [voteFor, setVoteFor] = useState(null);
  const [confirm, setConfirm] = useState(null);

  const openPolls = elections.filter((e) => ["Nominations", "Scrutiny", "Voting", "Counting"].includes(e.status));
  const kpis = [
    { label: "Open Elections", value: openPolls.length, sub: `${elections.filter((e) => e.status === "Voting").length} voting now`, tone: "green" },
    { label: "Candidates", value: elections.reduce((s, e) => s + e.candidates.length, 0), sub: "nominated" },
    { label: "Eligible Voters", value: elections.reduce((s, e) => s + e.eligible, 0).toLocaleString(), sub: "on rolls" },
    { label: "Turnout", value: `${pct(elections.filter((e) => e.status === "Voting" || e.status === "Counting" || e.status === "Published").reduce((s, e) => s + e.voted, 0), elections.filter((e) => e.status === "Voting" || e.status === "Counting" || e.status === "Published").reduce((s, e) => s + e.eligible, 0))}%`, sub: "across polls held" },
  ];
  const current = open ? elections.find((e) => e.id === open) : null;
  const audit = (e, event) => { const prev = e.audit[e.audit.length - 1]?.hash || "0"; return { at: new Date().toISOString(), event, hash: hashStr(prev + event + e.id) }; };
  const advance = (e) => {
    const i = IE_STAGES.indexOf(e.status);
    const next = IE_STAGES[Math.min(i + 1, IE_STAGES.length - 1)];
    update(e.id, (x) => {
      let candidates = x.candidates;
      if (next === "Voting") candidates = x.candidates.map((c) => (c.status === "Nominated" ? { ...c, status: "Accepted" } : c));
      return { ...x, status: next, rollFrozen: next === "Voting" ? true : x.rollFrozen, candidates, audit: [...x.audit, audit(x, next === "Voting" ? "Voter roll frozen; voting opened" : `Stage → ${next}`)], log: [...(x.log || []), logEntry(`Stage → ${next}`)] };
    });
    toast(`${e.title}: ${next}`);
  };
  const setCand = (e, cid, status) => update(e.id, (x) => ({ ...x, candidates: x.candidates.map((c) => (c.id === cid ? { ...c, status } : c)), audit: [...x.audit, audit(x, `Candidate ${cid} ${status.toLowerCase()}`)] }));
  const winners = (e) => e.positions.map((p) => { const cs = e.candidates.filter((c) => c.position === p && c.status === "Accepted").sort((a, b) => b.votes - a.votes); return { position: p, winner: cs[0], runner: cs[1] }; });

  const fields = [
    { key: "body", label: "Committee / body", type: "select", options: committees.map((c) => c.name), allowCustom: true, required: true, span: 2 },
    { key: "positions", label: "Positions contested", type: "multiselect", options: POSITIONS.map((p) => p.name), required: true, span: 2 },
    { key: "eligible", label: "Eligible voters", type: "number", min: 1, required: true },
    { key: "nominationsClose", label: "Nominations close", type: "date", required: true, default: addDays(todayIso(), 10) },
    { key: "rollFreeze", label: "Roll freeze", type: "date", required: true, default: addDays(todayIso(), 14) },
    { key: "votingStart", label: "Voting starts", type: "date", required: true, default: addDays(todayIso(), 20) },
    { key: "votingEnd", label: "Voting ends", type: "date", required: true, default: addDays(todayIso(), 21) },
  ];
  const nomFields = [
    { key: "name", label: "Candidate name", type: "text", required: true, span: 2 },
    { key: "memberId", label: "Member ID", type: "text", required: true, placeholder: "BD-2026137" },
    { key: "position", label: "Position", type: "select", options: nomFor?.positions || [], required: true },
    { key: "proposer", label: "Proposer", type: "text", required: true },
    { key: "seconder", label: "Seconder", type: "text", required: true },
  ];
  const voteFields = [
    { key: "voterId", label: "Voter member ID", type: "text", required: true, placeholder: "BD-2026137", validate: (v) => (voteFor?.votes || []).some((x) => x.voterId === v.toUpperCase()) ? "This member has already voted" : undefined },
    ...(voteFor?.positions || []).map((p) => ({ key: `pos:${p}`, label: p, type: "select", options: (voteFor?.candidates || []).filter((c) => c.position === p && c.status === "Accepted").map((c) => c.name), required: true })),
  ];

  const columns = [
    { key: "title", label: "Election", render: (e) => <><b>{e.title}</b><span className="cell-sub">{e.id} · {e.positions.join(", ")}</span></> },
    { key: "eligible", label: "Roll", align: "right", render: (e) => <span className="num">{e.eligible.toLocaleString()}</span> },
    { key: "candidates", label: "Candidates", align: "right", render: (e) => e.candidates.length, sortValue: (e) => e.candidates.length },
    { key: "voted", label: "Turnout", render: (e) => <div className="check-progress"><ProgressBar value={e.voted} max={e.eligible} /><small>{pct(e.voted, e.eligible)}%</small></div>, sortValue: (e) => e.voted / e.eligible },
    { key: "votingStart", label: "Voting", render: (e) => <>{fmtDate(e.schedule.votingStart)}<span className="cell-sub">to {fmtDate(e.schedule.votingEnd)}</span></>, sortValue: (e) => e.schedule.votingStart },
    { key: "status", label: "Stage", render: (e) => <StatusPill value={e.status} map={IE_TONE} /> },
  ];

  return (
    <ModuleLayout moduleKey="internal-elections" kpis={kpis} actions={<button className="btn btn-primary" onClick={() => setForm({})}><Plus size={15} /> Announce election</button>}>
      <section className="panel"><div className="panel-head"><h3><ListChecks size={17} /> Internal Elections</h3></div>
        <DataTable columns={columns} rows={elections} searchKeys={["title", "body"]} filters={[{ key: "status", label: "Stage", options: IE_STAGES }]} onRowClick={(e) => { setOpen(e.id); setDtab("overview"); }} defaultSort={{ key: "votingStart", dir: "asc" }} /></section>

      {current && (
        <Drawer title={current.title} subtitle={`${current.id} · ${current.positions.length} positions · ${current.eligible.toLocaleString()} eligible voters`} badge={<StatusPill value={current.status} map={IE_TONE} />} onClose={() => setOpen(null)}
          tabs={[{ key: "overview", label: "Overview" }, { key: "candidates", label: "Candidates", count: current.candidates.length }, { key: "voting", label: "Voting & results" }, { key: "audit", label: "Audit trail", count: current.audit.length }]} tab={dtab} onTab={setDtab}
          meta={<>{current.rollFrozen && <span className="pill tone-amber"><Lock size={11} /> Roll frozen</span>}<span className="drawer-meta-text">Voting {fmtDate(current.schedule.votingStart)} → {fmtDate(current.schedule.votingEnd)}</span></>}
          footer={<>
            {current.status === "Nominations" && <button className="btn btn-ghost" onClick={() => setNomFor(current)}><UserPlus size={15} /> Add nomination</button>}
            {current.status === "Voting" && <button className="btn btn-ghost" onClick={() => setVoteFor(current)}><Vote size={15} /> Cast vote</button>}
            <span className="drawer-foot-spacer" />
            {current.status !== "Published" && <button className="btn btn-primary" onClick={() => setConfirm({ title: `Move to ${IE_STAGES[IE_STAGES.indexOf(current.status) + 1]}`, text: current.status === "Scrutiny" ? "Voting opens and the voter roll freezes. This cannot be undone." : current.status === "Counting" ? "Publish the results to all members?" : "Advance this election to the next stage.", onConfirm: () => advance(current) })}><ArrowRight size={15} /> {IE_STAGES[IE_STAGES.indexOf(current.status) + 1]}</button>}
          </>}
        >
          {dtab === "overview" && <>
            <div className="timeline">{IE_STAGES.map((s, i) => { const cur = IE_STAGES.indexOf(current.status); return <div key={s} className={`tl-item ${i < cur ? "done" : i === cur ? "current" : "next"}`}><span className="tl-dot">{i + 1}</span><div className="tl-body"><b>{s}</b>{i === cur && <p>Current stage</p>}</div></div>; })}</div>
            <DetailGrid rows={[["Body", current.body], ["Positions", current.positions.join(", ")], ["Nominations close", fmtDate(current.schedule.nominationsClose)], ["Roll freeze", fmtDate(current.schedule.rollFreeze)], ["Eligible voters", current.eligible.toLocaleString()], ["Votes cast", current.voted.toLocaleString()]]} />
          </>}
          {dtab === "candidates" && <div className="mini-list">{current.positions.map((p) => <div key={p}><div className="section-label" style={{ margin: "8px 0" }}>{p}</div>{current.candidates.filter((c) => c.position === p).map((c) => <div key={c.id} className="mini-item"><Award size={15} style={{ color: "var(--primary)" }} /><div className="grow"><b>{c.name}</b><small>{c.memberId} · proposed by {c.proposer}, seconded by {c.seconder}</small></div><StatusPill value={c.status} map={CAND_TONE} />{(current.status === "Nominations" || current.status === "Scrutiny") && c.status === "Nominated" && <><button className="btn btn-ghost" onClick={() => setCand(current, c.id, "Accepted")}><Check size={13} /></button><button className="btn btn-ghost danger" onClick={() => setCand(current, c.id, "Rejected")}><X size={13} /></button></>}</div>)}{current.candidates.filter((c) => c.position === p).length === 0 && <p className="muted">No nominations yet.</p>}</div>)}</div>}
          {dtab === "voting" && <>
            <div className="stat-row"><div className="stat"><label>Turnout</label><b>{pct(current.voted, current.eligible)}%</b><small>{current.voted.toLocaleString()} of {current.eligible.toLocaleString()}</small></div><div className="stat"><label>Ballots (this session)</label><b>{(current.votes || []).length}</b></div></div>
            {["Voting", "Counting", "Published"].includes(current.status) ? winners(current).map(({ position, winner, runner }) => <Section key={position} title={position} style={{ marginTop: 14 }} action={current.status === "Published" && winner && <span className="pill tone-green"><Award size={11} /> {winner.name} elected</span>}>
              <BarList data={current.candidates.filter((c) => c.position === position && c.status === "Accepted").map((c) => ({ label: c.name, value: c.votes }))} />
              {current.status !== "Published" && runner && <p className="muted" style={{ marginTop: 8 }}>Results are sealed until published.</p>}
            </Section>) : <p className="muted" style={{ marginTop: 12 }}>Voting has not opened. Candidate list is finalised at the Scrutiny stage.</p>}
          </>}
          {dtab === "audit" && <div className="activity">{[...current.audit].reverse().map((a, i) => <div key={i} className="act-row system"><span className="act-dot" /><div><p>{a.event}</p><small><Fingerprint size={11} /> {a.hash} · {fmtDateTime(a.at)}</small></div></div>)}</div>}
        </Drawer>
      )}

      {form && <FormDrawer title="Announce internal election" fields={fields} onClose={() => setForm(null)} submitLabel="Announce" onSubmit={(v) => { const e = add({ title: `${v.body} Election ${new Date().getFullYear()}`, body: v.body, positions: v.positions, status: "Announced", eligible: Number(v.eligible), voted: 0, rollFrozen: false, schedule: { nominationsClose: v.nominationsClose, rollFreeze: v.rollFreeze, votingStart: v.votingStart, votingEnd: v.votingEnd }, candidates: [], votes: [], audit: [{ at: new Date().toISOString(), event: "Election announced", hash: hashStr(v.body + Date.now()) }], log: [logEntry("Announced")] }); setForm(null); setOpen(e.id); toast("Election announced — members notified"); }} />}
      {nomFor && <FormDrawer title={`Nomination — ${nomFor.title}`} fields={nomFields} onClose={() => setNomFor(null)} submitLabel="Submit nomination" onSubmit={(v) => { update(nomFor.id, (x) => ({ ...x, candidates: [...x.candidates, { id: `CAN-${Date.now().toString(36)}`, ...v, memberId: v.memberId.toUpperCase(), status: "Nominated", votes: 0 }], audit: [...x.audit, audit(x, `Nomination received: ${v.name} for ${v.position}`)] })); setNomFor(null); toast("Nomination submitted"); }} />}
      {voteFor && <FormDrawer title={`Ballot — ${voteFor.title}`} subtitle="One member, one vote per position. Each ballot is hashed into the audit chain." fields={voteFields} onClose={() => setVoteFor(null)} submitLabel="Cast ballot" onSubmit={(v) => { update(voteFor.id, (x) => { const choices = x.positions.map((p) => v[`pos:${p}`]); const candidates = x.candidates.map((c) => (choices.includes(c.name) && c.position === x.positions[choices.indexOf(c.name)] ? { ...c, votes: c.votes + 1 } : c)); return { ...x, candidates, voted: x.voted + 1, votes: [...(x.votes || []), { voterId: v.voterId.toUpperCase(), at: new Date().toISOString() }], audit: [...x.audit, audit(x, `Ballot cast by ${v.voterId.toUpperCase().slice(0, 5)}***`)] }; }); setVoteFor(null); toast("Ballot recorded and hashed"); }} />}
      <ConfirmDialog open={!!confirm} {...(confirm || {})} onConfirm={(r) => { confirm.onConfirm(r); setConfirm(null); }} onCancel={() => setConfirm(null)} />
    </ModuleLayout>
  );
}
