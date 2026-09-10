import { useState } from "react";
import { Plus, Files, FileText, Send, ShieldCheck, Upload, History, Lock, Megaphone, Pencil, Download } from "lucide-react";
import { Panel } from "../../components/ui.jsx";
import { ModuleLayout, StatusPill, DetailGrid, Section, ActivityLog, logEntry, ProgressBar } from "../../components/kit/Bits.jsx";
import DataTable from "../../components/kit/DataTable.jsx";
import Drawer from "../../components/kit/Drawer.jsx";
import FormDrawer from "../../components/kit/EntityForm.jsx";
import { useCollection } from "../../context/DataContext.jsx";
import { useToast } from "../../context/ToastContext.jsx";
import { seedDocuments, seedCirculars, DOC_TYPES, DOC_ACCESS, DOC_STATUS_TONE } from "../../data/seed/operations.js";
import { SEGMENTS } from "../../data/seed/engagement.js";
import { fmtDate, todayIso, pct } from "../../lib/format.js";

export default function Documents() {
  const toast = useToast();
  const { items: docs, add, update } = useCollection("documents", seedDocuments, { prefix: "DOC" });
  const { items: circulars, add: addCircular, update: updateCircular } = useCollection("circulars", seedCirculars, { prefix: "CIR" });
  const [view, setView] = useState("library");
  const [open, setOpen] = useState(null);
  const [openCir, setOpenCir] = useState(null);
  const [form, setForm] = useState(null);
  const [versionFor, setVersionFor] = useState(null);
  const [cirForm, setCirForm] = useState(false);

  const kpis = [
    { label: "Documents", value: docs.length, sub: `${docs.filter((d) => d.status === "Published").length} published` },
    { label: "Circulars (YTD)", value: circulars.length, sub: `${circulars.filter((c) => c.status === "Open").length} awaiting acknowledgement` },
    { label: "Pending Sign-off", value: docs.filter((d) => d.status === "In review").length, sub: "in review", tone: "amber" },
    { label: "Storage", value: `${(docs.reduce((s, d) => s + parseInt(d.size, 10), 0) / 1024).toFixed(1)} MB`, sub: "of 500 GB" },
  ];
  const current = open ? docs.find((d) => d.id === open) : null;
  const cir = openCir ? circulars.find((c) => c.id === openCir) : null;

  const fields = [
    { key: "title", label: "Title", type: "text", required: true, span: 2 },
    { key: "type", label: "Type", type: "select", options: DOC_TYPES, required: true },
    { key: "access", label: "Access", type: "select", options: DOC_ACCESS, required: true, default: "Members" },
    { key: "fileName", label: "File", type: "text", required: true, placeholder: "e.g. constitution-2026.pdf", hint: "File upload connects to object storage in production" },
    { key: "size", label: "Size (KB)", type: "number", min: 1, default: 250 },
    { key: "tagsText", label: "Tags (comma separated)", type: "text", span: 2 },
  ];
  const versionFields = [{ key: "fileName", label: "New file", type: "text", required: true, placeholder: "document-v2.pdf" }, { key: "note", label: "Change note", type: "text", required: true, span: 2 }];
  const cirFields = [{ key: "subject", label: "Subject", type: "text", required: true, span: 2 }, { key: "issuedTo", label: "Issue to", type: "select", options: ["All district committees", "All ward committees", "Wing secretariats", "Election cell members", ...SEGMENTS], required: true }, { key: "total", label: "Recipients", type: "number", min: 1, required: true, default: 64 }, { key: "body", label: "Body", type: "textarea", span: 2, rows: 5, required: true }];

  const columns = [
    { key: "title", label: "Document", render: (d) => <><b>{d.title}</b><span className="cell-sub">{d.id} · {d.version} · {d.size}</span></> },
    { key: "type", label: "Type", render: (d) => <span className="ref-chip">{d.type}</span> },
    { key: "access", label: "Access", render: (d) => <span className={`pill tone-${d.access === "Admin only" ? "rose" : d.access === "Leaders" ? "amber" : d.access === "Public" ? "green" : "teal"}`}><Lock size={11} /> {d.access}</span> },
    { key: "uploadedBy", label: "Owner" },
    { key: "date", label: "Updated", render: (d) => fmtDate(d.date) },
    { key: "status", label: "Status", render: (d) => <StatusPill value={d.status} map={DOC_STATUS_TONE} /> },
  ];
  const cirColumns = [
    { key: "number", label: "Circular", render: (c) => <><b>{c.subject}</b><span className="cell-sub">{c.number} · {fmtDate(c.date)}</span></> },
    { key: "issuedTo", label: "Issued to" },
    { key: "acknowledged", label: "Acknowledged", render: (c) => <div className="check-progress"><ProgressBar value={c.acknowledged} max={c.total} /><small>{pct(c.acknowledged, c.total)}%</small></div>, sortValue: (c) => c.acknowledged / c.total },
    { key: "status", label: "Status", render: (c) => <StatusPill value={c.status} map={{ Open: "amber", "Fully acknowledged": "green" }} /> },
  ];

  return (
    <ModuleLayout moduleKey="documents" kpis={kpis} actions={<><button className="btn btn-ghost" onClick={() => setCirForm(true)}><Megaphone size={15} /> Issue circular</button><button className="btn btn-primary" onClick={() => setForm({})}><Upload size={15} /> Upload document</button></>}>
      <nav className="seg-tabs" style={{ marginBottom: 18, display: "inline-flex" }}>
        {[["library", `Library (${docs.length})`], ["circulars", `Circulars (${circulars.length})`]].map(([k, l]) => <button key={k} className={view === k ? "active" : ""} onClick={() => setView(k)}>{l}</button>)}
      </nav>
      {view === "library" && <section className="panel"><div className="panel-head"><h3><Files size={17} /> Document Library</h3></div><DataTable columns={columns} rows={docs} searchKeys={["title", "id", (d) => d.tags.join(" "), "uploadedBy"]} filters={[{ key: "type", label: "Type", options: DOC_TYPES }, { key: "access", label: "Access", options: DOC_ACCESS }, { key: "status", label: "Status", options: Object.keys(DOC_STATUS_TONE) }]} onRowClick={(d) => setOpen(d.id)} defaultSort={{ key: "date", dir: "desc" }} /></section>}
      {view === "circulars" && <section className="panel"><div className="panel-head"><h3><Megaphone size={17} /> Circulars</h3></div><DataTable columns={cirColumns} rows={circulars} searchKeys={["subject", "number", "issuedTo"]} filters={[{ key: "status", label: "Status", options: ["Open", "Fully acknowledged"] }, { key: "issuedTo", label: "Issued to" }]} onRowClick={(c) => setOpenCir(c.id)} defaultSort={{ key: "date", dir: "desc" }} /></section>}

      {current && (
        <Drawer title={current.title} subtitle={`${current.id} · ${current.type} · ${current.version} · ${current.size}`} badge={<StatusPill value={current.status} map={DOC_STATUS_TONE} />} onClose={() => setOpen(null)}
          meta={<><span className="pill tone-teal"><Lock size={11} /> {current.access}</span>{current.tags.map((t) => <span key={t} className="ref-chip">{t}</span>)}</>}
          footer={<>
            <button className="btn btn-ghost" onClick={() => toast("Download started (signed URL)", "blue")}><Download size={15} /> Download</button>
            <button className="btn btn-ghost" onClick={() => setVersionFor(current)}><History size={15} /> New version</button>
            <span className="drawer-foot-spacer" />
            {current.status === "Draft" && <button className="btn btn-primary" onClick={() => { update(current.id, (d) => ({ ...d, status: "In review", log: [...(d.log || []), logEntry("Sent for review")] })); toast("Sent for review", "amber"); }}><Send size={15} /> Send for review</button>}
            {current.status === "In review" && <button className="btn btn-primary" onClick={() => { update(current.id, (d) => ({ ...d, status: "Signed", log: [...(d.log || []), logEntry("Digitally signed by General Secretary")] })); toast("Signed"); }}><ShieldCheck size={15} /> Sign off</button>}
            {current.status === "Signed" && <button className="btn btn-primary" onClick={() => { update(current.id, (d) => ({ ...d, status: "Published", log: [...(d.log || []), logEntry(`Published to ${d.access}`)] })); toast("Published"); }}><Send size={15} /> Publish</button>}
          </>}
        >
          <DetailGrid rows={[["Owner", current.uploadedBy], ["Updated", fmtDate(current.date)], ["Access", current.access], ["Retention", current.type === "Constitution" ? "Permanent" : "7 years"]]} />
          <Section title="Version history" style={{ marginTop: 14 }}><div className="timeline">{[...current.versions].reverse().map((v, i) => <div key={v.v} className={`tl-item ${i === 0 ? "current" : "done"}`}><span className="tl-dot"><FileText size={11} /></span><div className="tl-body"><b>{v.v}</b><p>{v.note}</p><small>{v.by} · {fmtDate(v.date)}</small></div></div>)}</div></Section>
          <Section title="Activity" style={{ marginTop: 14 }}><ActivityLog items={current.log || []} compose onCompose={(t) => update(current.id, (d) => ({ ...d, log: [...(d.log || []), logEntry(t)] }))} /></Section>
        </Drawer>
      )}
      {cir && (
        <Drawer title={cir.subject} subtitle={`${cir.number} · ${fmtDate(cir.date)} · to ${cir.issuedTo}`} badge={<StatusPill value={cir.status} map={{ Open: "amber", "Fully acknowledged": "green" }} />} onClose={() => setOpenCir(null)}
          footer={<><span className="drawer-foot-spacer" />{cir.status === "Open" && <button className="btn btn-primary" onClick={() => { updateCircular(cir.id, (c) => { const ack = Math.min(c.total, c.acknowledged + Math.ceil((c.total - c.acknowledged) * 0.4)); return { ...c, acknowledged: ack, status: ack === c.total ? "Fully acknowledged" : "Open", log: [...(c.log || []), logEntry("Reminder sent to non-acknowledgers")] }; }); toast("Reminder sent", "blue"); }}><Send size={15} /> Remind non-acknowledgers</button>}</>}
        >
          <div className="stat-row"><div className="stat"><label>Recipients</label><b>{cir.total}</b></div><div className="stat" style={{ "--tc": "var(--tone-green)" }}><label>Acknowledged</label><b>{cir.acknowledged}</b><small>{pct(cir.acknowledged, cir.total)}%</small></div></div>
          <div style={{ marginTop: 12 }}><ProgressBar value={cir.acknowledged} max={cir.total} /></div>
          <Section title="Text" style={{ marginTop: 14 }}><p style={{ fontSize: 13.5, lineHeight: 1.6, whiteSpace: "pre-wrap" }}>{cir.body}</p></Section>
        </Drawer>
      )}
      {form && <FormDrawer title="Upload document" fields={fields} onClose={() => setForm(null)} submitLabel="Upload" onSubmit={(v) => { const d = add({ title: v.title, type: v.type, access: v.access, version: "v1.0", uploadedBy: "Shafiqul Alam", date: todayIso(), size: `${v.size} KB`, status: "Draft", tags: (v.tagsText || "").split(",").map((x) => x.trim()).filter(Boolean), versions: [{ v: "v1.0", date: todayIso(), by: "Shafiqul Alam", note: `Initial upload (${v.fileName})` }], log: [logEntry("Uploaded")] }); setForm(null); setOpen(d.id); toast("Uploaded — virus scan passed"); }} />}
      {versionFor && <FormDrawer title={`New version — ${versionFor.title}`} fields={versionFields} onClose={() => setVersionFor(null)} onSubmit={(v) => { update(versionFor.id, (d) => { const n = d.versions.length + 1; return { ...d, version: `v${n}.0`, date: todayIso(), status: "Draft", versions: [...d.versions, { v: `v${n}.0`, date: todayIso(), by: "Shafiqul Alam", note: `${v.note} (${v.fileName})` }], log: [...(d.log || []), logEntry(`Version v${n}.0 uploaded`)] }; }); setVersionFor(null); toast("New version uploaded — needs sign-off again", "amber"); }} />}
      {cirForm && <FormDrawer title="Issue circular" fields={cirFields} onClose={() => setCirForm(false)} submitLabel="Issue" onSubmit={(v) => { const c = addCircular({ ...v, total: Number(v.total), number: `CIR/${todayIso().slice(0, 4)}/${String(circulars.length + 12).padStart(3, "0")}`, date: todayIso(), acknowledged: 0, status: "Open", log: [logEntry("Issued")] }); setCirForm(false); setOpenCir(c.id); toast(`Circular ${c.number} issued to ${v.total} recipients`); }} />}
    </ModuleLayout>
  );
}
