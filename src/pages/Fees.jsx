import { useState, useMemo } from "react";
import {
  Wallet, Plus, Download, Search, X, Receipt, Layers, HandCoins, CreditCard,
} from "lucide-react";
import { Breadcrumb, PageHeader, KpiStrip, Panel } from "../components/ui.jsx";
import PaymentGateway from "../components/PaymentGateway.jsx";
import { useToast } from "../context/ToastContext.jsx";
import {
  DUES, FEE_PLANS, RECENT_TXNS, METHOD_BY_ID, feeStats, formatTk,
} from "../data/fees.js";

const ACCENT = "#2f8f6b";

export default function Fees() {
  const toast = useToast();
  const [dues, setDues] = useState(DUES);
  const [txns, setTxns] = useState(RECENT_TXNS);
  const [q, setQ] = useState("");
  const [tab, setTab] = useState("due");            // due | paid | all
  const [gw, setGw] = useState(null);               // { row?, editable? } | null

  const stats = useMemo(() => feeStats(dues), [dues]);

  const rows = useMemo(() => {
    const s = q.trim().toLowerCase();
    return dues.filter((d) => {
      if (tab === "due" && d.paid) return false;
      if (tab === "paid" && !d.paid) return false;
      if (s && !(`${d.name} ${d.memberId}`.toLowerCase().includes(s))) return false;
      return true;
    });
  }, [dues, q, tab]);

  const KPIS = [
    { label: "Collected (YTD)", value: stats.collectedLabel, sub: `${stats.paidCount.toLocaleString()} members paid`, tone: "green" },
    { label: "Outstanding", value: stats.outstandingLabel, sub: `${stats.dueCount.toLocaleString()} members due`, tone: "rose" },
    { label: "Collection Rate", value: `${stats.rate}%`, sub: "of current roll", delta: "+1.4%", dir: "up" },
    { label: "Fee Plans", value: String(FEE_PLANS.length), sub: "by category" },
  ];

  const onSuccess = (txn) => {
    // mark the member paid (if a specific due row was being collected)
    if (gw?.row) {
      setDues((list) =>
        list.map((d) => (d.memberId === gw.row.memberId ? { ...d, paid: true } : d))
      );
    }
    setTxns((list) => [
      {
        txn: txn.txn,
        name: gw?.row?.name || "Counter collection",
        method: txn.method,
        amount: txn.amount,
        when: "Just now",
      },
      ...list,
    ]);
    toast(`${formatTk(txn.amount)} received · ${txn.txn}`, { tone: "success", title: "Payment recorded" });
  };

  return (
    <div className="fade-in">
      <Breadcrumb items={[{ label: "Home", to: "/" }, { label: "Organization" }, { label: "Membership Fees" }]} />

      <PageHeader
        icon={Wallet}
        accent={ACCENT}
        title="Membership Fees"
        subtitle="Collect annual & monthly dues online, track outstanding members and reconcile every payment with a receipt."
        actions={
          <>
            <button className="btn btn-ghost" onClick={() => toast("Preparing the dues export (PDF · Excel · CSV)…")}>
              <Download size={15} /> Export
            </button>
            <button className="btn btn-primary" onClick={() => setGw({ editable: true })}>
              <Plus size={15} /> Collect Fee
            </button>
          </>
        }
      />

      <KpiStrip items={KPIS} accent={ACCENT} variant="module" />

      {/* Fee structure */}
      <Panel title="Fee Structure" icon={Layers} style={{ marginBottom: 20 }}
        action={<span className="pill tone-teal">Annual · by category</span>}>
        <div className="table-wrap">
          <table className="data">
            <thead>
              <tr>
                <th>Category</th>
                <th>Cycle</th>
                <th>Notes</th>
                <th style={{ textAlign: "right" }}>Amount / year</th>
              </tr>
            </thead>
            <tbody>
              {FEE_PLANS.map((p) => (
                <tr key={p.category}>
                  <td><b style={{ fontWeight: 600 }}>{p.category}</b></td>
                  <td><span className="ref-chip">{p.cycle}</span></td>
                  <td style={{ color: "var(--text-muted)" }}>{p.note}</td>
                  <td style={{ textAlign: "right", fontWeight: 700 }}>{formatTk(p.annual)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Panel>

      <div className="two-col" style={{ marginTop: 0 }}>
        {/* Dues roll */}
        <section className="panel">
          <div className="panel-head">
            <h3><HandCoins size={17} /> Dues Roll</h3>
            <div className="seg">
              {["due", "paid", "all"].map((t) => (
                <button key={t} className={tab === t ? "active" : ""} onClick={() => setTab(t)}>
                  {t === "due" ? "Due" : t === "paid" ? "Paid" : "All"}
                </button>
              ))}
            </div>
          </div>

          <div className="toolbar">
            <div className="toolbar-search">
              <Search size={16} />
              <input value={q} onChange={(e) => setQ(e.target.value)}
                placeholder="Search member name or ID…" aria-label="Search dues" />
              {q && <button className="toolbar-clear" onClick={() => setQ("")} aria-label="Clear"><X size={15} /></button>}
            </div>
            <span className="pill tone-blue">{rows.length} shown</span>
          </div>

          <div className="table-wrap">
            <table className="data">
              <thead>
                <tr>
                  <th>Member</th>
                  <th>Category</th>
                  <th>Period</th>
                  <th style={{ textAlign: "right" }}>Amount</th>
                  <th style={{ textAlign: "right" }}>Action</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((d) => (
                  <tr key={d.memberId}>
                    <td>
                      <div className="cell-main">
                        <div className="avatar" style={{ background: `linear-gradient(150deg, ${ACCENT}, color-mix(in srgb, ${ACCENT} 60%, #000))` }}>{d.initials}</div>
                        <div><b>{d.name}</b><small>{d.memberId}</small></div>
                      </div>
                    </td>
                    <td>{d.category}</td>
                    <td style={{ color: "var(--text-muted)" }}>{d.period}</td>
                    <td style={{ textAlign: "right", fontWeight: 700 }}>{formatTk(d.amount)}</td>
                    <td style={{ textAlign: "right" }}>
                      {d.paid ? (
                        <span className="pill tone-green">Paid</span>
                      ) : (
                        <button className="btn btn-primary" style={{ padding: "6px 12px" }} onClick={() => setGw({ row: d })}>
                          <CreditCard size={14} /> Collect
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
                {rows.length === 0 && (
                  <tr><td colSpan={5}><div className="stub" style={{ padding: "34px 12px" }}><h3>Nothing here</h3><p>No members match — try another search or switch the filter.</p></div></td></tr>
                )}
              </tbody>
            </table>
          </div>
        </section>

        {/* Recent receipts */}
        <Panel title="Recent Receipts" icon={Receipt} action={<span className="pill tone-teal">Live</span>}>
          <ul style={{ display: "grid", gap: 4 }}>
            {txns.slice(0, 8).map((t, i) => {
              const pm = METHOD_BY_ID[t.method];
              return (
                <li key={t.txn + i} className="txn-row">
                  <span className="txn-ic" style={{ "--pm": pm?.color || ACCENT }}>
                    {pm?.label?.[0] || "৳"}
                  </span>
                  <div className="txn-body">
                    <b>{t.name}</b>
                    <span>{pm?.label} · {t.txn}</span>
                  </div>
                  <div className="txn-right">
                    <b>{formatTk(t.amount)}</b>
                    <span>{t.when}</span>
                  </div>
                </li>
              );
            })}
          </ul>
        </Panel>
      </div>

      <PaymentGateway
        open={!!gw}
        amount={gw?.row?.amount || 0}
        editableAmount={!!gw?.editable}
        purpose={gw?.row ? `Membership Fee · ${gw.row.period}` : "Membership Fee · Counter"}
        payer={gw?.row ? { name: gw.row.name, id: gw.row.memberId } : undefined}
        onClose={() => setGw(null)}
        onSuccess={onSuccess}
      />
    </div>
  );
}
