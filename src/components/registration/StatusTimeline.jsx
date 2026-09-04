import { Check, Clock, X, MessageSquareWarning } from "lucide-react";
import { fmtDateTime } from "../../lib/validation.js";

/* Applicant-facing progress: Submitted → Verification → Committee review →
   Decision, plus any public notes from the desk. */
export default function StatusTimeline({ app }) {
  const { status, submittedAt, decidedAt, notes = [] } = app;
  const checksDone = Object.values(app.checks || {}).filter(Boolean).length;
  const stages = [
    { label: "Application submitted", state: "done", at: submittedAt },
    {
      label: "Identity & document verification",
      state: status === "Pending" ? "next" : status === "Info Requested" ? "hold" : status === "Verifying" && checksDone < 3 ? "current" : "done",
      detail: status === "Info Requested" ? "Waiting for information from you" : `${checksDone} of 5 checks complete`,
    },
    {
      label: "Ward / unit committee review",
      state: status === "Approved" || status === "Rejected" ? "done" : status === "Verifying" && checksDone >= 3 ? "current" : "next",
    },
    {
      label: status === "Rejected" ? "Rejected" : "Approved & card issued",
      state: status === "Approved" ? "done" : status === "Rejected" ? "fail" : "next",
      at: decidedAt,
      detail: status === "Approved" ? `Member ID ${app.memberId}` : status === "Rejected" ? app.reason : "",
    },
  ];
  const publicNotes = notes.filter((n) => n.type === "public");

  return (
    <div className="timeline">
      {stages.map((s, i) => (
        <div key={i} className={`tl-item ${s.state}`}>
          <span className="tl-dot">
            {s.state === "done" ? <Check size={12} /> : s.state === "fail" ? <X size={12} /> : s.state === "hold" ? <MessageSquareWarning size={12} /> : <Clock size={12} />}
          </span>
          <div className="tl-body">
            <b>{s.label}</b>
            {s.detail && <p>{s.detail}</p>}
            {s.at && <small>{fmtDateTime(s.at)}</small>}
          </div>
        </div>
      ))}
      {publicNotes.length > 0 && (
        <div className="tl-notes">
          <h5>Messages from the registration desk</h5>
          {publicNotes.map((n, i) => (
            <div key={i} className="tl-note">
              <p>{n.text}</p>
              <small>{n.by} · {fmtDateTime(n.at)}</small>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
