/* Frontend → backend AI proxy. The browser never holds the Anthropic API key;
   it POSTs the conversation to VITE_AI_ENDPOINT (your proxy in server/), which
   calls Claude server-side. If the endpoint isn't configured or the call fails,
   the assistant falls back to the built-in demo answers. */

const ENDPOINT = import.meta.env.VITE_AI_ENDPOINT || "";
export const AI_ENABLED = Boolean(ENDPOINT);

/** messages: [{ role: "user" | "assistant", content: string }] → reply string */
export async function askAI(messages) {
  if (!ENDPOINT) throw new Error("AI endpoint not configured");
  const res = await fetch(ENDPOINT, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ messages }),
  });
  if (!res.ok) {
    const detail = await res.text().catch(() => "");
    throw new Error(`AI backend ${res.status}: ${detail.slice(0, 120)}`);
  }
  const data = await res.json();
  if (!data || typeof data.reply !== "string" || !data.reply.trim()) {
    throw new Error("AI backend returned an empty reply");
  }
  return data.reply.trim();
}
