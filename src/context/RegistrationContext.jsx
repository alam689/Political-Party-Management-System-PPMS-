/* Front-end store for membership applications. Persists to localStorage so a
   public submission shows up in the admin queue and survives reloads. Swap the
   bodies of these actions for API calls when the backend lands. */
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { seedApplications, appNoFor } from "../data/registration.js";
import { MEMBERS } from "../data/members.js";

const KEY = "ppms-registrations";
const DRAFT_KEY = "ppms-reg-draft";
const Ctx = createContext(null);

const nowIso = () => new Date().toISOString();

export function RegistrationProvider({ children }) {
  const [apps, setApps] = useState(() => {
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed) && parsed.length) return parsed;
      }
    } catch { /* ignore */ }
    return seedApplications();
  });

  useEffect(() => {
    try { localStorage.setItem(KEY, JSON.stringify(apps)); } catch { /* quota — keep in memory */ }
  }, [apps]);

  const update = useCallback((appNo, fn) => {
    setApps((list) => list.map((a) => (a.appNo === appNo ? fn(a) : a)));
  }, []);

  const addNote = useCallback((appNo, text, by = "District Desk", type = "internal") => {
    update(appNo, (a) => ({ ...a, notes: [...a.notes, { at: nowIso(), by, type, text }] }));
  }, [update]);

  /* Potential duplicates against the member directory and other applications. */
  const findDuplicates = useCallback((form, excludeAppNo) => {
    const hits = [];
    const nid = String(form.idNumber || "").trim();
    const mob = String(form.mobile || "").trim();
    const name = String(form.fullName || "").trim().toLowerCase();
    for (const m of MEMBERS) {
      if (mob && m.phone === mob) hits.push({ kind: "member", label: `${m.name} (${m.id})`, match: "Mobile number", ref: m.id });
      else if (name && m.name.toLowerCase() === name) hits.push({ kind: "member", label: `${m.name} (${m.id})`, match: "Same name", ref: m.id, weak: true });
    }
    for (const a of apps) {
      if (a.appNo === excludeAppNo) continue;
      const f = a.form;
      if (nid && f.idNumber === nid) hits.push({ kind: "application", label: `${f.fullName} (${a.appNo})`, match: "ID number", ref: a.appNo });
      else if (mob && f.mobile === mob) hits.push({ kind: "application", label: `${f.fullName} (${a.appNo})`, match: "Mobile number", ref: a.appNo });
      else if (name && f.fullName.toLowerCase() === name && f.dob === form.dob) hits.push({ kind: "application", label: `${f.fullName} (${a.appNo})`, match: "Name and date of birth", ref: a.appNo });
    }
    return hits;
  }, [apps]);

  const submit = useCallback((form, mode = "public") => {
    const year = new Date().getFullYear();
    let created;
    setApps((list) => {
      const seq = list.reduce((mx, a) => {
        const n = Number(String(a.appNo).split("-").pop());
        return Number.isFinite(n) && n > mx ? n : mx;
      }, 4000) + 1;
      created = {
        appNo: appNoFor(year, seq),
        submittedAt: nowIso(),
        mode,
        status: "Pending",
        form: { ...form },
        checks: { identity: false, photo: false, sponsor: false, committee: false, duplicate: false },
        notes: [{ at: nowIso(), by: "System", type: "system", text: mode === "admin" ? "Application entered by an administrator." : "Application submitted online." }],
        memberId: "",
        decidedAt: "",
        reason: "",
      };
      return [created, ...list];
    });
    try { localStorage.removeItem(DRAFT_KEY); } catch { /* ignore */ }
    return created;
  }, []);

  const toggleCheck = useCallback((appNo, key) => {
    update(appNo, (a) => {
      const checks = { ...a.checks, [key]: !a.checks[key] };
      const status = a.status === "Pending" ? "Verifying" : a.status;
      return { ...a, checks, status };
    });
  }, [update]);

  const setStatus = useCallback((appNo, status, { reason = "", by = "District Desk", publicText = "" } = {}) => {
    update(appNo, (a) => ({
      ...a,
      status,
      reason: reason || a.reason,
      decidedAt: status === "Approved" || status === "Rejected" ? nowIso() : a.decidedAt,
      notes: publicText ? [...a.notes, { at: nowIso(), by, type: "public", text: publicText }] : a.notes,
    }));
  }, [update]);

  const approve = useCallback((appNo, by = "District Desk") => {
    let memberId = "";
    setApps((list) => {
      const used = new Set([...MEMBERS.map((m) => m.id), ...list.map((a) => a.memberId).filter(Boolean)]);
      let n = 2026900;
      while (used.has(`BD-${n}`)) n += 1;
      memberId = `BD-${n}`;
      return list.map((a) => a.appNo !== appNo ? a : {
        ...a,
        status: "Approved",
        memberId,
        decidedAt: nowIso(),
        checks: Object.fromEntries(Object.keys(a.checks).map((k) => [k, true])),
        notes: [...a.notes, { at: nowIso(), by, type: "public", text: `Approved. Member ID ${memberId} issued and digital card generated.` }],
      });
    });
    return memberId;
  }, []);

  const reject = useCallback((appNo, reason, by = "District Desk") => {
    setStatus(appNo, "Rejected", { reason, by, publicText: `Rejected: ${reason}` });
  }, [setStatus]);

  const requestInfo = useCallback((appNo, text, by = "District Desk") => {
    setStatus(appNo, "Info Requested", { by, publicText: text });
  }, [setStatus]);

  const resumeVerification = useCallback((appNo, by = "District Desk") => {
    update(appNo, (a) => ({ ...a, status: "Verifying", notes: [...a.notes, { at: nowIso(), by, type: "internal", text: "Verification resumed." }] }));
  }, [update]);

  const updateForm = useCallback((appNo, patch, by = "District Desk") => {
    update(appNo, (a) => ({ ...a, form: { ...a.form, ...patch }, notes: [...a.notes, { at: nowIso(), by, type: "internal", text: "Application details edited." }] }));
  }, [update]);

  const resetDemo = useCallback(() => setApps(seedApplications()), []);

  const value = useMemo(() => ({
    apps, submit, toggleCheck, approve, reject, requestInfo, resumeVerification, addNote, updateForm, findDuplicates, resetDemo,
    getByAppNo: (no) => apps.find((a) => a.appNo.toLowerCase() === String(no || "").trim().toLowerCase()),
  }), [apps, submit, toggleCheck, approve, reject, requestInfo, resumeVerification, addNote, updateForm, findDuplicates, resetDemo]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useRegistrations() {
  const v = useContext(Ctx);
  if (!v) throw new Error("useRegistrations must be used inside RegistrationProvider");
  return v;
}

/* ---- draft helpers (public wizard) ---- */
export function loadDraft() {
  try {
    const raw = localStorage.getItem(DRAFT_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch { return null; }
}
export function saveDraft(form, step) {
  try { localStorage.setItem(DRAFT_KEY, JSON.stringify({ form, step, savedAt: nowIso() })); } catch { /* ignore */ }
}
export function clearDraft() {
  try { localStorage.removeItem(DRAFT_KEY); } catch { /* ignore */ }
}
