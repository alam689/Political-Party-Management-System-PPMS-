import { useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Mail, Lock, Eye, EyeOff, ArrowRight, Sun, Moon, UserPlus,
  Users, Network, Megaphone, HandCoins, Vote, Sparkles, BarChart3, Flag,
} from "lucide-react";
import { useTheme } from "../context/ThemeContext.jsx";
import PartyLogo from "../components/PartyLogo.jsx";

const CHIPS = [
  { icon: Users, label: "Members" },
  { icon: Network, label: "Committees" },
  { icon: Flag, label: "Wings" },
  { icon: Megaphone, label: "Campaigns" },
  { icon: Vote, label: "Elections" },
  { icon: HandCoins, label: "Donations" },
  { icon: Sparkles, label: "AI Assistant" },
  { icon: BarChart3, label: "Analytics" },
];

export default function Login() {
  const { theme, toggle } = useTheme();
  const navigate = useNavigate();
  const [showPw, setShowPw] = useState(false);

  const submit = (e) => {
    e.preventDefault();
    navigate("/");
  };

  return (
    <div className="auth">
      <button className="icon-btn auth-theme" onClick={toggle} aria-label="Toggle theme">
        {theme === "dark" ? <Sun size={18} /> : <Moon size={18} />}
      </button>

      {/* ---- brand panel ---- */}
      <aside className="auth-brand">
        <div className="auth-word">
          <span className="mark"><PartyLogo size={34} /></span>
          <b>PPMS <span>Suite</span></b>
        </div>

        <div className="auth-hero">
          <h2>One platform.<br />Every level of the party.</h2>
          <p>
            Membership, committees & organogram, campaigns, elections, finance and
            AI-powered decision support — a single, secure system from the National
            Committee down to every Ward and Unit.
          </p>

          <div className="auth-chips">
            {CHIPS.map((c) => (
              <span key={c.label} className="auth-chip">
                <c.icon size={15} /> {c.label}
              </span>
            ))}
          </div>
        </div>

        <div className="auth-trust">
          Bank-grade security · Role-based access · Full audit trail
        </div>
      </aside>

      {/* ---- form panel ---- */}
      <main className="auth-form-panel">
        <form className="auth-card" onSubmit={submit}>
          <div className="card-mark"><PartyLogo size={52} /></div>
          <h1>Welcome back</h1>
          <p className="sub">Sign in to your PPMS workspace</p>

          <div className="field">
            <label htmlFor="email">Email address</label>
            <div className="input">
              <Mail size={17} />
              <input id="email" type="email" defaultValue="shafiqul.alam@ppms.party" autoComplete="username" />
            </div>
          </div>

          <div className="field">
            <label htmlFor="pw">Password</label>
            <div className="input">
              <Lock size={17} />
              <input
                id="pw"
                type={showPw ? "text" : "password"}
                defaultValue="ppms-demo-2026"
                autoComplete="current-password"
              />
              <span className="eye" onClick={() => setShowPw((s) => !s)} role="button" aria-label="Toggle password">
                {showPw ? <EyeOff size={17} /> : <Eye size={17} />}
              </span>
            </div>
          </div>

          <div className="auth-row">
            <label><input type="checkbox" defaultChecked /> Remember me</label>
            <a href="#forgot">Forgot password?</a>
          </div>

          <button type="submit" className="btn btn-primary btn-block">
            Sign in <ArrowRight size={17} />
          </button>

          <div className="auth-sep"><span>New to the party?</span></div>

          <button
            type="button"
            className="btn btn-ghost btn-block"
            onClick={() => navigate("/register")}
          >
            <UserPlus size={17} /> Register as a member
          </button>

          <p className="auth-hint">Demo build — any credentials continue to the dashboard.</p>
        </form>
      </main>
    </div>
  );
}
