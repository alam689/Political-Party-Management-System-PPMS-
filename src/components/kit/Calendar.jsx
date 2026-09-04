import { useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { fmtMonth } from "../../lib/format.js";

/* Month grid. events: [{ id, date: "YYYY-MM-DD", title, tone }] */
export default function Calendar({ events = [], onSelectEvent, onSelectDay, initial }) {
  const [cursor, setCursor] = useState(() => { const d = initial ? new Date(initial) : new Date(); d.setDate(1); return d; });
  const y = cursor.getFullYear(), m = cursor.getMonth();
  const first = new Date(y, m, 1), startDow = (first.getDay() + 6) % 7; // Monday first
  const days = new Date(y, m + 1, 0).getDate();
  const cells = [];
  for (let i = 0; i < startDow; i++) cells.push(null);
  for (let d = 1; d <= days; d++) cells.push(d);
  while (cells.length % 7) cells.push(null);
  const key = (d) => `${y}-${String(m + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
  const today = new Date().toISOString().slice(0, 10);
  const byDay = {};
  for (const e of events) (byDay[e.date] = byDay[e.date] || []).push(e);

  return (
    <div className="cal">
      <div className="cal-head">
        <button className="icon-btn" onClick={() => setCursor(new Date(y, m - 1, 1))} aria-label="Previous month"><ChevronLeft size={16} /></button>
        <b>{fmtMonth(cursor)}</b>
        <button className="icon-btn" onClick={() => setCursor(new Date(y, m + 1, 1))} aria-label="Next month"><ChevronRight size={16} /></button>
        <button className="btn btn-ghost" style={{ marginLeft: "auto", padding: "5px 10px" }} onClick={() => { const d = new Date(); d.setDate(1); setCursor(d); }}>Today</button>
      </div>
      <div className="cal-grid">
        {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((d) => <div key={d} className="cal-dow">{d}</div>)}
        {cells.map((d, i) => {
          const k = d ? key(d) : null;
          const evs = k ? byDay[k] || [] : [];
          return (
            <div key={i} className={`cal-cell ${d ? "" : "empty"} ${k === today ? "today" : ""}`} onClick={() => d && onSelectDay && onSelectDay(k)}>
              {d && <span className="cal-day">{d}</span>}
              {evs.slice(0, 3).map((e) => (
                <button key={e.id} className={`cal-ev tone-${e.tone || "teal"}`} onClick={(ev) => { ev.stopPropagation(); onSelectEvent && onSelectEvent(e); }} title={e.title}>{e.title}</button>
              ))}
              {evs.length > 3 && <small className="cal-more">+{evs.length - 3} more</small>}
            </div>
          );
        })}
      </div>
    </div>
  );
}
