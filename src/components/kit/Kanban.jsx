import { useState } from "react";

/* Drag-and-drop board. columns: [{ key, label, tone }], cards carry `status`. */
export default function Kanban({ columns, cards, renderCard, onMove, onOpen }) {
  const [over, setOver] = useState(null);
  return (
    <div className="kanban">
      {columns.map((col) => {
        const list = cards.filter((c) => c.status === col.key);
        return (
          <div
            key={col.key}
            className={`kanban-col ${over === col.key ? "over" : ""}`}
            onDragOver={(e) => { e.preventDefault(); setOver(col.key); }}
            onDragLeave={() => setOver(null)}
            onDrop={(e) => { e.preventDefault(); const id = e.dataTransfer.getData("text/plain"); setOver(null); if (id) onMove(id, col.key); }}
          >
            <div className="kanban-head">
              <span className={`pill tone-${col.tone || "teal"}`}>{col.label}</span>
              <small>{list.length}</small>
            </div>
            <div className="kanban-cards">
              {list.map((c) => (
                <div key={c.id} className="kanban-card" draggable onDragStart={(e) => e.dataTransfer.setData("text/plain", c.id)} onClick={() => onOpen && onOpen(c)}>
                  {renderCard(c)}
                </div>
              ))}
              {list.length === 0 && <div className="kanban-empty">Drop here</div>}
            </div>
          </div>
        );
      })}
    </div>
  );
}
