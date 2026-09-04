/* =====================================================================
   Registration module — reference data, empty form shape, wing eligibility
   rules and a deterministic seed of demo applications for the approval
   queue. Front-end only: in production the seed comes from the API.
   ===================================================================== */
import { WINGS as WING_ORGS } from "./wings.js";
import { MEMBERS } from "./members.js";
import { UPAZILAS } from "./geo.js";

export const MEMBERSHIP_TYPES = [
  { key: "New", label: "New membership", desc: "First-time applicant to the party or a wing." },
  { key: "Renewal", label: "Renewal", desc: "Existing member whose membership has lapsed or expired." },
  { key: "Transfer", label: "Transfer", desc: "Moving membership to a new unit, thana or district." },
];

export const CATEGORIES = [
  { key: "General", desc: "Standard membership with voting rights in the unit." },
  { key: "Active", desc: "Takes part in regular organisational work." },
  { key: "Volunteer", desc: "Available for campaigns, events and field work." },
  { key: "Donor", desc: "Supports the party financially; subject to compliance checks." },
];

export const WING_OPTIONS = ["Main Party", ...WING_ORGS.map((w) => w.name)];

/* Eligibility rules enforced client-side; the server re-validates. */
export const WING_RULES = {
  "Main Party": { minAge: 18 },
  "Jubo Dal": { minAge: 18, maxAge: 45, note: "Youth wing: applicants must be 18–45." },
  "Chhatra Dal": { minAge: 16, maxAge: 30, requiresInstitution: true, note: "Student wing: 16–30 and currently enrolled at an institution." },
  "Mohila Dal": { minAge: 18, gender: "Female", note: "Women's wing." },
  "Krishak Dal": { minAge: 18, note: "Farmers wing." },
  "Sramik Dal": { minAge: 18, note: "Labour wing." },
  "Swechchhasebok Dal": { minAge: 18, maxAge: 50, note: "Volunteers wing: 18–50." },
  "Muktijoddha Dal": { minAge: 18 },
  "Tati Dal": { minAge: 18 },
  "Matsyajibi Dal": { minAge: 18 },
  "Olama Dal": { minAge: 18 },
  "Shikkhok Forum": { minAge: 18, note: "Teachers forum: profession should be teaching." },
  "Doctors Forum": { minAge: 18, note: "Doctors association: profession should be medical." },
};

export const ID_TYPES = ["NID", "Birth Registration", "Passport"];
export const MARITAL = ["Single", "Married", "Widowed", "Divorced"];
export const RELATIONS = ["Father", "Mother", "Spouse", "Brother", "Sister", "Son", "Daughter", "Guardian", "Friend", "Other"];

export const SKILLS = [
  "Public speaking", "Writing & content", "Social media", "Graphic design", "Photography / video",
  "Event management", "Fund-raising", "Data entry", "IT / software", "Legal", "Medical / first aid",
  "Teaching / training", "Driving", "Logistics", "Translation (Bangla ⇄ English)", "Accounting",
];

export const APP_STATUSES = ["Pending", "Verifying", "Info Requested", "Approved", "Rejected"];
export const APP_STATUS_TONE = {
  Pending: "amber",
  Verifying: "blue",
  "Info Requested": "violet",
  Approved: "green",
  Rejected: "rose",
};

/* Verification checklist an admin completes before approval. */
export const CHECKS = [
  { key: "identity", label: "NID / ID document verified", hint: "Number matches the uploaded document." },
  { key: "photo", label: "Photo matches ID", hint: "Recent, clear, face visible." },
  { key: "sponsor", label: "Sponsor / referrer confirmed", hint: "Sponsor is an active member." },
  { key: "committee", label: "Ward / unit committee recommendation", hint: "Recommendation letter or verbal confirmation logged." },
  { key: "duplicate", label: "Duplicate check cleared", hint: "No other active membership for this person." },
];

export const EMPTY_FORM = {
  /* 1 — personal */
  fullName: "", fullNameBn: "", dob: "", gender: "", fatherName: "", motherName: "", spouseName: "",
  bloodGroup: "", maritalStatus: "", idType: "NID", idNumber: "",
  /* 2 — contact */
  mobile: "", altMobile: "", email: "", emergencyName: "", emergencyRelation: "", emergencyPhone: "",
  /* 3 — address (present + permanent) */
  pDivision: "", pDistrict: "", pThana: "", pUnion: "", pVillage: "", pPostCode: "", pAddress: "",
  sameAsPresent: true,
  mDivision: "", mDistrict: "", mThana: "", mUnion: "", mVillage: "", mPostCode: "", mAddress: "",
  /* 4 — occupation & skills */
  occupation: "", employer: "", education: "", institution: "", skills: [],
  /* 5 — party affiliation */
  membershipType: "New", category: "General", wing: "Main Party",
  sponsorId: "", sponsorName: "", unitCommittee: "",
  previousMember: false, previousMemberId: "", previousPositions: "", politicalHistory: "",
  otherPartyBefore: false, otherPartyName: "",
  /* 6 — documents */
  photo: "", idFront: "", idBack: "", signature: "",
  /* 7 — consent */
  consentAccuracy: false, consentConstitution: false, consentData: false,
  /* social (optional, step 4) */
  facebook: "", twitter: "", linkedin: "",
};

export const STEPS = [
  { key: "personal", label: "Personal" },
  { key: "contact", label: "Contact" },
  { key: "address", label: "Address" },
  { key: "occupation", label: "Occupation" },
  { key: "party", label: "Party" },
  { key: "documents", label: "Documents" },
  { key: "review", label: "Review" },
];

/* ---------------------------------------------------------------------
   Demo seed for the approval queue
   --------------------------------------------------------------------- */
const FIRST = ["Farhana", "Mahmudul", "Sabina", "Tanvir", "Rokeya", "Imran", "Nasima", "Shahin", "Lipi", "Ariful", "Jesmin", "Rasel", "Shirin", "Nayeem", "Munni", "Faruk", "Popy", "Sajib"];
const LAST = ["Akter", "Hasan", "Yasmin", "Ahmed", "Begum", "Hossain", "Khatun", "Alam", "Sultana", "Islam", "Nahar", "Mia", "Akhter", "Rahman", "Parvin", "Sikder", "Rani", "Chowdhury"];
const DIVS = { Dhaka: ["Dhaka", "Gazipur", "Narayanganj"], Chattogram: ["Chattogram", "Cumilla"], Khulna: ["Khulna", "Jashore"], Rajshahi: ["Rajshahi", "Bogura"], Sylhet: ["Sylhet"] };
const OCC = ["Farmer", "Teacher", "Small business", "Student", "Garment worker", "Rickshaw puller", "Doctor", "Lawyer", "Homemaker", "Driver"];
const WING_PICK = ["Main Party", "Jubo Dal", "Chhatra Dal", "Mohila Dal", "Krishak Dal", "Sramik Dal", "Main Party", "Main Party"];
const pick = (arr, n) => arr[n % arr.length];
const pad = (n, w) => String(n).padStart(w, "0");

export function appNoFor(year, seq) {
  return `APP-${year}-${pad(seq, 6)}`;
}

export function seedApplications() {
  const divs = Object.keys(DIVS);
  const out = [];
  for (let i = 0; i < 18; i++) {
    const n = i + 1;
    const first = pick(FIRST, n * 5), last = pick(LAST, n * 3);
    const wing = pick(WING_PICK, n * 7);
    const gender = wing === "Mohila Dal" ? "Female" : n % 3 === 0 ? "Female" : "Male";
    const division = pick(divs, n * 2);
    const district = pick(DIVS[division], n);
    const thanas = UPAZILAS[district] || [`${district} Sadar`];
    const thana = pick(thanas, n * 3);
    const birthYear = wing === "Chhatra Dal" ? 2004 + (n % 5) : 1975 + (n % 28);
    const status =
      n % 9 === 0 ? "Rejected" : n % 6 === 0 ? "Approved" : n % 5 === 0 ? "Info Requested" : n % 3 === 0 ? "Verifying" : "Pending";
    const daysAgo = n * 1.7;
    const submittedAt = new Date(Date.UTC(2026, 8, 3, 9, 0) - daysAgo * 86400000).toISOString();
    /* application 4 deliberately shares a phone with an existing member → duplicate flag demo */
    const dupSource = n === 4 ? MEMBERS[6] : n === 11 ? MEMBERS[13] : null;
    const mobile = dupSource ? dupSource.phone : `01${pick([7, 8, 9, 6, 5], n)}${String(20000000 + n * 731937).slice(0, 8)}`;
    const form = {
      ...EMPTY_FORM,
      fullName: `${first} ${last}`,
      dob: `${birthYear}-${pad(1 + (n % 12), 2)}-${pad(1 + (n % 27), 2)}`,
      gender,
      fatherName: `${pick(["Abdul", "Mohammad", "Sirajul", "Nurul", "Golam"], n)} ${pick(LAST, n * 7)}`,
      motherName: `${pick(["Hasina", "Rahima", "Salma", "Anwara", "Rabeya"], n)} ${pick(LAST, n * 11)}`,
      bloodGroup: pick(["A+", "B+", "O+", "AB+", "O−"], n),
      maritalStatus: pick(MARITAL, n),
      idType: "NID",
      idNumber: String(1000000000 + n * 48271951).slice(0, 10),
      mobile,
      email: n % 2 ? `${first.toLowerCase()}.${last.toLowerCase()}@example.com` : "",
      emergencyName: `${pick(FIRST, n * 13)} ${last}`,
      emergencyRelation: pick(RELATIONS, n),
      emergencyPhone: `017${String(40000000 + n * 55555).slice(0, 8)}`,
      pDivision: division, pDistrict: district, pThana: thana, pUnion: `${thana} Union ${1 + (n % 6)}`,
      pVillage: `Ward ${1 + (n % 9)}`, pPostCode: String(1000 + n * 111).slice(0, 4), pAddress: `House ${n * 3}, Road ${n % 12 + 1}`,
      occupation: wing === "Chhatra Dal" ? "Student" : pick(OCC, n * 3),
      employer: wing === "Chhatra Dal" ? "" : pick(["Self-employed", "ABC Ltd.", "Govt. Primary School", "Local market", ""], n),
      education: pick(["SSC", "HSC", "Bachelor's", "Master's", "Below SSC"], n),
      institution: wing === "Chhatra Dal" ? pick(["Dhaka College", "Rajshahi University", "Chattogram College", "BL College"], n) : "",
      skills: [pick(SKILLS, n), pick(SKILLS, n * 5)],
      membershipType: n % 8 === 0 ? "Renewal" : "New",
      category: pick(["General", "General", "Active", "Volunteer"], n),
      wing,
      sponsorId: MEMBERS[(n * 3) % MEMBERS.length].id,
      sponsorName: MEMBERS[(n * 3) % MEMBERS.length].name,
      unitCommittee: `${thana} ${pick(["Ward", "Union", "Unit"], n)} Committee`,
      consentAccuracy: true, consentConstitution: true, consentData: true,
    };
    const checks = { identity: false, photo: false, sponsor: false, committee: false, duplicate: false };
    if (status === "Verifying") { checks.identity = true; checks.photo = n % 2 === 0; }
    if (status === "Approved") Object.keys(checks).forEach((k) => (checks[k] = true));
    const notes = [{ at: submittedAt, by: "System", type: "system", text: `Application submitted online.` }];
    if (status !== "Pending") notes.push({ at: addHours(submittedAt, 20), by: "District Desk", type: "internal", text: "Picked up for verification." });
    if (status === "Info Requested") notes.push({ at: addHours(submittedAt, 30), by: "District Desk", type: "public", text: "Please upload a clearer photo of the back of your NID." });
    if (status === "Rejected") notes.push({ at: addHours(submittedAt, 44), by: "District Desk", type: "public", text: "Rejected: sponsor could not be confirmed. You may re-apply with a valid sponsor." });
    if (status === "Approved") notes.push({ at: addHours(submittedAt, 52), by: "District Desk", type: "public", text: "Approved. Welcome to the party — your digital card is ready." });
    out.push({
      appNo: appNoFor(2026, 4200 + n * 17),
      submittedAt,
      mode: n % 7 === 0 ? "admin" : "public",
      status,
      form,
      checks,
      notes,
      memberId: status === "Approved" ? `BD-${2026000 + n * 191}` : "",
      decidedAt: status === "Approved" || status === "Rejected" ? addHours(submittedAt, 50) : "",
      reason: status === "Rejected" ? "Sponsor could not be confirmed" : "",
    });
  }
  return out;
}

function addHours(iso, h) {
  return new Date(new Date(iso).getTime() + h * 3600000).toISOString();
}
