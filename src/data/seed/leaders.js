import { rng, pick, between, chance } from "../../lib/format.js";
import { person, phone, dateBack } from "./common.js";
import { seedCommittees } from "./committees.js";

export const PORTFOLIO_NAMES = ["Organisation", "Finance", "Publicity & Media", "International Affairs", "Legal Affairs", "Youth Affairs", "Women Affairs", "Labour", "Education", "Health", "Agriculture", "Research & Policy", "Disaster Relief", "Religious Affairs", "Cultural Affairs", "Information Technology"];
export const LEADER_LEVELS = ["National", "Divisional", "District"];

export function seedPortfolios() {
  return PORTFOLIO_NAMES.map((name, i) => ({
    id: `PFL-${String(i + 1).padStart(4, "0")}`, name,
    department: i < 5 ? "Central Secretariat" : "Departmental Secretariat",
    leaderId: "", leaderName: "",
    desc: `Responsible for ${name.toLowerCase()} policy, programmes and coordination across the party.`,
  }));
}

export function seedLeaders() {
  const r = rng(37);
  const committees = seedCommittees().filter((c) => ["National", "Divisional", "District"].includes(c.scope) && c.wing === "Main Party");
  const out = [];
  let seq = 0;
  for (const c of committees) {
    for (const pos of c.positions.filter((p) => p.holder).slice(0, c.scope === "National" ? 8 : 3)) {
      seq += 1;
      const since = `${between(r, 2019, 2025)}-${String(between(r, 1, 12)).padStart(2, "0")}-01`;
      const termEnd = `${Number(since.slice(0, 4)) + (c.scope === "National" ? 5 : 3)}${since.slice(4)}`;
      const ended = chance(r, 0.08);
      out.push({
        id: `LDR-${String(seq).padStart(4, "0")}`,
        name: pos.holder, memberId: pos.memberId, position: pos.position, committee: c.name, committeeId: c.id, level: c.scope,
        portfolio: c.scope === "National" && chance(r, 0.6) ? pick(r, PORTFOLIO_NAMES) : "",
        since, termEnd, phone: phone(r), status: ended ? "Term ended" : "Active",
        bio: `${pos.holder} has served the party since ${between(r, 1995, 2015)}, previously as ${pick(r, ["Organizing Secretary", "Joint Secretary", "Executive Member", "Ward President"])}.`,
        history: [{ position: pick(r, ["Executive Member", "Joint Secretary", "Organizing Secretary"]), committee: c.name, from: `${between(r, 2012, 2018)}`, to: since.slice(0, 4) }],
        createdAt: dateBack(r, 900),
        log: [],
      });
    }
  }
  return out;
}
