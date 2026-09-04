import { useMemo, useState } from "react";
import { Plus, MessagesSquare, Send, ShieldCheck, FileText, Inbox, Bot, Reply, Pencil, Trash2, Clock } from "lucide-react";
import { Panel } from "../../components/ui.jsx";
import { ModuleLayout, StatusPill, DetailGrid, Section, ActivityLog, logEntry } from "../../components/kit/Bits.jsx";
import DataTable from "../../components/kit/DataTable.jsx";
import Drawer from "../../components/kit/Drawer.jsx";
import FormDrawer from "../../components/kit/EntityForm.jsx";
import { Donut, ColumnChart } from "../../components/kit/Charts.jsx";
import { useCollection } from "../../context/DataContext.jsx";
import { useToast } from "../../context/ToastContext.jsx";
import { seedBroadcasts, seedTemplates, seedInbox, CHANNELS, SEGMENTS, BRD_STATUS, BRD_TONE, COST_PER } from "../../data/seed/engagement.js";
import { seedMembers } from "../../data/seed/members.js";
import { money, fmtDateTime, pct, sum, relTime } from "../../lib/format.js";

const APPROVAL_THRESHOLD = 1000;
const FAQ = [
  { intent: "Card status", sample: "When will my card be ready?", answer: "Your digital card is available in the app as soon as your application is approved. Track it at /register/track.", enabled: true },
  { intent: "Fee payment", sample: "How do I pay my fee?", answer: "Pay via bKash/Nagad to the party merchant number with your member ID as reference, or at your district office.", enabled: true },
  { intent: "Join a wing", sample: "How do I join the youth wing?", answer: "Apply through the registration form and choose the wing; age and eligibility rules apply.", enabled: true },
  { intent: "Event details", sample: "Is the convention on Friday?", answer: "Event schedules are published in the Events module and sent by SMS to invitees.", enabled: false },
];

export default function Communication() {
  const toast = useToast();
  const { items: broadcasts, add, update, remove } = useCollection("broadcasts", seedBroadcasts, { prefix: "BRD" });
  const { items: templates, add: addTemplate, update: updateTemplate, remove: removeTemplate } = useCollection("templates", seedTemplates, { prefix: "TPL" });
  const { items: inbox, update: updateMsg } = useCollection("inbox", seedInbox, { prefix: "MSG" });
  const { items: members } = useCollection("members", seedMembers, { prefix: "BD" });
  const [view, setView] = useState("broadcasts");
  const [open, setOpen] = useState(null);
  const [compose, setCompose] = useState(null);
  const [tplForm, setTplForm] = useState(null);
  const [replyText, setReplyText] = useState({});
  const [faq, setFaq] = useState(FAQ);

  const sent = broadcasts.filter((b) => b.status === "Sent");
  const totalSent = sum(sent, (b) => b.sent), totalDelivered = sum(sent, (b) => b.delivered);
  const kpis = [
    { label: "Messages Sent", value: totalSent >= 1e6 ? `${(totalSent / 1e6).toFixed(1)}M` : totalSent.toLocaleString(), sub: `${money(sum(sent, (b) => b.cost))} spend` },
    { label: "Delivery Rate", value: `${totalSent ? (totalDelivered / totalSent * 100).toFixed(1) : 0}%`, sub: `${(totalSent - totalDelivered).toLocaleString()} failed`, tone: "green" },
    { label: "Broadcasts", value: broadcasts.length, sub: `${broadcasts.filter((b) => b.status === "Pending approval").length} awaiting approval`, tone: "amber" },
    { label: "Inbox", value: inbox.filter((m) => m.status === "Open").length, sub: "open conversations", tone: "blue" },
  ];
  const segmentSize = (seg) => {
    if (seg === "All members") return members.length;
    if (seg === "Active members") return members.filter((m) => m.status === "Active").length;
    if (seg === "Fee due") return members.filter((m) => !m.feePaid).length;
    if (seg === "Donors") return members.filter((m) => m.category === "Donor").length;
    if (seg === "Leaders") return members.filter((m) => m.category === "Leader").length;
    if (seg === "Volunteers") return members.filter((m) => m.category === "Volunteer").length;
    if (seg.endsWith("district")) return members.filter((m) => m.district === seg.replace(" district", "")).length;
    return members.filter((m) => m.wing === seg).length;
  };
  const current = open ? broadcasts.find((b) => b.id === open) : null;
  const send = (b) => { const delivered = Math.round(b.recipients * 0.975); update(b.id, { status: "Sent", sent: b.recipients, delivered, failed: b.recipients - delivered, optOut: Math.round(b.recipients * 0.004), cost: Math.round(b.recipients * (COST_PER[b.channel] || 0)), scheduledAt: new Date().toISOString(), log: [...(b.log || []), logEntry(`Sent to ${b.recipients.toLocaleString()} on ${b.channel}`)] }); toast(`Broadcast sent on ${b.channel}`); };

  const composeFields = [
    { key: "title", label: "Title", type: "text", required: true, span: 2 },
    { key: "channel", label: "Channel", type: "select", options: CHANNELS, required: true, default: "SMS" },
    { key: "segment", label: "Audience segment", type: "select", options: SEGMENTS, required: true, default: "Active members", hint: "Size is computed from the member directory" },
    { key: "template", label: "Template", type: "select", options: templates.map((t) => t.name), hint: "Pick to prefill the message" },
    { key: "scheduledAt", label: "Schedule (optional)", type: "datetime" },
    { key: "message", label: "Message", type: "textarea", required: true, span: 2, rows: 4, validate: (v, all) => (all.channel === "SMS" && v.length > 480 ? "SMS limited to 480 characters (3 parts)" : undefined) },
  ];
  const tplFields = [{ key: "name", label: "Template name", type: "text", required: true }, { key: "channel", label: "Channel", type: "select", options: CHANNELS, required: true }, { key: "language", label: "Language", type: "select", options: ["Bangla", "English"], required: true }, { key: "body", label: "Body", type: "textarea", span: 2, rows: 4, required: true, hint: "Placeholders: {name} {amount} {due} {event} {date} {venue}" }];

  const columns = [
    { key: "title", label: "Broadcast", render: (b) => <><b>{b.title}</b><span className="cell-sub">{b.id} · by {b.by}</span></> },
    { key: "channel", label: "Channel", render: (b) => <span className="ref-chip">{b.channel}</span> },
    { key: "segment", label: "Segment" },
    { key: "recipients", label: "Recipients", align: "right", render: (b) => <span className="num">{b.recipients.toLocaleString()}</span> },
    { key: "delivered", label: "Delivered", align: "right", render: (b) => (b.sent ? `${pct(b.delivered, b.sent)}%` : "—") },
    { key: "cost", label: "Cost", align: "right", render: (b) => (b.cost ? money(b.cost, { compact: false }) : "—") },
    { key: "status", label: "Status", render: (b) => <StatusPill value={b.status} map={BRD_TONE} /> },
  ];
  const byChannel = useMemo(() => CHANNELS.map((c) => ({ label: c, value: sum(sent.filter((b) => b.channel === c), (b) => b.sent) })), [sent]);

  return (
    <ModuleLayout moduleKey="communication" kpis={kpis} actions={<button className="btn btn-primary" onClick={() => setCompose({})}><Plus size={15} /> New broadcast</button>}>
      <nav className="seg-tabs" style={{ marginBottom: 18, display: "inline-flex" }}>
        {[["broadcasts", `Broadcasts (${broadcasts.length})`], ["templates", `Templates (${templates.length})`], ["inbox", `Inbox (${inbox.filter((m) => m.status === "Open").length})`], ["chatbot", "Chatbot"], ["analytics", "Analytics"]].map(([k, l]) => <button key={k} className={view === k ? "active" : ""} onClick={() => setView(k)}>{l}</button>)}
      </nav>

      {view === "broadcasts" && <section className="panel"><div className="panel-head"><h3><MessagesSquare size={17} /> Broadcasts</h3></div>
        <DataTable columns={columns} rows={broadcasts} searchKeys={["title", "segment", "message"]} filters={[{ key: "channel", label: "Channel", options: CHANNELS }, { key: "status", label: "Status", options: BRD_STATUS }]} onRowClick={(b) => setOpen(b.id)} defaultSort={{ key: "scheduledAt", dir: "desc" }} /></section>}

      {view === "templates" && <section className="panel"><div className="panel-head"><h3><FileText size={17} /> Message Templates</h3><button className="btn btn-primary" style={{ padding: "6px 12px" }} onClick={() => setTplForm({})}><Plus size={14} /> New template</button></div><div className="panel-body"><div className="mini-list">{templates.map((t) => <div key={t.id} className="mini-item" style={{ alignItems: "flex-start" }}><FileText size={15} style={{ color: "var(--primary)", marginTop: 3 }} /><div className="grow"><b>{t.name} <span className="ref-chip">{t.channel}</span> <span className="pill tone-teal">{t.language}</span></b><p style={{ fontSize: 12.5, marginTop: 4, whiteSpace: "pre-wrap" }}>{t.body}</p></div><button className="btn btn-ghost" onClick={() => setTplForm(t)}><Pencil size={13} /></button><button className="btn btn-ghost danger" onClick={() => { removeTemplate(t.id); toast("Template deleted", "rose"); }}><Trash2 size={13} /></button></div>)}</div></div></section>}

      {view === "inbox" && <section className="panel"><div className="panel-head"><h3><Inbox size={17} /> Replies & Conversations</h3></div><div className="panel-body"><div className="mini-list">{[...inbox].sort((a, b) => b.at.localeCompare(a.at)).map((m) => <div key={m.id} className="mini-item" style={{ alignItems: "flex-start" }}><span className="ref-chip">{m.channel}</span><div className="grow"><b>{m.from} <small>· {m.phone} · {relTime(m.at)}</small></b><p style={{ fontSize: 13, marginTop: 3 }}>{m.text}</p>{m.reply && <p style={{ fontSize: 12.5, marginTop: 4, color: "var(--primary)" }}><Reply size={12} /> {m.reply}</p>}{m.status === "Open" && <div className="act-compose" style={{ marginTop: 8 }}><input value={replyText[m.id] || ""} onChange={(e) => setReplyText({ ...replyText, [m.id]: e.target.value })} placeholder="Type a reply…" /><button className="btn btn-primary" disabled={!(replyText[m.id] || "").trim()} onClick={() => { updateMsg(m.id, { status: "Replied", reply: replyText[m.id] }); toast("Reply sent"); }}><Send size={13} /> Send</button></div>}</div><StatusPill value={m.status} map={{ Open: "amber", Replied: "green" }} /></div>)}</div></div></section>}

      {view === "chatbot" && <Panel title="AI member-support chatbot" icon={Bot} action={<span className="pill tone-green">{faq.filter((f) => f.enabled).length} intents live</span>}><p className="muted" style={{ marginBottom: 12 }}>Answers common member questions on WhatsApp and the app in Bangla and English. Unmatched questions land in the inbox for a human reply.</p><div className="mini-list">{faq.map((f, i) => <div key={f.intent} className="mini-item" style={{ alignItems: "flex-start" }}><Bot size={15} style={{ color: "var(--primary)", marginTop: 3 }} /><div className="grow"><b>{f.intent} <small>· e.g. “{f.sample}”</small></b><p style={{ fontSize: 12.5, marginTop: 3 }}>{f.answer}</p></div><button className={`btn ${f.enabled ? "btn-primary" : "btn-ghost"}`} onClick={() => setFaq(faq.map((x, k) => (k === i ? { ...x, enabled: !x.enabled } : x)))}>{f.enabled ? "Enabled" : "Enable"}</button></div>)}</div></Panel>}

      {view === "analytics" && <div className="two-col"><Panel title="Messages by channel" icon={MessagesSquare}><ColumnChart data={byChannel} height={200} /></Panel><Panel title="Delivery outcome" icon={ShieldCheck}><Donut data={[{ label: "Delivered", value: totalDelivered, color: "var(--tone-green)" }, { label: "Failed", value: totalSent - totalDelivered, color: "var(--tone-rose)" }, { label: "Opted out", value: sum(sent, (b) => b.optOut), color: "var(--tone-amber)" }]} centerLabel="messages" /></Panel></div>}

      {current && (
        <Drawer title={current.title} subtitle={`${current.id} · ${current.channel} · ${current.segment} · ${current.recipients.toLocaleString()} recipients`} badge={<StatusPill value={current.status} map={BRD_TONE} />} onClose={() => setOpen(null)}
          footer={<>
            {current.status === "Draft" && <button className="btn btn-ghost danger" onClick={() => { remove(current.id); setOpen(null); toast("Draft deleted", "rose"); }}><Trash2 size={15} /> Delete</button>}
            <span className="drawer-foot-spacer" />
            {current.status === "Draft" && <button className="btn btn-primary" onClick={() => { if (current.recipients > APPROVAL_THRESHOLD) { update(current.id, { status: "Pending approval", log: [...(current.log || []), logEntry("Submitted for approval")] }); toast("Over 1,000 recipients — sent for approval", "amber"); } else send(current); }}><Send size={15} /> {current.recipients > APPROVAL_THRESHOLD ? "Submit for approval" : "Send now"}</button>}
            {current.status === "Pending approval" && <button className="btn btn-primary" onClick={() => send(current)}><ShieldCheck size={15} /> Approve & send</button>}
            {current.status === "Scheduled" && <button className="btn btn-primary" onClick={() => send(current)}><Send size={15} /> Send now</button>}
          </>}
        >
          <div className="stat-row"><div className="stat"><label>Recipients</label><b>{current.recipients.toLocaleString()}</b></div><div className="stat" style={{ "--tc": "var(--tone-green)" }}><label>Delivered</label><b>{current.sent ? `${pct(current.delivered, current.sent)}%` : "—"}</b><small>{current.delivered.toLocaleString()}</small></div><div className="stat" style={{ "--tc": "var(--tone-rose)" }}><label>Failed</label><b>{current.failed.toLocaleString()}</b></div><div className="stat"><label>Cost</label><b>{money(current.cost || current.recipients * (COST_PER[current.channel] || 0), { compact: false })}</b><small>{current.sent ? "actual" : "estimate"}</small></div></div>
          <Section title="Message" style={{ marginTop: 14 }}><p style={{ fontSize: 13.5, whiteSpace: "pre-wrap", lineHeight: 1.55 }}>{current.message}</p></Section>
          <div style={{ marginTop: 14 }}><DetailGrid rows={[["Channel", current.channel], ["Segment", current.segment], ["Created by", current.by], ["Scheduled / sent", current.scheduledAt ? fmtDateTime(current.scheduledAt) : "—"], ["Opt-outs", current.optOut]]} /></div>
          <Section title="Activity" style={{ marginTop: 14 }}><ActivityLog items={current.log || []} /></Section>
        </Drawer>
      )}
      {compose && <FormDrawer title="Compose broadcast" subtitle="Broadcasts above 1,000 recipients need approval before sending." fields={composeFields} initial={compose} onClose={() => setCompose(null)} submitLabel="Save draft"
        extra={(values, setValues) => { const t = templates.find((x) => x.name === values.template); const size = segmentSize(values.segment || "Active members"); return <div className="note-box violet" style={{ marginTop: 0, justifyContent: "space-between" }}><span>Audience: <b>{size.toLocaleString()}</b> · est. cost <b>{money(size * (COST_PER[values.channel] || 0), { compact: false })}</b></span>{t && values.message !== t.body && <button className="btn btn-ghost" onClick={() => setValues({ ...values, message: t.body })}>Use template text</button>}</div>; }}
        onSubmit={(v) => { const recipients = segmentSize(v.segment); const b = add({ ...v, recipients, sent: 0, delivered: 0, failed: 0, optOut: 0, cost: 0, status: v.scheduledAt ? "Scheduled" : "Draft", by: "Shafiqul Alam", log: [logEntry("Draft created")] }); setCompose(null); setOpen(b.id); toast("Draft saved"); }} />}
      {tplForm && <FormDrawer title={tplForm.id ? "Edit template" : "New template"} fields={tplFields} initial={tplForm} onClose={() => setTplForm(null)} onSubmit={(v) => { if (tplForm.id) updateTemplate(tplForm.id, v); else addTemplate(v); setTplForm(null); toast("Template saved"); }} />}
    </ModuleLayout>
  );
}
