/* Field primitives for the registration wizard: labelled input, combobox,
   textarea, checkbox row, radio cards, chip multi-select. All accept `error`. */
import SearchableSelect from "../SearchableSelect.jsx";
import { Check } from "lucide-react";

export function Field({ label, icon: Icon, span, error, hint, required, children, multiline }) {
  return (
    <div className={`field ${span ? `span-${span}` : ""} ${error ? "has-error" : ""}`} style={{ margin: 0 }}>
      <label>{label}{required && <span className="req">*</span>}</label>
      <div className={`input ${multiline ? "multiline" : ""}`}>{Icon && <Icon size={17} />}{children}</div>
      {error ? <div className="field-error">{error}</div> : hint ? <div className="field-hint">{hint}</div> : null}
    </div>
  );
}

export function ComboField({ label, span, error, hint, required, ...rest }) {
  return (
    <div className={`field ${span ? `span-${span}` : ""} ${error ? "has-error" : ""}`} style={{ margin: 0 }}>
      <label>{label}{required && <span className="req">*</span>}</label>
      <SearchableSelect {...rest} />
      {error ? <div className="field-error">{error}</div> : hint ? <div className="field-hint">{hint}</div> : null}
    </div>
  );
}

export function CheckRow({ checked, onChange, children, error }) {
  return (
    <div className={`check-row ${error ? "has-error" : ""}`}>
      <label>
        <input type="checkbox" checked={!!checked} onChange={(e) => onChange(e.target.checked)} />
        <span>{children}</span>
      </label>
      {error && <div className="field-error">{error}</div>}
    </div>
  );
}

export function RadioCards({ options, value, onChange, columns = 3, error }) {
  return (
    <div>
      <div className="radio-cards" style={{ gridTemplateColumns: `repeat(${columns}, 1fr)` }}>
        {options.map((o) => {
          const active = value === o.key;
          return (
            <button type="button" key={o.key} className={`radio-card ${active ? "active" : ""}`} onClick={() => onChange(o.key)}>
              <span className="rc-check">{active && <Check size={13} />}</span>
              <b>{o.label || o.key}</b>
              {o.desc && <p>{o.desc}</p>}
            </button>
          );
        })}
      </div>
      {error && <div className="field-error">{error}</div>}
    </div>
  );
}

export function ChipSelect({ options, value = [], onChange, max }) {
  const toggle = (o) => {
    if (value.includes(o)) onChange(value.filter((v) => v !== o));
    else if (!max || value.length < max) onChange([...value, o]);
  };
  return (
    <div className="chip-grid">
      {options.map((o) => {
        const active = value.includes(o);
        return (
          <button type="button" key={o} className={`chip ${active ? "active" : ""}`} onClick={() => toggle(o)}>
            {active && <Check size={13} className="chip-ic" />} {o}
          </button>
        );
      })}
    </div>
  );
}
