/* Membership-fee model + payment-gateway config.
   Fee dues are derived from the shared member directory so the Fees screen
   and the Members directory stay in sync. Amounts are in Bangladeshi Taka. */
import { MEMBERS } from "./members.js";

/* Annual dues by member category (৳ / year). */
export const FEE_PLANS = [
  { category: "General",   annual: 120,  cycle: "Yearly", note: "Base membership" },
  { category: "Active",    annual: 240,  cycle: "Yearly", note: "Active worker" },
  { category: "Volunteer", annual: 120,  cycle: "Yearly", note: "Field volunteer" },
  { category: "Leader",    annual: 600,  cycle: "Yearly", note: "Committee leader" },
  { category: "Donor",     annual: 1200, cycle: "Yearly", note: "Patron member" },
];

export const FEE_BY_CATEGORY = Object.fromEntries(
  FEE_PLANS.map((p) => [p.category, p.annual])
);

export const FEE_YEAR = 2026;

/* Amount a member owes for the current cycle, by category. */
export function feeFor(member) {
  return FEE_BY_CATEGORY[member.category] ?? 120;
}

/* Build the dues roll from the directory: every member has a current-year
   line item, marked paid/unpaid from their `feePaid` flag. */
export const DUES = MEMBERS.map((m) => ({
  memberId: m.id,
  name: m.name,
  initials: m.initials,
  category: m.category,
  wing: m.wing,
  district: m.district,
  amount: feeFor(m),
  period: `Annual ${FEE_YEAR}`,
  paid: m.feePaid,
}));

const money = (n) => "৳ " + n.toLocaleString("en-IN");

/* Headline collection stats derived from the dues roll. */
export function feeStats(dues = DUES) {
  const total = dues.length;
  const paid = dues.filter((d) => d.paid);
  const due = dues.filter((d) => !d.paid);
  const collected = paid.reduce((s, d) => s + d.amount, 0);
  const outstanding = due.reduce((s, d) => s + d.amount, 0);
  const rate = total ? Math.round((paid.length / total) * 100) : 0;
  return {
    collected, outstanding, rate,
    paidCount: paid.length, dueCount: due.length, total,
    collectedLabel: money(collected),
    outstandingLabel: money(outstanding),
  };
}

/* Payment channels — Bangladesh mobile financial services + cards + bank. */
export const PAYMENT_METHODS = [
  { id: "bkash",  label: "bKash",  kind: "mfs",  color: "#e2136e", hint: "Send Money / Payment", account: "01" },
  { id: "nagad",  label: "Nagad",  kind: "mfs",  color: "#ec1c24", hint: "Mobile account",       account: "01" },
  { id: "rocket", label: "Rocket", kind: "mfs",  color: "#8c3494", hint: "DBBL mobile banking",  account: "01" },
  { id: "card",   label: "Card",   kind: "card", color: "#2f6699", hint: "Visa / Mastercard" },
  { id: "bank",   label: "Bank",   kind: "bank", color: "#2f8f6b", hint: "Bank transfer" },
];

export const METHOD_BY_ID = Object.fromEntries(PAYMENT_METHODS.map((m) => [m.id, m]));

export { money as formatTk };

/* A few seeded recent receipts so the ledger isn't empty on first load. */
export const RECENT_TXNS = [
  { txn: "TXN-2026-0000482", name: "Kamal Hossain",   method: "bkash",  amount: 240,  when: "Today · 10:24" },
  { txn: "TXN-2026-0000481", name: "Shahida Akter",   method: "nagad",  amount: 120,  when: "Today · 09:58" },
  { txn: "TXN-2026-0000480", name: "Tariqul Islam",   method: "card",   amount: 600,  when: "Yesterday · 18:11" },
  { txn: "TXN-2026-0000479", name: "Rokeya Begum",    method: "rocket", amount: 120,  when: "Yesterday · 16:40" },
  { txn: "TXN-2026-0000478", name: "Golam Sarkar",    method: "bkash",  amount: 1200, when: "Yesterday · 14:03" },
];
