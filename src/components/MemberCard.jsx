import { Download, Printer, ShieldCheck } from "lucide-react";
import PartyLogo from "./PartyLogo.jsx";
import QrCode from "./QrCode.jsx";
import { CATEGORY_TONE } from "../data/members.js";

/* Digital membership card — the visual credential verified in the mobile app. */
export default function MemberCard({ member }) {
  if (!member) return null;
  const tone = CATEGORY_TONE[member.category] || "teal";
  return (
    <div className="mcard-wrap">
      <div className="mcard">
        {/* header band */}
        <div className="mcard-band">
          <PartyLogo size={40} />
          <div className="mcard-band-text">
            <b>Bangladesh Party</b>
            <span>Digital Membership Card</span>
          </div>
          <ShieldCheck size={20} className="mcard-verified" />
        </div>

        {/* body */}
        <div className="mcard-body">
          <div className="mcard-photo" aria-hidden>{member.initials}</div>
          <div className="mcard-info">
            <h3>{member.name}</h3>
            <div className="mcard-id">{member.id}</div>
            <div className="mcard-meta">
              <span className={`pill tone-${tone}`}>{member.category}</span>
              <span className="pill tone-teal">{member.wing}</span>
            </div>
          </div>
          <div className="mcard-qr">
            <QrCode value={`${member.id}|${member.name}`} size={104} />
          </div>
        </div>

        {/* detail grid */}
        <div className="mcard-grid">
          <div><label>District</label><b>{member.district}</b></div>
          <div><label>Blood</label><b>{member.blood}</b></div>
          <div><label>Member since</label><b>{member.joined}</b></div>
          <div><label>Valid till</label><b>{member.validTill}</b></div>
        </div>

        <div className="mcard-foot">
          <span>Verify in the PPMS app</span>
          <span className="mcard-strip" />
        </div>
      </div>

      <div className="mcard-actions">
        <button className="btn btn-primary" onClick={() => window.print()}>
          <Printer size={15} /> Print
        </button>
        <button className="btn btn-primary" onClick={() => window.print()}>
          <Download size={15} /> Download PDF
        </button>
      </div>
    </div>
  );
}
