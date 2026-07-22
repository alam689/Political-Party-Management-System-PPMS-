import { useState, useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import {
  X, ArrowLeft, ShieldCheck, Lock, Smartphone, CreditCard, Landmark,
  CheckCircle2, Loader2, Printer, Hash,
} from "lucide-react";
import { PAYMENT_METHODS, METHOD_BY_ID, formatTk, FEE_YEAR } from "../data/fees.js";

/* ---------------------------------------------------------------------------
   Reusable payment gateway — a self-contained checkout modal.

   Props:
     open           show / hide
     amount         amount in Taka (number)
     purpose        e.g. "Membership Fee · Annual 2026"
     payer          { name, id } — who is paying (optional)
     editableAmount let the payer type the amount (ad-hoc collection)
     onClose()      dismiss
     onSuccess(txn) fired once payment "completes"

   This is a SANDBOX simulation: nothing is charged and no data leaves the
   browser. It mimics the real Bangladesh gateway flow (bKash / Nagad /
   Rocket / card / bank) so the workflow can be demonstrated end to end.
--------------------------------------------------------------------------- */

const onlyDigits = (s) => s.replace(/\D/g, "");

function newTxnId() {
  const stamp = String(Date.now()).slice(-7);
  return `TXN-${FEE_YEAR}-${stamp}`;
}

export default function PaymentGateway({
  open, amount = 0, purpose = "Payment", payer, editableAmount = false,
  onClose, onSuccess,
}) {
  const [step, setStep] = useState("method"); // method | details | processing | done
  const [method, setMethod] = useState(null);
  const [amt, setAmt] = useState(amount);
  const [form, setForm] = useState({});
  const [txn, setTxn] = useState(null);
  const timer = useRef(null);

  // Reset everything each time the modal OPENS. Deliberately keyed only on
  // `open` (not `amount`): once the gateway is open, a caller changing the
  // amount prop — e.g. resetting a form in onSuccess — must not wipe the
  // in-progress flow or the receipt. The amount at open time is captured here.
  useEffect(() => {
    if (open) {
      setStep("method");
      setMethod(null);
      setAmt(amount);
      setForm({});
      setTxn(null);
    }
    return () => clearTimeout(timer.current);
  }, [open]); // eslint-disable-line react-hooks/exhaustive-deps

  // Simulate the gateway round-trip, then land on the receipt.
  useEffect(() => {
    if (step !== "processing") return;
    const id = newTxnId();
    timer.current = setTimeout(() => {
      setTxn(id);
      setStep("done");
      onSuccess?.({
        txn: id,
        method,
        amount: amt,
        purpose,
        payer,
      });
    }, 1900);
    return () => clearTimeout(timer.current);
  }, [step]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!open) return null;

  const m = method ? METHOD_BY_ID[method] : null;
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const canPay = (() => {
    if (!(amt > 0)) return false;
    if (!m) return false;
    if (m.kind === "mfs") return onlyDigits(form.acct || "").length >= 11 && (form.pin || "").length >= 4;
    if (m.kind === "card") return onlyDigits(form.card || "").length >= 12 && (form.exp || "").length >= 4 && (form.cvc || "").length >= 3;
    if (m.kind === "bank") return (form.ref || "").trim().length >= 4;
    return false;
  })();

  const pick = (id) => { setMethod(id); setStep("details"); };
  const pay = () => { if (canPay) setStep("processing"); };

  return createPortal(
    <div className="modal-overlay" onMouseDown={onClose}>
      <div className="pay" onMouseDown={(e) => e.stopPropagation()}>
        {/* header */}
        <div className="pay-head">
          <div className="pay-head-main">
            {step === "details" && (
              <button className="pay-back" onClick={() => setStep("method")} aria-label="Back">
                <ArrowLeft size={18} />
              </button>
            )}
            <div className="pay-head-text">
              <b>{step === "done" ? "Payment receipt" : "Secure payment"}</b>
              <span>{purpose}</span>
            </div>
          </div>
          <button className="pay-x" onClick={onClose} aria-label="Close"><X size={18} /></button>
        </div>

        {/* amount banner */}
        {step !== "done" && (
          <div className="pay-amount">
            <span className="pay-amount-label">Amount</span>
            {editableAmount && step === "method" ? (
              <div className="pay-amount-edit">
                <span>৳</span>
                <input
                  type="number" min="0" inputMode="numeric" value={amt || ""}
                  onChange={(e) => setAmt(Number(e.target.value))} placeholder="0"
                  aria-label="Amount"
                />
              </div>
            ) : (
              <span className="pay-amount-value">{formatTk(amt || 0)}</span>
            )}
          </div>
        )}

        {/* body */}
        <div className="pay-body">
          {step === "method" && (
            <>
              <div className="pay-section-label">Choose a payment method</div>
              <div className="pay-methods">
                {PAYMENT_METHODS.map((pm) => {
                  const Icon = pm.kind === "card" ? CreditCard : pm.kind === "bank" ? Landmark : Smartphone;
                  return (
                    <button
                      key={pm.id}
                      className="pay-method"
                      style={{ "--pm": pm.color }}
                      onClick={() => pick(pm.id)}
                      disabled={editableAmount && !(amt > 0)}
                    >
                      <span className="pay-method-ic"><Icon size={20} /></span>
                      <b>{pm.label}</b>
                      <small>{pm.hint}</small>
                    </button>
                  );
                })}
              </div>
            </>
          )}

          {step === "details" && m && (
            <div className="pay-form" style={{ "--pm": m.color }}>
              <div className="pay-chosen">
                <span className="pay-chosen-ic">
                  {m.kind === "card" ? <CreditCard size={17} /> : m.kind === "bank" ? <Landmark size={17} /> : <Smartphone size={17} />}
                </span>
                Paying with <b>{m.label}</b>
              </div>

              {m.kind === "mfs" && (
                <>
                  <div className="field" style={{ marginBottom: 14 }}>
                    <label>{m.label} account number</label>
                    <div className="input">
                      <Smartphone size={17} />
                      <input
                        type="tel" inputMode="numeric" placeholder="01XXXXXXXXX" maxLength={11}
                        value={form.acct || ""} onChange={set("acct")} autoFocus
                      />
                    </div>
                  </div>
                  <div className="field" style={{ marginBottom: 6 }}>
                    <label>PIN</label>
                    <div className="input">
                      <Lock size={17} />
                      <input
                        type="password" inputMode="numeric" placeholder="••••" maxLength={6}
                        value={form.pin || ""} onChange={set("pin")}
                      />
                    </div>
                  </div>
                </>
              )}

              {m.kind === "card" && (
                <>
                  <div className="field" style={{ marginBottom: 14 }}>
                    <label>Card number</label>
                    <div className="input">
                      <CreditCard size={17} />
                      <input
                        type="text" inputMode="numeric" placeholder="4111 1111 1111 1111" maxLength={19}
                        value={form.card || ""} onChange={set("card")} autoFocus
                      />
                    </div>
                  </div>
                  <div className="auth-grid" style={{ marginBottom: 14 }}>
                    <div className="field" style={{ margin: 0 }}>
                      <label>Expiry</label>
                      <div className="input">
                        <input type="text" placeholder="MM/YY" maxLength={5}
                          value={form.exp || ""} onChange={set("exp")} />
                      </div>
                    </div>
                    <div className="field" style={{ margin: 0 }}>
                      <label>CVC</label>
                      <div className="input">
                        <Lock size={17} />
                        <input type="password" inputMode="numeric" placeholder="•••" maxLength={4}
                          value={form.cvc || ""} onChange={set("cvc")} />
                      </div>
                    </div>
                  </div>
                  <div className="field" style={{ marginBottom: 6 }}>
                    <label>Name on card</label>
                    <div className="input">
                      <input type="text" placeholder="As printed on card"
                        value={form.name || ""} onChange={set("name")} />
                    </div>
                  </div>
                </>
              )}

              {m.kind === "bank" && (
                <>
                  <div className="field" style={{ marginBottom: 14 }}>
                    <label>Bank</label>
                    <div className="input">
                      <Landmark size={17} />
                      <select value={form.bank || ""} onChange={set("bank")}>
                        <option value="">Select bank…</option>
                        <option>Sonali Bank</option>
                        <option>Islami Bank Bangladesh</option>
                        <option>BRAC Bank</option>
                        <option>Dutch-Bangla Bank</option>
                        <option>City Bank</option>
                      </select>
                    </div>
                  </div>
                  <div className="field" style={{ marginBottom: 6 }}>
                    <label>Transfer reference</label>
                    <div className="input">
                      <Hash size={17} />
                      <input type="text" placeholder="Deposit slip / transfer ref."
                        value={form.ref || ""} onChange={set("ref")} autoFocus />
                    </div>
                  </div>
                </>
              )}
            </div>
          )}

          {step === "processing" && (
            <div className="pay-status">
              <span className="pay-spin" style={{ "--pm": m?.color }}><Loader2 size={40} /></span>
              <h3>Contacting {m?.label}…</h3>
              <p>Confirming your payment of <b>{formatTk(amt)}</b>. Please don't close this window.</p>
            </div>
          )}

          {step === "done" && (
            <div className="pay-status">
              <span className="pay-ok"><CheckCircle2 size={44} /></span>
              <h3>Payment successful</h3>
              <p>{payer?.name ? `${payer.name}'s ` : ""}{purpose.toLowerCase()} has been recorded.</p>
              <div className="pay-receipt">
                <div><span>Transaction ID</span><b>{txn}</b></div>
                <div><span>Method</span><b>{m?.label}</b></div>
                <div><span>Amount</span><b>{formatTk(amt)}</b></div>
                {payer?.id && <div><span>Member</span><b>{payer.id}</b></div>}
                <div><span>Status</span><b className="pay-paid">Paid</b></div>
              </div>
            </div>
          )}
        </div>

        {/* footer */}
        <div className="pay-foot">
          {step === "details" && (
            <button className="btn btn-primary btn-block" onClick={pay} disabled={!canPay}>
              <Lock size={16} /> Pay {formatTk(amt)}
            </button>
          )}
          {step === "done" && (
            <div className="pay-foot-row">
              <button className="btn btn-ghost" onClick={() => window.print()}>
                <Printer size={15} /> Receipt
              </button>
              <button className="btn btn-primary" onClick={onClose}>Done</button>
            </div>
          )}
          {(step === "method" || step === "processing") && (
            <div className="pay-trust">
              <ShieldCheck size={14} /> Sandbox gateway · demo only — no real charge
            </div>
          )}
        </div>
      </div>
    </div>,
    document.body
  );
}
