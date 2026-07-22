import { Menu, Search, Bell, Sun, Moon, LogOut } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useTheme } from "../context/ThemeContext.jsx";
import { useToast } from "../context/ToastContext.jsx";

export default function Topbar({ onToggleSidebar }) {
  const { theme, toggle } = useTheme();
  const navigate = useNavigate();
  const toast = useToast();
  return (
    <header className="topbar">
      <button className="icon-btn" onClick={onToggleSidebar} aria-label="Toggle sidebar">
        <Menu size={18} />
      </button>

      <div className="search">
        <Search size={16} />
        <input placeholder="Search members, committees, campaigns…" aria-label="Search" />
        <span className="kbd">Ctrl K</span>
      </div>

      <div className="topbar-spacer" />

      <button className="icon-btn" onClick={toggle} aria-label="Toggle theme">
        {theme === "dark" ? <Sun size={18} /> : <Moon size={18} />}
      </button>

      <button
        className="icon-btn"
        style={{ position: "relative" }}
        aria-label="Notifications"
        onClick={() => toast("3 new: 2 fees due today, 1 committee renewal.", { tone: "info", title: "Notifications" })}
      >
        <Bell size={18} />
        <span className="dot" />
      </button>

      <div className="profile">
        <div className="avatar">SA</div>
        <div className="profile-meta">
          <b>Shafiqul Alam</b>
          <span>Super Administrator</span>
        </div>
      </div>

      <button className="icon-btn" onClick={() => navigate("/login")} title="Log out" aria-label="Log out">
        <LogOut size={18} />
      </button>
    </header>
  );
}
