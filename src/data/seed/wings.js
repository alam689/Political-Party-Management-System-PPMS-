import { rng, between } from "../../lib/format.js";
import { person, phone } from "./common.js";
import { WINGS, AFFILIATES } from "../wings.js";

export function seedWings() {
  const r = rng(41);
  const wings = WINGS.map((w, i) => ({
    id: `WNG-${String(i + 1).padStart(4, "0")}`, kind: "Wing", name: w.name, label: w.label, tone: w.tone,
    members: Number(String(w.members).replace(/,/g, "")), committees: w.committees,
    president: person(r).name, secretary: person(r).name, phone: phone(r),
    founded: String(between(r, 1979, 2005)), levels: "National → Ward", status: "Active",
    log: [],
  }));
  const affs = AFFILIATES.map((a, i) => ({
    id: `WNG-${String(wings.length + i + 1).padStart(4, "0")}`, kind: "Affiliate", name: a.name, label: a.label, tone: a.tone,
    members: between(r, 800, 12000), committees: between(r, 4, 60),
    president: person(r).name, secretary: person(r).name, phone: phone(r),
    founded: String(between(r, 1990, 2015)), levels: "National", status: "Active",
    log: [],
  }));
  return [...wings, ...affs];
}
