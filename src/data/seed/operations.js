/* Seeds for the Operations group: finance, donations, assets, documents,
   tasks, training. */
import { rng, pick, between, chance } from "../../lib/format.js";
import { person, place, phone, dateBack, dateAhead, dayOf, STAFF } from "./common.js";
import { seedMembers } from "./members.js";

/* ---------------- Finance ---------------- */
export const ACCOUNT_TYPES = ["Income", "Expense", "Asset", "Liability"];
export const TXN_STATUS = ["Pending approval", "Approved", "Paid", "Rejected"];
export const TXN_TONE = { "Pending approval": "amber", Approved: "blue", Paid: "green", Rejected: "rose" };
export const APPROVAL_LIMIT = 50000;
const ACCOUNTS = [
  ["4010", "Membership fees", "Income"], ["4020", "Donations — individual", "Income"], ["4030", "Donations — corporate", "Income"], ["4040", "Event income", "Income"], ["4050", "Marketplace fund share", "Income"], ["4060", "Publications & merchandise", "Income"],
  ["5010", "Office rent & utilities", "Expense"], ["5020", "Staff salaries", "Expense"], ["5030", "Campaign materials", "Expense"], ["5040", "Rallies & events", "Expense"], ["5050", "Transport & logistics", "Expense"], ["5060", "Communication (SMS/WhatsApp)", "Expense"], ["5070", "Relief & welfare", "Expense"], ["5080", "Training & education", "Expense"], ["5090", "Legal & professional", "Expense"],
  ["1010", "Cash & bank", "Asset"], ["1020", "Mobile wallets", "Asset"], ["2010", "Payables", "Liability"],
];
export function seedAccounts() {
  return ACCOUNTS.map(([code, name, type], i) => ({ id: `ACC-${String(i + 1).padStart(4, "0")}`, code, name, type }));
}
export function seedTransactions() {
  const r = rng(151);
  const expenses = ACCOUNTS.filter((a) => a[2] === "Expense").map((a) => a[1]);
  const incomes = ACCOUNTS.filter((a) => a[2] === "Income").map((a) => a[1]);
  return Array.from({ length: 70 }, (_, i) => {
    const isIncome = chance(r, 0.4);
    const account = isIncome ? pick(r, incomes) : pick(r, expenses);
    const amount = isIncome ? between(r, 5, 900) * 1000 : between(r, 2, 400) * 1000;
    const status = isIncome ? "Paid" : amount > APPROVAL_LIMIT && chance(r, 0.3) ? pick(r, ["Pending approval", "Approved"]) : chance(r, 0.05) ? "Rejected" : "Paid";
    const date = dayOf(dateBack(r, 240));
    return { id: `TXN-${String(i + 1).padStart(4, "0")}`, date, account, type: isIncome ? "Income" : "Expense", amount, description: isIncome ? pick(r, ["Fee collection batch", "Donor transfer", "Convention ticket sales", "Merchandise sales"]) : pick(r, ["Poster printing — Dhaka", "Venue hire — district convention", "Bus hire for rally", "SMS gateway invoice", "Relief packages — Sylhet", "Office rent — Naya Paltan", "Trainer honorarium", "Legal retainer"]), committee: pick(r, ["National", "Dhaka District", "Sylhet District", "Chattogram District", "Jubo Dal", "Election Cell"]), status, requestedBy: pick(r, STAFF), approvedBy: status === "Paid" || status === "Approved" ? "Finance Secretary" : "", ref: `INV-${between(r, 1000, 9999)}`, method: pick(r, ["Bank", "bKash", "Cash", "Cheque"]), log: [] };
  });
}
export function seedBudgets() {
  const r = rng(157);
  return ACCOUNTS.filter((a) => a[2] === "Expense" || a[2] === "Income").map(([, name, type], i) => ({ id: `BGT-${String(i + 1).padStart(4, "0")}`, account: name, type, year: "2026", planned: between(r, 20, 400) * 100000 }));
}

/* ---------------- Donations ---------------- */
export const DONOR_TYPES = ["Individual", "Corporate", "Overseas member"];
export const DON_STATUS_TONE = { Received: "blue", Flagged: "amber", Cleared: "green", Refunded: "rose" };
export const LIMITS = { Individual: 5000000, Corporate: 50000000, "Overseas member": 2000000 };
export const PURPOSES = ["General fund", "Election fund", "Relief fund", "Building fund", "Sobar Age Bangladesh campaign"];
export function seedDonors() {
  const r = rng(163);
  return Array.from({ length: 40 }, (_, i) => {
    const type = pick(r, ["Individual", "Individual", "Individual", "Corporate", "Overseas member"]);
    const pl = place(r);
    return { id: `DNR-${String(i + 1).padStart(4, "0")}`, name: type === "Corporate" ? pick(r, ["Padma Textiles Ltd.", "Meghna Agro", "Bengal Ceramics", "Karnaphuli Traders", "Surma Construction", "Delta Pharma", "Rupsha Foods", "Jamuna Logistics"]) + ` ${i}` : person(r).name, type, phone: phone(r), district: type === "Overseas member" ? pick(r, ["London, UK", "New York, USA", "Dubai, UAE", "Kuala Lumpur, MY"]) : pl.district, kyc: chance(r, 0.85), log: [] };
  });
}
export function seedDonations() {
  const r = rng(167);
  const donors = seedDonors();
  return Array.from({ length: 90 }, (_, i) => {
    const d = pick(r, donors);
    const amount = d.type === "Corporate" ? between(r, 1, 60) * 100000 : between(r, 5, 500) * 1000;
    const method = pick(r, ["bKash", "Nagad", "Bank transfer", "Card", "Cash", "Cheque"]);
    const flags = [];
    if (method === "Cash" && amount > 100000) flags.push("Cash above ৳1L");
    if (!d.kyc && amount > 25000) flags.push("Donor KYC incomplete");
    if (d.type === "Overseas member" && amount > 500000) flags.push("Overseas source review");
    const status = flags.length ? (chance(r, 0.4) ? "Cleared" : "Flagged") : "Received";
    return { id: `DON-${String(i + 1).padStart(4, "0")}`, date: dayOf(dateBack(r, 250)), donor: d.name, donorId: d.id, donorType: d.type, amount, method, purpose: pick(r, PURPOSES), status, flags, receiptNo: `RCT-2026-${String(i + 1).padStart(5, "0")}`, online: ["bKash", "Nagad", "Card"].includes(method), log: [] };
  });
}

/* ---------------- Assets ---------------- */
export const ASSET_CATEGORIES = ["Office", "Vehicle", "Equipment", "Furniture", "Campaign inventory"];
export const ASSET_STATUS = ["In use", "In store", "Under repair", "Disposed"];
export const ASSET_TONE = { "In use": "green", "In store": "teal", "Under repair": "amber", Disposed: "rose" };
export function seedAssets() {
  const r = rng(173);
  const names = { Office: ["District office lease", "Ward office room", "Central office floor"], Vehicle: ["Toyota Hiace", "Mahindra pickup", "Motorcycle (Bajaj)", "Microbus"], Equipment: ["Laptop (Dell)", "Projector", "Sound system", "Generator 5kVA", "Printer (HP)", "Camera (Canon)"], Furniture: ["Conference table", "Office chairs (10)", "Steel cabinet"], "Campaign inventory": ["Posters A2", "Banners", "Leaflets", "Festoons", "Caps"] };
  return Array.from({ length: 48 }, (_, i) => {
    const category = pick(r, ASSET_CATEGORIES);
    const pl = place(r);
    const status = category === "Campaign inventory" ? "In store" : pick(r, ["In use", "In use", "In use", "In store", "Under repair", "Disposed"]);
    return { id: `AST-${String(i + 1).padStart(4, "0")}`, name: pick(r, names[category]), category, location: `${pl.district} office`, district: pl.district, assignedTo: status === "In use" ? pick(r, STAFF) : "", status, purchaseDate: dayOf(dateBack(r, 1500)), cost: category === "Vehicle" ? between(r, 8, 45) * 100000 : category === "Office" ? between(r, 2, 8) * 100000 : between(r, 5, 900) * 1000, qty: category === "Campaign inventory" ? between(r, 500, 20000) : 1, condition: pick(r, ["Good", "Good", "Fair", "Poor"]), tickets: status === "Under repair" ? [{ id: `MT-${i}`, at: dayOf(dateBack(r, 20)), issue: pick(r, ["Engine service", "Screen broken", "Not powering on", "Tyre replacement"]), status: "Open", cost: between(r, 2, 40) * 1000 }] : [], log: [] };
  });
}

/* ---------------- Documents ---------------- */
export const DOC_TYPES = ["Constitution", "Meeting minutes", "Circular", "Policy", "Election guideline", "Form / template", "Media"];
export const DOC_ACCESS = ["Public", "Members", "Leaders", "Admin only"];
export const DOC_STATUS_TONE = { Draft: "teal", "In review": "amber", Signed: "blue", Published: "green" };
export function seedDocuments() {
  const r = rng(179);
  const titles = ["Party Constitution (2024 amendment)", "Code of Conduct for Members", "Standing Committee minutes — August", "Committee Formation Guidelines", "Polling Agent Handbook", "Membership Fee Policy", "Data Protection & Privacy Policy", "Election Manifesto Draft", "Circular: District Conventions 2026", "Relief Distribution SOP", "Volunteer Training Manual", "Brand & Logo Usage Guide", "Financial Approval Matrix", "Grievance Redress Procedure", "Digital Card FAQ (Bangla)", "Rally Security Protocol", "Donor Compliance Checklist", "Ward Committee Meeting Template"];
  return titles.map((title, i) => {
    const type = /Constitution/.test(title) ? "Constitution" : /minutes/.test(title) ? "Meeting minutes" : /Circular/.test(title) ? "Circular" : /Policy|Code|Matrix|Procedure|Checklist/.test(title) ? "Policy" : /Agent|Manifesto|Security/.test(title) ? "Election guideline" : /Template|FAQ|Manual|Guide/.test(title) ? "Form / template" : "Media";
    const status = pick(r, ["Published", "Published", "Published", "Signed", "In review", "Draft"]);
    const v = between(r, 1, 4);
    return { id: `DOC-${String(i + 1).padStart(4, "0")}`, title, type, version: `v${v}.0`, uploadedBy: pick(r, STAFF), date: dayOf(dateBack(r, 400)), size: `${between(r, 80, 4200)} KB`, access: pick(r, DOC_ACCESS), status, tags: [pick(r, ["governance", "election", "finance", "membership", "training"]), pick(r, ["2026", "national", "district"])], versions: Array.from({ length: v }, (_, k) => ({ v: `v${k + 1}.0`, date: dayOf(dateBack(r, 400 - k * 60)), by: pick(r, STAFF), note: k === 0 ? "Initial upload" : pick(r, ["Typo corrections", "Updated per committee decision", "Bangla translation added"]) })), log: [] };
  });
}
export function seedCirculars() {
  const r = rng(181);
  const subjects = ["District conventions schedule", "Fee renewal deadline extended", "Polling agent training rounds", "New committee formation format", "Relief coordination — Sylhet & Sunamganj", "Annual audit submission", "Ward-level membership targets", "Rally security instructions"];
  return subjects.map((subject, i) => { const total = between(r, 40, 600); const ack = Math.round(total * between(r, 30, 100) / 100); return { id: `CIR-${String(i + 1).padStart(4, "0")}`, number: `CIR/2026/${String(i + 12).padStart(3, "0")}`, subject, issuedTo: pick(r, ["All district committees", "All ward committees", "Wing secretariats", "Election cell members", "All members"]), date: dayOf(dateBack(r, 60)), total, acknowledged: ack, status: ack === total ? "Fully acknowledged" : "Open", body: `${subject}. All recipients are requested to act as instructed and acknowledge receipt through the app.`, log: [] }; });
}

/* ---------------- Tasks ---------------- */
export const TASK_STATUS = ["Backlog", "To do", "In progress", "Review", "Done"];
export const TASK_TONE = { Backlog: "teal", "To do": "blue", "In progress": "amber", Review: "violet", Done: "green" };
export const TASK_PRIORITY_TONE = { Low: "teal", Medium: "amber", High: "rose", Urgent: "red" };
export function seedTasks() {
  const r = rng(191);
  const titles = ["Fill vacant Organizing Secretary — Sylhet District", "Collect Q3 fee arrears list from wards", "Print 20,000 leaflets for Sobar Age Bangladesh", "Verify 40 pending applications (Khulna)", "Book venue for Dhaka convention", "Submit election expense return draft", "Update volunteer roster for relief", "Design Eid greeting creative", "Reconcile bKash fee collections", "Train 60 polling agents — Cumilla", "Circulate approved minutes (Standing Committee)", "Resolve duplicate member records batch #12", "Prepare donor thank-you letters", "Audit district office asset register", "Migrate ward committee lists from Excel", "Draft press statement on fuel prices", "Renew office lease — Rajshahi", "Set up survey for local issues — Barishal"];
  return titles.map((title, i) => ({ id: `TSK-${String(i + 1).padStart(4, "0")}`, title, desc: pick(r, ["Coordinate with the district desk and report back.", "Blocked until budget approval.", "See attached list in Documents.", ""]), assignee: pick(r, STAFF), module: pick(r, ["Members", "Committees", "Campaigns", "Finance", "Elections", "Events", "Documents", "Volunteers"]), priority: pick(r, ["Low", "Medium", "Medium", "High", "Urgent"]), due: dayOf(chance(r, 0.7) ? dateAhead(r, 21, 0) : dateBack(r, 10, 1)), status: pick(r, TASK_STATUS), checklist: Array.from({ length: between(r, 0, 3) }, (_, k) => ({ text: pick(r, ["Confirm with secretary", "Get quotation", "Upload evidence", "Notify district", "Update record"]), done: chance(r, 0.5) })), comments: [], createdAt: dateBack(r, 30), log: [] }));
}

/* ---------------- Training ---------------- */
export const COURSE_CATEGORIES = ["Political education", "Organising", "Digital & communication", "Election operations", "Leadership", "Finance & compliance"];
export const SESSION_TONE = { Scheduled: "blue", Completed: "green", Cancelled: "rose" };
export function seedCourses() {
  const r = rng(193);
  const list = [["Party History & Ideology", "Political education", 6, "Foundation"], ["Ward Committee Organising", "Organising", 8, "Foundation"], ["Digital Membership & App", "Digital & communication", 3, "Foundation"], ["Polling Agent Certification", "Election operations", 5, "Intermediate"], ["Public Speaking for Leaders", "Leadership", 10, "Advanced"], ["Fund-raising & Donor Compliance", "Finance & compliance", 4, "Intermediate"], ["Social Media for Campaigns", "Digital & communication", 4, "Intermediate"], ["Women in Leadership", "Leadership", 8, "Intermediate"], ["Constituency Management", "Election operations", 12, "Advanced"], ["Volunteer Foundations", "Organising", 3, "Foundation"]];
  return list.map(([title, category, hours, level], i) => ({ id: `CRS-${String(i + 1).padStart(4, "0")}`, title, category, hours, level, modules: ["Introduction", pick(r, ["Case studies", "Field practice", "Role play"]), "Assessment"], certificate: true, passMark: 60, active: true }));
}
export function seedSessions() {
  const r = rng(197);
  const courses = seedCourses();
  return Array.from({ length: 22 }, (_, i) => {
    const c = pick(r, courses);
    const past = chance(r, 0.5);
    const at = past ? dateBack(r, 90, 2) : dateAhead(r, 45, 1);
    const capacity = between(r, 20, 60);
    const enrolled = between(r, 10, capacity);
    const pl = place(r);
    return { id: `SES-${String(i + 1).padStart(4, "0")}`, courseId: c.id, course: c.title, date: dayOf(at), time: "10:00", venue: pick(r, ["District office", "Training centre", "Online (Zoom)", "Community hall"]), district: pl.district, trainer: person(r).name, capacity, enrolled, attended: past ? Math.round(enrolled * between(r, 70, 100) / 100) : 0, status: past ? "Completed" : "Scheduled", log: [] };
  });
}
export function seedEnrolments() {
  const r = rng(199);
  const sessions = seedSessions();
  const members = seedMembers();
  const out = [];
  let n = 0;
  for (const s of sessions) {
    for (let k = 0; k < Math.min(6, s.enrolled); k++) {
      n += 1;
      const m = pick(r, members);
      const attended = s.status === "Completed" && chance(r, 0.85);
      const score = attended ? between(r, 35, 98) : null;
      out.push({ id: `ENR-${String(n).padStart(4, "0")}`, sessionId: s.id, session: s.course, date: s.date, member: m.name, memberId: m.id, attended, score, passed: score !== null && score >= 60, certificateNo: score !== null && score >= 60 ? `CERT-2026-${String(n).padStart(5, "0")}` : "" });
    }
  }
  return out;
}
