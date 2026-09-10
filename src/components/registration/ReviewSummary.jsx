import { Pencil } from "lucide-react";
import { fmtDate, ageFrom } from "../../lib/validation.js";

/* Read-only summary of an application form, grouped by wizard step.
   `onEdit(step)` makes each section header a jump link (applicant view);
   omit it for the admin drawer. */
const dash = (v) => (v === undefined || v === null || v === "" ? "—" : v);

function Section({ title, step, onEdit, rows, children }) {
  return (
    <section className="review-section">
      <header>
        <h4>{title}</h4>
        {onEdit && (
          <button type="button" className="btn btn-ghost review-edit" onClick={() => onEdit(step)}>
            <Pencil size={13} /> Edit
          </button>
        )}
      </header>
      {rows && (
        <dl className="review-grid">
          {rows.map(([k, v]) => (
            <div key={k}><dt>{k}</dt><dd>{dash(v)}</dd></div>
          ))}
        </dl>
      )}
      {children}
    </section>
  );
}

export default function ReviewSummary({ form: f, onEdit, showDocuments = true }) {
  const age = ageFrom(f.dob);
  const addr = (p) => [f[`${p}Address`], f[`${p}Village`], f[`${p}Union`], f[`${p}Thana`], f[`${p}District`], f[`${p}Division`], f[`${p}PostCode`]].filter(Boolean).join(", ");
  return (
    <div className="review">
      <Section title="Personal details" step={1} onEdit={onEdit} rows={[
        ["Full name", f.fullName], ["Name (Bangla)", f.fullNameBn],
        ["Date of birth", f.dob ? `${fmtDate(f.dob)}${age !== null ? ` (${age} yrs)` : ""}` : ""], ["Gender", f.gender],
        ["Father's name", f.fatherName], ["Mother's name", f.motherName],
        ["Spouse", f.spouseName], ["Marital status", f.maritalStatus],
        ["Blood group", f.bloodGroup], [`${f.idType || "ID"} number`, f.idNumber],
      ]} />
      <Section title="Contact & emergency" step={2} onEdit={onEdit} rows={[
        ["Mobile", f.mobile], ["Alternate mobile", f.altMobile], ["Email", f.email],
        ["Emergency contact", f.emergencyName ? `${f.emergencyName} (${f.emergencyRelation || "—"})` : ""], ["Emergency phone", f.emergencyPhone],
      ]} />
      <Section title="Address" step={3} onEdit={onEdit} rows={[
        ["Present address", addr("p")],
        ["Permanent address", f.sameAsPresent ? "Same as present" : addr("m")],
      ]} />
      <Section title="Occupation & education" step={4} onEdit={onEdit} rows={[
        ["Occupation", f.occupation], ["Employer / designation", f.employer],
        ["Education", f.education], ["Institution", f.institution],
        ["Skills", (f.skills || []).join(", ")],
        ["Social", [f.facebook, f.twitter, f.linkedin].filter(Boolean).join(" · ")],
      ]} />
      <Section title="Party affiliation" step={5} onEdit={onEdit} rows={[
        ["Application type", f.membershipType], ["Category", f.category], ["Organisation", f.wing],
        ["Applying through", f.unitCommittee],
        ["Sponsor", f.sponsorId ? `${f.sponsorName || ""} ${f.sponsorId}`.trim() : ""],
        ["Previous member ID", f.previousMemberId],
        ["Previous positions", f.previousPositions],
        ["Other party before", f.otherPartyBefore ? f.otherPartyName || "Yes" : "No"],
        ["Political history", f.politicalHistory],
      ]} />
      {showDocuments && (
        <Section title="Documents" step={6} onEdit={onEdit}>
          <div className="review-docs">
            {[["Photo", f.photo], ["ID front", f.idFront], ["ID back", f.idBack], ["Signature", f.signature]].map(([k, v]) => (
              <div key={k} className="review-doc">
                {v ? <img src={v} alt={k} /> : <div className="review-doc-empty">Not provided</div>}
                <span>{k}</span>
              </div>
            ))}
          </div>
        </Section>
      )}
    </div>
  );
}
