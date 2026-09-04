import { useMemo, useState } from "react";
import { Plus, HandCoins, Users, ShieldAlert, ShieldCheck, Receipt, Undo2, Globe, Pencil } from "lucide-react";
import { Panel } from "../../components/ui.jsx";
import { ModuleLayout, StatusPill, DetailGrid, Section, ActivityLog, logEntry, ConfirmDialog } from "../../components/kit/Bits.jsx";
import DataTable from "../../components/kit/DataTable.jsx";
import Drawer, { Avatar } from "../../components/kit/Drawer.jsx";
import FormDrawer from "../../components/kit/EntityForm.jsx";
import { Donut, ColumnChart, BarList } from "../../components/kit/Charts.jsx";
import { useCollection } from "../../context/DataContext.jsx";
import { useToast } from "../../context/ToastContext.jsx";
import { seedDonors, seedDonations, DONOR_TYPES, DON_STATUS_TONE, LIMITS, PURPOSES } from "../../data/seed/operations.js";
import { money, fmtDate, todayIso, sum, pct, groupBy } from "../../lib/format.js";

const ACCENT = "#3fae8e";

export default function Donations() {
  const toast = useToast();
  const { items: donors, add: addDonor, update: updateDonor } = useCollection("donors", seedDonors, { prefix: "DNR" });
  const { items: donations, add, update } = useCollection("donations", seedDonations, { prefix: "DON" });
  const [view, setView] = useState("donations");
  const [open, setOpen] = useState(null);
  const [openDonor, setOpenDonor] = useState(null);
  const [form, setForm] = useState(null);
  const [donorForm, setDonorForm] = useState(null);
  const [confirm, setConfirm] = useState(null);

  const year = todayIso().slice(0, 4);
  const valid = donations.filter((d) => d.status !== "Refunded");
  const kpis = [
    { label: "Raised (YTD)", value: money(sum(valid.filter((d) => d.date.startsWith(year)), (d) => d.amount)), sub: `${valid.length} gifts`, tone: "green" },
    { label: "Donors", value: donors.length, sub: `${donors.filter((d) => d.type === "Corporate").length} corporate` },
    { label: "Online Share", value: `${pct(valid.filter((d) => d.online).length, valid.length)}%`, sub: "bKash, Nagad, card" },
    { label: "Flagged", value: donations.filter((d) => d.status === "Flagged").length, sub: "compliance review", tone: "amber" },
  ];
  const donorTotals = useMemo(() => { const g = groupBy(valid, (d) => d.donorId); return Object.fromEntries(Object.entries(g).map(([k, v]) => [k, sum(v.filter((d) => d.date.startsWith(year)), (d) => d.amount)])); }, [valid, year]);
  const current = open ? donations.find((d) => d.id === open) : null;
  const donor = openDonor ? donors.find((d) => d.id === openDonor) : null;
  const byPurpose = PURPOSES.map((p) => ({ label: p, value: sum(valid.filter((d) => d.purpose === p), (d) => d.amount) }));
  const monthly = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep"].map((label, i) => ({ label, value: sum(valid.filter((d) => d.date.startsWith(`${year}-${String(i + 1).padStart(2, "0")}`)), (d) => d.amount) }));

  const fields = [
    { key: "donor", label: "Donor", type: "select", options: donors.map((d) => d.name), required: true, span: 2, hint: "Not listed? Add the donor first." },
    { key: "amount", label: "Amount", type: "money", min: 1, required: true },
    { key: "method", label: "Method", type: "select", options: ["bKash", "Nagad", "Bank transfer", "Card", "Cash", "Cheque"], required: true, default: "bKash" },
    { key: "purpose", label: "Purpose", type: "select", options: PURPOSES, required: true, default: "General fund" },
    { key: "date", label: "Date", type: "date", required: true, default: todayIso() },
  ];
  const donorFields = [{ key: "name", label: "Donor name", type: "text", required: true, span: 2 }, { key: "type", label: "Type", type: "select", options: DONOR_TYPES, required: true, default: "Individual" }, { key: "phone", label: "Mobile", type: "tel" }, { key: "district", label: "District / country", type: "text", required: true }, { key: "kyc", label: "KYC documents verified", type: "checkbox" }];

  const complianceFlags = (d, amount, method) => {
    const flags = [];
    const ytd = (donorTotals[d.id] || 0) + amount;
    if (ytd > LIMITS[d.type]) flags.push(`Exceeds annual limit for ${d.type.toLowerCase()} (${money(LIMITS[d.type])})`);
    if (method === "Cash" && amount > 100000) flags.push("Cash above ৳1L");
    if (!d.kyc && amount > 25000) flags.push("Donor KYC incomplete");
    if (d.type === "Overseas member" && amount > 500000) flags.push("Overseas source review");
    return flags;
  };

  const columns = [
    { key: "date", label: "Date", render: (d) => fmtDate(d.date) },
    { key: "donor", label: "Donor", render: (d) => <div className="cell-main"><Avatar name={d.donor} tone={ACCENT} size={32} /><div><b>{d.donor}</b><small>{d.donorType} · {d.id}</small></div></div> },
    { key: "amount", label: "Amount", align: "right", render: (d) => <b className="num">{money(d.amount, { compact: false })}</b> },
    { key: "method", label: "Method", render: (d) => <>{d.method}{d.online && <span className="cell-sub">online</span>}</> },
    { key: "purpose", label: "Purpose" },
    { key: "status", label: "Status", render: (d) => <StatusPill value={d.status} map={DON_STATUS_TONE} /> },
  ];
  const donorColumns = [
    { key: "name", label: "Donor", render: (d) => <div className="cell-main"><Avatar name={d.name} tone={ACCENT} size={32} /><div><b>{d.name}</b><small>{d.id} · {d.district}</small></div></div> },
    { key: "type", label: "Type", render: (d) => <span className="ref-chip">{d.type}</span> },
    { key: "ytd", label: "YTD", align: "right", render: (d) => <b className="num">{money(donorTotals[d.id] || 0, { compact: false })}</b>, sortValue: (d) => donorTotals[d.id] || 0 },
    { key: "limit", label: "Of annual limit", render: (d) => <div className="check-progress"><div className="progress"><span style={{ width: `${Math.min(100, pct(donorTotals[d.id] || 0, LIMITS[d.type]))}%` }} /></div><small>{pct(donorTotals[d.id] || 0, LIMITS[d.type])}%</small></div>, sortValue: (d) => (donorTotals[d.id] || 0) / LIMITS[d.type] },
    { key: "kyc", label: "KYC", render: (d) => (d.kyc ? <span className="pill tone-green">Verified</span> : <span className="pill tone-amber">Pending</span>), sortValue: (d) => (d.kyc ? 1 : 0) },
  ];

  return (
    <ModuleLayout moduleKey="donations" kpis={kpis} actions={<><button className="btn btn-ghost" onClick={() => setDonorForm({})}><Users size={15} /> New donor</button><button className="btn btn-primary" onClick={() => setForm({})}><Plus size={15} /> Record donation</button></>}>
      <nav className="seg-tabs" style={{ marginBottom: 18, display: "inline-flex" }}>
        {[["donations", `Donations (${donations.length})`], ["donors", `Donors (${donors.length})`], ["compliance", `Compliance (${donations.filter((d) => d.status === "Flagged").length})`], ["online", "Online giving"]].map(([k, l]) => <button key={k} className={view === k ? "active" : ""} onClick={() => setView(k)}>{l}</button>)}
      </nav>

      {view === "donations" && <section className="panel"><div className="panel-head"><h3><HandCoins size={17} /> Donation Register</h3></div><DataTable columns={columns} rows={donations} searchKeys={["donor", "id", "receiptNo", "purpose"]} filters={[{ key: "status", label: "Status", options: Object.keys(DON_STATUS_TONE) }, { key: "purpose", label: "Purpose", options: PURPOSES }, { key: "method", label: "Method" }]} onRowClick={(d) => setOpen(d.id)} defaultSort={{ key: "date", dir: "desc" }} /></section>}
      {view === "donors" && <section className="panel"><div className="panel-head"><h3><Users size={17} /> Donor Directory</h3></div><DataTable columns={donorColumns} rows={donors} searchKeys={["name", "district", "phone"]} filters={[{ key: "type", label: "Type", options: DONOR_TYPES }]} onRowClick={(d) => setOpenDonor(d.id)} /></section>}
      {view === "compliance" && <div className="two-col"><Panel title="Flagged for review" icon={ShieldAlert} action={<span className="pill tone-amber">{donations.filter((d) => d.status === "Flagged").length}</span>}><div className="mini-list">{donations.filter((d) => d.status === "Flagged").map((d) => <div key={d.id} className="mini-item" style={{ alignItems: "flex-start" }}><ShieldAlert size={15} style={{ color: "var(--tone-amber)", marginTop: 2 }} /><div className="grow"><b>{d.donor} · {money(d.amount, { compact: false })}</b><small>{d.flags.join(" · ")}</small></div><button className="btn btn-ghost" onClick={() => setOpen(d.id)}>Review</button></div>)}{donations.filter((d) => d.status === "Flagged").length === 0 && <p className="muted">Nothing awaiting review.</p>}</div></Panel><Panel title="Rules in force" icon={ShieldCheck}><ul className="mini-list">{[`Annual limit — individual: ${money(LIMITS.Individual)}`, `Annual limit — corporate: ${money(LIMITS.Corporate)}`, `Annual limit — overseas member: ${money(LIMITS["Overseas member"])}`, "Cash above ৳1L is held for review", "Gifts above ৳25k require donor KYC", "Overseas gifts above ৳5L require source review", "Anonymous donations are not accepted online"].map((t) => <li key={t} className="mini-item"><ShieldCheck size={14} style={{ color: "var(--primary)" }} /> {t}</li>)}</ul></Panel></div>}
      {view === "online" && <div className="two-col"><Panel title="Monthly giving" icon={HandCoins}><ColumnChart data={monthly} height={200} format={(v) => money(v)} /></Panel><Panel title="By purpose" icon={Globe}><Donut data={byPurpose} format={(v) => money(v)} centerLabel="raised" /><p className="muted" style={{ marginTop: 12 }}>Public donation page: <b>ppms.example/donate</b> — bKash, Nagad and cards, receipts issued automatically.</p></Panel></div>}

      {current && (
        <Drawer title={`${money(current.amount, { compact: false })} from ${current.donor}`} subtitle={`${current.id} · ${fmtDate(current.date)} · ${current.method} · ${current.purpose}`} avatar={<Avatar name={current.donor} tone={ACCENT} />} badge={<StatusPill value={current.status} map={DON_STATUS_TONE} />} onClose={() => setOpen(null)}
          footer={<>
            <button className="btn btn-ghost" onClick={() => { toast(`Receipt ${current.receiptNo} sent to donor`, "blue"); update(current.id, (d) => ({ ...d, log: [...(d.log || []), logEntry(`Receipt ${d.receiptNo} issued`)] })); }}><Receipt size={15} /> Issue receipt</button>
            {current.status !== "Refunded" && <button className="btn btn-ghost danger" onClick={() => setConfirm({ title: "Refund donation", tone: "danger", withReason: true, onConfirm: (r) => { update(current.id, (d) => ({ ...d, status: "Refunded", log: [...(d.log || []), logEntry(`Refunded: ${r}`)] })); toast("Refund recorded", "rose"); } })}><Undo2 size={15} /> Refund</button>}
            <span className="drawer-foot-spacer" />
            {current.status === "Flagged" && <button className="btn btn-primary" onClick={() => { update(current.id, (d) => ({ ...d, status: "Cleared", log: [...(d.log || []), logEntry("Cleared by compliance officer")] })); toast("Cleared"); }}><ShieldCheck size={15} /> Clear</button>}
          </>}
        >
          {current.flags.length > 0 && <div className="dup-alert"><ShieldAlert size={17} /><div><b>Compliance flags</b><ul>{current.flags.map((f) => <li key={f}>{f}</li>)}</ul></div></div>}
          <DetailGrid rows={[["Receipt", current.receiptNo], ["Donor type", current.donorType], ["Channel", current.online ? "Online" : "Offline"], ["Donor YTD", money(donorTotals[current.donorId] || 0, { compact: false })]]} />
          <Section title="Activity" style={{ marginTop: 14 }}><ActivityLog items={current.log || []} compose onCompose={(t) => update(current.id, (d) => ({ ...d, log: [...(d.log || []), logEntry(t)] }))} /></Section>
        </Drawer>
      )}
      {donor && (
        <Drawer title={donor.name} subtitle={`${donor.id} · ${donor.type} · ${donor.district}`} avatar={<Avatar name={donor.name} tone={ACCENT} />} badge={donor.kyc ? <span className="pill tone-green">KYC verified</span> : <span className="pill tone-amber">KYC pending</span>} onClose={() => setOpenDonor(null)}
          footer={<><button className="btn btn-ghost" onClick={() => setDonorForm(donor)}><Pencil size={15} /> Edit</button><span className="drawer-foot-spacer" />{!donor.kyc && <button className="btn btn-primary" onClick={() => { updateDonor(donor.id, { kyc: true }); toast("KYC marked verified"); }}><ShieldCheck size={15} /> Mark KYC verified</button>}<button className="btn btn-primary" onClick={() => { setForm({ donor: donor.name }); }}><Plus size={15} /> Record gift</button></>}
        >
          <div className="stat-row"><div className="stat"><label>YTD</label><b>{money(donorTotals[donor.id] || 0)}</b></div><div className="stat"><label>Annual limit</label><b>{money(LIMITS[donor.type])}</b><small>{pct(donorTotals[donor.id] || 0, LIMITS[donor.type])}% used</small></div><div className="stat"><label>Gifts</label><b>{donations.filter((d) => d.donorId === donor.id).length}</b></div></div>
          <Section title="Giving history" style={{ marginTop: 14 }}><BarList data={donations.filter((d) => d.donorId === donor.id).slice(0, 8).map((d) => ({ label: `${fmtDate(d.date)} · ${d.purpose}`, value: d.amount }))} format={(v) => money(v, { compact: false })} /></Section>
        </Drawer>
      )}
      {form && <FormDrawer title="Record donation" fields={fields} initial={form} onClose={() => setForm(null)} onSubmit={(v) => { const d = donors.find((x) => x.name === v.donor); if (!d) return; const amount = Number(v.amount); const flags = complianceFlags(d, amount, v.method); const rec = add({ date: v.date, donor: d.name, donorId: d.id, donorType: d.type, amount, method: v.method, purpose: v.purpose, status: flags.length ? "Flagged" : "Received", flags, receiptNo: `RCT-${year}-${String(donations.length + 1).padStart(5, "0")}`, online: ["bKash", "Nagad", "Card"].includes(v.method), log: [logEntry(flags.length ? `Recorded and flagged: ${flags.join("; ")}` : "Recorded; receipt issued")] }); setForm(null); setOpen(rec.id); toast(flags.length ? "Recorded — held for compliance review" : "Donation recorded, receipt issued", flags.length ? "amber" : "green"); }} />}
      {donorForm && <FormDrawer title={donorForm.id ? "Edit donor" : "New donor"} fields={donorFields} initial={donorForm} onClose={() => setDonorForm(null)} onSubmit={(v) => { if (donorForm.id) updateDonor(donorForm.id, v); else addDonor({ ...v, log: [] }); setDonorForm(null); toast("Donor saved"); }} />}
      <ConfirmDialog open={!!confirm} {...(confirm || {})} onConfirm={(r) => { confirm.onConfirm(r); setConfirm(null); }} onCancel={() => setConfirm(null)} />
    </ModuleLayout>
  );
}
