import { NavLink, useNavigate } from "react-router-dom";
import { Settings, LifeBuoy, LogOut } from "lucide-react";
import { MODULES, GROUP_ORDER } from "../data/modules.js";
import PartyLogo from "./PartyLogo.jsx";

export default function Sidebar() {
  const navigate = useNavigate();
  const groups = GROUP_ORDER.map((g) => ({
    name: g,
    items: MODULES.filter((m) => m.group === g),
  })).filter((g) => g.items.length);

  return (
    <aside className="sidebar">
      <div className="sidebar-head">
        <div className="sidebar-mark" aria-hidden>
          <PartyLogo size={30} />
        </div>
        <div className="sidebar-word">
          <b>PPMS<span style={{ fontWeight: 500 }}> Suite</span></b>
          <span>Party Management</span>
        </div>
      </div>

      <nav className="sidebar-nav">
        {groups.map((group) => (
          <div key={group.name}>
            {group.name !== "Main" && <div className="nav-group-label">{group.name}</div>}
            {group.items.map((m) => (
              <NavLink
                key={m.key}
                to={m.route}
                end={m.route === "/"}
                className={({ isActive }) => `nav-item ${isActive ? "active" : ""}`}
                title={m.label}
              >
                <m.icon size={18} strokeWidth={2} />
                <span>{m.label}</span>
                {m.badge && <span className="nav-badge">{m.badge}</span>}
              </NavLink>
            ))}
          </div>
        ))}
      </nav>

      <div className="sidebar-foot">
        <a className="nav-item" href="#settings" title="Settings">
          <Settings size={18} /> <span>Settings</span>
        </a>
        <a className="nav-item" href="#help" title="Help & Support">
          <LifeBuoy size={18} /> <span>Help &amp; Support</span>
        </a>
        <button className="nav-item nav-logout" title="Log out" onClick={() => navigate("/login")}>
          <LogOut size={18} /> <span>Log out</span>
        </button>
      </div>
    </aside>
  );
}
