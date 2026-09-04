import { useMemo, useState } from "react";
import { Plus, Newspaper, Users, Radio, Share2, ShieldCheck, Send, Pencil, Trash2, CalendarDays } from "lucide-react";
import { Panel } from "../../components/ui.jsx";
import { ModuleLayout, StatusPill, DetailGrid, Section, ActivityLog, logEntry } from "../../components/kit/Bits.jsx";
import DataTable from "../../components/kit/DataTable.jsx";
import Drawer from "../../components/kit/Drawer.jsx";
import FormDrawer from "../../components/kit/EntityForm.jsx";
import Calendar from "../../components/kit/Calendar.jsx";
import { Donut, BarList } from "../../components/kit/Charts.jsx";
import { useCollection } from "../../context/DataContext.jsx";
import { useToast } from "../../context/ToastContext.jsx";
import { seedPressReleases, seedMediaContacts, seedCoverage, seedSocialPosts, PR_STATUS, PR_TONE, OUTLET_TYPES, SENTIMENT_TONE, POST_TONE } from "../../data/seed/engagement.js";
import { fmtDate, fmtDateTime, todayIso, sum, countBy } from "../../lib/format.js";

export default function Media() {
  const toast = useToast();
  const { items: releases, add: addPr, update: updatePr, remove: removePr } = useCollection("pressReleases", seedPressReleases, { prefix: "PRL" });
  const { items: contacts, add: addContact, update: updateContact } = useCollection("mediaContacts", seedMediaContacts, { prefix: "MCT" });
  const { items: coverage, add: addCoverage } = useCollection("coverage", seedCoverage, { prefix: "COV" });
  const { items: posts, add: addPost, update: updatePost } = useCollection("socialPosts", seedSocialPosts, { prefix: "SOC" });
  const [view, setView] = useState("releases");
  const [open, setOpen] = useState(null);
  const [prForm, setPrForm] = useState(null);
  const [contactForm, setContactForm] = useState(null);
  const [covForm, setCovForm] = useState(false);
  const [postForm, setPostForm] = useState(null);

  const year = todayIso().slice(0, 4);
  const kpis = [
    { label: "Press Releases", value: releases.filter((p) => p.status === "Published").length, sub: `${releases.filter((p) => p.status === "In review").length} in review` },
    { label: "Media Contacts", value: contacts.length, sub: `${new Set(contacts.map((c) => c.outlet)).size} outlets` },
    { label: "Coverage (30d)", value: coverage.length, sub: `${Math.round(coverage.filter((c) => c.sentiment === "Positive").length / Math.max(1, coverage.length) * 100)}% positive`, tone: "green" },
    { label: "Social Posts", value: posts.length, sub: `${posts.filter((p) => p.status === "Scheduled").length} scheduled · ${(sum(posts, (p) => p.reach) / 1e6).toFixed(1)}M reach` },
  ];
  const current = open ? releases.find((p) => p.id === open) : null;

  const prFields = [{ key: "title", label: "Title", type: "text", required: true, span: 2 }, { key: "author", label: "Author", type: "text", required: true, default: "Publicity Department" }, { key: "date", label: "Date", type: "date", required: true, default: todayIso() }, { key: "channels", label: "Publish to", type: "multiselect", options: ["Website", "Email to media", "Facebook", "X", "WhatsApp broadcast"], span: 2 }, { key: "body", label: "Body", type: "textarea", span: 2, rows: 8, required: true }];
  const contactFields = [{ key: "name", label: "Name", type: "text", required: true }, { key: "outlet", label: "Outlet", type: "text", required: true }, { key: "type", label: "Type", type: "select", options: OUTLET_TYPES, required: true }, { key: "beat", label: "Beat", type: "text" }, { key: "phone", label: "Mobile", type: "tel" }, { key: "email", label: "Email", type: "email" }];
  const covFields = [{ key: "date", label: "Date", type: "date", required: true, default: todayIso() }, { key: "outlet", label: "Outlet", type: "select", options: Array.from(new Set(contacts.map((c) => c.outlet))), allowCustom: true, required: true }, { key: "headline", label: "Headline", type: "text", required: true, span: 2 }, { key: "sentiment", label: "Sentiment", type: "select", options: ["Positive", "Neutral", "Negative"], required: true, default: "Neutral" }, { key: "reach", label: "Est. reach", type: "number", min: 0, default: 50000 }];
  const postFields = [{ key: "platform", label: "Platform", type: "select", options: ["Facebook", "X", "YouTube", "Instagram", "TikTok"], required: true }, { key: "scheduledAt", label: "Schedule", type: "datetime", required: true }, { key: "text", label: "Post text", type: "textarea", span: 2, rows: 4, required: true }];

  const prColumns = [{ key: "title", label: "Release", render: (p) => <><b>{p.title}</b><span className="cell-sub">{p.id} · {p.author}</span></> }, { key: "date", label: "Date", render: (p) => fmtDate(p.date) }, { key: "channels", label: "Channels", sortable: false, render: (p) => p.channels.join(", ") }, { key: "status", label: "Status", render: (p) => <StatusPill value={p.status} map={PR_TONE} /> }];
  const contactColumns = [{ key: "name", label: "Journalist", render: (c) => <><b>{c.name}</b><span className="cell-sub">{c.email}</span></> }, { key: "outlet", label: "Outlet", render: (c) => <>{c.outlet}<span className="cell-sub">{c.type}</span></> }, { key: "beat", label: "Beat" }, { key: "phone", label: "Mobile" }, { key: "lastContact", label: "Last contact", render: (c) => fmtDate(c.lastContact) }, { key: "act", label: "", sortable: false, align: "right", stop: true, render: (c) => <button className="btn btn-ghost" style={{ padding: "4px 9px" }} onClick={() => setContactForm(c)}><Pencil size={13} /></button> }];
  const covColumns = [{ key: "date", label: "Date", render: (c) => fmtDate(c.date) }, { key: "outlet", label: "Outlet" }, { key: "headline", label: "Headline", render: (c) => <b>{c.headline}</b> }, { key: "reach", label: "Reach", align: "right", render: (c) => c.reach.toLocaleString() }, { key: "sentiment", label: "Sentiment", render: (c) => <StatusPill value={c.sentiment} map={SENTIMENT_TONE} /> }];
  const sentimentData = useMemo(() => ["Positive", "Neutral", "Negative"].map((s) => ({ label: s, value: coverage.filter((c) => c.sentiment === s).length, color: `var(--tone-${SENTIMENT_TONE[s]})` })), [coverage]);

  return (
    <ModuleLayout moduleKey="media" kpis={kpis} actions={<button className="btn btn-primary" onClick={() => setPrForm({})}><Plus size={15} /> New press release</button>}>
      <nav className="seg-tabs" style={{ marginBottom: 18, display: "inline-flex" }}>
        {[["releases", `Press releases (${releases.length})`], ["contacts", `Media contacts (${contacts.length})`], ["coverage", `Coverage (${coverage.length})`], ["social", `Social planner (${posts.length})`]].map(([k, l]) => <button key={k} className={view === k ? "active" : ""} onClick={() => setView(k)}>{l}</button>)}
      </nav>

      {view === "releases" && <section className="panel"><div className="panel-head"><h3><Newspaper size={17} /> Press Releases</h3></div><DataTable columns={prColumns} rows={releases} searchKeys={["title", "body", "author"]} filters={[{ key: "status", label: "Status", options: PR_STATUS }]} onRowClick={(p) => setOpen(p.id)} defaultSort={{ key: "date", dir: "desc" }} /></section>}
      {view === "contacts" && <section className="panel"><div className="panel-head"><h3><Users size={17} /> Media Contacts</h3><button className="btn btn-primary" style={{ padding: "6px 12px" }} onClick={() => setContactForm({})}><Plus size={14} /> Add contact</button></div><DataTable columns={contactColumns} rows={contacts} searchKeys={["name", "outlet", "beat", "email"]} filters={[{ key: "type", label: "Type", options: OUTLET_TYPES }, { key: "outlet", label: "Outlet" }]} selectable bulk={(ids, clear) => <button className="btn btn-primary" onClick={() => { ids.forEach((id) => updateContact(id, { lastContact: todayIso() })); toast(`Press kit emailed to ${ids.length} contacts`, "blue"); clear(); }}><Send size={14} /> Email press kit</button>} /></section>}
      {view === "coverage" && <><div className="two-col" style={{ marginBottom: 20 }}><Panel title="Coverage sentiment" icon={Radio}><Donut data={sentimentData} centerLabel="items" /></Panel><Panel title="By outlet" icon={Newspaper}><BarList data={Object.entries(countBy(coverage, (c) => c.outlet)).sort((a, b) => b[1] - a[1]).slice(0, 8).map(([label, value]) => ({ label, value }))} /></Panel></div><section className="panel"><div className="panel-head"><h3><Newspaper size={17} /> News Archive</h3><button className="btn btn-primary" style={{ padding: "6px 12px" }} onClick={() => setCovForm(true)}><Plus size={14} /> Log coverage</button></div><DataTable columns={covColumns} rows={coverage} searchKeys={["headline", "outlet"]} filters={[{ key: "sentiment", label: "Sentiment", options: ["Positive", "Neutral", "Negative"] }, { key: "outlet", label: "Outlet" }]} defaultSort={{ key: "date", dir: "desc" }} /></section></>}
      {view === "social" && <div className="two-col" style={{ gridTemplateColumns: "1.4fr 1fr" }}><Panel title="Post calendar" icon={CalendarDays} action={<button className="btn btn-primary" style={{ padding: "5px 10px" }} onClick={() => setPostForm({})}><Plus size={13} /> Plan post</button>}><Calendar events={posts.map((p) => ({ id: p.id, date: p.scheduledAt.slice(0, 10), title: `${p.platform}: ${p.text.slice(0, 30)}`, tone: POST_TONE[p.status] }))} onSelectDay={(d) => setPostForm({ scheduledAt: `${d}T10:00` })} /></Panel><Panel title="Queue" icon={Share2}><div className="mini-list" style={{ maxHeight: 520, overflowY: "auto" }}>{[...posts].sort((a, b) => b.scheduledAt.localeCompare(a.scheduledAt)).map((p) => <div key={p.id} className="mini-item" style={{ alignItems: "flex-start" }}><span className="ref-chip">{p.platform}</span><div className="grow"><p style={{ fontSize: 12.5 }}>{p.text}</p><small>{fmtDateTime(p.scheduledAt)}{p.reach ? ` · reach ${p.reach.toLocaleString()}` : ""}</small></div><StatusPill value={p.status} map={POST_TONE} />{p.status !== "Posted" && <button className="btn btn-ghost" style={{ padding: "4px 8px" }} onClick={() => { updatePost(p.id, { status: "Posted", reach: 1200 }); toast("Posted"); }}><Send size={13} /></button>}</div>)}</div></Panel></div>}

      {current && (
        <Drawer title={current.title} subtitle={`${current.id} · ${current.author} · ${fmtDate(current.date)}`} badge={<StatusPill value={current.status} map={PR_TONE} />} onClose={() => setOpen(null)}
          footer={<>
            {current.status !== "Published" && <button className="btn btn-ghost" onClick={() => setPrForm(current)}><Pencil size={15} /> Edit</button>}
            {current.status === "Draft" && <button className="btn btn-ghost danger" onClick={() => { removePr(current.id); setOpen(null); toast("Deleted", "rose"); }}><Trash2 size={15} /> Delete</button>}
            <span className="drawer-foot-spacer" />
            {current.status === "Draft" && <button className="btn btn-primary" onClick={() => { updatePr(current.id, { status: "In review", log: [...(current.log || []), logEntry("Sent for leadership review")] }); toast("Sent for review", "amber"); }}><ShieldCheck size={15} /> Send for review</button>}
            {current.status === "In review" && <button className="btn btn-primary" onClick={() => { updatePr(current.id, { status: "Approved", log: [...(current.log || []), logEntry("Approved by General Secretary")] }); toast("Approved"); }}><ShieldCheck size={15} /> Approve</button>}
            {current.status === "Approved" && <button className="btn btn-primary" onClick={() => { updatePr(current.id, { status: "Published", log: [...(current.log || []), logEntry(`Published to ${current.channels.join(", ") || "website"}`)] }); toast(`Published to ${current.channels.length || 1} channel(s)`); }}><Send size={15} /> Publish</button>}
          </>}
        >
          <DetailGrid rows={[["Author", current.author], ["Date", fmtDate(current.date)], ["Channels", current.channels.join(", ") || "—"], ["Status", current.status]]} />
          <Section title="Body" style={{ marginTop: 14 }}><p style={{ fontSize: 13.5, lineHeight: 1.6, whiteSpace: "pre-wrap" }}>{current.body}</p></Section>
          <Section title="Activity" style={{ marginTop: 14 }}><ActivityLog items={current.log || []} compose onCompose={(t) => updatePr(current.id, (p) => ({ ...p, log: [...(p.log || []), logEntry(t)] }))} /></Section>
        </Drawer>
      )}
      {prForm && <FormDrawer title={prForm.id ? "Edit press release" : "New press release"} fields={prFields} initial={prForm} onClose={() => setPrForm(null)} onSubmit={(v) => { if (prForm.id) updatePr(prForm.id, v); else { const p = addPr({ ...v, channels: v.channels || [], status: "Draft", log: [logEntry("Draft created")] }); setOpen(p.id); } setPrForm(null); toast("Saved"); }} />}
      {contactForm && <FormDrawer title={contactForm.id ? "Edit contact" : "Add media contact"} fields={contactFields} initial={contactForm} onClose={() => setContactForm(null)} onSubmit={(v) => { if (contactForm.id) updateContact(contactForm.id, v); else addContact({ ...v, lastContact: "" }); setContactForm(null); toast("Contact saved"); }} />}
      {covForm && <FormDrawer title="Log coverage" fields={covFields} onClose={() => setCovForm(false)} onSubmit={(v) => { addCoverage({ ...v, reach: Number(v.reach) }); setCovForm(false); toast("Coverage logged"); }} />}
      {postForm && <FormDrawer title="Plan social post" fields={postFields} initial={postForm} onClose={() => setPostForm(null)} onSubmit={(v) => { addPost({ ...v, status: "Scheduled", reach: 0 }); setPostForm(null); toast("Post scheduled"); }} />}
    </ModuleLayout>
  );
}
