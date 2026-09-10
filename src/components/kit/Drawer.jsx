import { createPortal } from "react-dom";
import { X } from "lucide-react";

/* Generic right-hand drawer used for record detail and forms. */
export default function Drawer({ title, subtitle, badge, avatar, onClose, tabs, tab, onTab, meta, footer, children, width = 680 }) {
  return createPortal(
    <div className="drawer-overlay" onMouseDown={onClose}>
      <aside className="drawer" style={{ width: `min(${width}px, 100%)` }} onMouseDown={(e) => e.stopPropagation()} role="dialog" aria-label={typeof title === "string" ? title : "Details"}>
        <header className="drawer-head">
          <div className="cell-main" style={{ minWidth: 0 }}>
            {avatar}
            <div style={{ minWidth: 0 }}>
              <b style={{ fontSize: 16, display: "block" }}>{title}</b>
              {subtitle && <small>{subtitle}</small>}
            </div>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 10, flex: "none" }}>
            {badge}
            <button className="icon-btn" onClick={onClose} aria-label="Close"><X size={18} /></button>
          </div>
        </header>
        {meta && <div className="drawer-meta">{meta}</div>}
        {tabs && (
          <nav className="seg-tabs">
            {tabs.map((t) => (
              <button key={t.key} className={tab === t.key ? "active" : ""} onClick={() => onTab(t.key)}>
                {t.label}{t.count !== undefined && <span className="seg-count">{t.count}</span>}
              </button>
            ))}
          </nav>
        )}
        <div className="drawer-body">{children}</div>
        {footer && <footer className="drawer-foot">{footer}</footer>}
      </aside>
    </div>,
    document.body
  );
}

export function Avatar({ name, src, tone = "var(--primary)", size = 44 }) {
  const initials = String(name || "").trim().split(/\s+/).slice(0, 2).map((p) => p[0] || "").join("").toUpperCase() || "?";
  if (src) return <img className="avatar avatar-img" src={src} alt="" style={{ width: size, height: size }} />;
  return <div className="avatar" style={{ width: size, height: size, fontSize: size * 0.32, background: `linear-gradient(150deg, ${tone}, color-mix(in srgb, ${tone} 60%, #000))` }}>{initials}</div>;
}
