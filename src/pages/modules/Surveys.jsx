import { useMemo, useState } from "react";
import { Plus, ClipboardList, Play, Square, Link2, Trash2, BarChart3, Users } from "lucide-react";
import { ModuleLayout, StatusPill, DetailGrid, Section, ProgressBar } from "../../components/kit/Bits.jsx";
import DataTable from "../../components/kit/DataTable.jsx";
import Drawer from "../../components/kit/Drawer.jsx";
import FormDrawer from "../../components/kit/EntityForm.jsx";
import { BarList, Donut } from "../../components/kit/Charts.jsx";
import { useCollection } from "../../context/DataContext.jsx";
import { useToast } from "../../context/ToastContext.jsx";
import { seedSurveys, SURVEY_TYPES, SURVEY_TONE, Q_TYPES } from "../../data/seed/engagement.js";
import { DISTRICTS } from "../../data/geo.js";
import { pct, countBy, fmtDate } from "../../lib/format.js";

export default function Surveys() {
  const toast = useToast();
  const { items: surveys, add, update, remove } = useCollection("surveys", seedSurveys, { prefix: "SRV" });
  const [open, setOpen] = useState(null);
  const [dtab, setDtab] = useState("results");
  const [form, setForm] = useState(null);
  const [qForm, setQForm] = useState(null);
  const [collectFor, setCollectFor] = useState(null);

  const live = surveys.filter((s) => s.status === "Live");
  const kpis = [
    { label: "Active Surveys", value: live.length, sub: "collecting", tone: "green" },
    { label: "Responses", value: surveys.reduce((s, x) => s + x.responses.length, 0).toLocaleString(), sub: "total" },
    { label: "Avg. Completion", value: `${live.length ? Math.round(live.reduce((s, x) => s + pct(x.responses.length, x.target), 0) / live.length) : 0}%`, sub: "of target" },
    { label: "Districts Sampled", value: new Set(surveys.flatMap((s) => s.responses.map((r) => r.district))).size, sub: "coverage" },
  ];
  const current = open ? surveys.find((s) => s.id === open) : null;

  const fields = [{ key: "title", label: "Survey title", type: "text", required: true, span: 2 }, { key: "type", label: "Type", type: "select", options: SURVEY_TYPES, required: true }, { key: "channel", label: "Distribution", type: "select", options: ["App", "SMS link", "Enumerator", "Web link"], required: true, default: "App" }, { key: "target", label: "Target responses", type: "number", min: 1, required: true, default: 200 }];
  const qFields = [{ key: "text", label: "Question", type: "text", required: true, span: 2 }, { key: "type", label: "Answer type", type: "select", options: Q_TYPES, required: true, default: "single" }, { key: "optionsText", label: "Options (comma separated)", type: "text", showIf: (v) => v.type === "single" || v.type === "multi", required: true, placeholder: "Yes, No, Maybe" }];
  const collectFields = collectFor ? [
    { key: "district", label: "District", type: "select", options: Object.values(DISTRICTS).flat().sort(), required: true },
    { key: "gender", label: "Gender", type: "select", options: ["Male", "Female", "Other"], required: true },
    { key: "ageBand", label: "Age band", type: "select", options: ["18–25", "26–35", "36–50", "51+"], required: true },
    ...collectFor.questions.map((q) => (q.type === "single" ? { key: q.id, label: q.text, type: "select", options: q.options, required: true, span: 2 } : q.type === "multi" ? { key: q.id, label: q.text, type: "multiselect", options: q.options, span: 2 } : q.type === "scale" ? { key: q.id, label: q.text, type: "number", min: 1, max: 5, required: true } : { key: q.id, label: q.text, type: "textarea", span: 2 })),
  ] : [];

  const results = useMemo(() => {
    if (!current) return [];
    return current.questions.map((q) => {
      const vals = current.responses.map((r) => r.answers[q.id]).filter((v) => v !== undefined && v !== "");
      if (q.type === "single") return { q, data: q.options.map((o) => ({ label: o, value: vals.filter((v) => v === o).length })) };
      if (q.type === "multi") return { q, data: q.options.map((o) => ({ label: o, value: vals.filter((v) => Array.isArray(v) && v.includes(o)).length })) };
      if (q.type === "scale") return { q, avg: vals.length ? (vals.reduce((s, v) => s + Number(v), 0) / vals.length).toFixed(2) : "—", data: [1, 2, 3, 4, 5].map((n) => ({ label: String(n), value: vals.filter((v) => Number(v) === n).length })) };
      return { q, texts: vals.slice(-6) };
    });
  }, [current]);

  const columns = [
    { key: "title", label: "Survey", render: (s) => <><b>{s.title}</b><span className="cell-sub">{s.id} · {s.type} · {s.channel}</span></> },
    { key: "questions", label: "Questions", align: "right", render: (s) => s.questions.length, sortValue: (s) => s.questions.length },
    { key: "responses", label: "Responses", render: (s) => <div className="check-progress"><ProgressBar value={s.responses.length} max={s.target} /><small>{s.responses.length}/{s.target}</small></div>, sortValue: (s) => s.responses.length },
    { key: "createdAt", label: "Created", render: (s) => fmtDate(s.createdAt) },
    { key: "status", label: "Status", render: (s) => <StatusPill value={s.status} map={SURVEY_TONE} /> },
  ];

  return (
    <ModuleLayout moduleKey="surveys" kpis={kpis} actions={<button className="btn btn-primary" onClick={() => setForm({})}><Plus size={15} /> New survey</button>}>
      <section className="panel"><div className="panel-head"><h3><ClipboardList size={17} /> Surveys & Polls</h3></div>
        <DataTable columns={columns} rows={surveys} searchKeys={["title", "type"]} filters={[{ key: "type", label: "Type", options: SURVEY_TYPES }, { key: "status", label: "Status", options: Object.keys(SURVEY_TONE) }]} onRowClick={(s) => { setOpen(s.id); setDtab(s.status === "Draft" ? "questions" : "results"); }} /></section>

      {current && (
        <Drawer title={current.title} subtitle={`${current.id} · ${current.type} · ${current.responses.length} of ${current.target} responses`} badge={<StatusPill value={current.status} map={SURVEY_TONE} />} onClose={() => setOpen(null)}
          tabs={[{ key: "questions", label: "Questions", count: current.questions.length }, { key: "results", label: "Results" }, { key: "demographics", label: "Demographics" }]} tab={dtab} onTab={setDtab}
          footer={<>
            {current.status === "Draft" && <button className="btn btn-ghost danger" onClick={() => { remove(current.id); setOpen(null); toast("Survey deleted", "rose"); }}><Trash2 size={15} /> Delete</button>}
            {current.status === "Live" && <><button className="btn btn-ghost" onClick={() => { navigator.clipboard?.writeText(`https://ppms.example/s/${current.id}`); toast("Survey link copied", "blue"); }}><Link2 size={15} /> Copy link</button><button className="btn btn-ghost" onClick={() => setCollectFor(current)}><Users size={15} /> Enter response</button></>}
            <span className="drawer-foot-spacer" />
            {current.status === "Draft" && <button className="btn btn-primary" disabled={!current.questions.length} onClick={() => { update(current.id, { status: "Live" }); toast("Survey is live — distribution links sent"); }}><Play size={15} /> Launch</button>}
            {current.status === "Live" && <button className="btn btn-primary" onClick={() => { update(current.id, { status: "Closed" }); toast("Survey closed"); }}><Square size={15} /> Close survey</button>}
          </>}
        >
          {dtab === "questions" && <>
            {current.status === "Draft" && <button className="btn btn-primary" style={{ marginBottom: 12 }} onClick={() => setQForm(current)}><Plus size={14} /> Add question</button>}
            <div className="mini-list">{current.questions.map((q, i) => <div key={q.id} className="mini-item" style={{ alignItems: "flex-start" }}><span className="cfg-order" style={{ width: 22, height: 22, fontSize: 11 }}>{i + 1}</span><div className="grow"><b>{q.text}</b><small>{q.type}{q.options.length ? ` · ${q.options.join(" / ")}` : ""}</small></div>{current.status === "Draft" && <button className="btn btn-ghost danger" onClick={() => update(current.id, (s) => ({ ...s, questions: s.questions.filter((x) => x.id !== q.id) }))}><Trash2 size={13} /></button>}</div>)}{current.questions.length === 0 && <p className="muted">Add at least one question to launch.</p>}</div>
          </>}
          {dtab === "results" && (current.responses.length ? results.map(({ q, data, avg, texts }) => <Section key={q.id} title={q.text} style={{ marginBottom: 12 }} action={avg && <span className="pill tone-blue">avg {avg} / 5</span>}>{texts ? <ul style={{ fontSize: 13, display: "grid", gap: 6 }}>{texts.map((t, i) => <li key={i} className="mini-item">“{t}”</li>)}</ul> : <BarList data={data} />}</Section>) : <p className="muted">No responses yet.</p>)}
          {dtab === "demographics" && <div style={{ display: "grid", gap: 16 }}><Section title="Gender"><Donut data={Object.entries(countBy(current.responses, (r) => r.gender)).map(([label, value]) => ({ label, value }))} size={120} /></Section><Section title="Age band"><BarList data={["18–25", "26–35", "36–50", "51+"].map((b) => ({ label: b, value: current.responses.filter((r) => r.ageBand === b).length }))} /></Section><Section title="By district"><BarList data={Object.entries(countBy(current.responses, (r) => r.district)).sort((a, b) => b[1] - a[1]).slice(0, 8).map(([label, value]) => ({ label, value }))} /></Section></div>}
        </Drawer>
      )}
      {form && <FormDrawer title="New survey" fields={fields} onClose={() => setForm(null)} onSubmit={(v) => { const s = add({ ...v, target: Number(v.target), status: "Draft", questions: [], responses: [], log: [] }); setForm(null); setOpen(s.id); setDtab("questions"); toast("Survey created — add questions"); }} />}
      {qForm && <FormDrawer title="Add question" fields={qFields} onClose={() => setQForm(null)} onSubmit={(v) => { update(qForm.id, (s) => ({ ...s, questions: [...s.questions, { id: `q${Date.now().toString(36)}`, text: v.text, type: v.type, options: v.optionsText ? v.optionsText.split(",").map((x) => x.trim()).filter(Boolean) : [] }] })); setQForm(null); }} />}
      {collectFor && <FormDrawer title={`Response — ${collectFor.title}`} subtitle="Enumerator entry" fields={collectFields} onClose={() => setCollectFor(null)} submitLabel="Save response" onSubmit={(v) => { const { district, gender, ageBand, ...answers } = v; update(collectFor.id, (s) => ({ ...s, responses: [...s.responses, { id: `RSP-${Date.now().toString(36)}`, at: new Date().toISOString(), district, gender, ageBand, answers }] })); setCollectFor(null); toast("Response recorded"); }} />}
    </ModuleLayout>
  );
}
