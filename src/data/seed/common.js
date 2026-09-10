/* Shared vocabulary for deterministic demo data. */
import { DIVISIONS, DISTRICTS, UPAZILAS } from "../geo.js";
import { pick, between } from "../../lib/format.js";

export const FIRST_M = ["Kamal", "Rahim", "Jahangir", "Mizanur", "Tariqul", "Habibur", "Delwar", "Anwar", "Golam", "Mahbub", "Sohel", "Jasim", "Rafiq", "Bashir", "Kabir", "Imran", "Tanvir", "Shahin", "Ariful", "Rasel", "Nayeem", "Faruk", "Sajib", "Mahmudul"];
export const FIRST_F = ["Shahida", "Nasrin", "Ayesha", "Farhana", "Sultana", "Rokeya", "Nusrat", "Shabnam", "Taslima", "Runa", "Momena", "Parveen", "Selina", "Rehana", "Sharmin", "Sabina", "Lipi", "Jesmin", "Shirin", "Munni", "Popy", "Tanjila"];
export const LAST = ["Hossain", "Uddin", "Akter", "Begum", "Alam", "Khatun", "Rahman", "Islam", "Chowdhury", "Sarkar", "Miah", "Bhuiyan", "Talukder", "Hoque", "Karim", "Molla", "Sheikh", "Mridha", "Patwary", "Sikder", "Ahmed", "Khan"];

export const person = (r) => {
  const female = r() < 0.4;
  const first = pick(r, female ? FIRST_F : FIRST_M);
  return { name: `${first} ${pick(r, LAST)}`, gender: female ? "Female" : "Male" };
};

export const place = (r) => {
  const division = pick(r, DIVISIONS);
  const district = pick(r, DISTRICTS[division]);
  const thana = pick(r, UPAZILAS[district] || [`${district} Sadar`]);
  return { division, district, thana };
};

export const phone = (r) => `01${pick(r, [3, 5, 6, 7, 8, 9])}${String(between(r, 10000000, 99999999))}`;

export const dateBack = (r, maxDays, minDays = 0) => {
  const d = new Date(Date.UTC(2026, 8, 4, 9, 0));
  d.setUTCDate(d.getUTCDate() - between(r, minDays, maxDays));
  d.setUTCHours(between(r, 8, 18), between(r, 0, 59));
  return d.toISOString();
};
export const dateAhead = (r, maxDays, minDays = 0) => {
  const d = new Date(Date.UTC(2026, 8, 4, 9, 0));
  d.setUTCDate(d.getUTCDate() + between(r, minDays, maxDays));
  d.setUTCHours(between(r, 8, 18), 0);
  return d.toISOString();
};
export const dayOf = (iso) => iso.slice(0, 10);

export const WING_NAMES = ["Main Party", "Jubo Dal", "Chhatra Dal", "Mohila Dal", "Krishak Dal", "Sramik Dal", "Swechchhasebok Dal"];
export const STAFF = ["Shafiqul Alam", "District Desk", "Nasima Akter", "Rafiq Sarkar", "Central Secretariat"];
