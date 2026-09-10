import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  UserPlus, Download, Search, X, SlidersHorizontal, ShieldCheck, Ban, RotateCcw, Eye, AlertTriangle, ClipboardCheck,
} from "lucide-react";
import { Breadcrumb, PageHeader, KpiStrip } from "../components/ui.jsx";
import SearchableSelect from "../components/SearchableSelect.jsx";
import ApplicationDrawer from "../components/registration/ApplicationDrawer.jsx";
import { useRegistrations } from "../context/RegistrationContext.jsx";
import { APP_STATUSES, APP_STATUS_TONE, CHECKS, WING_OPTIONS } from "../data/registration.js";
import { fmtDate, initialsOf } from "../lib/validation.js";

const ACCENT = "#3f8fd1";

function toCsv(rows) {
  const head = ["Application", "Name", "Mobile", "Organisation", "Category", "Type", "District", "Thana", "Submitted", "Status", "Member ID"];
  const esc = (v) => `"${String(v ?? "").replace(/"/g, '""')}"`;
  const lines = rows.map((a) => [a.appNo, a.form.fullName, a.form.mobile, a.form.wing, a.form.category, a.form.membershipType, a.form.pDistrict, a.form.pThana, a.submittedAt.slice(0, 10), a.status, a.memberId].map(esc).join(","));
  return [head.join(","), ...lines].join("\n");
}

/* Admin approval queue for membership applications. */
export default function Registration() {
  const navigate = useNavigate();
  const { apps, approve, reject, findDuplicates, resumeVerification, resetDemo } = useRegistrations();
  const [tab, setTab] = useState("Pending");
  const [q, setQ] = useState("");
  const [district, setDistrict] = useState("All");
  const [wing, setWing] = useState("All");
  const [sort, setSort] = useState("Newest first");
  const [selected, setSelected] = useState([]);
  const [open, setOpen] = useState(null);
  const [bulkReject, setBulkReject] = useState(false);
  const [reason, setReason] = useState("");

  const counts = useMemo(() => {
    const c = { All: apps.length };
    APP_STATUSES.forEach((s) => (c[s] = apps.filter((a) => a.status === s).length));
    return c;
  }, [apps]);

  const monthKey = new Date().toISOString().slice(0, 7);
  const kpis = [
    { label: "Pending", value: counts.Pending.toLocaleString(), sub: "awaiting first review", tone: "amber" },
    { label: "Under Verification", value: (counts.Verifying + counts["Info Requested"]).toLocaleString(), sub: `${counts["Info Requested"]} waiting on applicant`, tone: "blue" },
    { label: "Approved (this month)", value: apps.filter((a) => a.status === "Approved" && (a.decidedAt || "").startsWith(monthKey)).length.toLocaleString(), sub: "member IDs issued", tone: "green" },
    { label: "Rejected", value: counts.Rejected.toLocaleString(), sub: "all time", tone: "rose" },
  ];

  const districtOpts = useMemo(() => ["All", ...Array.from(new Set(apps.map((a) => a.form.pDistrict).filter(Boolean))).sort()], [apps]);

  const filtered = useMemo(() => {
    const s = q.trim().toLowerCase();
    const list = apps.filter((a) => {
      if (tab !== "All" && a.status !== tab) return false;
      if (district !== "All" && a.form.pDistrict !== district) return false;
      if (wing !== "All" && a.form.wing !== wing) return false;
      if (s && !`${a.form.fullName} ${a.appNo} ${a.form.mobile} ${a.form.idNumber}`.toLowerCase().includes(s)) return false;
      return true;
    });
    return list.sort((a, b) => sort === "Newest first" ? b.submittedAt.localeCompare(a.submittedAt) : a.submittedAt.localeCompare(b.submittedAt));
  }, [apps, tab, q, district, wing, sort]);

  const visibleSelected = selected.filter((n) => filtered.some((a) => a.appNo === n));
  const allVisibleSelected = filtered.length > 0 && visibleSelected.length === filtered.length;
  const toggleAll = () => setSelected(allVisibleSelected ? [] : filtered.map((a) => a.appNo));
  const toggleOne = (n) => setSelected((s) => (s.includes(n) ? s.filter((x) => x !== n) : [...s, n]));

  const selectedApps = apps.filter((a) => visibleSelected.includes(a.appNo));
  const approvable = selectedApps.filter((a) => a.status !== "Approved" && a.status !== "Rejected" && CHECKS.every((c) => a.checks[c.key]));
  const openOnes = selectedApps.filter((a) => a.status !== "Approved" && a.status !== "Rejected");

  const bulkApprove = () => { approvable.forEach((a) => approve(a.appNo)); setSelected([]); };
  const bulkVerify = () => { openOnes.filter((a) => a.status === "Pending" || a.status === "Info Requested").forEach((a) => resumeVerification(a.appNo)); setSelected([]); };
  const doBulkReject = () => { if (!reason.trim()) return; openOnes.forEach((a) => reject(a.appNo, reason.trim())); setSelected([]); setBulkReject(false); setReason(""); };

  const exportCsv = () => {
    const blob = new Blob([toCsv(filtered)], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url; a.download = `registrations-${tab.toLowerCase()}-${new Date().toISOString().slice(0, 10)}.csv`; a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="fade-in">
      <Breadcrumb items={[{ label: "Home", to: "/" }, { label: "Organization" }, { label: "Members", to: "/members" }, { label: "Registration" }]} />

      <PageHeader
        icon={UserPlus}
        accent={ACCENT}
        title="Member Registration"
        subtitle="Review new applications, verify identity and sponsors, and approve members into the directory with a digital card."
        actions={
          <>
            <button className="btn btn-ghost" onClick={resetDemo} title="Restore the demo applications"><RotateCcw size={15} /> Reset demo</button>
            <button className="btn btn-ghost" onClick={exportCsv}><Download size={15} /> Export</button>
            <button className="btn btn-primary" onClick={() => navigate("/register?mode=admin")}><UserPlus size={15} /> New application</button>
          </>
        }
      />

      <KpiStrip items={kpis} accent={ACCENT} variant="module" />

      <section className="panel">
        <div className="panel-head">
          <h3><ClipboardCheck size={17} /> Approval Queue</h3>
          <span className="pill tone-blue">{filtered.length} shown</span>
        </div>

        <nav className="seg-tabs" style={{ margin: "12px 18px 0" }}>
          {["All", ...APP_STATUSES].map((s) => (
            <button key={s} className={tab === s ? "active" : ""} onClick={() => { setTab(s); setSelected([]); }}>
              {s} <span className="seg-count">{counts[s]}</span>
            </button>
          ))}
        </nav>

        <div className="toolbar">
          <div className="toolbar-search">
            <Search size={16} />
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search name, application no., mobile or NID…" aria-label="Search applications" />
            {q && <button className="toolbar-clear" onClick={() => setQ("")} aria-label="Clear"><X size={15} /></button>}
          </div>
          <div className="toolbar-filter"><SlidersHorizontal size={15} className="tf-ic" /><SearchableSelect options={districtOpts} value={district} onChange={setDistrict} placeholder="District" /></div>
          <div className="toolbar-filter"><SearchableSelect options={["All", ...WING_OPTIONS]} value={wing} onChange={setWing} placeholder="Organisation" /></div>
          <div className="toolbar-filter"><SearchableSelect options={["Newest first", "Oldest first"]} value={sort} onChange={setSort} placeholder="Sort" /></div>
        </div>

        {visibleSelected.length > 0 && (
          <div className="bulk-bar fade-in">
            <b>{visibleSelected.length} selected</b>
            {!bulkReject ? (
              <>
                <button className="btn btn-ghost" onClick={bulkVerify} disabled={!openOnes.length}><Eye size={14} /> Start verification</button>
                <button className="btn btn-ghost danger" onClick={() => setBulkReject(true)} disabled={!openOnes.length}><Ban size={14} /> Reject</button>
                <button className="btn btn-primary" onClick={bulkApprove} disabled={!approvable.length} title={approvable.length ? "" : "Only fully verified applications can be approved"}>
                  <ShieldCheck size={14} /> Approve {approvable.length ? `(${approvable.length})` : ""}
                </button>
                <span className="bulk-spacer" />
                <button className="btn btn-ghost" onClick={() => setSelected([])}><X size={14} /> Clear</button>
              </>
            ) : (
              <>
                <input className="bulk-input" value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Reason for rejection (sent to applicants)" autoFocus />
                <button className="btn btn-danger" onClick={doBulkReject} disabled={!reason.trim()}><Ban size={14} /> Reject {openOnes.length}</button>
                <button className="btn btn-ghost" onClick={() => { setBulkReject(false); setReason(""); }}>Cancel</button>
              </>
            )}
          </div>
        )}

        <div className="table-wrap">
          <table className="data">
            <thead>
              <tr>
                <th style={{ width: 36 }}><input type="checkbox" className="row-check" checked={allVisibleSelected} onChange={toggleAll} aria-label="Select all" /></th>
                <th>Applicant</th>
                <th>Organisation</th>
                <th>Location</th>
                <th>Submitted</th>
                <th>Verification</th>
                <th>Status</th>
                <th style={{ textAlign: "right" }}>Action</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((a) => {
                const f = a.form;
                const done = CHECKS.filter((c) => a.checks[c.key]).length;
                const dups = findDuplicates(f, a.appNo).filter((d) => !d.weak);
                return (
                  <tr key={a.appNo} className={visibleSelected.includes(a.appNo) ? "selected" : ""} onClick={() => setOpen(a.appNo)} style={{ cursor: "pointer" }}>
                    <td onClick={(e) => e.stopPropagation()}><input type="checkbox" className="row-check" checked={visibleSelected.includes(a.appNo)} onChange={() => toggleOne(a.appNo)} aria-label={`Select ${f.fullName}`} /></td>
                    <td>
                      <div className="cell-main">
                        {f.photo ? <img className="avatar avatar-img" src={f.photo} alt="" /> : (
                          <div className="avatar" style={{ background: `linear-gradient(150deg, ${ACCENT}, color-mix(in srgb, ${ACCENT} 60%, #000))` }}>{initialsOf(f.fullName)}</div>
                        )}
                        <div>
                          <b>{f.fullName}</b>
                          <small>{a.appNo} · {f.mobile}</small>
                        </div>
                        {dups.length > 0 && <span className="pill tone-amber" title="Possible duplicate"><AlertTriangle size={12} /> Dup</span>}
                      </div>
                    </td>
                    <td><b>{f.wing}</b><small style={{ display: "block", color: "var(--text-faint)" }}>{f.category} · {f.membershipType}</small></td>
                    <td>{f.pThana}<small style={{ display: "block", color: "var(--text-faint)" }}>{f.pDistrict}</small></td>
                    <td>{fmtDate(a.submittedAt)}<small style={{ display: "block", color: "var(--text-faint)" }}>{a.mode === "admin" ? "Admin-assisted" : "Online"}</small></td>
                    <td>
                      <div className="check-progress" title={`${done} of ${CHECKS.length} checks`}>
                        <div className="progress"><span style={{ width: `${(done / CHECKS.length) * 100}%` }} /></div>
                        <small>{done}/{CHECKS.length}</small>
                      </div>
                    </td>
                    <td><span className={`pill tone-${APP_STATUS_TONE[a.status]}`}>{a.status}</span></td>
                    <td style={{ textAlign: "right" }} onClick={(e) => e.stopPropagation()}>
                      <button className="btn btn-ghost" style={{ padding: "6px 11px" }} onClick={() => setOpen(a.appNo)}><Eye size={14} /> Review</button>
                    </td>
                  </tr>
                );
              })}
              {filtered.length === 0 && (
                <tr><td colSpan={8}><div className="stub" style={{ padding: "34px 12px" }}><h3>No applications here</h3><p>Nothing matches the current tab and filters.</p></div></td></tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      {open && <ApplicationDrawer appNo={open} onClose={() => setOpen(null)} />}
    </div>
  );
}
