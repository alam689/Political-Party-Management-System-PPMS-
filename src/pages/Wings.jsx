import { Plus, Flag, Users, Network, Building2 } from "lucide-react";
import { Breadcrumb, PageHeader, KpiStrip, Panel } from "../components/ui.jsx";
import { useToast } from "../context/ToastContext.jsx";
import { WINGS, AFFILIATES } from "../data/wings.js";

const ACCENT = "var(--accent-red)";

const KPIS = [
  { label: "Wing Organizations", value: "12", sub: "youth, women, student…" },
  { label: "Affiliate Bodies", value: "6", sub: "forums & institutes" },
  { label: "Combined Members", value: "2.48M", sub: "across wings", delta: "+4.2%", dir: "up" },
  { label: "Wing Committees", value: "22,546", sub: "national → ward" },
];

export default function Wings() {
  const toast = useToast();
  return (
    <div className="fade-in">
      <Breadcrumb items={[{ label: "Home", to: "/" }, { label: "Organization" }, { label: "Wings & Affiliates" }]} />

      <PageHeader
        icon={Flag}
        accent={ACCENT}
        title="Wings & Affiliates"
        subtitle="Youth, women, student, labour and professional wings — each with its own committee hierarchy from National to Ward, linked to the parent party."
        actions={<button className="btn btn-danger" onClick={() => toast("The “New Wing” setup opens here.", { tone: "info" })}><Plus size={15} /> New Wing</button>}
      />

      <KpiStrip items={KPIS} accent={ACCENT} variant="module" />

      <Panel title="Wing Organizations" icon={Flag} style={{ marginBottom: 20 }}
        action={<span className="pill tone-red">{WINGS.length} wings</span>}>
        <div className="tiles">
          {WINGS.map((w) => (
            <div key={w.name} className="tile" style={{ "--tc": `var(--tone-${w.tone})` }}>
              <div className="tile-ic"><Flag size={20} /></div>
              <h4>{w.name}</h4>
              <p>{w.label}</p>
              <div style={{ display: "flex", gap: 8, marginTop: 12, flexWrap: "wrap" }}>
                <span className="pill" style={{ "--tc": `var(--tone-${w.tone})` }}>
                  <Users size={12} /> {w.members}
                </span>
                <span className="pill tone-teal"><Network size={12} /> {w.committees.toLocaleString()}</span>
              </div>
            </div>
          ))}
        </div>
      </Panel>

      <Panel title="Affiliate Organizations" icon={Building2}
        action={<span className="pill tone-violet">{AFFILIATES.length} affiliates</span>}>
        <div className="chip-grid">
          {AFFILIATES.map((a) => (
            <div key={a.name} className="chip" style={{ "--tc": `var(--tone-${a.tone})` }}>
              <span className="chip-ic"><Building2 size={14} /></span>
              <b style={{ fontWeight: 700 }}>{a.name}</b> · {a.label}
            </div>
          ))}
        </div>
      </Panel>
    </div>
  );
}
