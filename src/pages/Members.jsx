import { useState, useMemo } from "react";
import { createPortal } from "react-dom";
import { useNavigate } from "react-router-dom";
import {
  Users, Plus, Download, Search, X, CreditCard, SlidersHorizontal,
} from "lucide-react";
import { Breadcrumb, PageHeader, KpiStrip } from "../components/ui.jsx";
import SearchableSelect from "../components/SearchableSelect.jsx";
import MemberCard from "../components/MemberCard.jsx";
import PaymentGateway from "../components/PaymentGateway.jsx";
import { useToast } from "../context/ToastContext.jsx";
import { feeFor, formatTk } from "../data/fees.js";
import {
  MEMBERS, WINGS, STATUSES, STATUS_TONE,
} from "../data/members.js";

const uniqSorted = (arr) => ["All", ...Array.from(new Set(arr)).sort()];
const DISTRICT_OPTS = uniqSorted(MEMBERS.map((m) => m.district));
const WING_OPTS = ["All", ...WINGS];

const ACCENT = "#3f8fd1";

const KPIS = [
  { label: "Total Members", value: "2,412,908", sub: "across all wings", delta: "+3.1%", dir: "up" },
  { label: "Active Members", value: "1,689,204", sub: "fees current", delta: "+1.4%", dir: "up" },
  { label: "Pending Approval", value: "12,845", sub: "verification queue", tone: "amber" },
  { label: "New This Month", value: "38,120", sub: "registrations", delta: "+8.6%", dir: "up" },
];

export default function Members() {
  const navigate = useNavigate();
  const toast = useToast();
  const [q, setQ] = useState("");
  const [wing, setWing] = useState("All");
  const [district, setDistrict] = useState("All");
  const [thana, setThana] = useState("All");
  const [status, setStatus] = useState("All");
  const [selected, setSelected] = useState(null);
  const [payFor, setPayFor] = useState(null);
  const [paidIds, setPaidIds] = useState(() => new Set());

  // Thana options depend on the selected district (cascading).
  const thanaOpts = useMemo(() => {
    const pool = MEMBERS.filter((m) => district === "All" || m.district === district);
    return uniqSorted(pool.map((m) => m.thana));
  }, [district]);

  const onDistrict = (v) => { setDistrict(v); setThana("All"); };

  const filtered = useMemo(() => {
    const s = q.trim().toLowerCase();
    return MEMBERS.filter((m) => {
      if (wing !== "All" && m.wing !== wing) return false;
      if (district !== "All" && m.district !== district) return false;
      if (thana !== "All" && m.thana !== thana) return false;
      if (status !== "All" && m.status !== status) return false;
      if (s && !(`${m.name} ${m.id}`.toLowerCase().includes(s))) return false;
      return true;
    });
  }, [q, wing, district, thana, status]);

  return (
    <div className="fade-in">
      <Breadcrumb items={[{ label: "Home", to: "/" }, { label: "Organization" }, { label: "Members" }]} />

      <PageHeader
        icon={Users}
        accent={ACCENT}
        title="Members"
        subtitle="Search, verify and manage the party's members and supporters — and issue their digital membership cards."
        actions={
          <>
            <button className="btn btn-ghost" onClick={() => toast("Preparing the member directory export…")}>
              <Download size={15} /> Export
            </button>
            <button className="btn btn-primary" onClick={() => navigate("/register")}>
              <Plus size={15} /> New Member
            </button>
          </>
        }
      />

      <KpiStrip items={KPIS} accent={ACCENT} variant="module" />

      {/* Directory */}
      <section className="panel">
        <div className="panel-head">
          <h3><CreditCard size={17} /> Member Directory</h3>
          <span className="pill tone-blue">{filtered.length} shown</span>
        </div>

        <div className="toolbar">
          <div className="toolbar-search">
            <Search size={16} />
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search by name or member ID…"
              aria-label="Search members"
            />
            {q && <button className="toolbar-clear" onClick={() => setQ("")} aria-label="Clear"><X size={15} /></button>}
          </div>
          <div className="toolbar-filter">
            <SlidersHorizontal size={15} className="tf-ic" />
            <SearchableSelect
              label="Wing" options={WING_OPTS} value={wing} onChange={setWing} placeholder="Wing"
            />
          </div>
          <div className="toolbar-filter">
            <SearchableSelect
              label="District" options={DISTRICT_OPTS} value={district} onChange={onDistrict} placeholder="District"
            />
          </div>
          <div className="toolbar-filter">
            <SearchableSelect
              label="Thana" options={thanaOpts} value={thana} onChange={setThana} placeholder="Thana / Upazila"
            />
          </div>
          <div className="toolbar-filter">
            <SearchableSelect
              label="Status" options={["All", ...STATUSES]} value={status} onChange={setStatus} placeholder="Status"
            />
          </div>
        </div>

        <div className="table-wrap">
          <table className="data">
            <thead>
              <tr>
                <th>Member</th>
                <th>Wing</th>
                <th>District</th>
                <th>Thana / Upazila</th>
                <th>Status</th>
                <th>Fee</th>
                <th style={{ textAlign: "right" }}>Card</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((m) => (
                <tr key={m.id}>
                  <td>
                    <div className="cell-main">
                      <div className="avatar" style={{ background: `linear-gradient(150deg, ${ACCENT}, color-mix(in srgb, ${ACCENT} 60%, #000))` }}>{m.initials}</div>
                      <div><b>{m.name}</b><small>{m.id}</small></div>
                    </div>
                  </td>
                  <td>{m.wing}</td>
                  <td>{m.district}</td>
                  <td>{m.thana}</td>
                  <td><span className={`pill tone-${STATUS_TONE[m.status]}`}>{m.status}</span></td>
                  <td>
                    {(m.feePaid || paidIds.has(m.id))
                      ? <span className="pill tone-green">Paid</span>
                      : (
                        <button className="btn btn-primary" style={{ padding: "5px 11px", fontSize: 12.5 }} onClick={() => setPayFor(m)}>
                          <CreditCard size={13} /> Collect
                        </button>
                      )}
                  </td>
                  <td style={{ textAlign: "right" }}>
                    <button className="btn btn-ghost" style={{ padding: "6px 11px" }} onClick={() => setSelected(m)}>
                      <CreditCard size={14} /> View
                    </button>
                  </td>
                </tr>
              ))}
              {filtered.length === 0 && (
                <tr><td colSpan={7}><div className="stub" style={{ padding: "34px 12px" }}><h3>No members match</h3><p>Try a different search or clear the filters.</p></div></td></tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* Digital card modal — portaled to body so it centres against the
          viewport, not a transformed ancestor (the page's fade-in wrapper). */}
      {selected && createPortal(
        <div className="modal-overlay" onMouseDown={() => setSelected(null)}>
          <div className="modal" onMouseDown={(e) => e.stopPropagation()}>
            <button className="modal-close" onClick={() => setSelected(null)} aria-label="Close"><X size={18} /></button>
            <MemberCard member={selected} />
          </div>
        </div>,
        document.body
      )}

      <PaymentGateway
        open={!!payFor}
        amount={payFor ? feeFor(payFor) : 0}
        purpose="Membership Fee · Annual 2026"
        payer={payFor ? { name: payFor.name, id: payFor.id } : undefined}
        onClose={() => setPayFor(null)}
        onSuccess={(t) => {
          setPaidIds((s) => new Set(s).add(payFor.id));
          toast(`${formatTk(t.amount)} received from ${payFor.name} · ${t.txn}`, { tone: "success", title: "Fee collected" });
        }}
      />
    </div>
  );
}
