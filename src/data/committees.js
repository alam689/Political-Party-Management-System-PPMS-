/* =====================================================================
   Committee & Organogram domain data — Bangladesh party structure.
   Metadata-driven: Committee Type × Administrative Scope × Position
   hierarchy, so the same engine serves National → Ward → Unit and all
   wings/affiliates without code changes.
   ===================================================================== */

/* Administrative scopes, national → grassroots */
export const SCOPES = [
  "National", "Divisional", "District", "Metropolitan", "City Corporation",
  "Upazila / Thana", "Pourashava", "Union", "Ward", "Village / Unit",
  "College", "University", "Overseas",
];

/* Configurable committee types */
export const COMMITTEE_TYPES = [
  { name: "Standing Committee", scope: "National", committees: 1, members: 19 },
  { name: "National Executive Committee", scope: "National", committees: 1, members: 502 },
  { name: "Advisory Council", scope: "National", committees: 1, members: 73 },
  { name: "Divisional Committee", scope: "Divisional", committees: 8, members: 640 },
  { name: "District Committee", scope: "District", committees: 64, members: 4864 },
  { name: "Metropolitan Committee", scope: "Metropolitan", committees: 12, members: 1080 },
  { name: "Upazila / Thana Committee", scope: "Upazila / Thana", committees: 495, members: 17820 },
  { name: "Pourashava Committee", scope: "Pourashava", committees: 329, members: 8225 },
  { name: "Union Committee", scope: "Union", committees: 4571, members: 68565 },
  { name: "Ward Committee", scope: "Ward", committees: 40342, members: 403420 },
  { name: "Village / Unit Committee", scope: "Village / Unit", committees: 87310, members: 611170 },
  { name: "College Committee", scope: "College", committees: 1842, members: 33156 },
  { name: "University Committee", scope: "University", committees: 152, members: 4104 },
  { name: "Overseas Committee", scope: "Overseas", committees: 46, members: 2760 },
];

/* Master position list — each committee type enables only what it needs */
export const POSITIONS = [
  { order: 1, name: "Chairperson" },
  { order: 2, name: "Acting Chairperson" },
  { order: 3, name: "President" },
  { order: 4, name: "Senior Vice President" },
  { order: 5, name: "Vice President" },
  { order: 6, name: "Secretary General" },
  { order: 7, name: "General Secretary" },
  { order: 8, name: "Joint Secretary General" },
  { order: 9, name: "Joint Secretary" },
  { order: 10, name: "Organizing Secretary" },
  { order: 11, name: "Office Secretary" },
  { order: 12, name: "Finance Secretary" },
  { order: 13, name: "Publicity Secretary" },
  { order: 14, name: "Cultural Secretary" },
  { order: 15, name: "Sports Secretary" },
  { order: 16, name: "Executive Member" },
  { order: 17, name: "Member" },
];

/* Sample organogram for the National body (drives the tree component) */
export const NATIONAL_ORGANOGRAM = {
  role: "Chairperson",
  name: "Party Chairperson",
  children: [
    {
      role: "Secretary General",
      name: "Central Secretariat",
      children: [
        { role: "Sr. Joint Secretary General", name: "Coordination" },
        { role: "Joint Secretary General", name: "Field Operations" },
        { role: "Organizing Secretary", name: "8 Divisions" },
      ],
    },
    {
      role: "Senior Vice Chairman",
      name: "Policy & Strategy",
      children: [
        { role: "Department Secretary", name: "Finance" },
        { role: "Department Secretary", name: "Publicity" },
        { role: "Department Secretary", name: "International" },
      ],
    },
    {
      role: "Standing Committee",
      name: "19 Members",
      children: [
        { role: "Advisory Council", name: "73 Members" },
        { role: "Executive Committee", name: "502 Members" },
      ],
    },
  ],
};

/* Committee lifecycle stages */
export const LIFECYCLE = [
  "Formation", "Approval", "Effective", "In Tenure", "Renewal Due",
  "Dissolution", "Archived",
];
