import { useMemo, useState } from "react";
import { Search, X, SlidersHorizontal, ChevronLeft, ChevronRight, ArrowUpDown, ArrowUp, ArrowDown } from "lucide-react";
import SearchableSelect from "../SearchableSelect.jsx";

/* Client-side data table: search, faceted filters, sort, pagination, selection.
   columns: [{ key, label, render?(row), sortValue?(row), align?, width?, sortable? }]
   filters: [{ key, label, options? }] — options derived from rows when omitted. */
export default function DataTable({
  columns, rows, rowKey = "id", searchKeys = [], searchPlaceholder = "Search…",
  filters = [], defaultSort, pageSize = 10, onRowClick, selectable = false, bulk,
  emptyTitle = "Nothing here", emptyText = "No records match the current filters.",
  toolbarRight, tabs, tab, onTab, dense = false, rowClass,
}) {
  const [q, setQ] = useState("");
  const [fv, setFv] = useState({});
  const [sort, setSort] = useState(defaultSort || null); // { key, dir }
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState([]);

  const filterDefs = useMemo(() => filters.map((f) => ({
    ...f,
    options: ["All", ...(f.options || Array.from(new Set(rows.map((r) => r[f.key]).filter((v) => v !== undefined && v !== null && v !== ""))).sort())],
  })), [filters, rows]);

  const filtered = useMemo(() => {
    const s = q.trim().toLowerCase();
    let list = rows.filter((r) => {
      for (const f of filterDefs) {
        const v = fv[f.key];
        if (v && v !== "All" && String(r[f.key]) !== String(v)) return false;
      }
      if (s) {
        const hay = searchKeys.map((k) => (typeof k === "function" ? k(r) : r[k])).join(" ").toLowerCase();
        if (!hay.includes(s)) return false;
      }
      return true;
    });
    if (sort) {
      const col = columns.find((c) => c.key === sort.key);
      const val = (r) => (col?.sortValue ? col.sortValue(r) : r[sort.key]);
      list = [...list].sort((a, b) => {
        const av = val(a), bv = val(b);
        const c = typeof av === "number" && typeof bv === "number" ? av - bv : String(av ?? "").localeCompare(String(bv ?? ""));
        return sort.dir === "asc" ? c : -c;
      });
    }
    return list;
  }, [rows, q, fv, sort, filterDefs, searchKeys, columns]);

  const pages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const cur = Math.min(page, pages);
  const slice = filtered.slice((cur - 1) * pageSize, cur * pageSize);

  const toggleSort = (key) => setSort((s) => (s?.key === key ? (s.dir === "asc" ? { key, dir: "desc" } : null) : { key, dir: "asc" }));
  const visSel = selected.filter((id) => filtered.some((r) => r[rowKey] === id));
  const allSel = slice.length > 0 && slice.every((r) => visSel.includes(r[rowKey]));
  const toggleAll = () => setSelected(allSel ? visSel.filter((id) => !slice.some((r) => r[rowKey] === id)) : Array.from(new Set([...visSel, ...slice.map((r) => r[rowKey])])));
  const toggleOne = (id) => setSelected((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]));

  return (
    <div className="dt">
      {tabs && (
        <nav className="seg-tabs" style={{ margin: "12px 18px 0" }}>
          {tabs.map((t) => (
            <button key={t.key} className={tab === t.key ? "active" : ""} onClick={() => { onTab(t.key); setPage(1); }}>
              {t.label} {t.count !== undefined && <span className="seg-count">{t.count}</span>}
            </button>
          ))}
        </nav>
      )}
      <div className="toolbar">
        <div className="toolbar-search">
          <Search size={16} />
          <input value={q} onChange={(e) => { setQ(e.target.value); setPage(1); }} placeholder={searchPlaceholder} aria-label="Search" />
          {q && <button className="toolbar-clear" onClick={() => setQ("")} aria-label="Clear"><X size={15} /></button>}
        </div>
        {filterDefs.map((f, i) => (
          <div key={f.key} className="toolbar-filter">
            {i === 0 && <SlidersHorizontal size={15} className="tf-ic" />}
            <SearchableSelect options={f.options} value={fv[f.key] || "All"} onChange={(v) => { setFv((x) => ({ ...x, [f.key]: v })); setPage(1); }} placeholder={f.label} />
          </div>
        ))}
        {toolbarRight && <div className="toolbar-right">{toolbarRight}</div>}
      </div>

      {selectable && visSel.length > 0 && bulk && (
        <div className="bulk-bar fade-in">
          <b>{visSel.length} selected</b>
          {bulk(visSel, () => setSelected([]))}
          <span className="bulk-spacer" />
          <button className="btn btn-ghost" onClick={() => setSelected([])}><X size={14} /> Clear</button>
        </div>
      )}

      <div className="table-wrap">
        <table className={`data ${dense ? "dense" : ""}`}>
          <thead>
            <tr>
              {selectable && <th style={{ width: 36 }}><input type="checkbox" className="row-check" checked={allSel} onChange={toggleAll} aria-label="Select all" /></th>}
              {columns.map((c) => (
                <th key={c.key} style={{ textAlign: c.align || "left", width: c.width }}>
                  {c.sortable === false ? c.label : (
                    <button className="th-sort" onClick={() => toggleSort(c.key)}>
                      {c.label}
                      {sort?.key === c.key ? (sort.dir === "asc" ? <ArrowUp size={12} /> : <ArrowDown size={12} />) : <ArrowUpDown size={12} className="dim" />}
                    </button>
                  )}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {slice.map((r) => {
              const id = r[rowKey];
              return (
                <tr key={id} className={`${visSel.includes(id) ? "selected" : ""} ${rowClass ? rowClass(r) : ""}`} onClick={onRowClick ? () => onRowClick(r) : undefined} style={onRowClick ? { cursor: "pointer" } : undefined}>
                  {selectable && <td onClick={(e) => e.stopPropagation()}><input type="checkbox" className="row-check" checked={visSel.includes(id)} onChange={() => toggleOne(id)} aria-label={`Select ${id}`} /></td>}
                  {columns.map((c) => (
                    <td key={c.key} style={{ textAlign: c.align || "left" }} onClick={c.stop ? (e) => e.stopPropagation() : undefined}>
                      {c.render ? c.render(r) : (r[c.key] ?? "—")}
                    </td>
                  ))}
                </tr>
              );
            })}
            {slice.length === 0 && (
              <tr><td colSpan={columns.length + (selectable ? 1 : 0)}>
                <div className="stub" style={{ padding: "34px 12px" }}><h3>{emptyTitle}</h3><p>{emptyText}</p></div>
              </td></tr>
            )}
          </tbody>
        </table>
      </div>

      <div className="dt-foot">
        <span>{filtered.length === 0 ? "0 records" : `${(cur - 1) * pageSize + 1}–${Math.min(cur * pageSize, filtered.length)} of ${filtered.length}`}</span>
        <div className="dt-pager">
          <button className="icon-btn" disabled={cur <= 1} onClick={() => setPage(cur - 1)} aria-label="Previous page"><ChevronLeft size={16} /></button>
          <span>Page {cur} / {pages}</span>
          <button className="icon-btn" disabled={cur >= pages} onClick={() => setPage(cur + 1)} aria-label="Next page"><ChevronRight size={16} /></button>
        </div>
      </div>
    </div>
  );
}
