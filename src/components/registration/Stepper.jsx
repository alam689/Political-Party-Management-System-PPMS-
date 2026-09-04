import { Check } from "lucide-react";

/* Horizontal step indicator. Steps already visited are clickable; steps
   with validation errors show a warning ring. */
export default function Stepper({ steps, current, maxReached, errorSteps = [], onGo }) {
  return (
    <ol className="stepper" aria-label="Registration progress">
      {steps.map((s, i) => {
        const n = i + 1;
        const done = n < current;
        const active = n === current;
        const reachable = n <= maxReached;
        const hasError = errorSteps.includes(n);
        return (
          <li key={s.key} className={`step-item ${done ? "done" : ""} ${active ? "active" : ""} ${hasError ? "error" : ""}`}>
            <button type="button" disabled={!reachable} onClick={() => reachable && onGo(n)} aria-current={active ? "step" : undefined}>
              <span className="step-dot">{done && !hasError ? <Check size={13} /> : n}</span>
              <span className="step-label">{s.label}</span>
            </button>
            {i < steps.length - 1 && <span className="step-line" />}
          </li>
        );
      })}
    </ol>
  );
}
