import { useEffect, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { ArrowLeft, Sun, Moon, Search, Hash, Phone, UserPlus, CreditCard, X } from "lucide-react";
import { createPortal } from "react-dom";
import { useTheme } from "../context/ThemeContext.jsx";
import { useRegistrations } from "../context/RegistrationContext.jsx";
import PartyLogo from "../components/PartyLogo.jsx";
import MemberCard from "../components/MemberCard.jsx";
import StatusTimeline from "../components/registration/StatusTimeline.jsx";
import { Field } from "../components/registration/FormFields.jsx";
import { APP_STATUS_TONE } from "../data/registration.js";
import { initialsOf } from "../lib/validation.js";

/* Public page: look up an application by number + mobile and show progress. */
export default function TrackApplication() {
  const { theme, toggle } = useTheme();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const { getByAppNo } = useRegistrations();
  const [no, setNo] = useState(params.get("no") || "");
  const [mobile, setMobile] = useState(params.get("m") || "");
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");
  const [card, setCard] = useState(false);

  const lookup = (n = no, m = mobile) => {
    setError(""); setResult(null);
    const app = getByAppNo(n);
    if (!app) { setError("No application found with that number. Check the number printed on your confirmation."); return; }
    const last4 = String(m || "").replace(/\D/g, "").slice(-4);
    if (!last4 || !app.form.mobile.endsWith(last4)) { setError("The mobile number does not match this application."); return; }
    setResult(app);
  };

  useEffect(() => {
    if (params.get("no") && params.get("m")) lookup(params.get("no"), params.get("m"));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const f = result?.form;
  const member = result?.status === "Approved" && f ? {
    id: result.memberId, name: f.fullName, initials: initialsOf(f.fullName), category: f.category,
    wing: f.wing === "Main Party" ? "Main" : f.wing, district: f.pDistrict, blood: f.bloodGroup || "—",
    joined: String(new Date(result.decidedAt).getFullYear()), validTill: String(new Date(result.decidedAt).getFullYear() + 1),
  } : null;

  return (
    <div className="reg-page">
      <header className="reg-topbar">
        <PartyLogo size={38} />
        <div className="rt-word"><b>PPMS Suite</b><span>Track your application</span></div>
        <div className="rt-spacer" />
        <button className="icon-btn" onClick={toggle} aria-label="Toggle theme">{theme === "dark" ? <Sun size={18} /> : <Moon size={18} />}</button>
        <Link className="btn btn-ghost" to="/register"><UserPlus size={15} /> New application</Link>
        <button className="btn btn-ghost" onClick={() => navigate("/login")}><ArrowLeft size={15} /> Sign in</button>
      </header>

      <div className="reg-container" style={{ maxWidth: 760 }}>
        <div className="reg-hero">
          <h1>Track your application</h1>
          <p>Enter your application number and the mobile number you registered with.</p>
        </div>

        <section className="panel reg-section">
          <div className="panel-body">
            <form onSubmit={(e) => { e.preventDefault(); lookup(); }} noValidate>
              <div className="track-grid">
                <Field label="Application number" icon={Hash} required>
                  <input value={no} onChange={(e) => setNo(e.target.value.toUpperCase())} placeholder="APP-2026-004217" autoFocus />
                </Field>
                <Field label="Mobile number" icon={Phone} required hint="Full number or the last 4 digits">
                  <input value={mobile} onChange={(e) => setMobile(e.target.value)} placeholder="01XXXXXXXXX" inputMode="numeric" />
                </Field>
                <button type="submit" className="btn btn-primary" style={{ height: 46 }}><Search size={15} /> Check status</button>
              </div>
            </form>
            {error && <div className="note-box rose" style={{ marginTop: 14 }}>{error}</div>}
          </div>
        </section>

        {result && (
          <section className="panel reg-section fade-in">
            <div className="panel-head">
              <h3>{f.fullName} · {result.appNo}</h3>
              <span className={`pill tone-${APP_STATUS_TONE[result.status]}`}>{result.status}</span>
            </div>
            <div className="panel-body">
              <StatusTimeline app={result} />
              {result.status === "Approved" && (
                <div style={{ marginTop: 18, display: "flex", gap: 10, flexWrap: "wrap" }}>
                  <button className="btn btn-primary" onClick={() => setCard(true)}><CreditCard size={15} /> View my digital card</button>
                  <button className="btn btn-ghost" onClick={() => navigate("/login")}>Sign in to the member app</button>
                </div>
              )}
              {result.status === "Info Requested" && (
                <div className="note-box violet" style={{ marginTop: 16 }}>
                  The registration desk needs more information. Reply through your local committee or the contact number on the confirmation, quoting {result.appNo}.
                </div>
              )}
              {result.status === "Rejected" && (
                <div style={{ marginTop: 16 }}>
                  <Link className="btn btn-ghost" to="/register"><UserPlus size={15} /> Submit a new application</Link>
                </div>
              )}
            </div>
          </section>
        )}
      </div>

      {card && member && createPortal(
        <div className="modal-overlay" onMouseDown={() => setCard(false)}>
          <div className="modal" onMouseDown={(e) => e.stopPropagation()}>
            <button className="modal-close" onClick={() => setCard(false)} aria-label="Close"><X size={18} /></button>
            <MemberCard member={member} />
          </div>
        </div>,
        document.body
      )}
    </div>
  );
}
