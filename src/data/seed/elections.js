import { rng, pick, between, chance } from "../../lib/format.js";
import { person, phone, dateBack } from "./common.js";
import { DISTRICTS } from "../geo.js";

export const INCIDENT_TYPES = ["Booth capture attempt", "Agent obstructed", "Ballot shortage", "Violence / intimidation", "Late opening", "Power failure", "Voter list mismatch", "Media presence"];
export const SEVERITY_TONE = { Low: "teal", Medium: "amber", High: "rose" };
export const INCIDENT_TONE = { Open: "rose", Escalated: "amber", Resolved: "green" };
export const CONST_STATUS_TONE = { Preparing: "violet", Ready: "blue", Polling: "amber", Counted: "green" };

export function seedConstituencies() {
  const r = rng(71);
  const out = [];
  let no = 1;
  for (const [div, dists] of Object.entries(DISTRICTS)) {
    for (const d of dists.slice(0, 3)) {
      const seats = between(r, 1, 2);
      for (let s = 1; s <= seats; s++) {
        const centres = between(r, 90, 180), booths = centres * between(r, 4, 7);
        const agentsAssigned = Math.round(booths * 2 * between(r, 70, 100) / 100);
        const status = pick(r, ["Ready", "Ready", "Preparing", "Polling", "Counted"]);
        const voters = between(r, 280000, 420000);
        const turnoutPct = status === "Counted" ? between(r, 58, 82) : status === "Polling" ? between(r, 20, 55) : 0;
        const ours = status === "Counted" ? Math.round(voters * turnoutPct / 100 * between(r, 30, 56) / 100) : 0;
        const rival = status === "Counted" ? Math.round(voters * turnoutPct / 100 * between(r, 28, 50) / 100) : 0;
        out.push({
          id: `CON-${String(no).padStart(3, "0")}`, no, name: `${d}-${s}`, district: d, division: div, candidate: person(r).name,
          voters, centres, booths, agentsAssigned, status, turnoutPct, ours, rival,
          hourly: status === "Polling" || status === "Counted" ? [8, 10, 12, 14, 16].map((h, i) => ({ label: `${h}:00`, value: Math.min(turnoutPct, Math.round(turnoutPct * (i + 1) / 5)) })) : [],
          log: [],
        });
        no += 1;
      }
    }
  }
  return out;
}

export function seedAgents() {
  const r = rng(73);
  const cons = seedConstituencies();
  return Array.from({ length: 90 }, (_, i) => {
    const c = pick(r, cons);
    const trained = chance(r, 0.7);
    return { id: `AGT-${String(i + 1).padStart(4, "0")}`, name: person(r).name, phone: phone(r), constituency: c.name, constituencyId: c.id, centre: `${c.district} Centre ${between(r, 1, c.centres)}`, booth: `Booth ${between(r, 1, 6)}`, trained, credential: trained && chance(r, 0.85), checkedIn: c.status === "Polling" && chance(r, 0.8), status: "Assigned", log: [] };
  });
}

export function seedIncidents() {
  const r = rng(79);
  const cons = seedConstituencies();
  return Array.from({ length: 16 }, (_, i) => {
    const c = pick(r, cons);
    const severity = pick(r, ["Low", "Low", "Medium", "Medium", "High"]);
    const status = pick(r, ["Open", "Open", "Escalated", "Resolved", "Resolved"]);
    return { id: `INC-${String(i + 1).padStart(4, "0")}`, at: dateBack(r, 2), constituency: c.name, constituencyId: c.id, centre: `${c.district} Centre ${between(r, 1, c.centres)}`, type: pick(r, INCIDENT_TYPES), severity, status, reporter: person(r).name, note: pick(r, ["Agent reports crowd outside gate.", "Presiding officer informed.", "Photo evidence uploaded from app.", "Local police contacted.", "Resolved after 20 minutes."]), log: [] };
  });
}
