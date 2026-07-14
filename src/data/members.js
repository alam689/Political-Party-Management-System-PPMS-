/* Mock member directory used by the Members module. In production this comes
   from the API; the shape here mirrors the registration form fields. */
import { UPAZILAS } from "./geo.js";

export const CATEGORIES = ["General", "Active", "Volunteer", "Leader", "Donor"];
export const WINGS = ["Main", "Jubo Dal", "Chhatra Dal", "Mohila Dal", "Krishak Dal", "Sramik Dal", "Swechchhasebok Dal"];
export const STATUSES = ["Active", "Pending", "Expired", "Suspended"];

const FIRST = ["Kamal", "Rahim", "Shahida", "Nasrin", "Jahangir", "Ayesha", "Mizanur", "Farhana", "Tariqul", "Sultana", "Habibur", "Rokeya", "Delwar", "Nusrat", "Anwar", "Shabnam", "Golam", "Taslima", "Mahbub", "Runa", "Sohel", "Momena", "Jasim", "Parveen", "Rafiq", "Selina", "Bashir", "Rehana", "Kabir", "Sharmin"];
const LAST = ["Hossain", "Uddin", "Akter", "Begum", "Alam", "Khatun", "Rahman", "Islam", "Chowdhury", "Sarkar", "Miah", "Bhuiyan", "Talukder", "Hoque", "Karim", "Molla", "Sheikh", "Mridha", "Patwary", "Sikder"];
const DIST = ["Dhaka", "Chattogram", "Sylhet", "Rajshahi", "Khulna", "Barishal", "Rangpur", "Cumilla", "Gazipur", "Bogura", "Jashore", "Mymensingh"];
const BLOOD = ["A+", "B+", "O+", "AB+", "A−", "B−", "O−"];

/* deterministic pick so the list is stable across renders (no Math.random) */
const pick = (arr, seed) => arr[seed % arr.length];

export const MEMBERS = Array.from({ length: 42 }, (_, i) => {
  const n = i + 1;
  const first = pick(FIRST, n * 7);
  const last = pick(LAST, n * 3);
  const name = `${first} ${last}`;
  const cat = pick(CATEGORIES, n * 5);
  const wing = pick(WINGS, n * 2 + (cat === "Leader" ? 1 : 0));
  const status = n % 11 === 0 ? "Suspended" : n % 7 === 0 ? "Expired" : n % 4 === 0 ? "Pending" : "Active";
  const district = pick(DIST, n * 4);
  const thanas = UPAZILAS[district] || [];
  const thana = thanas.length ? thanas[(n * 5) % thanas.length] : `${district} Sadar`;
  const year = 2015 + (n % 10);
  return {
    id: `BD-${String(2026000 + n * 137).padStart(7, "0")}`,
    name,
    initials: (first[0] || "") + (last[0] || ""),
    category: cat,
    wing,
    status,
    district,
    thana,
    blood: pick(BLOOD, n),
    phone: `01${pick([7, 8, 9, 6], n)}${String(10000000 + n * 813271).slice(0, 8)}`,
    joined: `${year}`,
    feePaid: status === "Active" || status === "Suspended",
    validTill: `Dec ${year + 3}`,
  };
});

export const CATEGORY_TONE = {
  General: "teal", Active: "green", Volunteer: "blue", Leader: "violet", Donor: "amber",
};
export const STATUS_TONE = {
  Active: "green", Pending: "amber", Expired: "rose", Suspended: "red",
};
