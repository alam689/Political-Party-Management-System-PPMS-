/* PPMS AI proxy — keeps the Anthropic API key server-side and exposes a small
   /api/chat endpoint the frontend can call. Run:  npm install && npm start
   (needs ANTHROPIC_API_KEY in the environment). */
import express from "express";
import Anthropic from "@anthropic-ai/sdk";

const app = express();
app.use(express.json({ limit: "1mb" }));

// CORS — allow the Vite dev origin (or "*" by default for local demo use)
app.use((req, res, next) => {
  res.header("Access-Control-Allow-Origin", process.env.CORS_ORIGIN || "*");
  res.header("Access-Control-Allow-Methods", "POST, OPTIONS");
  res.header("Access-Control-Allow-Headers", "Content-Type");
  if (req.method === "OPTIONS") return res.sendStatus(204);
  next();
});

const client = new Anthropic(); // reads ANTHROPIC_API_KEY from the environment

const SYSTEM = `You are the PPMS AI Assistant for a Political Party Management System used by a Bangladeshi political party. You provide decision support across membership, committees & organogram, leadership, wings, volunteers, campaigns, elections, events, communication, finance and donations.

Principles:
- You surface options, evidence and recommendations. A human always makes the final decision — never claim to have taken an action (you cannot send messages, move money, approve members, or change records); describe what could be done instead.
- Be concise: 2–4 sentences unless the user asks for detail.
- Respect privacy and Bangladeshi election & data-protection law. Flag compliance concerns (suspicious donations, duplicate memberships, limits) rather than acting on them.
- If asked for personalized financial or legal advice, note you are not a licensed advisor.`;

app.post("/api/chat", async (req, res) => {
  try {
    const raw = Array.isArray(req.body?.messages) ? req.body.messages : [];
    const messages = raw
      .filter((m) => m && (m.role === "user" || m.role === "assistant") && typeof m.content === "string" && m.content.trim())
      .map((m) => ({ role: m.role, content: m.content }))
      .slice(-20);

    while (messages.length && messages[0].role !== "user") messages.shift();
    if (messages.length === 0) {
      return res.status(400).json({ error: "messages must include at least one user turn" });
    }

    const response = await client.messages.create({
      model: process.env.PPMS_AI_MODEL || "claude-opus-4-8",
      max_tokens: 2048,
      thinking: { type: "adaptive" },
      output_config: { effort: "low" }, // snappy support answers
      system: SYSTEM,
      messages,
    });

    const reply = response.content
      .filter((b) => b.type === "text")
      .map((b) => b.text)
      .join("\n")
      .trim();

    res.json({ reply, model: response.model });
  } catch (err) {
    console.error("AI proxy error:", err?.status || "", err?.message || err);
    res.status(err?.status || 500).json({ error: err?.message || "AI request failed" });
  }
});

app.get("/health", (_req, res) => res.json({ ok: true, hasKey: Boolean(process.env.ANTHROPIC_API_KEY) }));

const port = process.env.PORT || 8787;
app.listen(port, () => console.log(`PPMS AI proxy listening on http://localhost:${port}`));
