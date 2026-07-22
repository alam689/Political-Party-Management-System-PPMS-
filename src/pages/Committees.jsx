import { Plus, Settings2, Network, Layers, ListOrdered, GitBranch } from "lucide-react";
import { Breadcrumb, PageHeader, KpiStrip, Panel } from "../components/ui.jsx";
import { useToast } from "../context/ToastContext.jsx";
import {
  SCOPES, COMMITTEE_TYPES, POSITIONS, NATIONAL_ORGANOGRAM, LIFECYCLE,
} from "../data/committees.js";

const ACCENT = "var(--brand)";

const KPIS = [
  { label: "Committee Types", value: "16", sub: "configurable", },
  { label: "Total Committees", value: "8,642", sub: "all scopes", delta: "+126", dir: "up" },
  { label: "Positions Filled", value: "94%", sub: "of sanctioned", tone: "green" },
  { label: "Renewal Due", value: "212", sub: "within 90 days", tone: "amber" },
];

/* recursive organogram node — ul/li so the CSS connector tree lines up */
function OrgNode({ node, level = 0 }) {
  return (
    <li className="org-branch">
      <div className={`org-card lvl${Math.min(level, 2)}`}>
        <div className="role">{node.role}</div>
        <div className="name">{node.name}</div>
      </div>
      {node.children && (
        <ul className="org-children">
          {node.children.map((c, i) => (
            <OrgNode key={i} node={c} level={level + 1} />
          ))}
        </ul>
      )}
    </li>
  );
}

export default function Committees() {
  const toast = useToast();
  return (
    <div className="fade-in">
      <Breadcrumb items={[{ label: "Home", to: "/" }, { label: "Organization" }, { label: "Committees & Organogram" }]} />

      <PageHeader
        icon={Network}
        accent={ACCENT}
        title="Committees & Organogram"
        subtitle="Metadata-driven structure: Committee Type × Administrative Scope × Position hierarchy — from National down to Ward and Unit, plus every wing and affiliate."
        actions={
          <>
            <button className="btn btn-ghost" onClick={() => toast("Opening committee configuration…", { tone: "info" })}>
              <Settings2 size={15} /> Configure
            </button>
            <button className="btn btn-primary" onClick={() => toast("The “New Committee” wizard opens here.", { tone: "info" })}>
              <Plus size={15} /> New Committee
            </button>
          </>
        }
      />

      <KpiStrip items={KPIS} accent={ACCENT} variant="module" />

      {/* Administrative scopes */}
      <Panel title="Administrative Scopes" icon={Layers} style={{ marginBottom: 20 }}
        action={<span className="pill tone-teal">National → Unit</span>}>
        <div className="chip-grid">
          {SCOPES.map((s, i) => (
            <div key={s} className="chip" style={{ "--tc": ACCENT }}>
              <span className="chip-ic"><GitBranch size={13} /></span>{s}
            </div>
          ))}
        </div>
      </Panel>

      {/* National organogram tree — full width so the tree has room */}
      <Panel title="National Organogram" icon={Network} style={{ marginBottom: 20 }}
        action={<span className="pill tone-green">Standing Committee</span>}>
        <div className="organogram">
          <ul className="org-tree">
            <OrgNode node={NATIONAL_ORGANOGRAM} />
          </ul>
        </div>
      </Panel>

      <div className="two-col">
        {/* Committee type master */}
        <Panel title="Committee Types" icon={Settings2}
          action={<button className="btn btn-ghost" style={{ padding: "6px 12px" }} onClick={() => toast("The “Add committee type” form opens here.", { tone: "info" })}><Plus size={14} /> Add type</button>}>
          <div className="table-wrap">
            <table className="data">
              <thead>
                <tr>
                  <th>Committee Type</th>
                  <th>Scope</th>
                  <th style={{ textAlign: "right" }}>Units</th>
                  <th style={{ textAlign: "right" }}>Members</th>
                </tr>
              </thead>
              <tbody>
                {COMMITTEE_TYPES.map((t) => (
                  <tr key={t.name}>
                    <td><b style={{ fontWeight: 600 }}>{t.name}</b></td>
                    <td><span className="ref-chip">{t.scope}</span></td>
                    <td style={{ textAlign: "right" }}>{t.committees.toLocaleString()}</td>
                    <td style={{ textAlign: "right" }}>{t.members.toLocaleString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Panel>

        {/* Position hierarchy master */}
        <Panel title="Position Hierarchy" icon={ListOrdered}
          action={<span className="pill tone-violet">{POSITIONS.length} positions</span>}>
          <div style={{ maxHeight: 420, overflowY: "auto" }}>
            {POSITIONS.map((p) => (
              <div key={p.order} className="cfg-row" style={{ gridTemplateColumns: "40px 1fr" }}>
                <span className="cfg-order">{p.order}</span>
                <span className="cfg-name" style={{ gridColumn: "2" }}>{p.name}</span>
              </div>
            ))}
          </div>
        </Panel>
      </div>

      {/* Lifecycle */}
      <Panel title="Committee Lifecycle" style={{ marginTop: 20 }}>
        <div className="chip-grid">
          {LIFECYCLE.map((stage, i) => (
            <div key={stage} className="chip" style={{ "--tc": i === 3 ? "var(--tone-green)" : i === 4 ? "var(--tone-amber)" : "var(--primary)" }}>
              <span className="cfg-order" style={{ width: 20, height: 20, fontSize: 11 }}>{i + 1}</span>
              {stage}
            </div>
          ))}
        </div>
      </Panel>
    </div>
  );
}
