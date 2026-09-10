import { useMemo, useState } from "react";
import { Plus, Landmark, ArrowDownCircle, ArrowUpCircle, ShieldCheck, Ban, Wallet, ListOrdered, Sparkles, Pencil, FileDown } from "lucide-react";
import { Panel } from "../../components/ui.jsx";
import { ModuleLayout, StatusPill, DetailGrid, Section, ActivityLog, logEntry, ConfirmDialog } from "../../components/kit/Bits.jsx";
import DataTable from "../../components/kit/DataTable.jsx";
import Drawer from "../../components/kit/Drawer.jsx";
import FormDrawer from "../../components/kit/EntityForm.jsx";
import { ColumnChart, Donut } from "../../components/kit/Charts.jsx";
import { useCollection } from "../../context/DataContext.jsx";
import { useToast } from "../../context/ToastContext.jsx";
import { seedAccounts, seedTransactions, seedBudgets, TXN_STATUS, TXN_TONE, APPROVAL_LIMIT, ACCOUNT_TYPES, seedDonations } from "../../data/seed/operations.js";
import { money, fmtDate, todayIso, sum, pct, downloadCsv } from "../../lib/format.js";

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

export default function Finance() {
  const toast = useToast();
  const { items: accounts, add: addAccount } = useCollection("accounts", seedAccounts, { prefix: "ACC" });
  const { items: txns, add, update } = useCollection("transactions", seedTransactions, { prefix: "TXN" });
  const { items: budgets, update: updateBudget } = useCollection("budgets", seedBudgets, { prefix: "BGT" });
  const { items: payments } = useCollection("payments", () => [], { prefix: "PAY" });
  const { items: donations } = useCollection("donations", seedDonations, { prefix: "DON" });
  const [view, setView] = useState("overview");
  const [open, setOpen] = useState(null);
  const [form, setForm] = useState(null);
  const [acctForm, setAcctForm] = useState(false);
  const [budgetEdit, setBudgetEdit] = useState(null);
  const [confirm, setConfirm] = useState(null);

  const year = todayIso().slice(0, 4);
  const posted = txns.filter((t) => t.status === "Paid" && t.date.startsWith(year));
  const feeIncome = sum(payments.filter((p) => p.purpose === "Membership fee"), (p) => p.amount);
  const donationIncome = sum(donations.filter((d) => d.status !== "Refunded"), (d) => d.amount);
  const income = sum(posted.filter((t) => t.type === "Income"), (t) => t.amount) + feeIncome + donationIncome;
  const expense = sum(posted.filter((t) => t.type === "Expense"), (t) => t.amount);
  const planned = sum(budgets.filter((b) => b.type === "Expense"), (b) => b.planned);
  const kpis = [
    { label: "Income (YTD)", value: money(income), sub: "fees, donations, other", tone: "green" },
    { label: "Expenses (YTD)", value: money(expense), sub: `${txns.filter((t) => t.status === "Pending approval").length} awaiting approval` },
    { label: "Balance", value: money(income - expense), sub: "net position", tone: income - expense >= 0 ? "green" : "rose" },
    { label: "Budget Variance", value: `${planned ? (((expense - planned) / planned) * 100).toFixed(1) : 0}%`, sub: "expense vs plan", tone: expense > planned ? "rose" : "green" },
  ];
  const current = open ? txns.find((t) => t.id === open) : null;
  const monthly = useMemo(() => MONTHS.slice(0, 9).map((label, i) => { const m = `${year}-${String(i + 1).padStart(2, "0")}`; return { label, Income: sum(posted.filter((t) => t.type === "Income" && t.date.startsWith(m)), (t) => t.amount) + sum(donations.filter((d) => d.date.startsWith(m)), (d) => d.amount), Expense: sum(posted.filter((t) => t.type === "Expense" && t.date.startsWith(m)), (t) => t.amount) }; }), [posted, donations, year]);
  const actualByAccount = (name) => sum(posted.filter((t) => t.account === name), (t) => t.amount) + (name === "Membership fees" ? feeIncome : 0) + (name === "Donations — individual" ? sum(donations.filter((d) => d.donorType !== "Corporate"), (d) => d.amount) : 0) + (name === "Donations — corporate" ? sum(donations.filter((d) => d.donorType === "Corporate"), (d) => d.amount) : 0);
  const audit = useMemo(() => {
    const flags = [];
    txns.forEach((t, i) => { txns.slice(i + 1).forEach((u) => { if (t.amount === u.amount && t.description === u.description && Math.abs(new Date(t.date) - new Date(u.date)) < 7 * 86400000) flags.push({ kind: "Possible duplicate", text: `${t.id} and ${u.id}: ${t.description} for ${money(t.amount, { compact: false })} within 7 days`, tone: "amber" }); }); });
    txns.filter((t) => t.type === "Expense" && t.amount >= 200000 && t.method === "Cash").forEach((t) => flags.push({ kind: "Large cash payment", text: `${t.id}: ${money(t.amount, { compact: false })} paid in cash for ${t.description}`, tone: "rose" }));
    budgets.filter((b) => b.type === "Expense" && actualByAccount(b.account) > b.planned).forEach((b) => flags.push({ kind: "Over budget", text: `${b.account}: ${money(actualByAccount(b.account))} against ${money(b.planned)} planned`, tone: "rose" }));
    return flags;
  }, [txns, budgets]); // eslint-disable-line react-hooks/exhaustive-deps

  const fields = [
    { key: "type", label: "Type", type: "select", options: ["Expense", "Income"], required: true, default: "Expense" },
    { key: "account", label: "Account", type: "select", options: accounts.filter((a) => a.type === "Income" || a.type === "Expense").map((a) => a.name), required: true },
    { key: "amount", label: "Amount", type: "money", min: 1, required: true, hint: `Expenses above ${money(APPROVAL_LIMIT, { compact: false })} need approval` },
    { key: "date", label: "Date", type: "date", required: true, default: todayIso() },
    { key: "description", label: "Description", type: "text", required: true, span: 2 },
    { key: "committee", label: "Cost centre", type: "select", options: ["National", "Dhaka District", "Sylhet District", "Chattogram District", "Jubo Dal", "Election Cell"], required: true, default: "National" },
    { key: "method", label: "Method", type: "select", options: ["Bank", "bKash", "Nagad", "Cash", "Cheque"], required: true, default: "Bank" },
    { key: "ref", label: "Invoice / reference", type: "text" },
  ];
  const acctFields = [{ key: "code", label: "Code", type: "text", required: true }, { key: "name", label: "Account name", type: "text", required: true }, { key: "type", label: "Type", type: "select", options: ACCOUNT_TYPES, required: true }];
  const columns = [
    { key: "date", label: "Date", render: (t) => fmtDate(t.date) },
    { key: "description", label: "Description", render: (t) => <><b>{t.description}</b><span className="cell-sub">{t.id} · {t.account} · {t.committee}</span></> },
    { key: "type", label: "Type", render: (t) => (t.type === "Income" ? <span className="pill tone-green"><ArrowDownCircle size={11} /> Income</span> : <span className="pill tone-rose"><ArrowUpCircle size={11} /> Expense</span>) },
    { key: "amount", label: "Amount", align: "right", render: (t) => <b className="num">{money(t.amount, { compact: false })}</b> },
    { key: "method", label: "Method" },
    { key: "status", label: "Status", render: (t) => <StatusPill value={t.status} map={TXN_TONE} /> },
  ];

  return (
    <ModuleLayout moduleKey="finance" kpis={kpis} actions={<><button className="btn btn-ghost" onClick={() => downloadCsv("transactions.csv", txns, [{ key: "id", label: "ID" }, { key: "date", label: "Date" }, { key: "type", label: "Type" }, { key: "account", label: "Account" }, { key: "amount", label: "Amount" }, { key: "description", label: "Description" }, { key: "committee", label: "Cost centre" }, { key: "status", label: "Status" }])}><FileDown size={15} /> Export</button><button className="btn btn-primary" onClick={() => setForm({})}><Plus size={15} /> New transaction</button></>}>
      <nav className="seg-tabs" style={{ marginBottom: 18, display: "inline-flex" }}>
        {[["overview", "Overview"], ["transactions", `Transactions (${txns.length})`], ["budget", "Budget vs actual"], ["accounts", "Chart of accounts"], ["audit", `Audit flags (${audit.length})`]].map(([k, l]) => <button key={k} className={view === k ? "active" : ""} onClick={() => setView(k)}>{l}</button>)}
      </nav>

      {view === "overview" && <div className="two-col" style={{ gridTemplateColumns: "1.5fr 1fr" }}>
        <Panel title={`Income vs expense — ${year}`} icon={Landmark}><ColumnChart data={monthly} height={230} format={(v) => money(v)} series={[{ key: "Income", color: "var(--tone-green)" }, { key: "Expense", color: "var(--tone-rose)" }]} /></Panel>
        <Panel title="Income by source" icon={Wallet}><Donut data={[{ label: "Membership fees", value: feeIncome + sum(posted.filter((t) => t.account === "Membership fees"), (t) => t.amount), color: "var(--primary)" }, { label: "Donations", value: donationIncome, color: "var(--tone-blue)" }, { label: "Events & sales", value: sum(posted.filter((t) => t.type === "Income" && !/fee|Donation/.test(t.account)), (t) => t.amount), color: "var(--tone-amber)" }]} format={(v) => money(v)} centerLabel="income" /></Panel>
      </div>}

      {view === "transactions" && <section className="panel"><div className="panel-head"><h3><ListOrdered size={17} /> Ledger</h3></div>
        <DataTable columns={columns} rows={txns} searchKeys={["description", "id", "account", "ref", "committee"]} filters={[{ key: "type", label: "Type", options: ["Income", "Expense"] }, { key: "status", label: "Status", options: TXN_STATUS }, { key: "committee", label: "Cost centre" }]} onRowClick={(t) => setOpen(t.id)} defaultSort={{ key: "date", dir: "desc" }} selectable bulk={(ids, clear) => <button className="btn btn-primary" onClick={() => { ids.forEach((id) => { const t = txns.find((x) => x.id === id); if (t?.status === "Pending approval") update(id, { status: "Approved", approvedBy: "Finance Secretary" }); }); toast("Approved"); clear(); }}><ShieldCheck size={14} /> Approve selected</button>} /></section>}

      {view === "budget" && <section className="panel"><div className="panel-head"><h3><Landmark size={17} /> Budget vs Actual — {year}</h3></div><div className="table-wrap"><table className="data"><thead><tr><th>Account</th><th>Type</th><th style={{ textAlign: "right" }}>Planned</th><th style={{ textAlign: "right" }}>Actual</th><th style={{ textAlign: "right" }}>Used</th><th style={{ textAlign: "right" }}>Variance</th><th></th></tr></thead><tbody>
        {budgets.map((b) => { const actual = actualByAccount(b.account); const v = actual - b.planned; const over = b.type === "Expense" ? v > 0 : v < 0; return <tr key={b.id}><td><b style={{ fontWeight: 600 }}>{b.account}</b></td><td><span className={`pill tone-${b.type === "Income" ? "green" : "rose"}`}>{b.type}</span></td><td style={{ textAlign: "right" }} className="num">{money(b.planned, { compact: false })}</td><td style={{ textAlign: "right" }} className="num">{money(actual, { compact: false })}</td><td style={{ textAlign: "right", minWidth: 120 }}><div className="check-progress"><div className="progress"><span style={{ width: `${Math.min(100, pct(actual, b.planned))}%`, background: over ? "var(--tone-rose)" : undefined }} /></div><small>{pct(actual, b.planned)}%</small></div></td><td style={{ textAlign: "right", color: over ? "var(--tone-rose)" : "var(--tone-green)" }} className="num">{v > 0 ? "+" : ""}{money(v, { compact: false })}</td><td style={{ textAlign: "right" }}><button className="icon-btn" onClick={() => setBudgetEdit(b)} aria-label="Edit"><Pencil size={14} /></button></td></tr>; })}
      </tbody></table></div></section>}

      {view === "accounts" && <section className="panel"><div className="panel-head"><h3><ListOrdered size={17} /> Chart of Accounts</h3><button className="btn btn-primary" style={{ padding: "6px 12px" }} onClick={() => setAcctForm(true)}><Plus size={14} /> Add account</button></div><div className="table-wrap"><table className="data dense"><thead><tr><th>Code</th><th>Account</th><th>Type</th><th style={{ textAlign: "right" }}>YTD activity</th></tr></thead><tbody>{accounts.map((a) => <tr key={a.id}><td className="num">{a.code}</td><td><b style={{ fontWeight: 600 }}>{a.name}</b></td><td><span className="ref-chip">{a.type}</span></td><td style={{ textAlign: "right" }} className="num">{money(actualByAccount(a.name), { compact: false })}</td></tr>)}</tbody></table></div></section>}

      {view === "audit" && <Panel title="AI audit support" icon={Sparkles} action={<span className={`pill tone-${audit.length ? "amber" : "green"}`}>{audit.length} flags</span>}><p className="muted" style={{ marginBottom: 12 }}>Rules run over the ledger: duplicate invoices within 7 days, large cash payments, and lines exceeding budget. Each flag is a recommendation for the Finance Secretary to review.</p><div className="mini-list">{audit.map((f, i) => <div key={i} className="mini-item" style={{ alignItems: "flex-start" }}><Sparkles size={15} style={{ color: `var(--tone-${f.tone})`, marginTop: 2 }} /><div className="grow"><b>{f.kind}</b><small>{f.text}</small></div></div>)}{audit.length === 0 && <p className="muted">No anomalies detected.</p>}</div></Panel>}

      {current && (
        <Drawer title={current.description} subtitle={`${current.id} · ${current.account} · ${fmtDate(current.date)}`} badge={<StatusPill value={current.status} map={TXN_TONE} />} onClose={() => setOpen(null)}
          footer={<>
            {current.status === "Pending approval" && <button className="btn btn-ghost danger" onClick={() => setConfirm({ title: "Reject request", tone: "danger", withReason: true, onConfirm: (r) => { update(current.id, (t) => ({ ...t, status: "Rejected", log: [...(t.log || []), logEntry(`Rejected: ${r}`)] })); toast("Rejected", "rose"); } })}><Ban size={15} /> Reject</button>}
            <span className="drawer-foot-spacer" />
            {current.status === "Pending approval" && <button className="btn btn-primary" onClick={() => { update(current.id, (t) => ({ ...t, status: "Approved", approvedBy: "Finance Secretary", log: [...(t.log || []), logEntry("Approved by Finance Secretary")] })); toast("Approved"); }}><ShieldCheck size={15} /> Approve</button>}
            {current.status === "Approved" && <button className="btn btn-primary" onClick={() => { update(current.id, (t) => ({ ...t, status: "Paid", log: [...(t.log || []), logEntry(`Paid via ${t.method}`)] })); toast("Payment posted to ledger"); }}><Wallet size={15} /> Mark paid</button>}
          </>}
        >
          <div className="stat-row"><div className="stat" style={{ "--tc": current.type === "Income" ? "var(--tone-green)" : "var(--tone-rose)" }}><label>{current.type}</label><b>{money(current.amount, { compact: false })}</b></div><div className="stat"><label>Method</label><b style={{ fontSize: 15 }}>{current.method}</b></div><div className="stat"><label>Cost centre</label><b style={{ fontSize: 15 }}>{current.committee}</b></div></div>
          <div style={{ marginTop: 14 }}><DetailGrid rows={[["Account", current.account], ["Reference", current.ref], ["Requested by", current.requestedBy], ["Approved by", current.approvedBy], ["Approval required", current.type === "Expense" && current.amount > APPROVAL_LIMIT ? "Yes (above limit)" : "No"]]} /></div>
          <Section title="Activity" style={{ marginTop: 14 }}><ActivityLog items={current.log || []} compose onCompose={(t) => update(current.id, (x) => ({ ...x, log: [...(x.log || []), logEntry(t)] }))} /></Section>
        </Drawer>
      )}
      {form && <FormDrawer title="New transaction" fields={fields} onClose={() => setForm(null)} onSubmit={(v) => { const amount = Number(v.amount); const needs = v.type === "Expense" && amount > APPROVAL_LIMIT; const t = add({ ...v, amount, status: v.type === "Income" ? "Paid" : needs ? "Pending approval" : "Approved", requestedBy: "Shafiqul Alam", approvedBy: needs ? "" : "Auto (within limit)", log: [logEntry(needs ? "Expense request submitted for approval" : "Recorded")] }); setForm(null); setOpen(t.id); toast(needs ? "Sent for approval (above limit)" : "Transaction recorded", needs ? "amber" : "green"); }} />}
      {acctForm && <FormDrawer title="Add account" fields={acctFields} onClose={() => setAcctForm(false)} onSubmit={(v) => { addAccount(v); setAcctForm(false); toast("Account added"); }} />}
      {budgetEdit && <FormDrawer title={`Budget — ${budgetEdit.account}`} fields={[{ key: "planned", label: "Planned amount", type: "money", min: 0, required: true }]} initial={budgetEdit} onClose={() => setBudgetEdit(null)} onSubmit={(v) => { updateBudget(budgetEdit.id, { planned: Number(v.planned) }); setBudgetEdit(null); toast("Budget updated"); }} />}
      <ConfirmDialog open={!!confirm} {...(confirm || {})} onConfirm={(r) => { confirm.onConfirm(r); setConfirm(null); }} onCancel={() => setConfirm(null)} />
    </ModuleLayout>
  );
}
