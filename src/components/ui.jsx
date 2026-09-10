/* Small presentational building blocks shared across screens. */
import { Link } from "react-router-dom";
import { ChevronRight, ArrowRight, ArrowUpRight, ArrowDownRight } from "lucide-react";

export function Breadcrumb({ items }) {
  return (
    <nav className="breadcrumb" aria-label="Breadcrumb">
      {items.map((it, i) => (
        <span key={i} style={{ display: "inline-flex", alignItems: "center", gap: 7 }}>
          {i > 0 && <ChevronRight size={14} className="sep" />}
          {it.to ? <Link to={it.to}>{it.label}</Link> : <span>{it.label}</span>}
        </span>
      ))}
    </nav>
  );
}

export function PageHeader({ icon: Icon, accent, title, subtitle, actions }) {
  return (
    <header className="page-header">
      <div className="ph-left">
        <div
          className="ph-mark"
          style={{ background: `linear-gradient(150deg, ${accent}, color-mix(in srgb, ${accent} 62%, #000))` }}
        >
          {Icon && <Icon size={24} strokeWidth={2} />}
        </div>
        <div className="ph-title">
          <h1>{title}</h1>
          {subtitle && <p>{subtitle}</p>}
        </div>
      </div>
      {actions && <div className="ph-actions">{actions}</div>}
    </header>
  );
}

export function Delta({ value, dir }) {
  const Icon = dir === "down" ? ArrowDownRight : ArrowUpRight;
  return (
    <span className={`delta ${dir === "down" ? "down" : "up"}`}>
      <Icon size={12} /> {value}
    </span>
  );
}

export function KpiStrip({ items, accent, variant = "dashboard" }) {
  return (
    <div className={`kpi-strip ${items.length === 6 ? "six" : ""} fade-in`}>
      {items.map((k, i) => {
        const kc = k.tone ? `var(--tone-${k.tone})` : accent || "var(--primary)";
        return (
          <div key={i} className={`kpi ${variant === "module" ? "accent" : ""}`} style={{ "--kc": kc }}>
            <div className="kpi-label">{k.label}</div>
            <div className="kpi-row">
              <span className="kpi-value">{k.value}</span>
              {k.delta && <Delta value={k.delta} dir={k.dir} />}
            </div>
            {k.sub && <div className="kpi-sub">{k.sub}</div>}
          </div>
        );
      })}
    </div>
  );
}

export function FunctionTiles({ tiles, accent, onTileClick }) {
  return (
    <div className="tiles">
<<<<<<< HEAD
      {tiles.map((t, i) => (
        <button
          key={i}
          className="tile"
          style={{ "--tc": accent || "var(--primary)" }}
          onClick={() => onTileClick?.(t)}
        >
          <div className="tile-ic">{t.icon ? <t.icon size={20} /> : dot()}</div>
          <h4>{t.title}</h4>
          <p>{t.desc}</p>
          <div className="tile-foot">
            <span>{t.count || "Open"}</span>
            <ArrowRight size={15} className="arrow" />
          </div>
        </button>
      ))}
=======
      {tiles.map((t, i) => {
        const inner = (
          <>
            <div className="tile-ic">{t.icon ? <t.icon size={20} /> : dot()}</div>
            <h4>{t.title}</h4>
            <p>{t.desc}</p>
            <div className="tile-foot">
              <span>{t.count || "Open"}</span>
              <ArrowRight size={15} className="arrow" />
            </div>
          </>
        );
        const style = { "--tc": accent || "var(--primary)" };
        return t.to
          ? <Link key={i} className="tile" style={style} to={t.to}>{inner}</Link>
          : <button key={i} className="tile" style={style}>{inner}</button>;
      })}
>>>>>>> 4279b1af1c3f1080bd8607165dfaaea1156e63b7
    </div>
  );
}

function dot() {
  return <span style={{ width: 8, height: 8, borderRadius: 999, background: "currentColor", display: "block" }} />;
}

export function Panel({ title, icon: Icon, action, children, style }) {
  return (
    <section className="panel" style={style}>
      {(title || action) && (
        <div className="panel-head">
          {title && <h3>{Icon && <Icon size={17} />} {title}</h3>}
          {action}
        </div>
      )}
      <div className="panel-body">{children}</div>
    </section>
  );
}
