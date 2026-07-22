/* Donations model — quick-give tiers, donor records and a receipts ledger.
   Amounts are in Bangladeshi Taka. Online donations flow through the shared
   PaymentGateway, mirroring the Membership-Fees screen. */

export const DONATION_TIERS = [500, 1000, 2000, 5000, 10000];

export const DONOR_TYPES = ["Individual", "Corporate", "Anonymous"];

/* Seeded donor records (top givers this year). */
export const DONORS = [
  { id: "DN-000112", name: "Golam Sarkar",        type: "Individual", total: 120000, last: "bkash",  when: "Today · 11:20" },
  { id: "DN-000098", name: "Meghna Textiles Ltd.", type: "Corporate",  total: 2500000, last: "bank",   when: "Today · 09:14" },
  { id: "DN-000087", name: "Anwar Hossain",        type: "Individual", total: 45000,  last: "card",   when: "Yesterday · 17:52" },
  { id: "DN-000076", name: "Sundarban Group",      type: "Corporate",  total: 5000000, last: "bank",   when: "Yesterday · 12:03" },
  { id: "DN-000061", name: "Rahima Begum",         type: "Individual", total: 12000,  last: "nagad",  when: "2 days ago" },
  { id: "DN-000054", name: "Anonymous",            type: "Anonymous",  total: 8000,   last: "rocket", when: "2 days ago" },
];

export const RECENT_DONATIONS = [
  { txn: "DNTXN-2026-004821", name: "Golam Sarkar",         type: "Individual", method: "bkash", amount: 5000,   when: "Today · 11:20" },
  { txn: "DNTXN-2026-004820", name: "Meghna Textiles Ltd.", type: "Corporate",  method: "bank",  amount: 500000, when: "Today · 09:14" },
  { txn: "DNTXN-2026-004819", name: "Anwar Hossain",        type: "Individual", method: "card",  amount: 10000,  when: "Yesterday · 17:52" },
  { txn: "DNTXN-2026-004818", name: "Anonymous",            type: "Anonymous",  method: "nagad", amount: 2000,   when: "Yesterday · 15:31" },
];

const money = (n) => "৳ " + Number(n || 0).toLocaleString("en-IN");

/* Headline totals for the donation ledger. Freshly recorded donations carry
   `when: "Just now"`, so count those as part of today's tally too. */
export function donationStats(ledger = RECENT_DONATIONS) {
  const today = ledger.filter((d) => {
    const w = d.when || "";
    return w.startsWith("Today") || w === "Just now";
  });
  const todaySum = today.reduce((s, d) => s + d.amount, 0);
  return {
    todayCount: today.length,
    todayLabel: money(todaySum),
  };
}

export { money as formatTk };
