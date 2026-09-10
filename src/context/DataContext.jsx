/* Generic front-end entity store. Every module keeps its records in a named
   collection here; the whole store persists to localStorage. Replace the
   bodies of add/update/remove with API calls when the backend exists. */
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { nextId, nowIso } from "../lib/format.js";

const KEY = "ppms-data-v1";
const Ctx = createContext(null);

export function DataProvider({ children }) {
  const [state, setState] = useState(() => {
    try { const raw = localStorage.getItem(KEY); return raw ? JSON.parse(raw) : {}; } catch { return {}; }
  });
  const timer = useRef(null);
  useEffect(() => {
    clearTimeout(timer.current);
    timer.current = setTimeout(() => { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { /* quota */ } }, 300);
    return () => clearTimeout(timer.current);
  }, [state]);

  const ensure = useCallback((name, seed) => setState((s) => (s[name] ? s : { ...s, [name]: seed })), []);
  const setCollection = useCallback((name, updater) =>
    setState((s) => ({ ...s, [name]: typeof updater === "function" ? updater(s[name] || []) : updater })), []);
  const resetAll = useCallback(() => { try { localStorage.removeItem(KEY); } catch { /* ignore */ } setState({}); }, []);

  const value = useMemo(() => ({ state, ensure, setCollection, resetAll }), [state, ensure, setCollection, resetAll]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useData() {
  const v = useContext(Ctx);
  if (!v) throw new Error("useData must be used inside DataProvider");
  return v;
}

/* useCollection("campaigns", seedCampaigns, { prefix: "CMP" }) */
export function useCollection(name, seedFn, { prefix = name.slice(0, 3).toUpperCase() } = {}) {
  const { state, ensure, setCollection } = useData();
  const existing = state[name];
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const seed = useMemo(() => (existing ? null : seedFn()), [name]);
  useEffect(() => { if (!existing) ensure(name, seed); }, [existing, ensure, name, seed]);
  const items = existing || seed || [];

  const add = useCallback((item) => {
    let created;
    setCollection(name, (list) => {
      created = { id: item.id || nextId(list, prefix), createdAt: nowIso(), ...item };
      return [created, ...list];
    });
    return created;
  }, [name, prefix, setCollection]);

  const update = useCallback((id, patch) => setCollection(name, (list) =>
    list.map((x) => (x.id === id ? { ...x, ...(typeof patch === "function" ? patch(x) : patch), updatedAt: nowIso() } : x))), [name, setCollection]);
  const remove = useCallback((id) => setCollection(name, (list) => list.filter((x) => x.id !== id)), [name, setCollection]);
  const removeMany = useCallback((ids) => setCollection(name, (list) => list.filter((x) => !ids.includes(x.id))), [name, setCollection]);
  const replaceAll = useCallback((next) => setCollection(name, next), [name, setCollection]);
  const reset = useCallback(() => setCollection(name, seedFn()), [name, seedFn, setCollection]);

  return { items, add, update, remove, removeMany, replaceAll, reset };
}
