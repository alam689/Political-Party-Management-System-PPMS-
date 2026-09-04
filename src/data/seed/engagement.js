/* Seeds for the Engagement group: events, communication, complaints,
   surveys, meetings, media. */
import { rng, pick, between, chance } from "../../lib/format.js";
import { person, place, phone, dateBack, dateAhead, dayOf, STAFF } from "./common.js";
import { ISSUE_TAGS } from "./campaigns.js";

/* ---------------- Events ---------------- */
export const EVENT_TYPES = ["Meeting", "Conference", "Public rally", "Press conference", "Training", "Workshop", "Iftar / community"];
export const EVENT_STATUS = ["Proposed", "Approved", "Scheduled", "Completed", "Cancelled"];
export const EVENT_TONE = { Proposed: "violet", Approved: "blue", Scheduled: "amber", Completed: "green", Cancelled: "rose" };
const EVENT_TITLES = ["District Convention", "Youth Rally", "Farmers' Assembly", "Press Briefing on Budget", "Ward Leaders Workshop", "Women Leadership Training", "Flood Relief Coordination", "Grand Rally at Suhrawardy Udyan", "Doctors Forum Seminar", "Membership Camp", "Teachers Forum Roundtable", "Divisional Organising Meeting", "Volunteer Onboarding", "Policy Dialogue: Agriculture"];

export function seedEvents() {
  const r = rng(101);
  return EVENT_TITLES.map((title, i) => {
    const past = chance(r, 0.45);
    const at = past ? dateBack(r, 60, 1) : dateAhead(r, 45, 0);
    const status = past ? (chance(r, 0.85) ? "Completed" : "Cancelled") : pick(r, ["Scheduled", "Scheduled", "Approved", "Proposed"]);
    const pl = place(r);
    const invited = between(r, 40, 6000);
    const rsvp = status === "Proposed" ? 0 : Math.round(invited * between(r, 30, 80) / 100);
    const budget = between(r, 20, 400) * 10000;
    return {
      id: `EVT-${String(i + 1).padStart(4, "0")}`, title, type: pick(r, EVENT_TYPES), date: dayOf(at), time: `${between(r, 9, 17)}:00`,
      venue: pick(r, ["Party office", "Community centre", "Stadium ground", "Town hall", "Hotel conference room", "School field"]), district: pl.district,
      organiser: pick(r, STAFF), budget, spent: status === "Completed" ? Math.round(budget * between(r, 70, 110) / 100) : 0,
      status, invited, rsvp, attended: status === "Completed" ? Math.round(rsvp * between(r, 70, 105) / 100) : 0,
      agenda: ["Welcome and opening", "Organisational report", pick(r, ["Keynote address", "Panel discussion", "Open floor"]), "Resolutions"],
      createdAt: dateBack(r, 90), log: [],
    };
  });
}

/* ---------------- Communication ---------------- */
export const CHANNELS = ["SMS", "WhatsApp", "Email", "Push", "Voice"];
export const SEGMENTS = ["All members", "Active members", "Fee due", "Volunteers", "Donors", "Leaders", "Jubo Dal", "Chhatra Dal", "Mohila Dal", "Dhaka district", "Chattogram district"];
export const BRD_STATUS = ["Draft", "Pending approval", "Scheduled", "Sending", "Sent"];
export const BRD_TONE = { Draft: "teal", "Pending approval": "amber", Scheduled: "blue", Sending: "violet", Sent: "green" };
export const COST_PER = { SMS: 0.35, WhatsApp: 0.6, Email: 0.02, Push: 0, Voice: 1.2 };
const BRD_TITLES = ["Fee renewal reminder", "District convention invitation", "Eid greetings from the Chairperson", "Relief volunteers needed", "Committee formation notice", "Rally: transport schedule", "New membership card available", "Polling agent training call", "Monthly newsletter", "Survey: local issues"];

export function seedBroadcasts() {
  const r = rng(103);
  return BRD_TITLES.map((title, i) => {
    const channel = pick(r, CHANNELS);
    const status = pick(r, ["Sent", "Sent", "Sent", "Scheduled", "Draft", "Pending approval"]);
    const recipients = between(r, 300, 480000);
    const sent = status === "Sent" ? recipients : 0;
    const delivered = Math.round(sent * between(r, 95, 99) / 100);
    return { id: `BRD-${String(i + 1).padStart(4, "0")}`, title, channel, segment: pick(r, SEGMENTS), recipients, sent, delivered, failed: sent - delivered, optOut: Math.round(sent * between(r, 2, 9) / 1000), status, scheduledAt: status === "Scheduled" ? dateAhead(r, 7, 1) : status === "Sent" ? dateBack(r, 40) : "", message: pick(r, ["প্রিয় সদস্য, আপনার বার্ষিক সদস্য ফি নবায়নের সময় হয়েছে। bKash: 01XXXXXXXXX", "Dear member, you are invited to the district convention on Friday at 10:00. Reply YES to confirm.", "Volunteers needed for flood relief in Sylhet this weekend. Reply RELIEF to join."]), cost: Math.round(sent * (COST_PER[channel] || 0)), by: pick(r, STAFF), createdAt: dateBack(r, 45), log: [] };
  });
}
export function seedTemplates() {
  return [
    { id: "TPL-0001", name: "Fee reminder", channel: "SMS", language: "Bangla", body: "প্রিয় {name}, আপনার সদস্য ফি {amount} টাকা {due} তারিখের মধ্যে পরিশোধ করুন। ধন্যবাদ।" },
    { id: "TPL-0002", name: "Event invitation", channel: "WhatsApp", language: "English", body: "Dear {name}, you are invited to {event} on {date} at {venue}. Reply YES to confirm." },
    { id: "TPL-0003", name: "Committee notice", channel: "Email", language: "English", body: "Notice: {committee} has been {action} effective {date}. Details attached." },
    { id: "TPL-0004", name: "Emergency alert", channel: "Push", language: "Bangla", body: "জরুরি: {message}" },
  ];
}
export function seedInbox() {
  const r = rng(107);
  const texts = ["When will my card be ready?", "Fee paid via bKash TrxID 8H7Z2K1, please confirm.", "How do I join the youth wing?", "Rally bus from Savar — what time?", "I want to change my address.", "Not receiving SMS updates", "Is the convention still on Friday?", "Please add me as a volunteer"];
  return texts.map((text, i) => ({ id: `MSG-${String(i + 1).padStart(4, "0")}`, from: person(r).name, phone: phone(r), channel: pick(r, ["SMS", "WhatsApp", "WhatsApp"]), text, at: dateBack(r, 3), status: chance(r, 0.4) ? "Replied" : "Open", reply: "" }));
}

/* ---------------- Complaints ---------------- */
export const CPL_CATEGORIES = ["Complaint", "Suggestion", "Request", "Misconduct report"];
export const CPL_STAGES = ["Submitted", "Assigned", "Investigation", "Resolved", "Closed"];
export const CPL_TONE = { Submitted: "amber", Assigned: "blue", Investigation: "violet", Resolved: "green", Closed: "teal" };
export const PRIORITY_TONE = { Low: "teal", Medium: "amber", High: "rose" };
const CPL_SUBJECTS = ["Ward committee not holding meetings", "Membership fee receipt not issued", "Request for relief materials", "Suggestion: online voting for ward polls", "Misuse of party banner by local trader", "Unit president absent for 6 months", "Poster placement dispute", "Delay in card issuance", "Volunteer stipend not paid", "Suggestion: Bangla interface for app", "Harassment allegation at rally", "Request: training for new ward leaders", "Donation receipt mismatch", "Meeting venue too far for women members"];

export function seedComplaints() {
  const r = rng(109);
  return CPL_SUBJECTS.map((subject, i) => {
    const category = /Suggestion/.test(subject) ? "Suggestion" : /Request/.test(subject) ? "Request" : /Misuse|absent|Harassment/.test(subject) ? "Misconduct report" : "Complaint";
    const status = pick(r, CPL_STAGES);
    const pl = place(r);
    const at = dateBack(r, 40);
    return { id: `CPL-${String(i + 1).padStart(4, "0")}`, subject, category, area: `${pl.thana}, ${pl.district}`, district: pl.district, submittedBy: chance(r, 0.15) ? "Anonymous" : person(r).name, anonymous: false, priority: category === "Misconduct report" ? "High" : pick(r, ["Low", "Medium", "Medium", "High"]), status, assignee: status === "Submitted" ? "" : pick(r, STAFF), desk: pick(r, ["District desk", "Central grievance cell", "Wing secretariat"]), at, sla: 7, outcome: status === "Resolved" || status === "Closed" ? pick(r, ["Resolved with corrective action", "Explained; no further action", "Referred to disciplinary committee"]) : "", detail: pick(r, ["Members report no meeting since January.", "Payment made on 12 Aug; no receipt received.", "Details submitted through the member app with photos."]), log: [{ at, by: "System", type: "system", text: "Case submitted" }] };
  });
}

/* ---------------- Surveys ---------------- */
export const SURVEY_TYPES = ["Opinion poll", "Member survey", "Public survey", "Campaign survey"];
export const SURVEY_TONE = { Draft: "teal", Live: "green", Closed: "violet" };
export const Q_TYPES = ["single", "multi", "scale", "text"];
const AGE_BANDS = ["18–25", "26–35", "36–50", "51+"];

export function seedSurveys() {
  const r = rng(113);
  const mk = (i, title, type, status, questions, n) => {
    const responses = Array.from({ length: n }, (_, k) => {
      const answers = {};
      questions.forEach((q) => {
        if (q.type === "single") answers[q.id] = pick(r, q.options);
        else if (q.type === "multi") answers[q.id] = Array.from(new Set([pick(r, q.options), pick(r, q.options)]));
        else if (q.type === "scale") answers[q.id] = between(r, 1, 5);
        else answers[q.id] = pick(r, ["Roads need repair", "More youth programmes", "Good work by the ward committee", "Reduce fees for students"]);
      });
      return { id: `RSP-${i}-${k}`, at: dateBack(r, 20), district: place(r).district, gender: chance(r, 0.45) ? "Female" : "Male", ageBand: pick(r, AGE_BANDS), answers };
    });
    return { id: `SRV-${String(i).padStart(4, "0")}`, title, type, status, questions, responses, target: n + between(r, 0, 300), channel: pick(r, ["App", "SMS link", "Enumerator", "Web link"]), createdAt: dateBack(r, 30), log: [] };
  };
  return [
    mk(1, "Top local issues 2026", "Public survey", "Live", [{ id: "q1", text: "Which issue matters most to you?", type: "single", options: ISSUE_TAGS.slice(0, 6) }, { id: "q2", text: "Which services need improvement?", type: "multi", options: ["Roads", "Health", "Education", "Water", "Electricity"] }, { id: "q3", text: "How satisfied are you with local governance? (1–5)", type: "scale", options: [] }, { id: "q4", text: "Any other comment", type: "text", options: [] }], 186),
    mk(2, "Member satisfaction — Q3", "Member survey", "Live", [{ id: "q1", text: "How often does your unit meet?", type: "single", options: ["Weekly", "Monthly", "Rarely", "Never"] }, { id: "q2", text: "Rate communication from the district (1–5)", type: "scale", options: [] }, { id: "q3", text: "What should the party prioritise?", type: "multi", options: ["Training", "Fund-raising", "Youth", "Women", "Digital"] }], 142),
    mk(3, "Rally attendance poll", "Opinion poll", "Closed", [{ id: "q1", text: "Will you attend the 12 Sept rally?", type: "single", options: ["Yes", "Maybe", "No"] }], 320),
    mk(4, "Campaign message test — Sylhet", "Campaign survey", "Draft", [{ id: "q1", text: "Which slogan resonates most?", type: "single", options: ["Sobar Age Bangladesh", "Sylhet Uttoron", "Gram Bangla Jagoron"] }], 0),
  ];
}

/* ---------------- Meetings ---------------- */
export const MTG_STATUS = ["Scheduled", "Held", "Minutes drafted", "Minutes approved", "Cancelled"];
export const MTG_TONE = { Scheduled: "blue", Held: "amber", "Minutes drafted": "violet", "Minutes approved": "green", Cancelled: "rose" };
const MTG_TITLES = ["Standing Committee monthly meeting", "Dhaka District executive meeting", "Election preparation cell", "Finance sub-committee", "Jubo Dal central council", "Sylhet organising review", "Publicity department weekly", "Flood relief coordination", "Membership drive planning", "Khulna divisional review", "Women wing quarterly", "IT cell sprint review"];

export function seedMeetings() {
  const r = rng(127);
  return MTG_TITLES.map((title, i) => {
    const past = chance(r, 0.5);
    const at = past ? dateBack(r, 45, 1) : dateAhead(r, 30, 0);
    const status = past ? pick(r, ["Held", "Minutes drafted", "Minutes approved", "Minutes approved"]) : "Scheduled";
    const attendees = Array.from({ length: between(r, 6, 14) }, () => ({ name: person(r).name, present: past ? chance(r, 0.8) : false }));
    const actions = past ? Array.from({ length: between(r, 1, 4) }, (_, k) => ({ id: `ACT-${i}-${k}`, text: pick(r, ["Circulate committee list to divisions", "Prepare budget note for rally", "Collect ward-level membership figures", "Draft press statement on flood relief", "Fix venue for convention", "Update volunteer roster"]), owner: pick(r, STAFF), due: dayOf(chance(r, 0.6) ? dateAhead(r, 14, 1) : dateBack(r, 10, 1)), status: chance(r, 0.45) ? "Done" : "Open" })) : [];
    return { id: `MTG-${String(i + 1).padStart(4, "0")}`, title, committee: pick(r, ["National Standing Committee", "Dhaka District Committee", "Election Cell", "Finance Sub-committee", "Jubo Dal Central", "Sylhet District Committee"]), date: dayOf(at), time: `${between(r, 10, 18)}:00`, mode: pick(r, ["In person", "Online", "Hybrid"]), venue: pick(r, ["Central office, Naya Paltan", "District office", "Zoom", "Hotel conference room"]), chair: pick(r, STAFF), status, quorum: Math.ceil(attendees.length / 2), attendees, agenda: [{ item: "Confirmation of previous minutes", presenter: "Secretary", decision: past ? "Confirmed" : "" }, { item: pick(r, ["Organisational report", "Budget review", "Election readiness", "Membership drive"]), presenter: pick(r, STAFF), decision: past ? pick(r, ["Approved", "Deferred to next meeting", "Noted"]) : "" }, { item: "Any other business", presenter: "Chair", decision: "" }], minutes: past && status !== "Held" ? "The meeting was called to order by the chair. Previous minutes were confirmed. The organisational report was presented and discussed; decisions recorded against agenda items. Action items assigned as listed." : "", actions, createdAt: dateBack(r, 60), log: [] };
  });
}

/* ---------------- Media ---------------- */
export const PR_STATUS = ["Draft", "In review", "Approved", "Published"];
export const PR_TONE = { Draft: "teal", "In review": "amber", Approved: "blue", Published: "green" };
export const OUTLET_TYPES = ["TV", "Print", "Online", "Radio", "Wire"];
export const SENTIMENT_TONE = { Positive: "green", Neutral: "teal", Negative: "rose" };
export const POST_TONE = { Draft: "teal", Scheduled: "blue", Posted: "green" };
const OUTLETS = ["Prothom Alo", "The Daily Star", "Jamuna TV", "Somoy TV", "bdnews24", "Kaler Kantho", "Channel i", "Radio Today", "Dhaka Tribune", "Ittefaq"];

export function seedPressReleases() {
  const r = rng(131);
  const titles = ["Statement on the national budget", "Party reaction to fuel price increase", "Announcement of district conventions", "Chairperson's Eid message", "Position on election commission reforms", "Relief programme in flood-affected districts", "Launch of Sobar Age Bangladesh campaign", "Condolence message"];
  return titles.map((title, i) => ({ id: `PRL-${String(i + 1).padStart(4, "0")}`, title, status: pick(r, PR_STATUS), author: pick(r, STAFF), date: dayOf(dateBack(r, 40)), body: `${title}. The party notes with concern… (full text drafted by the publicity department).`, channels: ["Website", "Email to media", "Facebook"].slice(0, between(r, 1, 3)), log: [] }));
}
export function seedMediaContacts() {
  const r = rng(137);
  return Array.from({ length: 24 }, (_, i) => ({ id: `MCT-${String(i + 1).padStart(4, "0")}`, name: person(r).name, outlet: pick(r, OUTLETS), type: pick(r, OUTLET_TYPES), beat: pick(r, ["Politics", "National", "Elections", "Economy", "Regional"]), phone: phone(r), email: `reporter${i + 1}@${pick(r, ["news.bd", "media.com", "press.org"])}`, lastContact: dayOf(dateBack(r, 60)) }));
}
export function seedCoverage() {
  const r = rng(139);
  return Array.from({ length: 30 }, (_, i) => ({ id: `COV-${String(i + 1).padStart(4, "0")}`, date: dayOf(dateBack(r, 30)), outlet: pick(r, OUTLETS), headline: pick(r, ["Opposition demands neutral election body", "Party launches nationwide relief drive", "Youth wing rally draws thousands", "Leaders meet farmers in Bogura", "Committee reshuffle in Sylhet", "Chairperson addresses divisional conference", "Analysts weigh party's budget critique"]), sentiment: pick(r, ["Positive", "Positive", "Neutral", "Neutral", "Negative"]), reach: between(r, 20000, 900000) }));
}
export function seedSocialPosts() {
  const r = rng(149);
  return Array.from({ length: 16 }, (_, i) => { const future = chance(r, 0.5); const at = future ? dateAhead(r, 14, 0) : dateBack(r, 14, 1); return { id: `SOC-${String(i + 1).padStart(4, "0")}`, platform: pick(r, ["Facebook", "X", "YouTube", "Instagram", "TikTok"]), text: pick(r, ["Join us Friday at the district convention. #SobarAgeBangladesh", "Relief teams reached 2,400 families in Sunamganj today.", "Chairperson's statement on the budget — full text on our website.", "Youth wing rally highlights 🎥", "Membership renewal is now online. Pay via bKash in 2 minutes."]), scheduledAt: at, status: future ? (chance(r, 0.7) ? "Scheduled" : "Draft") : "Posted", reach: future ? 0 : between(r, 5000, 400000) }; });
}
