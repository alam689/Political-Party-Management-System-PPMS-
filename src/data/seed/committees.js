import { rng, pick, between, chance } from "../../lib/format.js";
import { COMMITTEE_TYPES, POSITIONS, LIFECYCLE } from "../committees.js";
import { DIVISIONS, DISTRICTS, UPAZILAS } from "../geo.js";
import { seedMembers } from "./members.js";
import { dateBack } from "./common.js";

export { LIFECYCLE };
export const LIFECYCLE_TONE = { Formation: "violet", Approval: "amber", Effective: "blue", "In Tenure": "green", "Renewal Due": "amber", Dissolution: "rose", Archived: "teal" };

const NATIONAL_POS = POSITIONS.slice(0, 12).map((p) => p.name);
const DISTRICT_POS = ["President", "Senior Vice President", "Vice President", "General Secretary", "Joint Secretary", "Organizing Secretary", "Office Secretary", "Finance Secretary", "Publicity Secretary", "Executive Member", "Executive Member", "Executive Member"];
const LOCAL_POS = ["President", "Vice President", "General Secretary", "Joint Secretary", "Organizing Secretary", "Member", "Member", "Member"];

export function seedCommitteeTypes() {
  return COMMITTEE_TYPES.map((t, i) => ({
    id: `CTY-${String(i + 1).padStart(4, "0")}`,
    name: t.name, scope: t.scope, tenureYears: t.scope === "National" ? 5 : 3,
    positions: t.scope === "National" ? NATIONAL_POS : ["District", "Divisional", "Metropolitan"].includes(t.scope) ? Array.from(new Set(DISTRICT_POS)) : Array.from(new Set(LOCAL_POS)),
    approver: t.scope === "National" ? "National Council" : t.scope === "Divisional" ? "National Executive Committee" : t.scope === "District" ? "Divisional Committee" : "District Committee",
    sanctioned: Math.round(t.members / t.committees),
    count: t.committees,
  }));
}

export function seedCommittees() {
  const r = rng(23);
  const members = seedMembers().filter((m) => m.status === "Active");
  const out = [];
  let seq = 0;
  const mk = (name, type, scope, area, parent, posList, wing = "Main Party") => {
    seq += 1;
    const status = chance(r, 0.68) ? "In Tenure" : pick(r, LIFECYCLE.filter((s) => s !== "Archived"));
    const startYear = between(r, 2022, 2025);
    const tenureStart = `${startYear}-${String(between(r, 1, 12)).padStart(2, "0")}-01`;
    const tenureEnd = `${startYear + (scope === "National" ? 5 : 3)}-${tenureStart.slice(5)}`;
    const positions = posList.map((position) => {
      const filled = chance(r, 0.86);
      const m = filled ? pick(r, members) : null;
      return { position, holder: m ? m.name : "", memberId: m ? m.id : "", since: m ? tenureStart : "" };
    });
    const createdAt = dateBack(r, 900);
    out.push({
      id: `CMT-${String(seq).padStart(4, "0")}`, name, type, scope, area, parent, wing, status,
      tenureStart, tenureEnd, sanctioned: posList.length + between(r, 0, 4), positions, createdAt,
      log: [{ at: createdAt, by: "System", type: "system", text: "Committee record created" }],
    });
    return out[out.length - 1];
  };

  const standing = mk("National Standing Committee", "Standing Committee", "National", "Bangladesh", "", NATIONAL_POS);
  const exec = mk("National Executive Committee", "National Executive Committee", "National", "Bangladesh", standing.id, NATIONAL_POS);
  mk("National Advisory Council", "Advisory Council", "National", "Bangladesh", standing.id, NATIONAL_POS.slice(0, 6));
  const divIds = {};
  for (const d of DIVISIONS) divIds[d] = mk(`${d} Divisional Committee`, "Divisional Committee", "Divisional", d, exec.id, DISTRICT_POS).id;
  const distIds = {};
  const districts = DIVISIONS.flatMap((d) => DISTRICTS[d].slice(0, 2).map((x) => [d, x]));
  for (const [div, dist] of districts) distIds[dist] = mk(`${dist} District Committee`, "District Committee", "District", dist, divIds[div], DISTRICT_POS).id;
  for (const [, dist] of districts.slice(0, 8)) {
    const ups = (UPAZILAS[dist] || []).slice(0, 2);
    for (const u of ups) {
      const upId = mk(`${u} Upazila Committee`, "Upazila / Thana Committee", "Upazila / Thana", u, distIds[dist], LOCAL_POS).id;
      if (chance(r, 0.6)) {
        const unId = mk(`${u} Union ${between(r, 1, 6)} Committee`, "Union Committee", "Union", u, upId, LOCAL_POS).id;
        if (chance(r, 0.5)) mk(`${u} Ward ${between(r, 1, 9)} Committee`, "Ward Committee", "Ward", u, unId, LOCAL_POS);
      }
    }
  }
  mk("Dhaka College Committee", "College Committee", "College", "Dhaka", distIds.Dhaka, LOCAL_POS, "Chhatra Dal");
  mk("Rajshahi University Committee", "University Committee", "University", "Rajshahi", distIds.Rajshahi, LOCAL_POS, "Chhatra Dal");
  mk("Jubo Dal Dhaka District Committee", "District Committee", "District", "Dhaka", distIds.Dhaka, DISTRICT_POS, "Jubo Dal");
  mk("Mohila Dal Chattogram District Committee", "District Committee", "District", "Chattogram", distIds.Chattogram, DISTRICT_POS, "Mohila Dal");
  mk("Krishak Dal Bogura District Committee", "District Committee", "District", "Bogura", distIds.Bogura, DISTRICT_POS, "Krishak Dal");
  mk("UK Overseas Committee", "Overseas Committee", "Overseas", "United Kingdom", exec.id, LOCAL_POS);
  return out;
}
