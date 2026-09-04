import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Plus, Download, CreditCard, ClipboardCheck, Pencil, Ban, RotateCcw, MessageSquare, Wallet, ShieldCheck, ArrowRightLeft, HeartCrack } from "lucide-react";
import { ModuleLayout, StatusPill, DetailGrid, Section, ActivityLog, logEntry, ConfirmDialog } from "../components/kit/Bits.jsx";
import DataTable from "../components/kit/DataTable.jsx";
import Drawer, { Avatar } from "../components/kit/Drawer.jsx";
import FormDrawer from "../components/kit/EntityForm.jsx";
import MemberCard from "../components/MemberCard.jsx";
import { useCollection } from "../context/DataContext.jsx";
import { useToast } from "../context/ToastContext.jsx";
import { useRegistrations } from "../context/RegistrationContext.jsx";
import { seedMembers, MEMBER_STATUSES, MEMBER_CATEGORIES, FEE_BY_CATEGORY, PAY_METHODS } from "../data/seed/members.js";
import { seedCommittees } from "../data/seed/committees.js";
import { CATEGORY_TONE, STATUS_TONE } from "../data/members.js";
import { WING_NAMES } from "../data/seed/common.js";
import { DIVISIONS, DISTRICTS, BLOOD_GROUPS, GENDERS, OCCUPATIONS } from "../data/geo.js";
import { money, fmtDate, downloadCsv, initialsOf, todayIso } from "../lib/format.js";

const ACCENT = "#3f8fd1";
const TONE = { ...STATUS_TONE, Deceased: "teal", Transferred: "violet" };

const FIELDS = [
  { key: "name", label: "Full name", type: "text", required: true },
  { key: "gender", label: "Gender", type: "select", options: GENDERS, required: true },
  { key: "phone", label: "Mobile", type: "tel", required: true },
  { key: "email", label: "Email", type: "email" },
  { key: "dob", label: "Date of birth", type: "date" },
  { key: "blood", label: "Blood group", type: "select", options: BLOOD_GROUPS },
  { key: "category", label: "Category", type: "select", options: MEMBER_CATEGORIES, required: true },
  { key: "wing", label: "Organisation", type: "select", options: WING_NAMES, required: true },
  { key: "division", label: "Division", type: "select", options: DIVISIONS, required: true },
  { key: "district", label: "District", type: "select", options: Object.values(DISTRICTS).flat().sort(), required: true },
  { key: "thana", label: "Upazila / Thana", type: "text", required: true },
  { key: "union", label: "Union / Pourashava", type: "text" },
  { key: "ward", label: "Ward", type: "text" },
  { key: "occupation", label: "Occupation", type: "select", options: OCCUPATIONS, allowCustom: true },
];

export default function Members() {
  const navigate = useNavigate();
  const toast = useToast();
  const { apps } = useRegistrations();
  const { items: members, update, add } = useCollection("members", seedMembers, { prefix: "BD" });
  const { items: committees } = useCollection("committees", seedCommittees, { prefix: "CMT" });
  const { add: addPayment } = useCollection("payments", () => [], { prefix: "PAY" });
  const [tab, setTab] = useState("All");
  const [open, setOpen] = useState(null);
  const [edit, setEdit] = useState(null);
  const [confirm, setConfirm] = useState(null);
  const [dtab, setDtab] = useState("overview");
  const [fee, setFee] = useState({ method: "bKash", ref: "" });

  const pendingApps = apps.filter((a) => ["Pending", "Verifying", "Info Requested"].includes(a.status)).length;
  const monthKey = todayIso().slice(0, 7);
  const kpis = [
    { label: "Total Members", value: members.length.toLocaleString(), sub: "in directory" },
    { label: "Active", value: members.filter((m) => m.status === "Active").length.toLocaleString(), sub: `${members.filter((m) => m.status === "Active" && m.feePaid).length} fees current`, tone: "green" },
    { label: "Fees Due", value: members.filter((m) => m.status !== "Deceased" && !m.feePaid).length.toLocaleString(), sub: money(members.filter((m) => !m.feePaid).reduce((s, m) => s + m.feeAmount, 0)) + " outstanding", tone: "amber" },
    { label: "New This Month", value: members.filter((m) => (m.createdAt || "").startsWith(monthKey)).length.toLocaleString(), sub: `${pendingApps} applications in queue` },
  ];

  const counts = useMemo(() => ({ All: members.length, ...Object.fromEntries(MEMBER_STATUSES.map((s) => [s, members.filter((m) => m.status === s).length])) }), [members]);
  const rows = useMemo(() => (tab === "All" ? members : members.filter((m) => m.status === tab)), [members, tab]);
  const current = open ? members.find((m) => m.id === open) : null;
  const positions = current ? committees.flatMap((c) => c.positions.filter((p) => p.memberId === current.id).map((p) => ({ ...p, committee: c.name, cid: c.id }))) : [];

  const log = (id, text) => update(id, (m) => ({ ...m, log: [...(m.log || []), logEntry(text)] }));
  const setStatus = (id, status, reason) => { update(id, (m) => ({ ...m, status, log: [...(m.log || []), logEntry(`Status changed to ${status}${reason ? ` — ${reason}` : ""}`)] })); toast(`Member marked ${status}`); };
  const collectFee = () => {
    const m = current; if (!m) return;
    const pay = { date: new Date().toISOString(), amount: m.feeAmount, method: fee.method, ref: fee.ref || `CASH${Date.now().toString().slice(-6)}`, purpose: "Membership fee", memberId: m.id, member: m.name, status: "Received" };
    const created = addPayment(pay);
    update(m.id, (x) => ({ ...x, feePaid: true, validTill: String(new Date().getFullYear() + 1), payments: [...(x.payments || []), { ...pay, id: created.id }], log: [...(x.log || []), logEntry(`Fee ${money(m.feeAmount, { compact: false })} received via ${fee.method}`)] }));
    setFee({ method: "bKash", ref: "" });
    toast(`Fee received — receipt ${created.id}`);
  };
  const bulkFee = (ids, clear) => { ids.forEach((id) => { const m = members.find((x) => x.id === id); if (m && !m.feePaid) { addPayment({ date: new Date().toISOString(), amount: m.feeAmount, method: "Cash", ref: "BULK", purpose: "Membership fee", memberId: m.id, member: m.name, status: "Received" }); update(id, (x) => ({ ...x, feePaid: true, validTill: String(new Date().getFullYear() + 1), log: [...(x.log || []), logEntry("Fee received (bulk cash desk)")] })); } }); toast(`${ids.length} fees recorded`); clear(); };

  const columns = [
    { key: "name", label: "Member", render: (m) => <div className="cell-main"><Avatar name={m.name} src={m.photo} tone={ACCENT} size={34} /><div><b>{m.name}</b><small>{m.id} · {m.phone}</small></div></div> },
    { key: "wing", label: "Organisation", render: (m) => <>{m.wing}<span className="cell-sub">{m.category}</span></> },
    { key: "district", label: "Location", render: (m) => <>{m.thana}<span className="cell-sub">{m.district}</span></> },
    { key: "joined", label: "Since", align: "center" },
    { key: "status", label: "Status", render: (m) => <StatusPill value={m.status} map={TONE} /> },
    { key: "feePaid", label: "Fee", render: (m) => (m.feePaid ? <span className="pill tone-green">Paid</span> : <span className="pill tone-rose">Due · {money(m.feeAmount, { compact: false })}</span>), sortValue: (m) => (m.feePaid ? 1 : 0) },
    { key: "card", label: "", sortable: false, align: "right", stop: true, render: (m) => <button className="btn btn-ghost" style={{ padding: "6px 11px" }} onClick={() => { setOpen(m.id); setDtab("card"); }}><CreditCard size={14} /> Card</button> },
  ];

  return (
    <ModuleLayout moduleKey="members" kpis={kpis} actions={
      <>
        <button className="btn btn-ghost" onClick={() => downloadCsv("members.csv", rows, [{ key: "id", label: "ID" }, { key: "name", label: "Name" }, { key: "phone", label: "Mobile" }, { key: "wing", label: "Organisation" }, { key: "category", label: "Category" }, { key: "district", label: "District" }, { key: "thana", label: "Thana" }, { key: "status", label: "Status" }, { key: "feePaid", label: "Fee paid" }])}><Download size={15} /> Export</button>
        <button className="btn btn-ghost" onClick={() => navigate("/members/registration")}><ClipboardCheck size={15} /> Registration queue {pendingApps > 0 && <span className="btn-count">{pendingApps}</span>}</button>
        <button className="btn btn-primary" onClick={() => navigate("/register?mode=admin")}><Plus size={15} /> New Member</button>
      </>
    }>
      <section className="panel">
        <div className="panel-head"><h3><CreditCard size={17} /> Member Directory</h3><span className="pill tone-blue">{rows.length} records</span></div>
        <DataTable
          columns={columns} rows={rows} searchKeys={["name", "id", "phone", "nid"]} searchPlaceholder="Search name, ID, mobile…"
          filters={[{ key: "wing", label: "Organisation" }, { key: "district", label: "District" }, { key: "category", label: "Category" }]}
          tabs={[{ key: "All", label: "All", count: counts.All }, ...MEMBER_STATUSES.map((s) => ({ key: s, label: s, count: counts[s] }))]} tab={tab} onTab={setTab}
          onRowClick={(m) => { setOpen(m.id); setDtab("overview"); }} selectable
          bulk={(ids, clear) => (
            <>
              <button className="btn btn-ghost" onClick={() => bulkFee(ids, clear)}><Wallet size={14} /> Record fee (cash)</button>
              <button className="btn btn-ghost" onClick={() => { toast(`SMS queued to ${ids.length} members`, "blue"); clear(); }}><MessageSquare size={14} /> Send SMS</button>
              <button className="btn btn-ghost danger" onClick={() => { ids.forEach((id) => setStatus(id, "Suspended", "bulk action")); clear(); }}><Ban size={14} /> Suspend</button>
            </>
          )}
        />
      </section>

      {current && (
        <Drawer
          title={current.name} subtitle={`${current.id} · ${current.wing} · member since ${current.joined}`}
          avatar={<Avatar name={current.name} src={current.photo} tone={ACCENT} />}
          badge={<StatusPill value={current.status} map={TONE} />}
          onClose={() => setOpen(null)}
          tabs={[{ key: "overview", label: "Overview" }, { key: "membership", label: "Membership" }, { key: "card", label: "Digital card" }, { key: "activity", label: "Activity", count: (current.log || []).length }]}
          tab={dtab} onTab={setDtab}
          meta={<><span className={`pill tone-${CATEGORY_TONE[current.category] || "teal"}`}>{current.category}</span><span className="pill tone-teal">{current.blood}</span><span className="drawer-meta-text">{current.thana}, {current.district} · {current.phone}</span></>}
          footer={
            <>
              <button className="btn btn-ghost" onClick={() => setEdit(current)}><Pencil size={15} /> Edit</button>
              <span className="drawer-foot-spacer" />
              {current.status === "Active" && <button className="btn btn-ghost danger" onClick={() => setConfirm({ title: "Suspend member", text: `Suspend ${current.name}? They lose voting rights until reinstated.`, tone: "danger", withReason: true, onConfirm: (reason) => setStatus(current.id, "Suspended", reason) })}><Ban size={15} /> Suspend</button>}
              {(current.status === "Suspended" || current.status === "Expired" || current.status === "Pending") && <button className="btn btn-primary" onClick={() => setStatus(current.id, "Active")}><RotateCcw size={15} /> {current.status === "Pending" ? "Approve" : "Reinstate"}</button>}
            </>
          }
        >
          {dtab === "overview" && (
            <>
              <DetailGrid rows={[["Gender", current.gender], ["Date of birth", fmtDate(current.dob)], ["Mobile", current.phone], ["Email", current.email], ["NID", current.nid], ["Occupation", current.occupation], ["Address", `${current.ward || ""} ${current.union || ""}, ${current.thana}, ${current.district}, ${current.division}`], ["Category", current.category], ["Organisation", current.wing], ["Valid till", current.validTill]]} />
              <Section title="Committee positions" style={{ marginTop: 16 }}>
                {positions.length ? positions.map((p, i) => <div key={i} className="mini-item"><ShieldCheck size={15} style={{ color: "var(--primary)" }} /><div className="grow"><b>{p.position}</b><small>{p.committee} · since {fmtDate(p.since)}</small></div></div>) : <p className="muted">No committee position held.</p>}
              </Section>
            </>
          )}
          {dtab === "membership" && (
            <>
              <div className="stat-row">
                <div className="stat"><label>Status</label><b>{current.status}</b></div>
                <div className="stat"><label>Annual fee</label><b>{money(current.feeAmount, { compact: false })}</b><small>{current.category} rate</small></div>
                <div className="stat" style={{ "--tc": current.feePaid ? "var(--tone-green)" : "var(--tone-rose)" }}><label>Fee</label><b>{current.feePaid ? "Paid" : "Due"}</b><small>valid till {current.validTill}</small></div>
              </div>
              {!current.feePaid && current.status !== "Deceased" && (
                <Section title="Collect membership fee" style={{ marginTop: 16 }}>
                  <div className="inline-form">
                    <div className="field"><label>Method</label><div className="input"><select value={fee.method} onChange={(e) => setFee({ ...fee, method: e.target.value })}>{PAY_METHODS.map((m) => <option key={m}>{m}</option>)}</select></div></div>
                    <div className="field"><label>Transaction ref</label><div className="input"><input value={fee.ref} onChange={(e) => setFee({ ...fee, ref: e.target.value })} placeholder="Optional" /></div></div>
                    <button className="btn btn-primary" onClick={collectFee}><Wallet size={15} /> Receive {money(current.feeAmount, { compact: false })}</button>
                  </div>
                </Section>
              )}
              <Section title="Payment history" style={{ marginTop: 16 }}>
                {(current.payments || []).length ? (current.payments || []).slice().reverse().map((p, i) => <div key={i} className="mini-item"><Wallet size={15} style={{ color: "var(--tone-green)" }} /><div className="grow"><b>{money(p.amount, { compact: false })} · {p.method}</b><small>{fmtDate(p.date)} · ref {p.ref} · {p.id || ""}</small></div></div>) : <p className="muted">No payments recorded.</p>}
              </Section>
              <Section title="Other actions" style={{ marginTop: 16 }}>
                <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                  <button className="btn btn-ghost" onClick={() => setConfirm({ title: "Transfer member", text: "Record a transfer to another unit. Both units must approve.", withReason: true, reasonLabel: "New unit / district", onConfirm: (r) => setStatus(current.id, "Transferred", `to ${r}`) })}><ArrowRightLeft size={14} /> Transfer</button>
                  <button className="btn btn-ghost danger" onClick={() => setConfirm({ title: "Mark deceased", text: "This closes the membership permanently.", tone: "danger", onConfirm: () => setStatus(current.id, "Deceased") })}><HeartCrack size={14} /> Mark deceased</button>
                  <button className="btn btn-ghost" onClick={() => { toast("Renewal reminder sent by SMS", "blue"); log(current.id, "Renewal reminder sent"); }}><MessageSquare size={14} /> Send reminder</button>
                </div>
              </Section>
            </>
          )}
          {dtab === "card" && <MemberCard member={{ ...current, initials: initialsOf(current.name), wing: current.wing === "Main Party" ? "Main" : current.wing }} />}
          {dtab === "activity" && <ActivityLog items={current.log || []} compose onCompose={(t) => log(current.id, t)} />}
        </Drawer>
      )}

      {edit && (
        <FormDrawer title={`Edit ${edit.name}`} subtitle={edit.id} fields={FIELDS} initial={edit} onClose={() => setEdit(null)}
          onSubmit={(v) => { update(edit.id, { ...v, feeAmount: FEE_BY_CATEGORY[v.category] || edit.feeAmount, log: [...(edit.log || []), logEntry("Profile updated")] }); setEdit(null); toast("Member updated"); }} />
      )}
      <ConfirmDialog open={!!confirm} {...(confirm || {})} onConfirm={(r) => { confirm.onConfirm(r); setConfirm(null); }} onCancel={() => setConfirm(null)} />
    </ModuleLayout>
  );
}
