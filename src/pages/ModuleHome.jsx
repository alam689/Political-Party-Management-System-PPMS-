import { Plus, Download, Sparkles } from "lucide-react";
import { Breadcrumb, PageHeader, KpiStrip, FunctionTiles, Panel } from "../components/ui.jsx";
import { useToast } from "../context/ToastContext.jsx";

/* Generic module landing — breadcrumb → header → KPI strip → function
   tiles → an insight panel. Driven entirely by the module config. */
export default function ModuleHome({ module }) {
  const accent = module.accent || "var(--primary)";
  const toast = useToast();
  return (
    <div className="fade-in">
      <Breadcrumb items={[{ label: "Home", to: "/" }, { label: module.group }, { label: module.label }]} />

      <PageHeader
        icon={module.icon}
        accent={accent}
        title={module.label}
        subtitle={module.tagline}
        actions={
          <>
            <button className="btn btn-ghost" onClick={() => toast(`Preparing the ${module.label} export…`)}>
              <Download size={15} /> Export
            </button>
            <button className="btn btn-primary" onClick={() => toast(`The “New ${module.label} entry” form opens here.`, { tone: "info" })}>
              <Plus size={15} /> New
            </button>
          </>
        }
      />

      {module.kpis && <KpiStrip items={module.kpis} accent={accent} variant="module" />}

      {module.tiles && (
        <>
          <div className="section-label" style={{ margin: "6px 0 12px" }}>Quick Functions</div>
          <FunctionTiles
            tiles={module.tiles}
            accent={accent}
            onTileClick={(t) => toast(`Opening “${t.title}”…`, { tone: "info", title: module.label })}
          />
        </>
      )}

      <div className="two-col">
        <Panel title="Recent Activity" style={{ minHeight: 220 }}>
          <div className="stub" style={{ "--tc": accent, padding: "28px 12px" }}>
            <div className="stub-ic"><module.icon size={26} /></div>
            <h3>{module.label} workspace</h3>
            <p>This module is wired into the PPMS shell with live KPIs and quick functions. Detailed records, forms and workflows plug in here.</p>
          </div>
        </Panel>
        <Panel title="AI Insights" icon={Sparkles} style={{ "--tc": accent }}>
          <ul style={{ display: "grid", gap: 12 }}>
            {(module.tiles || []).slice(0, 3).map((t, i) => (
              <li key={i} className="feed-row" style={{ "--tc": accent, borderBottom: i < 2 ? "" : "none" }}>
                <div className="feed-ic"><Sparkles size={16} /></div>
                <div className="feed-body">
                  <b>{t.title}</b>
                  <p>AI-assisted signals surface here for {t.title.toLowerCase()}.</p>
                </div>
              </li>
            ))}
          </ul>
        </Panel>
      </div>
    </div>
  );
}
