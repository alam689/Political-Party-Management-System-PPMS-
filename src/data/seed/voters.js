import { rng, pick, between, chance } from "../../lib/format.js";
import { person, dateBack, dayOf } from "./common.js";
import { seedConstituencies } from "./elections.js";
import { ISSUE_TAGS } from "./campaigns.js";

export const SUPPORT = ["Strong", "Lean", "Swing", "Opposed", "Unknown"];
export const SUPPORT_TONE = { Strong: "green", Lean: "teal", Swing: "amber", Opposed: "rose", Unknown: "violet" };

export function seedVoters() {
  const r = rng(89);
  const cons = seedConstituencies().slice(0, 12);
  return Array.from({ length: 220 }, (_, i) => {
    const c = pick(r, cons);
    const p = person(r);
    const support = pick(r, ["Strong", "Strong", "Lean", "Swing", "Swing", "Opposed", "Unknown", "Unknown"]);
    const contacted = support !== "Unknown" && chance(r, 0.8);
    return {
      id: `VTR-${String(i + 1).padStart(5, "0")}`, name: p.name, gender: p.gender, age: between(r, 18, 78),
      constituency: c.name, constituencyId: c.id, district: c.district, centre: `${c.district} Centre ${between(r, 1, 40)}`, booth: `Booth ${between(r, 1, 6)}`,
      area: `${pick(r, ["Ward", "Village", "Mahalla"])} ${between(r, 1, 12)}`, support,
      issues: contacted ? Array.from(new Set([pick(r, ISSUE_TAGS), chance(r, 0.5) ? pick(r, ISSUE_TAGS) : null].filter(Boolean))) : [],
      lastContact: contacted ? dayOf(dateBack(r, 60)) : "", canvasser: contacted ? person(r).name : "",
      previous: pick(r, ["Us", "Rival", "Did not vote", "Unknown"]), log: [],
    };
  });
}
