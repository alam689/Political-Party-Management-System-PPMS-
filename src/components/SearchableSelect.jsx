import { useState, useRef, useEffect, useMemo } from "react";
import { ChevronDown, Search, Check } from "lucide-react";

/* Accessible searchable combobox. Type to filter; click / Enter to select.
   With allowCustom, any typed value can be committed (for Thana / Union where
   the seeded list may not cover every location). */
export default function SearchableSelect({
  value,
  onChange,
  options = [],
  placeholder = "Select…",
  label,
  disabled = false,
  allowCustom = false,
  icon: Icon,
  id,
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [hl, setHl] = useState(0);
  const rootRef = useRef(null);
  const inputRef = useRef(null);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return options;
    return options.filter((o) => o.toLowerCase().includes(q));
  }, [query, options]);

  const showCustom =
    allowCustom &&
    query.trim() &&
    !options.some((o) => o.toLowerCase() === query.trim().toLowerCase());

  useEffect(() => {
    const onDoc = (e) => {
      if (rootRef.current && !rootRef.current.contains(e.target)) {
        setOpen(false);
        setQuery("");
      }
    };
    document.addEventListener("mousedown", onDoc);
    return () => document.removeEventListener("mousedown", onDoc);
  }, []);

  const openMenu = () => {
    if (disabled) return;
    setOpen(true);
    setQuery("");
    setHl(0);
    setTimeout(() => inputRef.current?.focus(), 0);
  };

  const commit = (val) => {
    onChange(val);
    setOpen(false);
    setQuery("");
  };

  const onKeyDown = (e) => {
    const max = filtered.length + (showCustom ? 1 : 0);
    if (e.key === "ArrowDown") { e.preventDefault(); setHl((h) => Math.min(h + 1, max - 1)); }
    else if (e.key === "ArrowUp") { e.preventDefault(); setHl((h) => Math.max(h - 1, 0)); }
    else if (e.key === "Enter") {
      e.preventDefault();
      if (hl < filtered.length) commit(filtered[hl]);
      else if (showCustom) commit(query.trim());
    } else if (e.key === "Escape") { setOpen(false); setQuery(""); }
  };

  return (
    <div
      ref={rootRef}
      className={`combo ${open ? "open" : ""} ${disabled ? "disabled" : ""}`}
    >
      <div className="combo-control" onClick={openMenu}>
        {Icon && <Icon size={17} />}
        {open ? (
          <input
            ref={inputRef}
            id={id}
            value={query}
            onChange={(e) => { setQuery(e.target.value); setHl(0); }}
            onKeyDown={onKeyDown}
            placeholder={label ? `Search ${label.toLowerCase()}…` : "Search…"}
            autoComplete="off"
          />
        ) : label ? (
          <span className="combo-value">
            <span className="combo-lead">{label}:</span> {value || "All"}
          </span>
        ) : (
          <span className={`combo-value ${value ? "" : "ph"}`}>
            {value || placeholder}
          </span>
        )}
        <ChevronDown size={16} className="chev" />
      </div>

      {open && (
        <div className="combo-menu" role="listbox">
          {filtered.length === 0 && !showCustom && (
            <div className="combo-empty">No matches</div>
          )}
          {filtered.map((o, i) => (
            <div
              key={o}
              role="option"
              aria-selected={o === value}
              className={`combo-option ${i === hl ? "hl" : ""}`}
              onMouseEnter={() => setHl(i)}
              onMouseDown={(e) => { e.preventDefault(); commit(o); }}
            >
              <span>{o}</span>
              {o === value && <Check size={15} />}
            </div>
          ))}
          {showCustom && (
            <div
              role="option"
              className={`combo-option custom ${hl === filtered.length ? "hl" : ""}`}
              onMouseEnter={() => setHl(filtered.length)}
              onMouseDown={(e) => { e.preventDefault(); commit(query.trim()); }}
            >
              <Search size={14} /> Use “{query.trim()}”
            </div>
          )}
        </div>
      )}
    </div>
  );
}
