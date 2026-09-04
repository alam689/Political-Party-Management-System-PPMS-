/* Client-side validation for the registration wizard. Pure functions so the
   same rules can be unit-tested and reused by the admin-assisted form. */
import { WING_RULES } from "../data/registration.js";

export const isMobile = (v) => /^01[3-9]\d{8}$/.test(String(v || "").trim());
export const isEmail = (v) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(String(v || "").trim());
export const isPostCode = (v) => /^\d{4}$/.test(String(v || "").trim());
export const isMemberId = (v) => /^BD-\d{7}$/i.test(String(v || "").trim());

export function isIdNumber(type, v) {
  const s = String(v || "").trim();
  if (type === "NID") return /^(\d{10}|\d{13}|\d{17})$/.test(s);
  if (type === "Birth Registration") return /^\d{17}$/.test(s);
  if (type === "Passport") return /^[A-Z]{1,2}\d{7}$/i.test(s);
  return s.length > 5;
}

export function ageFrom(dob) {
  if (!dob) return null;
  const d = new Date(dob);
  if (Number.isNaN(d.getTime())) return null;
  const now = new Date();
  let age = now.getFullYear() - d.getFullYear();
  const m = now.getMonth() - d.getMonth();
  if (m < 0 || (m === 0 && now.getDate() < d.getDate())) age -= 1;
  return age;
}

const req = (e, key, val, msg = "Required") => {
  if (val === undefined || val === null || String(val).trim() === "") e[key] = msg;
};

/* Step numbers are 1-based and match STEPS in data/registration.js */
export function validateStep(step, f) {
  const e = {};
  switch (step) {
    case 1: {
      req(e, "fullName", f.fullName);
      if (f.fullName && f.fullName.trim().length < 3) e.fullName = "Enter the full name";
      req(e, "dob", f.dob);
      const age = ageFrom(f.dob);
      if (f.dob && (age === null || age < 0 || age > 110)) e.dob = "Enter a valid date of birth";
      req(e, "gender", f.gender);
      req(e, "fatherName", f.fatherName);
      req(e, "motherName", f.motherName);
      req(e, "idType", f.idType);
      req(e, "idNumber", f.idNumber);
      if (f.idNumber && !isIdNumber(f.idType, f.idNumber)) {
        e.idNumber = f.idType === "NID" ? "NID must be 10, 13 or 17 digits"
          : f.idType === "Birth Registration" ? "Birth registration number is 17 digits"
          : "Passport looks like AB1234567";
      }
      break;
    }
    case 2: {
      req(e, "mobile", f.mobile);
      if (f.mobile && !isMobile(f.mobile)) e.mobile = "Use a Bangladeshi mobile number, e.g. 017XXXXXXXX";
      if (f.altMobile && !isMobile(f.altMobile)) e.altMobile = "Invalid mobile number";
      if (f.altMobile && f.altMobile === f.mobile) e.altMobile = "Alternate number must differ";
      if (f.email && !isEmail(f.email)) e.email = "Invalid email address";
      req(e, "emergencyName", f.emergencyName);
      req(e, "emergencyRelation", f.emergencyRelation);
      req(e, "emergencyPhone", f.emergencyPhone);
      if (f.emergencyPhone && !isMobile(f.emergencyPhone)) e.emergencyPhone = "Invalid mobile number";
      if (f.emergencyPhone && f.emergencyPhone === f.mobile) e.emergencyPhone = "Emergency contact must be a different number";
      break;
    }
    case 3: {
      req(e, "pDivision", f.pDivision);
      req(e, "pDistrict", f.pDistrict);
      req(e, "pThana", f.pThana);
      req(e, "pUnion", f.pUnion);
      req(e, "pVillage", f.pVillage);
      if (f.pPostCode && !isPostCode(f.pPostCode)) e.pPostCode = "Post code is 4 digits";
      if (!f.sameAsPresent) {
        req(e, "mDivision", f.mDivision);
        req(e, "mDistrict", f.mDistrict);
        req(e, "mThana", f.mThana);
        req(e, "mUnion", f.mUnion);
        if (f.mPostCode && !isPostCode(f.mPostCode)) e.mPostCode = "Post code is 4 digits";
      }
      break;
    }
    case 4: {
      req(e, "occupation", f.occupation);
      req(e, "education", f.education);
      const rule = WING_RULES[f.wing] || {};
      if (rule.requiresInstitution && !String(f.institution || "").trim()) e.institution = "Student wing requires your institution";
      break;
    }
    case 5: {
      req(e, "membershipType", f.membershipType);
      req(e, "category", f.category);
      req(e, "wing", f.wing);
      const rule = WING_RULES[f.wing] || {};
      const age = ageFrom(f.dob);
      if (age !== null) {
        if (rule.minAge && age < rule.minAge) e.wing = `${f.wing} requires a minimum age of ${rule.minAge} (applicant is ${age})`;
        if (rule.maxAge && age > rule.maxAge) e.wing = `${f.wing} accepts applicants up to ${rule.maxAge} (applicant is ${age})`;
      }
      if (rule.gender && f.gender && f.gender !== rule.gender) e.wing = `${f.wing} is open to ${rule.gender.toLowerCase()} applicants`;
      if (!e.wing && rule.requiresInstitution && !String(f.institution || "").trim()) e.wing = `${f.wing} requires your institution — add it under Occupation (step 4)`;
      if (f.sponsorId && !isMemberId(f.sponsorId)) e.sponsorId = "Member ID looks like BD-2026137";
      if (f.membershipType !== "New") {
        req(e, "previousMemberId", f.previousMemberId, "Enter the previous member ID");
        if (f.previousMemberId && !isMemberId(f.previousMemberId)) e.previousMemberId = "Member ID looks like BD-2026137";
      }
      if (f.otherPartyBefore) req(e, "otherPartyName", f.otherPartyName, "Name the previous party");
      req(e, "unitCommittee", f.unitCommittee, "Name the ward / unit committee you are applying through");
      break;
    }
    case 6: {
      if (!f.photo) e.photo = "A recent photo is required";
      if (!f.idFront) e.idFront = "Front side of the ID is required";
      if (f.idType === "NID" && !f.idBack) e.idBack = "Back side of the NID is required";
      break;
    }
    case 7: {
      if (!f.consentAccuracy) e.consentAccuracy = "Please confirm";
      if (!f.consentConstitution) e.consentConstitution = "Please confirm";
      if (!f.consentData) e.consentData = "Please confirm";
      break;
    }
    default:
      break;
  }
  return e;
}

export function validateAll(f) {
  const all = {};
  const byStep = {};
  for (let s = 1; s <= 7; s++) {
    const e = validateStep(s, f);
    if (Object.keys(e).length) byStep[s] = e;
    Object.assign(all, e);
  }
  return { errors: all, byStep };
}

export const fmtDate = (iso) => {
  if (!iso) return "—";
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? iso : d.toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });
};
export const fmtDateTime = (iso) => {
  if (!iso) return "—";
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? iso : d.toLocaleString("en-GB", { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });
};
export const initialsOf = (name = "") =>
  name.trim().split(/\s+/).slice(0, 2).map((p) => p[0] || "").join("").toUpperCase() || "?";
