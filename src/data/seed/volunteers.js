import { rng, pick, between, chance } from "../../lib/format.js";
import { person, place, phone, dateBack, dateAhead, dayOf } from "./common.js";
import { SKILLS } from "../registration.js";

export const AVAILABILITY = ["Weekdays", "Weekends", "Evenings", "Anytime", "Election season only"];
export const VOL_STATUS = ["Active", "On assignment", "Inactive"];
export const VOL_STATUS_TONE = { Active: "green", "On assignment": "blue", Inactive: "rose" };
export const ASSIGN_TONE = { Assigned: "blue", Completed: "green", Declined: "rose", "Checked in": "teal" };
const TITLES = ["Sobar Age Bangladesh campaign", "Dhaka rally logistics", "District convention", "Flood relief distribution", "Voter list drive", "Youth conference", "Door-to-door canvassing", "Membership camp"];

export function seedVolunteers() {
  const r = rng(53);
  return Array.from({ length: 64 }, (_, i) => {
    const n = i + 1;
    const p = person(r);
    const pl = place(r);
    const skills = Array.from(new Set([pick(r, SKILLS), pick(r, SKILLS), chance(r, 0.5) ? pick(r, SKILLS) : null].filter(Boolean)));
    const assignments = Array.from({ length: between(r, 0, 3) }, (_, k) => {
      const past = chance(r, 0.6);
      const from = past ? dateBack(r, 200, 10) : dateAhead(r, 40, 1);
      return { id: `ASG-${n}-${k}`, title: pick(r, TITLES), kind: chance(r, 0.5) ? "Campaign" : "Event", from: dayOf(from), to: dayOf(from), status: past ? (chance(r, 0.85) ? "Completed" : "Declined") : "Assigned", hours: past ? between(r, 3, 10) : 0 };
    });
    const status = assignments.some((a) => a.status === "Assigned") ? "On assignment" : chance(r, 0.12) ? "Inactive" : "Active";
    const trained = chance(r, 0.45);
    return {
      id: `VOL-${String(n).padStart(4, "0")}`, name: p.name, gender: p.gender, phone: phone(r),
      district: pl.district, thana: pl.thana, skills, availability: pick(r, AVAILABILITY), status,
      trained, certifications: trained ? [{ name: "Volunteer Foundations", date: dayOf(dateBack(r, 400)) }] : [],
      hours: assignments.reduce((s, a) => s + a.hours, 0), rating: between(r, 3, 5), coordinator: chance(r, 0.1),
      assignments, createdAt: dateBack(r, 700), log: [],
    };
  });
}
