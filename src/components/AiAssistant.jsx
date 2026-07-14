import { useState, useRef, useEffect } from "react";
import { Sparkles, X, Send, Users, Megaphone, ShieldCheck } from "lucide-react";
import { askAI, AI_ENABLED } from "../lib/aiClient.js";

/* The six AI-feature groups from the PPMS spec, each with sample prompts
   and a canned decision-support answer (demo). Humans keep final say. */
const CAPS = [
  {
    group: "Member Analytics", icon: Users, tone: "blue",
    prompts: [
      { q: "Forecast membership growth for Q3", a: "Projected Q3 growth is +3.4% (≈ 82,000 net new members), driven by Chattogram and Rajshahi divisions. Renewal lift in the youth wing is the biggest factor. This is a forecast for planning — confirm before acting." },
      { q: "Which regions show churn risk?", a: "Elevated churn risk (fee lapse + low engagement) is flagged in 4 districts: Barishal, Khulna, Rangpur and Sylhet-rural. Suggested action: targeted renewal drive. Review with the regional coordinators before launching." },
    ],
  },
  {
    group: "Campaign Intelligence", icon: Megaphone, tone: "amber",
    prompts: [
      { q: "Draft a manifesto section on education", a: "Draft outline: (1) universal secondary access, (2) teacher training & pay reform, (3) digital classrooms, (4) skills-to-jobs pipeline. I can expand any point into full copy — all drafts need human review and approval before publication." },
      { q: "Summarise social sentiment in Sylhet", a: "Sylhet sentiment over 7 days: 58% positive, 27% neutral, 15% negative. Positive spikes around the local rally; negative cluster is about transport. Directional signal only — verify against field reports." },
    ],
  },
  {
    group: "Compliance & Documents", icon: ShieldCheck, tone: "rose",
    prompts: [
      { q: "Flag suspicious donations this month", a: "42 donations flagged for review: 31 exceed the individual cap, 8 have mismatched donor IDs, 3 are rapid repeat transactions. Nothing is auto-actioned — these are routed to the Finance auditor for a human decision." },
      { q: "Find duplicate memberships", a: "Detected 1,208 likely duplicates by NID + phone + name similarity. 340 are high-confidence. Recommend a merge review queue. I never delete records — an operator confirms each merge." },
    ],
  },
];

const ANSWER_MAP = Object.fromEntries(
  CAPS.flatMap((c) => c.prompts.map((p) => [p.q, p.a]))
);

const GENERIC =
  "I can help across membership, committees, campaigns, elections, finance and communication — with forecasting, drafting, sentiment, translation and compliance checks. I surface options and evidence; a human always makes the final decision.";

export default function AiAssistant() {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState([
    { from: "bot", text: "Hello 👋 I'm the PPMS AI Assistant. Ask me to forecast, draft, translate, or run a compliance check. Try a suggestion below." },
  ]);
  const [typing, setTyping] = useState(false);
  const [draft, setDraft] = useState("");
  const bodyRef = useRef(null);

  // Bring the latest question to the top so its answer reads from the start
  // (rather than jumping to the very bottom and hiding the answer's opening).
  useEffect(() => {
    const body = bodyRef.current;
    if (!body) return;
    const users = body.querySelectorAll(".ai-msg.user");
    const last = users[users.length - 1];
    if (last) {
      body.scrollTo({ top: last.offsetTop - 12, behavior: "smooth" });
    } else {
      body.scrollTop = body.scrollHeight;
    }
  }, [messages, typing, open]);

  const ask = async (question) => {
    const q = question.trim();
    if (!q || typing) return;

    // Build the API conversation (user/assistant turns) before adding this one.
    const convo = messages
      .filter((m) => m.from === "user" || m.from === "bot")
      .map((m) => ({ role: m.from === "user" ? "user" : "assistant", content: m.text }));
    convo.push({ role: "user", content: q });
    while (convo.length && convo[0].role !== "user") convo.shift();

    setMessages((m) => [...m, { from: "user", text: q }]);
    setDraft("");
    setTyping(true);

    const fallback = () => new Promise((r) => setTimeout(() => r(ANSWER_MAP[q] || GENERIC), 500));
    let reply;
    try {
      reply = AI_ENABLED ? await askAI(convo) : await fallback();
    } catch {
      reply = ANSWER_MAP[q] || GENERIC; // backend unreachable → graceful demo answer
    }
    setTyping(false);
    setMessages((m) => [...m, { from: "bot", text: reply }]);
  };

  return (
    <>
      {!open && (
        <button className="ai-fab" onClick={() => setOpen(true)} aria-label="Open AI Assistant">
          <span className="spark"><Sparkles size={16} /></span>
          <span className="fab-text">AI Assistant</span>
          <span className="fab-dot" />
        </button>
      )}

      {open && (
        <section className="ai-panel" role="dialog" aria-label="AI Assistant">
          <header className="ai-head">
            <div className="ai-mark"><Sparkles size={18} /></div>
            <div className="ai-title">
              <b>PPMS AI Assistant</b>
              <span>Decision support · humans decide</span>
            </div>
            <button className="ai-close" onClick={() => setOpen(false)} aria-label="Close">
              <X size={17} />
            </button>
          </header>

          <div className="ai-body" ref={bodyRef}>
            {messages.map((m, i) => (
              <div key={i} className={`ai-msg ${m.from}`}>{m.text}</div>
            ))}
            {typing && (
              <div className="ai-msg bot">
                <span className="ai-typing"><i /><i /><i /></span>
              </div>
            )}

            <div className="ai-caps">
              {CAPS.map((c) => (
                <div className="ai-cap" key={c.group} style={{ "--tc": `var(--tone-${c.tone})` }}>
                  <div className="ai-cap-label"><c.icon size={13} /> {c.group}</div>
                  <div className="ai-suggest">
                    {c.prompts.map((p) => (
                      <button key={p.q} className="ai-chip" onClick={() => ask(p.q)}>{p.q}</button>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>

          <form
            className="ai-foot"
            onSubmit={(e) => { e.preventDefault(); ask(draft); }}
          >
            <div className="ai-input">
              <input
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                placeholder="Ask the assistant…"
                aria-label="Message"
              />
            </div>
            <button className="ai-send" type="submit" disabled={!draft.trim()} aria-label="Send">
              <Send size={17} />
            </button>
          </form>
        </section>
      )}
    </>
  );
}
