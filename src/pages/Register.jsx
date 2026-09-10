import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate, useSearchParams, Link } from "react-router-dom";
import {
  User, Calendar, CreditCard, Phone, Mail, ShieldAlert, MapPin, Building2, Briefcase,
  GraduationCap, Facebook, Linkedin, Users2, ArrowLeft, ArrowRight, Sun, Moon, Home, Hash,
  Save, Send, CheckCircle2, Printer, Search, RotateCcw, ListChecks, Info, Trash2, History,
} from "lucide-react";
import { useTheme } from "../context/ThemeContext.jsx";
import { useRegistrations, loadDraft, saveDraft, clearDraft } from "../context/RegistrationContext.jsx";
import PartyLogo from "../components/PartyLogo.jsx";
import QrCode from "../components/QrCode.jsx";
import Stepper from "../components/registration/Stepper.jsx";
import FileUpload from "../components/registration/FileUpload.jsx";
import ReviewSummary from "../components/registration/ReviewSummary.jsx";
import StatusTimeline from "../components/registration/StatusTimeline.jsx";
import { Field, ComboField, CheckRow, RadioCards, ChipSelect } from "../components/registration/FormFields.jsx";
import { DIVISIONS, DISTRICTS, UPAZILAS, BLOOD_GROUPS, GENDERS, OCCUPATIONS, EDUCATION_LEVELS } from "../data/geo.js";
import {
  EMPTY_FORM, STEPS, MEMBERSHIP_TYPES, CATEGORIES, WING_OPTIONS, WING_RULES, ID_TYPES, MARITAL, RELATIONS, SKILLS,
} from "../data/registration.js";
import { validateStep, validateAll, ageFrom, fmtDateTime } from "../lib/validation.js";

/* ------------------------------------------------------------------ */
/* Address block (present or permanent) with cascading geography      */
/* ------------------------------------------------------------------ */
function AddressBlock({ prefix, form, set, errors, title }) {
  const k = (s) => `${prefix}${s}`;
  const division = form[k("Division")], district = form[k("District")], thana = form[k("Thana")];
  const districtOpts = division ? DISTRICTS[division] || [] : [];
  const thanaOpts = district ? UPAZILAS[district] || [] : [];
  const onDivision = (v) => set({ [k("Division")]: v, [k("District")]: "", [k("Thana")]: "", [k("Union")]: "" });
  const onDistrict = (v) => set({ [k("District")]: v, [k("Thana")]: "", [k("Union")]: "" });
  const onThana = (v) => set({ [k("Thana")]: v, [k("Union")]: "" });
  return (
    <>
      {title && <div className="section-label" style={{ margin: "4px 0 12px" }}>{title}</div>}
      <div className="reg-grid">
        <ComboField label="Division" required options={DIVISIONS} value={division} onChange={onDivision} placeholder="Search division…" icon={MapPin} error={errors[k("Division")]} />
        <ComboField label="District / Zila" required options={districtOpts} value={district} onChange={onDistrict} placeholder={division ? "Search district…" : "Select division first"} disabled={!division} icon={MapPin} error={errors[k("District")]} />
        <ComboField label="Upazila / Thana" required options={thanaOpts} value={thana} onChange={onThana} placeholder={district ? "Search or type thana…" : "Select district first"} disabled={!district} allowCustom icon={Building2} error={errors[k("Thana")]} />
        <ComboField label="Union / Pourashava" required options={[]} value={form[k("Union")]} onChange={(v) => set({ [k("Union")]: v })} placeholder={thana ? "Type union / pourashava…" : "Select thana first"} disabled={!thana} allowCustom icon={Home} error={errors[k("Union")]} />
        <Field label="Village / Ward" icon={Home} required={prefix === "p"} error={errors[k("Village")]}>
          <input value={form[k("Village")]} onChange={(e) => set({ [k("Village")]: e.target.value })} placeholder="Village or ward no." />
        </Field>
        <Field label="Post code" icon={Hash} error={errors[k("PostCode")]}>
          <input value={form[k("PostCode")]} onChange={(e) => set({ [k("PostCode")]: e.target.value })} placeholder="e.g. 1207" inputMode="numeric" maxLength={4} />
        </Field>
        <Field label="Holding / Road / Area" icon={MapPin} span={3}>
          <input value={form[k("Address")]} onChange={(e) => set({ [k("Address")]: e.target.value })} placeholder="House / holding, road, area" />
        </Field>
      </div>
    </>
  );
}

/* ------------------------------------------------------------------ */
export default function Register() {
  const { theme, toggle } = useTheme();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const adminMode = params.get("mode") === "admin";
  const { submit } = useRegistrations();

  const [form, setForm] = useState(EMPTY_FORM);
  const [step, setStep] = useState(1);
  const [maxReached, setMaxReached] = useState(1);
  const [errors, setErrors] = useState({});
  const [errorSteps, setErrorSteps] = useState([]);
  const [draft, setDraft] = useState(() => (adminMode ? null : loadDraft()));
  const [savedAt, setSavedAt] = useState(null);
  const [done, setDone] = useState(null);
  const topRef = useRef(null);

  const dirty = form !== EMPTY_FORM;

  /* set(patchObject) — also clears errors for the touched keys */
  const set = (patch) => {
    setForm((f) => ({ ...f, ...patch }));
    setErrors((e) => {
      const keys = Object.keys(patch).filter((k) => e[k]);
      if (!keys.length) return e;
      const n = { ...e };
      keys.forEach((k) => delete n[k]);
      return n;
    });
  };

  /* auto-save draft (public mode only, and only once the pending-draft banner is resolved) */
  useEffect(() => {
    if (adminMode || done || draft || !dirty) return undefined;
    const t = setTimeout(() => { saveDraft(form, step); setSavedAt(new Date()); }, 600);
    return () => clearTimeout(t);
  }, [form, step, done, draft, dirty, adminMode]);

  const scrollTop = () => topRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });

  const goTo = (n) => { setStep(n); setErrors({}); scrollTop(); };

  const next = () => {
    const e = validateStep(step, form);
    if (Object.keys(e).length) {
      setErrors(e);
      setErrorSteps((s) => Array.from(new Set([...s, step])));
      requestAnimationFrame(() => document.querySelector(".has-error")?.scrollIntoView({ behavior: "smooth", block: "center" }));
      return;
    }
    setErrorSteps((s) => s.filter((x) => x !== step));
    const n = Math.min(step + 1, STEPS.length);
    setStep(n);
    setMaxReached((m) => Math.max(m, n));
    setErrors({});
    scrollTop();
  };

  const back = () => goTo(Math.max(1, step - 1));

  const finish = () => {
    const { byStep } = validateAll(form);
    const bad = Object.keys(byStep).map(Number);
    if (bad.length) {
      setErrorSteps(bad);
      const first = bad[0];
      setStep(first);
      setErrors(byStep[first]);
      scrollTop();
      return;
    }
    const app = submit(form, adminMode ? "admin" : "public");
    clearDraft();
    setDone(app);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const resetAll = () => {
    clearDraft();
    setForm(EMPTY_FORM); setStep(1); setMaxReached(1); setErrors({}); setErrorSteps([]); setDone(null); setSavedAt(null);
  };

  const resumeDraft = () => {
    setForm({ ...EMPTY_FORM, ...draft.form });
    setStep(draft.step || 1);
    setMaxReached(draft.step || 1);
    setDraft(null);
  };
  const discardDraft = () => { clearDraft(); setDraft(null); };

  /* derived helpers */
  const age = ageFrom(form.dob);
  const wingRule = WING_RULES[form.wing] || {};
  const wingWarning = useMemo(() => {
    if (!form.wing || age === null) return "";
    if (wingRule.minAge && age < wingRule.minAge) return `${form.wing} requires a minimum age of ${wingRule.minAge}; applicant is ${age}.`;
    if (wingRule.maxAge && age > wingRule.maxAge) return `${form.wing} accepts applicants up to ${wingRule.maxAge}; applicant is ${age}.`;
    if (wingRule.gender && form.gender && form.gender !== wingRule.gender) return `${form.wing} is open to ${wingRule.gender.toLowerCase()} applicants.`;
    return "";
  }, [form.wing, form.gender, age, wingRule]);

  /* ------------------------------------------------------------ */
  const header = (
    <header className="reg-topbar">
      <PartyLogo size={38} />
      <div className="rt-word">
        <b>PPMS Suite</b>
        <span>{adminMode ? "Admin-assisted registration" : "Membership Registration"}</span>
      </div>
      <div className="rt-spacer" />
      <button className="icon-btn" onClick={toggle} aria-label="Toggle theme">
        {theme === "dark" ? <Sun size={18} /> : <Moon size={18} />}
      </button>
      {adminMode ? (
        <button className="btn btn-ghost" onClick={() => navigate("/members/registration")}><ArrowLeft size={15} /> Back to queue</button>
      ) : (
        <>
          <Link className="btn btn-ghost" to="/register/track"><Search size={15} /> Track application</Link>
          <button className="btn btn-ghost" onClick={() => navigate("/login")}><ArrowLeft size={15} /> Sign in</button>
        </>
      )}
    </header>
  );

  /* ---------------- success screen ---------------- */
  if (done) {
    return (
      <div className="reg-page">
        {header}
        <div className="reg-container">
          <div className="success-card fade-in">
            <div className="success-ic"><CheckCircle2 size={38} /></div>
            <h1>Application submitted</h1>
            <p>Thank you, <b>{done.form.fullName}</b>. Your application is now in the verification queue of <b>{done.form.unitCommittee}</b>. Keep this application number to track progress.</p>
            <div className="success-no">
              <div>
                <label>Application number</label>
                <b>{done.appNo}</b>
                <small>Submitted {fmtDateTime(done.submittedAt)}</small>
              </div>
              <QrCode value={done.appNo} size={92} />
            </div>
            <div className="success-actions">
              <button className="btn btn-primary" onClick={() => navigate(`/register/track?no=${encodeURIComponent(done.appNo)}&m=${encodeURIComponent(done.form.mobile)}`)}><ListChecks size={15} /> Track application</button>
              <button className="btn btn-ghost" onClick={() => window.print()}><Printer size={15} /> Print confirmation</button>
              {adminMode ? (
                <button className="btn btn-ghost" onClick={() => navigate("/members/registration")}><ArrowLeft size={15} /> Back to queue</button>
              ) : (
                <button className="btn btn-ghost" onClick={resetAll}><RotateCcw size={15} /> Register another person</button>
              )}
            </div>
          </div>
          <section className="panel reg-section fade-in">
            <div className="panel-head"><h3><History size={17} /> What happens next</h3></div>
            <div className="panel-body"><StatusTimeline app={done} /></div>
          </section>
        </div>
      </div>
    );
  }

  /* ---------------- wizard ---------------- */
  return (
    <div className="reg-page">
      {header}
      <div className="reg-container" ref={topRef}>
        <div className="reg-hero">
          <h1>{adminMode ? "Register a member" : "Become a member"}</h1>
          <p>{adminMode
            ? "Enter the applicant's details on their behalf. The application still goes through verification and committee approval."
            : "Complete the seven short steps. Your progress is saved on this device, so you can leave and come back."}</p>
        </div>

        {draft && (
          <div className="draft-banner fade-in">
            <Info size={17} />
            <div>
              <b>You have an unfinished application</b>
              <span>Saved {fmtDateTime(draft.savedAt)} · step {draft.step} of {STEPS.length}{draft.form?.fullName ? ` · ${draft.form.fullName}` : ""}</span>
            </div>
            <div className="draft-actions">
              <button className="btn btn-ghost" onClick={discardDraft}><Trash2 size={14} /> Discard</button>
              <button className="btn btn-primary" onClick={resumeDraft}><History size={14} /> Resume</button>
            </div>
          </div>
        )}

        <Stepper steps={STEPS} current={step} maxReached={maxReached} errorSteps={errorSteps} onGo={goTo} />

        <form onSubmit={(e) => { e.preventDefault(); step === STEPS.length ? finish() : next(); }} noValidate>
          {/* 1 — Personal */}
          {step === 1 && (
            <section className="panel reg-section fade-in">
              <div className="panel-head"><h3><span className="step">1</span> Personal details</h3></div>
              <div className="panel-body">
                <div className="reg-grid">
                  <Field label="Full name (English)" icon={User} span={2} required error={errors.fullName}>
                    <input value={form.fullName} onChange={(e) => set({ fullName: e.target.value })} placeholder="As printed on your NID" autoFocus />
                  </Field>
                  <Field label="Full name (Bangla)" icon={User}>
                    <input value={form.fullNameBn} onChange={(e) => set({ fullNameBn: e.target.value })} placeholder="বাংলায় নাম" lang="bn" />
                  </Field>
                  <Field label="Date of birth" icon={Calendar} required error={errors.dob} hint={age !== null && !errors.dob ? `${age} years old` : ""}>
                    <input type="date" value={form.dob} onChange={(e) => set({ dob: e.target.value })} max={new Date().toISOString().slice(0, 10)} />
                  </Field>
                  <ComboField label="Gender" required options={GENDERS} value={form.gender} onChange={(v) => set({ gender: v })} placeholder="Select gender" error={errors.gender} />
                  <ComboField label="Marital status" options={MARITAL} value={form.maritalStatus} onChange={(v) => set({ maritalStatus: v })} placeholder="Select status" />
                  <Field label="Father's name" icon={User} required error={errors.fatherName}>
                    <input value={form.fatherName} onChange={(e) => set({ fatherName: e.target.value })} placeholder="Father's full name" />
                  </Field>
                  <Field label="Mother's name" icon={User} required error={errors.motherName}>
                    <input value={form.motherName} onChange={(e) => set({ motherName: e.target.value })} placeholder="Mother's full name" />
                  </Field>
                  {form.maritalStatus === "Married" ? (
                    <Field label="Spouse's name" icon={User}>
                      <input value={form.spouseName} onChange={(e) => set({ spouseName: e.target.value })} placeholder="Spouse's full name" />
                    </Field>
                  ) : (
                    <ComboField label="Blood group" options={BLOOD_GROUPS} value={form.bloodGroup} onChange={(v) => set({ bloodGroup: v })} placeholder="Select group" />
                  )}
                  {form.maritalStatus === "Married" && (
                    <ComboField label="Blood group" options={BLOOD_GROUPS} value={form.bloodGroup} onChange={(v) => set({ bloodGroup: v })} placeholder="Select group" />
                  )}
                  <ComboField label="ID document" required options={ID_TYPES} value={form.idType} onChange={(v) => set({ idType: v, idNumber: "" })} placeholder="Type" error={errors.idType} />
                  <Field label={`${form.idType || "ID"} number`} icon={CreditCard} span={form.maritalStatus === "Married" ? 1 : 2} required error={errors.idNumber}
                    hint={form.idType === "NID" ? "10, 13 or 17 digits" : form.idType === "Birth Registration" ? "17 digits" : "e.g. AB1234567"}>
                    <input value={form.idNumber} onChange={(e) => set({ idNumber: e.target.value.trim() })} placeholder={form.idType === "Passport" ? "AB1234567" : "Digits only"} inputMode={form.idType === "Passport" ? "text" : "numeric"} />
                  </Field>
                </div>
              </div>
            </section>
          )}

          {/* 2 — Contact */}
          {step === 2 && (
            <section className="panel reg-section fade-in">
              <div className="panel-head"><h3><span className="step">2</span> Contact & emergency</h3></div>
              <div className="panel-body">
                <div className="reg-grid">
                  <Field label="Mobile number" icon={Phone} required error={errors.mobile} hint="Used for OTP verification and updates">
                    <input type="tel" value={form.mobile} onChange={(e) => set({ mobile: e.target.value.replace(/\s/g, "") })} placeholder="01XXXXXXXXX" inputMode="numeric" maxLength={11} autoFocus />
                  </Field>
                  <Field label="Alternate mobile" icon={Phone} error={errors.altMobile}>
                    <input type="tel" value={form.altMobile} onChange={(e) => set({ altMobile: e.target.value.replace(/\s/g, "") })} placeholder="Optional" inputMode="numeric" maxLength={11} />
                  </Field>
                  <Field label="Email address" icon={Mail} error={errors.email}>
                    <input type="email" value={form.email} onChange={(e) => set({ email: e.target.value.trim() })} placeholder="you@email.com" />
                  </Field>
                  <Field label="Emergency contact name" icon={ShieldAlert} required error={errors.emergencyName}>
                    <input value={form.emergencyName} onChange={(e) => set({ emergencyName: e.target.value })} placeholder="Relative / guardian" />
                  </Field>
                  <ComboField label="Relationship" required options={RELATIONS} value={form.emergencyRelation} onChange={(v) => set({ emergencyRelation: v })} placeholder="Select" error={errors.emergencyRelation} />
                  <Field label="Emergency contact number" icon={Phone} required error={errors.emergencyPhone}>
                    <input type="tel" value={form.emergencyPhone} onChange={(e) => set({ emergencyPhone: e.target.value.replace(/\s/g, "") })} placeholder="01XXXXXXXXX" inputMode="numeric" maxLength={11} />
                  </Field>
                </div>
              </div>
            </section>
          )}

          {/* 3 — Address */}
          {step === 3 && (
            <section className="panel reg-section fade-in">
              <div className="panel-head"><h3><span className="step">3</span> Address</h3></div>
              <div className="panel-body">
                <AddressBlock prefix="p" form={form} set={set} errors={errors} title="Present address" />
                <div style={{ margin: "18px 0 14px" }}>
                  <CheckRow checked={form.sameAsPresent} onChange={(v) => set({ sameAsPresent: v })}>Permanent address is the same as present address</CheckRow>
                </div>
                {!form.sameAsPresent && <AddressBlock prefix="m" form={form} set={set} errors={errors} title="Permanent address" />}
              </div>
            </section>
          )}

          {/* 4 — Occupation & skills */}
          {step === 4 && (
            <section className="panel reg-section fade-in">
              <div className="panel-head"><h3><span className="step">4</span> Occupation, education & skills</h3></div>
              <div className="panel-body">
                <div className="reg-grid">
                  <ComboField label="Occupation" required options={OCCUPATIONS} value={form.occupation} onChange={(v) => set({ occupation: v })} placeholder="Search occupation…" allowCustom error={errors.occupation} />
                  <Field label="Designation / Employer" icon={Briefcase} span={2}>
                    <input value={form.employer} onChange={(e) => set({ employer: e.target.value })} placeholder="e.g. Teacher, ABC School" />
                  </Field>
                  <ComboField label="Highest education" required options={EDUCATION_LEVELS} value={form.education} onChange={(v) => set({ education: v })} placeholder="Select level" error={errors.education} />
                  <Field label="Institution" icon={GraduationCap} span={2} required={!!wingRule.requiresInstitution} error={errors.institution} hint={wingRule.requiresInstitution ? "Required for the student wing" : ""}>
                    <input value={form.institution} onChange={(e) => set({ institution: e.target.value })} placeholder="School / college / university" />
                  </Field>
                </div>
                <div className="section-label" style={{ margin: "20px 0 10px" }}>Skills you can offer the party <span className="pill tone-teal" style={{ marginLeft: 8 }}>Optional · up to 6</span></div>
                <ChipSelect options={SKILLS} value={form.skills} onChange={(v) => set({ skills: v })} max={6} />
                <div className="section-label" style={{ margin: "20px 0 12px" }}>Social media <span className="pill tone-teal" style={{ marginLeft: 8 }}>Optional</span></div>
                <div className="reg-grid">
                  <Field label="Facebook" icon={Facebook}><input value={form.facebook} onChange={(e) => set({ facebook: e.target.value })} placeholder="facebook.com/username" /></Field>
                  <Field label="X (Twitter)" icon={Users2}><input value={form.twitter} onChange={(e) => set({ twitter: e.target.value })} placeholder="@username" /></Field>
                  <Field label="LinkedIn" icon={Linkedin}><input value={form.linkedin} onChange={(e) => set({ linkedin: e.target.value })} placeholder="linkedin.com/in/username" /></Field>
                </div>
              </div>
            </section>
          )}

          {/* 5 — Party affiliation */}
          {step === 5 && (
            <section className="panel reg-section fade-in">
              <div className="panel-head"><h3><span className="step">5</span> Party affiliation</h3></div>
              <div className="panel-body">
                <div className="section-label" style={{ margin: "4px 0 10px" }}>Application type</div>
                <RadioCards options={MEMBERSHIP_TYPES} value={form.membershipType} onChange={(v) => set({ membershipType: v })} error={errors.membershipType} />

                <div className="section-label" style={{ margin: "20px 0 10px" }}>Membership category</div>
                <RadioCards options={CATEGORIES} value={form.category} onChange={(v) => set({ category: v })} columns={4} error={errors.category} />

                <div className="reg-grid" style={{ marginTop: 20 }}>
                  <ComboField label="Organisation" required options={WING_OPTIONS} value={form.wing} onChange={(v) => set({ wing: v })} placeholder="Main party or a wing"
                    error={errors.wing || wingWarning} hint={wingRule.note || "The main party or one of its wings"} />
                  <Field label="Applying through (ward / unit committee)" icon={Building2} span={2} required error={errors.unitCommittee} hint="The local committee that will recommend you">
                    <input value={form.unitCommittee} onChange={(e) => set({ unitCommittee: e.target.value })} placeholder={form.pThana ? `e.g. ${form.pThana} Ward 3 Committee` : "e.g. Dhamrai Ward 3 Committee"} />
                  </Field>
                  <Field label="Sponsor member ID" icon={CreditCard} error={errors.sponsorId} hint="An existing member who vouches for you">
                    <input value={form.sponsorId} onChange={(e) => set({ sponsorId: e.target.value.toUpperCase().trim() })} placeholder="BD-2026137" />
                  </Field>
                  <Field label="Sponsor name" icon={User} span={2}>
                    <input value={form.sponsorName} onChange={(e) => set({ sponsorName: e.target.value })} placeholder="Sponsor's full name" />
                  </Field>
                  {form.membershipType !== "New" && (
                    <Field label="Previous member ID" icon={CreditCard} required error={errors.previousMemberId}>
                      <input value={form.previousMemberId} onChange={(e) => set({ previousMemberId: e.target.value.toUpperCase().trim() })} placeholder="BD-2026137" />
                    </Field>
                  )}
                  <Field label="Previous positions held in the party" icon={Briefcase} span={form.membershipType !== "New" ? 2 : 3} multiline>
                    <textarea rows={2} value={form.previousPositions} onChange={(e) => set({ previousPositions: e.target.value })} placeholder="e.g. Organising Secretary, Ward 3 (2019–2022)" />
                  </Field>
                </div>

                <div style={{ margin: "16px 0 10px" }}>
                  <CheckRow checked={form.otherPartyBefore} onChange={(v) => set({ otherPartyBefore: v, otherPartyName: v ? form.otherPartyName : "" })}>I have previously been a member of another political party</CheckRow>
                </div>
                <div className="reg-grid">
                  {form.otherPartyBefore && (
                    <Field label="Previous party" icon={Users2} required error={errors.otherPartyName}>
                      <input value={form.otherPartyName} onChange={(e) => set({ otherPartyName: e.target.value })} placeholder="Party name and years" />
                    </Field>
                  )}
                  <Field label="Political history / statement" icon={History} span={form.otherPartyBefore ? 2 : 3} multiline>
                    <textarea rows={3} value={form.politicalHistory} onChange={(e) => set({ politicalHistory: e.target.value })} placeholder="Briefly describe your political involvement and why you want to join (optional)" />
                  </Field>
                </div>
              </div>
            </section>
          )}

          {/* 6 — Documents */}
          {step === 6 && (
            <section className="panel reg-section fade-in">
              <div className="panel-head"><h3><span className="step">6</span> Documents</h3></div>
              <div className="panel-body">
                <p className="reg-help">Upload clear images. They are reduced in size on your device before being stored.</p>
                <div className="upload-grid">
                  <FileUpload label="Recent photograph" shape="photo" required value={form.photo} onChange={(v) => set({ photo: v })} error={errors.photo} hint="Passport-style, plain background" />
                  <FileUpload label={`${form.idType} — front`} required value={form.idFront} onChange={(v) => set({ idFront: v })} error={errors.idFront} />
                  <FileUpload label={`${form.idType} — back`} required={form.idType === "NID"} value={form.idBack} onChange={(v) => set({ idBack: v })} error={errors.idBack} hint={form.idType === "NID" ? "Required for NID" : "Optional"} />
                  <FileUpload label="Signature" value={form.signature} onChange={(v) => set({ signature: v })} hint="Optional · sign on white paper and photograph it" />
                </div>
              </div>
            </section>
          )}

          {/* 7 — Review */}
          {step === 7 && (
            <>
              <section className="panel reg-section fade-in">
                <div className="panel-head"><h3><span className="step">7</span> Review your application</h3><span className="pill tone-blue">{form.wing}</span></div>
                <div className="panel-body">
                  <ReviewSummary form={form} onEdit={goTo} />
                </div>
              </section>
              <section className="panel reg-section fade-in">
                <div className="panel-head"><h3><ListChecks size={17} /> Declarations</h3></div>
                <div className="panel-body consent-list">
                  <CheckRow checked={form.consentAccuracy} onChange={(v) => set({ consentAccuracy: v })} error={errors.consentAccuracy}>I declare that the information provided is true and complete. I understand that false information can lead to cancellation of membership.</CheckRow>
                  <CheckRow checked={form.consentConstitution} onChange={(v) => set({ consentConstitution: v })} error={errors.consentConstitution}>I have read and accept the party constitution, code of conduct and membership rules.</CheckRow>
                  <CheckRow checked={form.consentData} onChange={(v) => set({ consentData: v })} error={errors.consentData}>I consent to the party storing and processing my personal data for membership purposes and contacting me by SMS, email and app notifications.</CheckRow>
                </div>
              </section>
            </>
          )}

          {/* bottom navigation */}
          <div className="wiz-nav">
            <button type="button" className="btn btn-ghost" onClick={back} disabled={step === 1}><ArrowLeft size={15} /> Back</button>
            <div className="wiz-status">
              {!adminMode && savedAt && <span><Save size={13} /> Draft saved {savedAt.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" })}</span>}
              {errorSteps.length > 0 && <span className="wiz-err">Fix highlighted fields in step{errorSteps.length > 1 ? "s" : ""} {errorSteps.join(", ")}</span>}
            </div>
            {step < STEPS.length ? (
              <button type="submit" className="btn btn-primary">Continue <ArrowRight size={15} /></button>
            ) : (
              <button type="submit" className="btn btn-primary" style={{ height: 46, padding: "0 22px" }}><Send size={16} /> Submit application</button>
            )}
          </div>
        </form>
      </div>
    </div>
  );
}
