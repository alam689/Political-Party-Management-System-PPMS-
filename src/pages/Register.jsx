import { useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  User, Calendar, Droplet, CreditCard, Phone, Mail, ShieldAlert,
  MapPin, Building2, Briefcase, GraduationCap, Facebook, Linkedin,
  Users2, UserPlus, ArrowLeft, Sun, Moon, Home, Hash,
} from "lucide-react";
import { useTheme } from "../context/ThemeContext.jsx";
import PartyLogo from "../components/PartyLogo.jsx";
import SearchableSelect from "../components/SearchableSelect.jsx";
import {
  DIVISIONS, DISTRICTS, UPAZILAS, BLOOD_GROUPS, GENDERS, OCCUPATIONS, EDUCATION_LEVELS,
} from "../data/geo.js";

/* small labelled field wrapper for native inputs */
function Field({ label, icon: Icon, span, children }) {
  return (
    <div className={`field ${span ? `span-${span}` : ""}`} style={{ margin: 0 }}>
      <label>{label}</label>
      <div className="input">{Icon && <Icon size={17} />}{children}</div>
    </div>
  );
}

/* labelled searchable combobox */
function ComboField({ label, span, ...rest }) {
  return (
    <div className={`field ${span ? `span-${span}` : ""}`} style={{ margin: 0 }}>
      <label>{label}</label>
      <SearchableSelect {...rest} />
    </div>
  );
}

export default function Register() {
  const { theme, toggle } = useTheme();
  const navigate = useNavigate();

  // cascading geography
  const [division, setDivision] = useState("");
  const [district, setDistrict] = useState("");
  const [thana, setThana] = useState("");
  const [union, setUnion] = useState("");

  const districtOpts = division ? DISTRICTS[division] || [] : [];
  const thanaOpts = district ? UPAZILAS[district] || [] : [];

  const onDivision = (v) => { setDivision(v); setDistrict(""); setThana(""); setUnion(""); };
  const onDistrict = (v) => { setDistrict(v); setThana(""); setUnion(""); };
  const onThana = (v) => { setThana(v); setUnion(""); };

  const submit = (e) => { e.preventDefault(); navigate("/"); };

  return (
    <div className="reg-page">
      <header className="reg-topbar">
        <PartyLogo size={38} />
        <div className="rt-word">
          <b>PPMS Suite</b>
          <span>Membership Registration</span>
        </div>
        <div className="rt-spacer" />
        <button className="icon-btn" onClick={toggle} aria-label="Toggle theme">
          {theme === "dark" ? <Sun size={18} /> : <Moon size={18} />}
        </button>
        <button className="btn btn-ghost" onClick={() => navigate("/login")}>
          <ArrowLeft size={15} /> Sign in
        </button>
      </header>

      <div className="reg-container">
        <div className="reg-hero">
          <h1>Become a member</h1>
          <p>Complete your details to register. Applications go through NID verification and committee approval before activation.</p>
        </div>

        <form onSubmit={submit}>
          {/* 1 — Personal Details */}
          <section className="panel reg-section">
            <div className="panel-head"><h3><span className="step">1</span> Personal Details</h3></div>
            <div className="panel-body">
              <div className="reg-grid">
                <Field label="Full name" icon={User} span={2}>
                  <input type="text" placeholder="e.g. Kamal Hossain" required />
                </Field>
                <Field label="Date of birth" icon={Calendar}>
                  <input type="date" />
                </Field>
                <Field label="Father's name" icon={User}>
                  <input type="text" placeholder="Father's full name" />
                </Field>
                <Field label="Mother's name" icon={User}>
                  <input type="text" placeholder="Mother's full name" />
                </Field>
                <ComboField label="Gender" options={GENDERS} placeholder="Select gender" />
                <ComboField label="Blood group" options={BLOOD_GROUPS} placeholder="Select group" />
                <Field label="NID / Birth Reg. No." icon={CreditCard} span={2}>
                  <input type="text" placeholder="10 / 13 / 17-digit number" inputMode="numeric" />
                </Field>
              </div>
            </div>
          </section>

          {/* 2 — Contact & Emergency */}
          <section className="panel reg-section">
            <div className="panel-head"><h3><span className="step">2</span> Contact & Emergency</h3></div>
            <div className="panel-body">
              <div className="reg-grid">
                <Field label="Mobile number" icon={Phone}>
                  <input type="tel" placeholder="01XXXXXXXXX" required />
                </Field>
                <Field label="Email address" icon={Mail} span={2}>
                  <input type="email" placeholder="you@email.com" />
                </Field>
                <Field label="Emergency contact name" icon={ShieldAlert}>
                  <input type="text" placeholder="Relative / guardian" />
                </Field>
                <Field label="Emergency contact number" icon={Phone}>
                  <input type="tel" placeholder="01XXXXXXXXX" />
                </Field>
              </div>
            </div>
          </section>

          {/* 3 — Address (cascading, searchable) */}
          <section className="panel reg-section">
            <div className="panel-head"><h3><span className="step">3</span> Address</h3></div>
            <div className="panel-body">
              <div className="reg-grid">
                <ComboField
                  label="Division" options={DIVISIONS} value={division} onChange={onDivision}
                  placeholder="Search division…" icon={MapPin}
                />
                <ComboField
                  label="District / Zila" options={districtOpts} value={district} onChange={onDistrict}
                  placeholder={division ? "Search district…" : "Select division first"}
                  disabled={!division} icon={MapPin}
                />
                <ComboField
                  label="Upazila / Thana" options={thanaOpts} value={thana} onChange={onThana}
                  placeholder={district ? "Search or type thana…" : "Select district first"}
                  disabled={!district} allowCustom icon={Building2}
                />
                <ComboField
                  label="Union / Pourashava" options={[]} value={union} onChange={setUnion}
                  placeholder={thana ? "Type union / pourashava…" : "Select thana first"}
                  disabled={!thana} allowCustom icon={Home}
                />
                <Field label="Village / Ward" icon={Home}>
                  <input type="text" placeholder="Village or ward no." />
                </Field>
                <Field label="Post code" icon={Hash}>
                  <input type="text" placeholder="e.g. 1207" inputMode="numeric" />
                </Field>
                <Field label="Holding / Road / Area" icon={MapPin} span={3}>
                  <input type="text" placeholder="House / holding, road, area" />
                </Field>
              </div>
            </div>
          </section>

          {/* 4 — Occupation & Education */}
          <section className="panel reg-section">
            <div className="panel-head"><h3><span className="step">4</span> Occupation & Education</h3></div>
            <div className="panel-body">
              <div className="reg-grid">
                <ComboField label="Occupation" options={OCCUPATIONS} placeholder="Search occupation…" allowCustom />
                <Field label="Designation / Employer" icon={Briefcase} span={2}>
                  <input type="text" placeholder="e.g. Teacher, ABC School" />
                </Field>
                <ComboField label="Highest education" options={EDUCATION_LEVELS} placeholder="Select level" span={1} />
                <Field label="Institution" icon={GraduationCap} span={2}>
                  <input type="text" placeholder="School / college / university" />
                </Field>
              </div>
            </div>
          </section>

          {/* 5 — Social Media (optional) */}
          <section className="panel reg-section">
            <div className="panel-head"><h3><span className="step">5</span> Social Media <span className="pill tone-teal" style={{ marginLeft: 8 }}>Optional</span></h3></div>
            <div className="panel-body">
              <div className="reg-grid">
                <Field label="Facebook" icon={Facebook}>
                  <input type="text" placeholder="facebook.com/username" />
                </Field>
                <Field label="X (Twitter)" icon={Users2}>
                  <input type="text" placeholder="@username" />
                </Field>
                <Field label="LinkedIn" icon={Linkedin}>
                  <input type="text" placeholder="linkedin.com/in/username" />
                </Field>
              </div>
            </div>
          </section>

          <div className="reg-actions">
            <label className="reg-consent">
              <input type="checkbox" defaultChecked required />
              I confirm the information is accurate and accept the party constitution & data policy.
            </label>
            <button type="submit" className="btn btn-primary" style={{ height: 46, padding: "0 22px" }}>
              <UserPlus size={17} /> Create membership
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
