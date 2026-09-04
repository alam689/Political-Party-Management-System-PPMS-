import { rng, pick, between, chance } from "../../lib/format.js";
import { person, place, dateBack, dateAhead, dayOf } from "./common.js";
import { DISTRICTS } from "../geo.js";

export const CAMPAIGN_TYPES = ["National election", "By-election", "Local government", "Issue campaign", "Membership drive", "Relief drive"];
export const CAMPAIGN_STATUS = ["Planning", "Approved", "Running", "Paused", "Closed"];
export const CAMPAIGN_TONE = { Planning: "violet", Approved: "blue", Running: "green", Paused: "amber", Closed: "teal" };
export const MATERIALS = ["Posters (A2)", "Leaflets", "Banners", "Festoons", "Caps", "T-shirts", "Stickers", "Digital creatives", "Loudspeaker kits"];
export const ISSUE_TAGS = ["Roads", "Electricity", "Flooding", "Jobs", "Prices", "Education", "Health", "Law & order", "Water", "Agriculture"];
const NAMES = ["Sobar Age Bangladesh", "Gram Bangla Jagoron", "Shikkha Shobar Jonno", "Krishoker Odhikar", "Tarunner Bangladesh", "Nirapod Shohor", "Bonna Punorbashon", "Nari Shokti", "Digital Union", "Shoto Bochorer Shopno", "Sylhet Uttoron", "Uposhohor Unnoyon"];
const MANAGERS = ["Nasima Akter", "Rafiq Sarkar", "Habibur Rahman", "Selina Chowdhury", "Mizanur Alam"];

export function seedCampaigns() {
  const r = rng(61);
  const allDistricts = Object.values(DISTRICTS).flat();
  return NAMES.map((name, i) => {
    const status = pick(r, ["Running", "Running", "Running", "Planning", "Approved", "Paused", "Closed", "Closed"]);
    const budget = between(r, 20, 240) * 100000;
    const spent = status === "Planning" ? 0 : Math.round(budget * (status === "Closed" ? between(r, 85, 104) : between(r, 20, 80)) / 100);
    const areas = Array.from(new Set(Array.from({ length: between(r, 2, 6) }, () => pick(r, allDistricts))));
    const start = status === "Planning" ? dayOf(dateAhead(r, 40, 5)) : dayOf(dateBack(r, 120, 10));
    const end = dayOf(new Date(new Date(start).getTime() + between(r, 20, 90) * 86400000).toISOString());
    const reports = status === "Planning" ? [] : Array.from({ length: between(r, 3, 12) }, (_, k) => {
      const area = pick(r, areas);
      return { id: `RPT-${i + 1}-${k}`, date: dayOf(dateBack(r, 30)), area, reporter: person(r).name, reach: between(r, 200, 4000), doors: between(r, 40, 600), meetings: between(r, 0, 6), issues: Array.from(new Set([pick(r, ISSUE_TAGS), pick(r, ISSUE_TAGS)])), notes: pick(r, ["Good response at the bazaar.", "Requests for road repair dominate.", "Youth turnout strong at rally.", "Opposition posters torn overnight — reported.", "Need more leaflets in Bangla."]) };
    });
    const materials = MATERIALS.slice(0, between(r, 3, 6)).map((m) => { const qty = between(r, 500, 20000); return { name: m, qty, dispatched: status === "Planning" ? 0 : between(r, 0, qty) }; });
    const lines = [["Materials & print", 0.35], ["Rallies & venues", 0.25], ["Transport", 0.15], ["Digital & media", 0.15], ["Volunteer support", 0.10]].map(([item, f]) => ({ item, planned: Math.round(budget * f), actual: Math.round(spent * f * (0.8 + r() * 0.4)) }));
    const createdAt = dateBack(r, 200);
    return {
      id: `CMP-${String(i + 1).padStart(4, "0")}`, name, type: pick(r, CAMPAIGN_TYPES), status, start, end, budget, spent,
      manager: pick(r, MANAGERS), candidate: chance(r, 0.6) ? person(r).name : "", targetAreas: areas, materials, reports, lines,
      volunteers: between(r, 20, 600), createdAt, log: [{ at: createdAt, by: "System", type: "system", text: "Campaign created" }],
    };
  });
}
