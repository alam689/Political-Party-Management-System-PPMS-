import { rng, pick, between, chance } from "../../lib/format.js";
import { person, place, phone, dateBack, WING_NAMES } from "./common.js";
import { BLOOD_GROUPS, OCCUPATIONS } from "../geo.js";

export const MEMBER_STATUSES = ["Active", "Pending", "Expired", "Suspended", "Deceased", "Transferred"];
export const MEMBER_CATEGORIES = ["General", "Active", "Volunteer", "Leader", "Donor"];
export const FEE_BY_CATEGORY = { General: 120, Active: 300, Volunteer: 120, Leader: 600, Donor: 1200 };
export const PAY_METHODS = ["bKash", "Nagad", "Rocket", "Bank transfer", "Cash", "Card"];

export function seedMembers() {
  const r = rng(11);
  return Array.from({ length: 120 }, (_, i) => {
    const n = i + 1;
    const p = person(r);
    const pl = place(r);
    const category = pick(r, ["General", "General", "General", "Active", "Active", "Volunteer", "Leader", "Donor"]);
    const wing = p.gender === "Female" && chance(r, 0.5) ? "Mohila Dal" : pick(r, WING_NAMES.filter((w) => w !== "Mohila Dal"));
    const status = chance(r, 0.06) ? "Suspended" : chance(r, 0.12) ? "Expired" : chance(r, 0.08) ? "Pending" : "Active";
    const joined = between(r, 2012, 2026);
    const feePaid = status === "Active" ? chance(r, 0.85) : status === "Expired" ? false : chance(r, 0.4);
    const feeAmount = FEE_BY_CATEGORY[category];
    const createdAt = dateBack(r, 1400);
    const payments = feePaid ? [{ id: `PAY-M${n}`, date: dateBack(r, 240), amount: feeAmount, method: pick(r, PAY_METHODS), ref: `TX${between(r, 100000, 999999)}`, purpose: "Membership fee" }] : [];
    return {
      id: `BD-${2026000 + n * 137}`,
      name: p.name, gender: p.gender, category, wing, status,
      division: pl.division, district: pl.district, thana: pl.thana,
      union: `${pl.thana} Union ${between(r, 1, 9)}`, ward: `Ward ${between(r, 1, 9)}`,
      blood: pick(r, BLOOD_GROUPS), phone: phone(r),
      email: chance(r, 0.5) ? `${p.name.toLowerCase().replace(/\s+/g, ".")}@example.com` : "",
      dob: `${between(r, 1958, 2005)}-${String(between(r, 1, 12)).padStart(2, "0")}-${String(between(r, 1, 28)).padStart(2, "0")}`,
      occupation: pick(r, OCCUPATIONS), nid: `****${between(r, 100000, 999999)}`,
      joined: String(joined), validTill: feePaid ? "2027" : "2026", feePaid, feeAmount,
      payments, createdAt,
      log: [{ at: createdAt, by: "System", type: "system", text: `Member record created (${status === "Pending" ? "awaiting approval" : "approved"})` }],
    };
  });
}
