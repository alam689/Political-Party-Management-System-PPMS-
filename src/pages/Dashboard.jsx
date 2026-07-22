import { useNavigate } from "react-router-dom";
import {
  CalendarDays, Zap, Users, Landmark, Megaphone, Network,
  UserPlus, HandCoins, CheckCircle2, AlertTriangle, Flag, ArrowRight,
} from "lucide-react";
import { KpiStrip, Panel, Delta } from "../components/ui.jsx";
import { useToast } from "../context/ToastContext.jsx";
import { WINGS } from "../data/wings.js";

const DASH_KPIS = [
  { label: "Total Members", value: "2.41M", sub: "across 8 divisions", delta: "+3.1%", dir: "up" },
  { label: "Active Committees", value: "8,642", sub: "national → ward", delta: "+126", dir: "up" },
  { label: "Funds Raised (YTD)", value: "৳ 54.8Cr", sub: "128k donors", delta: "+14%", dir: "up" },
  { label: "Campaign Reach", value: "18.2M", sub: "this month", delta: "+6%", dir: "up" },
];

const ACTIVITY = [
  { icon: UserPlus, tone: "blue", title: "38,120 new members approved", sub: "Membership · verification batch #4821", time: "12m ago" },
  { icon: Network, tone: "green", title: "Sylhet District Committee reconstituted", tone2: true, sub: "Committees · 76 positions filled", time: "1h ago" },
  { icon: HandCoins, tone: "teal", title: "৳ 42L donation received", sub: "Donations · corporate donor verified", time: "2h ago" },
  { icon: Megaphone, tone: "amber", title: "Campaign 'Sobar Age Bangladesh' launched", sub: "Campaigns · 42 constituencies", time: "4h ago" },
  { icon: AlertTriangle, tone: "rose", title: "12 complaints flagged for review", sub: "Complaints · escalated to district desk", time: "6h ago" },
];

const COMMITTEE_STATUS = [
  { label: "National bodies", value: 3, total: 3, tone: "green" },
  { label: "Divisional", value: 8, total: 8, tone: "green" },
  { label: "District", value: 61, total: 64, tone: "teal" },
  { label: "Upazila / Thana", value: 470, total: 495, tone: "amber" },
  { label: "Union & Ward", value: 42980, total: 44913, tone: "blue" },
];

export default function Dashboard() {
  const navigate = useNavigate();
  const toast = useToast();
  return (
    <div className="fade-in">
      <div className="greeting">
        <div>
          <h1>Good afternoon, Shafiqul 👋</h1>
          <div className="date">
            <CalendarDays size={15} />
            Tuesday, 14 July 2026 · Central Secretariat
          </div>
        </div>
        <button className="btn btn-primary" onClick={() => toast("Quick Actions: register a member, collect a fee, log a donation…", { tone: "info", title: "Quick Actions" })}>
          <Zap size={15} /> Quick Actions
        </button>
      </div>

      <KpiStrip items={DASH_KPIS} />

      <div className="two-col">
        <Panel
          title="Recent Activity"
          action={<a href="#all" className="pill tone-teal">Live</a>}
        >
          <ul>
            {ACTIVITY.map((a, i) => (
              <li key={i} className="feed-row" style={{ "--tc": `var(--tone-${a.tone})` }}>
                <div className="feed-ic"><a.icon size={16} /></div>
                <div className="feed-body">
                  <b>{a.title}</b>
                  <p>{a.sub}</p>
                </div>
                <span className="feed-time">{a.time}</span>
              </li>
            ))}
          </ul>
        </Panel>

        <div style={{ display: "grid", gap: 20 }}>
          <Panel title="Committee Coverage" icon={Network}>
            <ul style={{ display: "grid", gap: 14 }}>
              {COMMITTEE_STATUS.map((c, i) => {
                const pct = Math.round((c.value / c.total) * 100);
                return (
                  <li key={i}>
                    <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12.5, marginBottom: 6 }}>
                      <span style={{ color: "var(--text-muted)" }}>{c.label}</span>
                      <b style={{ fontSize: 12.5 }}>{c.value.toLocaleString()} / {c.total.toLocaleString()}</b>
                    </div>
                    <div className="progress"><span style={{ width: `${pct}%` }} /></div>
                  </li>
                );
              })}
            </ul>
          </Panel>

          <Panel title="Fee Collection" icon={Landmark}>
            <div style={{ display: "flex", alignItems: "baseline", gap: 10 }}>
              <span className="kpi-value" style={{ fontSize: 28 }}>৳ 8.9Cr</span>
              <Delta value="+6.2%" dir="up" />
            </div>
            <p style={{ fontSize: 12.5, color: "var(--text-muted)", marginTop: 4 }}>
              Collected this month · 62% of monthly target
            </p>
            <div className="progress" style={{ marginTop: 12 }}><span style={{ width: "62%" }} /></div>
            <button className="btn btn-primary" style={{ marginTop: 14, width: "100%", justifyContent: "center" }} onClick={() => navigate("/fees")}>
              <HandCoins size={15} /> Go to fee collection <ArrowRight size={15} />
            </button>
          </Panel>
        </div>
      </div>

      <div style={{ marginTop: 22 }}>
        <Panel title="Wings at a Glance" icon={Flag} action={<button className="pill tone-red" style={{ cursor: "pointer" }} onClick={() => navigate("/wings")}>12 wings</button>}>
          <div className="chip-grid">
            {WINGS.map((w) => (
              <div key={w.name} className="chip" style={{ "--tc": `var(--tone-${w.tone})` }}>
                <span className="chip-ic"><Users size={14} /></span>
                {w.name} · <b style={{ fontWeight: 700 }}>{w.members}</b>
              </div>
            ))}
          </div>
        </Panel>
      </div>
    </div>
  );
}
