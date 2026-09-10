/* Formatting + deterministic helpers shared by every module. */

export const nowIso = () => new Date().toISOString();
export const todayIso = () => new Date().toISOString().slice(0, 10);
export const addDays = (iso, d) => { const x = new Date(iso); x.setDate(x.getDate() + d); return x.toISOString().slice(0, 10); };
export const addHoursIso = (iso, h) => new Date(new Date(iso).getTime() + h * 3600000).toISOString();

export const fmtDate = (iso) => {
  if (!iso) return "—";
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? iso : d.toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });
};
export const fmtDateTime = (iso) => {
  if (!iso) return "—";
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? iso : d.toLocaleString("en-GB", { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });
};
export const fmtMonth = (d) => d.toLocaleDateString("en-GB", { month: "long", year: "numeric" });
export const relTime = (iso) => {
  if (!iso) return "";
  const diff = (Date.now() - new Date(iso).getTime()) / 1000;
  if (diff < 60) return "just now";
  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
  if (diff < 86400 * 30) return `${Math.floor(diff / 86400)}d ago`;
  return fmtDate(iso);
};

export const num = (n) => (n === null || n === undefined || n === "" ? "—" : Number(n).toLocaleString("en-IN"));
export const pct = (a, b) => (b ? Math.round((a / b) * 100) : 0);

/* Bangladeshi money: lakh / crore notation */
export const money = (n, { compact = true } = {}) => {
  if (n === null || n === undefined || n === "") return "—";
  const v = Number(n);
  const sign = v < 0 ? "-" : "";
  const a = Math.abs(v);
  if (compact && a >= 1e7) return `${sign}৳ ${(a / 1e7).toFixed(a >= 1e8 ? 0 : 2).replace(/\.00$/, "")}Cr`;
  if (compact && a >= 1e5) return `${sign}৳ ${(a / 1e5).toFixed(a >= 1e6 ? 0 : 1).replace(/\.0$/, "")}L`;
  return `${sign}৳ ${a.toLocaleString("en-IN")}`;
};

export const initialsOf = (name = "") =>
  String(name).trim().split(/\s+/).slice(0, 2).map((p) => p[0] || "").join("").toUpperCase() || "?";

export const titleCase = (s = "") => s.replace(/\b\w/g, (c) => c.toUpperCase());

/* deterministic PRNG so demo data is stable across reloads */
export function rng(seed = 1) {
  let a = seed >>> 0;
  return () => {
    a += 0x6d2b79f5;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export const pick = (r, arr) => arr[Math.floor(r() * arr.length)];
export const between = (r, lo, hi) => Math.floor(lo + r() * (hi - lo + 1));
export const chance = (r, p) => r() < p;

/* IDs like CMP-0042: next sequence number after the highest existing */
export function nextId(items, prefix, width = 4) {
  let max = 0;
  for (const it of items) {
    const m = String(it.id || "").match(new RegExp(`^${prefix}-(\\d+)$`));
    if (m) max = Math.max(max, Number(m[1]));
  }
  return `${prefix}-${String(max + 1).padStart(width, "0")}`;
}

export const sum = (arr, fn = (x) => x) => arr.reduce((s, x) => s + (Number(fn(x)) || 0), 0);
export const groupBy = (arr, fn) => arr.reduce((m, x) => { const k = fn(x); (m[k] = m[k] || []).push(x); return m; }, {});
export const countBy = (arr, fn) => arr.reduce((m, x) => { const k = fn(x); m[k] = (m[k] || 0) + 1; return m; }, {});
export const uniq = (arr) => Array.from(new Set(arr.filter((v) => v !== undefined && v !== null && v !== "")));

export function downloadCsv(filename, rows, columns) {
  const esc = (v) => `"${String(v ?? "").replace(/"/g, '""')}"`;
  const head = columns.map((c) => esc(c.label)).join(",");
  const body = rows.map((r) => columns.map((c) => esc(typeof c.value === "function" ? c.value(r) : r[c.key])).join(","));
  const blob = new Blob([[head, ...body].join("\n")], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url; a.download = filename; a.click();
  URL.revokeObjectURL(url);
}
