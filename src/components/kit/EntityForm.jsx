import { useState } from "react";
import { Save, X } from "lucide-react";
import Drawer from "./Drawer.jsx";
import { Field, ComboField, CheckRow, ChipSelect } from "../registration/FormFields.jsx";

/* Schema-driven form.
   field: { key, label, type, options, required, span, placeholder, hint, min, max, rows,
            allowCustom, validate(value, values) => string|undefined, showIf(values) => bool,
            default }
   types: text | number | money | date | time | datetime | tel | email | textarea |
          select | multiselect | checkbox | readonly */
export function defaultsFor(fields, initial = {}) {
  const v = {};
  for (const f of fields) v[f.key] = initial[f.key] ?? f.default ?? (f.type === "multiselect" ? [] : f.type === "checkbox" ? false : "");
  return { ...initial, ...v };
}

export function validateFields(fields, values) {
  const e = {};
  for (const f of fields) {
    if (f.showIf && !f.showIf(values)) continue;
    const v = values[f.key];
    const empty = v === undefined || v === null || v === "" || (Array.isArray(v) && !v.length);
    if (f.required && empty) { e[f.key] = "Required"; continue; }
    if (empty) continue;
    if ((f.type === "number" || f.type === "money") && Number.isNaN(Number(v))) e[f.key] = "Enter a number";
    else if (f.min !== undefined && Number(v) < f.min) e[f.key] = `Minimum ${f.min}`;
    else if (f.max !== undefined && Number(v) > f.max) e[f.key] = `Maximum ${f.max}`;
    else if (f.type === "email" && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v)) e[f.key] = "Invalid email";
    else if (f.type === "tel" && !/^01[3-9]\d{8}$/.test(v)) e[f.key] = "Use 01XXXXXXXXX";
    else if (f.validate) { const m = f.validate(v, values); if (m) e[f.key] = m; }
  }
  return e;
}

export function EntityForm({ fields, values, onChange, errors = {}, columns = 3 }) {
  const set = (k, v) => onChange({ ...values, [k]: v });
  return (
    <div className="reg-grid" style={{ gridTemplateColumns: `repeat(${columns}, 1fr)` }}>
      {fields.filter((f) => !f.showIf || f.showIf(values)).map((f) => {
        const common = { label: f.label, span: f.span, required: f.required, error: errors[f.key], hint: f.hint };
        const v = values[f.key];
        switch (f.type) {
          case "select":
            return <ComboField key={f.key} {...common} options={f.options || []} value={v || ""} onChange={(x) => set(f.key, x)} placeholder={f.placeholder || "Select…"} allowCustom={f.allowCustom} disabled={f.disabled} />;
          case "multiselect":
            return (
              <div key={f.key} className={`field ${f.span ? `span-${f.span}` : ""}`} style={{ margin: 0 }}>
                <label>{f.label}{f.required && <span className="req">*</span>}</label>
                <ChipSelect options={f.options || []} value={v || []} onChange={(x) => set(f.key, x)} max={f.max} />
                {errors[f.key] && <div className="field-error">{errors[f.key]}</div>}
              </div>
            );
          case "checkbox":
            return (
              <div key={f.key} className={`field ${f.span ? `span-${f.span}` : ""}`} style={{ margin: 0, alignSelf: "end" }}>
                <CheckRow checked={!!v} onChange={(x) => set(f.key, x)} error={errors[f.key]}>{f.label}</CheckRow>
              </div>
            );
          case "textarea":
            return (
              <Field key={f.key} {...common} multiline>
                <textarea rows={f.rows || 3} value={v || ""} onChange={(e) => set(f.key, e.target.value)} placeholder={f.placeholder} />
              </Field>
            );
          case "readonly":
            return (
              <Field key={f.key} {...common}><input value={v ?? ""} readOnly style={{ color: "var(--text-muted)" }} /></Field>
            );
          case "money":
            return (
              <Field key={f.key} {...common}>
                <span style={{ color: "var(--text-muted)", fontWeight: 700 }}>৳</span>
                <input type="number" value={v ?? ""} onChange={(e) => set(f.key, e.target.value)} placeholder={f.placeholder || "0"} min={f.min} max={f.max} step={f.step} />
              </Field>
            );
          default:
            return (
              <Field key={f.key} {...common} icon={f.icon}>
                <input
                  type={f.type === "datetime" ? "datetime-local" : f.type || "text"}
                  value={v ?? ""}
                  onChange={(e) => set(f.key, e.target.value)}
                  placeholder={f.placeholder} min={f.min} max={f.max} step={f.step}
                  inputMode={f.type === "tel" || f.type === "number" ? "numeric" : undefined}
                />
              </Field>
            );
        }
      })}
    </div>
  );
}

/* Drawer with a form and Save / Cancel. */
export default function FormDrawer({ title, subtitle, fields, initial = {}, onSubmit, onClose, submitLabel = "Save", columns = 2, width = 640, extra, danger }) {
  const [values, setValues] = useState(() => defaultsFor(fields, initial));
  const [errors, setErrors] = useState({});
  const submit = () => {
    const e = validateFields(fields, values);
    setErrors(e);
    if (Object.keys(e).length) return;
    onSubmit(values);
  };
  return (
    <Drawer
      title={title} subtitle={subtitle} onClose={onClose} width={width}
      footer={
        <>
          {danger}
          <span className="drawer-foot-spacer" />
          <button className="btn btn-ghost" onClick={onClose}><X size={15} /> Cancel</button>
          <button className="btn btn-primary" onClick={submit}><Save size={15} /> {submitLabel}</button>
        </>
      }
    >
      <EntityForm fields={fields} values={values} onChange={setValues} errors={errors} columns={columns} />
      {extra && <div style={{ marginTop: 16 }}>{typeof extra === "function" ? extra(values, setValues) : extra}</div>}
    </Drawer>
  );
}
