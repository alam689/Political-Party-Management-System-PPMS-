import { useState, useMemo } from "react";
import {
  HandCoins, Plus, Download, HeartHandshake, Receipt, ShieldCheck, User, Building2,
} from "lucide-react";
import { Breadcrumb, PageHeader, KpiStrip, Panel } from "../components/ui.jsx";
import PaymentGateway from "../components/PaymentGateway.jsx";
import { useToast } from "../context/ToastContext.jsx";
import { MODULE_BY_KEY } from "../data/modules.js";
import { METHOD_BY_ID } from "../data/fees.js";
import {
  DONATION_TIERS, DONOR_TYPES, DONORS, RECENT_DONATIONS, donationStats, formatTk,
} from "../data/donations.js";

const ACCENT = "#3fae8e";
const KPIS = MODULE_BY_KEY.donations?.kpis || [];

export default function Donations() {
  const toast = useToast();
  const [ledger, setLedger] = useState(RECENT_DONATIONS);
  const [name, setName] = useState("");
  const [type, setType] = useState("Individual");
  const [amount, setAmount] = useState(1000);
  const [gwOpen, setGwOpen] = useState(false);
  const [justDonated, setJustDonated] = useState(false);

  const stats = useMemo(() => donationStats(ledger), [ledger]);

  const onSuccess = (t) => {
    setLedger((list) => [
      {
        txn: t.txn.replace("TXN", "DNTXN"),
        name: name.trim() || "Anonymous",
        type,
        method: t.method,
        amount: t.amount,
        when: "Just now",
      },
      ...list,
    ]);
    toast(`${formatTk(t.amount)} donation received · thank you ${name.trim() || "donor"}!`, {
      tone: "success", title: "Donation recorded",
    });
    // Defer clearing the form until the dialog closes so the receipt keeps
    // showing the real donor, type and amount while it's on screen.
    setJustDonated(true);
  };

  const closeGateway = () => {
    setGwOpen(false);
    if (justDonated) {
      setName(""); setAmount(1000); setType("Individual"); setJustDonated(false);
    }
  };

  return (
    <div className="fade-in">
      <Breadcrumb items={[{ label: "Home", to: "/" }, { label: "Operations" }, { label: "Donations" }]} />

      <PageHeader
        icon={HandCoins}
        accent={ACCENT}
        title="Donations"
        subtitle="Collect individual, corporate and online donations with instant receipts, gateway payments and compliance checks."
        actions={
          <>
            <button className="btn btn-ghost" onClick={() => toast("Preparing the donor & receipts export…")}>
              <Download size={15} /> Export
            </button>
            <button className="btn btn-primary" onClick={() => setGwOpen(true)} disabled={!(amount > 0)}>
              <Plus size={15} /> Donate Online
            </button>
          </>
        }
      />

      <KpiStrip items={KPIS} accent={ACCENT} variant="module" />

      <div className="two-col" style={{ marginTop: 0 }}>
        {/* Give panel */}
        <Panel title="Make a Donation" icon={HeartHandshake}
          action={<span className="pill tone-green">Received today · {stats.todayLabel}</span>}>
          <div className="give">
            <div className="field" style={{ marginBottom: 14 }}>
              <label>Donor name</label>
              <div className="input">
                {type === "Corporate" ? <Building2 size={17} /> : <User size={17} />}
                <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Name or organisation (optional)" />
              </div>
            </div>

            <div className="field" style={{ marginBottom: 14 }}>
              <label>Donor type</label>
              <div className="seg" style={{ display: "flex" }}>
                {DONOR_TYPES.map((t) => (
                  <button key={t} className={type === t ? "active" : ""} onClick={() => setType(t)} style={{ flex: 1 }}>
                    {t}
                  </button>
                ))}
              </div>
            </div>

            <div className="field" style={{ marginBottom: 14 }}>
              <label>Amount</label>
              <div className="give-tiers">
                {DONATION_TIERS.map((v) => (
                  <button
                    key={v}
                    className={`give-tier ${amount === v ? "active" : ""}`}
                    style={{ "--tc": ACCENT }}
                    onClick={() => setAmount(v)}
                  >
                    {formatTk(v)}
                  </button>
                ))}
              </div>
              <div className="input" style={{ marginTop: 10 }}>
                <span style={{ color: "var(--text-muted)", fontWeight: 700 }}>৳</span>
                <input
                  type="number" min="0" inputMode="numeric" value={amount || ""}
                  onChange={(e) => setAmount(Number(e.target.value))} placeholder="Custom amount"
                />
              </div>
            </div>

            <button className="btn btn-primary btn-block" onClick={() => setGwOpen(true)} disabled={!(amount > 0)}>
              <HandCoins size={16} /> Donate {formatTk(amount || 0)}
            </button>
          </div>
        </Panel>

        {/* Recent donations ledger */}
        <Panel title="Recent Donations" icon={Receipt} action={<span className="pill tone-teal">Live</span>}>
          <ul style={{ display: "grid", gap: 4 }}>
            {ledger.slice(0, 8).map((d, i) => {
              const pm = METHOD_BY_ID[d.method];
              return (
                <li key={d.txn + i} className="txn-row">
                  <span className="txn-ic" style={{ "--pm": pm?.color || ACCENT }}>{pm?.label?.[0] || "৳"}</span>
                  <div className="txn-body">
                    <b>{d.name}</b>
                    <span>{d.type} · {pm?.label} · {d.txn}</span>
                  </div>
                  <div className="txn-right">
                    <b>{formatTk(d.amount)}</b>
                    <span>{d.when}</span>
                  </div>
                </li>
              );
            })}
          </ul>
        </Panel>
      </div>

      {/* Top donors */}
      <Panel title="Top Donors (YTD)" icon={HandCoins} style={{ marginTop: 20 }}
        action={<span className="pill tone-amber"><ShieldCheck size={12} /> Compliance-screened</span>}>
        <div className="table-wrap">
          <table className="data">
            <thead>
              <tr>
                <th>Donor</th>
                <th>Type</th>
                <th>Last method</th>
                <th style={{ textAlign: "right" }}>Total given</th>
                <th style={{ textAlign: "right" }}>Action</th>
              </tr>
            </thead>
            <tbody>
              {DONORS.map((d) => {
                const pm = METHOD_BY_ID[d.last];
                return (
                  <tr key={d.id}>
                    <td>
                      <div className="cell-main">
                        <div className="avatar" style={{ background: `linear-gradient(150deg, ${ACCENT}, color-mix(in srgb, ${ACCENT} 60%, #000))` }}>
                          {d.name === "Anonymous" ? "?" : d.name.split(" ").map((w) => w[0]).slice(0, 2).join("")}
                        </div>
                        <div><b>{d.name}</b><small>{d.id}</small></div>
                      </div>
                    </td>
                    <td>{d.type}</td>
                    <td><span className="ref-chip" style={{ color: pm?.color }}>{pm?.label}</span></td>
                    <td style={{ textAlign: "right", fontWeight: 700 }}>{formatTk(d.total)}</td>
                    <td style={{ textAlign: "right" }}>
                      <button
                        className="btn btn-ghost" style={{ padding: "5px 11px", fontSize: 12.5 }}
                        onClick={() => { setName(d.name === "Anonymous" ? "" : d.name); setType(d.type); setAmount(1000); setGwOpen(true); }}
                      >
                        <HandCoins size={13} /> Receive
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Panel>

      <PaymentGateway
        open={gwOpen}
        amount={amount}
        purpose={`Donation · ${type}`}
        payer={name.trim() ? { name: name.trim() } : undefined}
        onClose={closeGateway}
        onSuccess={onSuccess}
      />
    </div>
  );
}
