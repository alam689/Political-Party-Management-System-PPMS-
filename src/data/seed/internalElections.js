import { rng, pick, between, chance } from "../../lib/format.js";
import { person, dateBack, dateAhead, dayOf } from "./common.js";

export const IE_STAGES = ["Announced", "Nominations", "Scrutiny", "Voting", "Counting", "Published"];
export const IE_TONE = { Announced: "violet", Nominations: "blue", Scrutiny: "amber", Voting: "green", Counting: "amber", Published: "teal" };
export const CAND_TONE = { Nominated: "blue", Accepted: "green", Rejected: "rose", Withdrawn: "teal" };

/* tiny deterministic hash for the audit chain (not cryptographic — demo only) */
export function hashStr(s) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; }
  return h.toString(16).padStart(8, "0");
}

const BODIES = ["Dhaka District Committee", "Sylhet District Committee", "Jubo Dal Central Committee", "Chhatra Dal Dhaka University Unit", "Khulna Divisional Committee", "Cumilla Upazila Committee", "Mohila Dal Chattogram District"];
const POS = ["President", "General Secretary", "Organizing Secretary"];

export function seedInternalElections() {
  const r = rng(83);
  return BODIES.map((body, i) => {
    const status = pick(r, ["Voting", "Nominations", "Published", "Announced", "Scrutiny", "Counting", "Published"]);
    const positions = POS.slice(0, between(r, 2, 3));
    const eligible = between(r, 120, 900);
    const stageIdx = IE_STAGES.indexOf(status);
    const candidates = stageIdx >= 1 ? positions.flatMap((p) => Array.from({ length: between(r, 2, 3) }, (_, k) => {
      const cs = stageIdx >= 2 ? (chance(r, 0.85) ? "Accepted" : "Rejected") : "Nominated";
      return { id: `CAN-${i}-${p[0]}${k}`, name: person(r).name, memberId: `BD-${2026000 + between(r, 1, 120) * 137}`, position: p, proposer: person(r).name, seconder: person(r).name, status: cs, votes: stageIdx >= 4 && cs === "Accepted" ? between(r, 20, Math.round(eligible / 2)) : 0 };
    })) : [];
    const voted = stageIdx >= 3 ? (stageIdx >= 4 ? candidates.reduce((s, c) => s + c.votes, 0) / positions.length : between(r, 20, eligible / 2)) : 0;
    const audit = [{ at: dateBack(r, 30), event: "Election announced", hash: hashStr(body) }];
    if (stageIdx >= 3) audit.push({ at: dateBack(r, 5), event: "Voter roll frozen", hash: hashStr(body + "roll") });
    return {
      id: `IEL-${String(i + 1).padStart(4, "0")}`, title: `${body} Election ${2026}`, body, positions, status, eligible, voted: Math.round(voted), rollFrozen: stageIdx >= 3,
      schedule: { nominationsClose: dayOf(dateAhead(r, 10, 1)), rollFreeze: dayOf(dateAhead(r, 14, 11)), votingStart: dayOf(dateAhead(r, 20, 15)), votingEnd: dayOf(dateAhead(r, 21, 20)) },
      candidates, audit, votes: [], createdAt: dateBack(r, 40), log: [],
    };
  });
}
