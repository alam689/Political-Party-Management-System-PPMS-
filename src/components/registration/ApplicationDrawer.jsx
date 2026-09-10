import { useMemo, useState } from "react";
import { createPortal } from "react-dom";
import {
  X, Check, ShieldCheck, ShieldAlert, MessageSquareText, Ban, RotateCcw, CreditCard, Send, AlertTriangle, ExternalLink,
} from "lucide-react";
import { CHECKS, APP_STATUS_TONE } from "../../data/registration.js";
import { useRegistrations } from "../../context/RegistrationContext.jsx";
import { fmtDateTime, initialsOf } from "../../lib/validation.js";
import ReviewSummary from "./ReviewSummary.jsx";
import MemberCard from "../MemberCard.jsx";
import { useCollection } from "../../context/DataContext.jsx";
import { seedMembers, FEE_BY_CATEGORY } from "../../data/seed/members.js";

const ACCENT = "#3f8fd1";

/* Right-hand drawer with the full application, verification checklist,
   duplicate alerts, activity log and decision actions. */
export default function ApplicationDrawer({ appNo, onClose }) {
  const { apps, toggleCheck, approve, reject, requestInfo, resumeVerification, addNote, findDuplicates } = useRegistrations();
  const { add: addMember } = useCollection("members", seedMembers, { prefix: "BD" });
  const app = apps.find((a) => a.appNo === appNo);
  const [tab, setTab] = useState("verify");
  const [note, setNote] = useState("");
  const [decision, setDecision] = useState(null); // 'reject' | 'info'
  const [reason, setReason] = useState("");
  const [card, setCard] = useState(null);

  const dups = useMemo(() => (app ? findDuplicates(app.form, app.appNo) : []), [app, findDuplicates]);
  if (!app) return null;

  const f = app.form;
  const allChecked = CHECKS.every((c) => app.checks[c.key]);
  const closed = app.status === "Approved" || app.status === "Rejected";

  const doApprove = () => {
    const memberId = approve(app.appNo);
    const year = String(new Date().getFullYear());
    addMember({
      id: memberId, name: f.fullName, gender: f.gender, category: f.category, wing: f.wing, status: "Active",
      division: f.pDivision, district: f.pDistrict, thana: f.pThana, union: f.pUnion, ward: f.pVillage,
      blood: f.bloodGroup || "—", phone: f.mobile, email: f.email, dob: f.dob, occupation: f.occupation,
      nid: `****${String(f.idNumber || "").slice(-6)}`, photo: f.photo, joined: year, validTill: String(Number(year) + 1),
      feePaid: false, feeAmount: FEE_BY_CATEGORY[f.category] || 120, payments: [],
      log: [{ at: new Date().toISOString(), by: "District Desk", type: "system", text: `Approved from application ${app.appNo}` }],
    });
    setCard({
      id: memberId,
      name: f.fullName,
      initials: initialsOf(f.fullName),
      category: f.category,
      wing: f.wing === "Main Party" ? "Main" : f.wing,
      district: f.pDistrict,
      blood: f.bloodGroup || "—",
      joined: String(new Date().getFullYear()),
      validTill: String(new Date().getFullYear() + 1),
    });
  };
  const doDecision = () => {
    if (!reason.trim()) return;
    if (decision === "reject") reject(app.appNo, reason.trim());
    else requestInfo(app.appNo, reason.trim());
    setDecision(null); setReason("");
  };
  const postNote = () => {
    if (!note.trim()) return;
    addNote(app.appNo, note.trim());
    setNote("");
  };

  return createPortal(
    <div className="drawer-overlay" onMouseDown={onClose}>
      <aside className="drawer" onMouseDown={(e) => e.stopPropagation()} role="dialog" aria-label={`Application ${app.appNo}`}>
        <header className="drawer-head">
          <div className="cell-main">
            {f.photo ? <img className="avatar avatar-img" src={f.photo} alt="" /> : (
              <div className="avatar" style={{ background: `linear-gradient(150deg, ${ACCENT}, color-mix(in srgb, ${ACCENT} 60%, #000))` }}>{initialsOf(f.fullName)}</div>
            )}
            <div>
              <b style={{ fontSize: 16 }}>{f.fullName}</b>
              <small>{app.appNo} · submitted {fmtDateTime(app.submittedAt)} · {app.mode === "admin" ? "admin-assisted" : "online"}</small>
            </div>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <span className={`pill tone-${APP_STATUS_TONE[app.status]}`}>{app.status}</span>
            <button className="icon-btn" onClick={onClose} aria-label="Close"><X size={18} /></button>
          </div>
        </header>

        <div className="drawer-meta">
          <span className="pill tone-teal">{f.wing}</span>
          <span className="pill tone-blue">{f.category}</span>
          <span className="pill tone-violet">{f.membershipType}</span>
          <span className="drawer-meta-text">{f.pThana}, {f.pDistrict} · {f.mobile}</span>
          {app.memberId && <span className="ref-chip">{app.memberId}</span>}
        </div>

        <nav className="seg-tabs">
          {[["verify", "Verification"], ["details", "Details"], ["activity", `Activity (${app.notes.length})`]].map(([k, l]) => (
            <button key={k} className={tab === k ? "active" : ""} onClick={() => setTab(k)}>{l}</button>
          ))}
        </nav>

        <div className="drawer-body">
          {tab === "verify" && (
            <>
              {dups.length > 0 && (
                <div className="dup-alert">
                  <AlertTriangle size={17} />
                  <div>
                    <b>Possible duplicate{dups.length > 1 ? "s" : ""}</b>
                    <ul>
                      {dups.map((d, i) => (
                        <li key={i}>{d.label} — matched on <em>{d.match}</em>{d.weak ? " (weak match)" : ""}</li>
                      ))}
                    </ul>
                  </div>
                </div>
              )}
              <div className="checklist">
                {CHECKS.map((c) => {
                  const on = !!app.checks[c.key];
                  return (
                    <button key={c.key} type="button" className={`check-item ${on ? "on" : ""}`} disabled={closed} onClick={() => toggleCheck(app.appNo, c.key)}>
                      <span className="ci-box">{on && <Check size={13} />}</span>
                      <span className="ci-text"><b>{c.label}</b><small>{c.hint}</small></span>
                      {c.key === "duplicate" && dups.length > 0 && !on && <span className="pill tone-amber">{dups.length} hit{dups.length > 1 ? "s" : ""}</span>}
                    </button>
                  );
                })}
              </div>
              <div className="review-docs" style={{ marginTop: 16 }}>
                {[["Photo", f.photo], ["ID front", f.idFront], ["ID back", f.idBack], ["Signature", f.signature]].map(([k, v]) => (
                  <div key={k} className="review-doc">
                    {v ? <img src={v} alt={k} /> : <div className="review-doc-empty">Not provided</div>}
                    <span>{k}</span>
                  </div>
                ))}
              </div>
              {app.status === "Rejected" && <div className="note-box rose"><Ban size={15} /> Rejected — {app.reason}</div>}
              {app.status === "Approved" && <div className="note-box green"><ShieldCheck size={15} /> Approved on {fmtDateTime(app.decidedAt)} · Member ID {app.memberId}</div>}
            </>
          )}

          {tab === "details" && <ReviewSummary form={f} showDocuments={false} />}

          {tab === "activity" && (
            <div className="activity">
              {[...app.notes].reverse().map((n, i) => (
                <div key={i} className={`act-row ${n.type}`}>
                  <span className="act-dot" />
                  <div>
                    <p>{n.text}</p>
                    <small>{n.by} · {fmtDateTime(n.at)} · {n.type === "public" ? "visible to applicant" : n.type}</small>
                  </div>
                </div>
              ))}
              <div className="act-compose">
                <input value={note} onChange={(e) => setNote(e.target.value)} placeholder="Add an internal note…" onKeyDown={(e) => e.key === "Enter" && postNote()} />
                <button className="btn btn-primary" onClick={postNote}><Send size={14} /> Add</button>
              </div>
            </div>
          )}
        </div>

        {decision && (
          <div className="drawer-decision">
            <label>{decision === "reject" ? "Reason for rejection (sent to the applicant)" : "What information do you need from the applicant?"}</label>
            <textarea value={reason} onChange={(e) => setReason(e.target.value)} rows={3} autoFocus />
            <div style={{ display: "flex", gap: 8, justifyContent: "flex-end" }}>
              <button className="btn btn-ghost" onClick={() => { setDecision(null); setReason(""); }}>Cancel</button>
              <button className={`btn ${decision === "reject" ? "btn-danger" : "btn-primary"}`} disabled={!reason.trim()} onClick={doDecision}>
                {decision === "reject" ? <><Ban size={14} /> Reject application</> : <><MessageSquareText size={14} /> Send request</>}
              </button>
            </div>
          </div>
        )}

        <footer className="drawer-foot">
          {closed ? (
            <>
              {app.status === "Approved" && (
                <button className="btn btn-ghost" onClick={() => setCard({
                  id: app.memberId, name: f.fullName, initials: initialsOf(f.fullName), category: f.category,
                  wing: f.wing === "Main Party" ? "Main" : f.wing, district: f.pDistrict, blood: f.bloodGroup || "—",
                  joined: String(new Date(app.decidedAt).getFullYear()), validTill: String(new Date(app.decidedAt).getFullYear() + 1),
                })}><CreditCard size={15} /> View card</button>
              )}
              {app.status === "Rejected" && (
                <button className="btn btn-ghost" onClick={() => resumeVerification(app.appNo)}><RotateCcw size={15} /> Reopen</button>
              )}
              <span className="drawer-foot-spacer" />
              <button className="btn btn-ghost" onClick={onClose}>Close</button>
            </>
          ) : (
            <>
              <button className="btn btn-ghost" onClick={() => setDecision("info")}><MessageSquareText size={15} /> Request info</button>
              <button className="btn btn-ghost danger" onClick={() => setDecision("reject")}><Ban size={15} /> Reject</button>
              <span className="drawer-foot-spacer" />
              {app.status === "Info Requested" && (
                <button className="btn btn-ghost" onClick={() => resumeVerification(app.appNo)}><RotateCcw size={15} /> Resume</button>
              )}
              <button className="btn btn-primary" disabled={!allChecked} title={allChecked ? "" : "Complete all verification checks first"} onClick={doApprove}>
                {allChecked ? <ShieldCheck size={15} /> : <ShieldAlert size={15} />} Approve & issue ID
              </button>
            </>
          )}
        </footer>
      </aside>

      {card && (
        <div className="modal-overlay" style={{ zIndex: 90 }} onMouseDown={() => setCard(null)}>
          <div className="modal" onMouseDown={(e) => e.stopPropagation()}>
            <button className="modal-close" onClick={() => setCard(null)} aria-label="Close"><X size={18} /></button>
            <MemberCard member={card} />
            <p className="modal-caption"><ExternalLink size={13} /> The applicant can also see this card from the tracking page.</p>
          </div>
        </div>
      )}
    </div>,
    document.body
  );
}
