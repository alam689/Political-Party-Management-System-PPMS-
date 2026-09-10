<<<<<<< HEAD
import {
  createContext, useContext, useState, useCallback, useRef,
} from "react";
import { createPortal } from "react-dom";
import { CheckCircle2, Info, AlertTriangle, X } from "lucide-react";

/* Lightweight global toast/notification system. Any component can call
   useToast() and fire a transient message — used to give every action a
   visible response. */

const ToastContext = createContext({ toast: () => {} });

const ICONS = {
  success: CheckCircle2,
  info: Info,
  warn: AlertTriangle,
};

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const seq = useRef(0);

  const dismiss = useCallback((id) => {
    setToasts((list) => list.filter((t) => t.id !== id));
  }, []);

  const toast = useCallback((message, opts = {}) => {
    const id = ++seq.current;
    const tone = opts.tone || "info";
    const ttl = opts.duration ?? 3200;
    setToasts((list) => [...list, { id, message, tone, title: opts.title }]);
    if (ttl > 0) setTimeout(() => dismiss(id), ttl);
    return id;
  }, [dismiss]);

  return (
    <ToastContext.Provider value={{ toast }}>
      {children}
      {createPortal(
        <div className="toast-stack" role="status" aria-live="polite">
          {toasts.map((t) => {
            const Icon = ICONS[t.tone] || Info;
            return (
              <div key={t.id} className={`toast tone-${t.tone}`}>
                <span className="toast-ic"><Icon size={18} /></span>
                <div className="toast-body">
                  {t.title && <b>{t.title}</b>}
                  <span>{t.message}</span>
                </div>
                <button className="toast-x" onClick={() => dismiss(t.id)} aria-label="Dismiss">
                  <X size={15} />
                </button>
              </div>
            );
          })}
        </div>,
        document.body
      )}
    </ToastContext.Provider>
=======
import { createContext, useCallback, useContext, useMemo, useState } from "react";
import { CheckCircle2, AlertTriangle, Info, X } from "lucide-react";

const Ctx = createContext(null);
let seq = 0;

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const dismiss = useCallback((id) => setToasts((t) => t.filter((x) => x.id !== id)), []);
  const toast = useCallback((text, tone = "green", ms = 3200) => {
    const id = ++seq;
    setToasts((t) => [...t, { id, text, tone }]);
    setTimeout(() => dismiss(id), ms);
  }, [dismiss]);
  const value = useMemo(() => ({ toast }), [toast]);
  const Icon = (tone) => (tone === "rose" || tone === "amber" ? AlertTriangle : tone === "blue" ? Info : CheckCircle2);
  return (
    <Ctx.Provider value={value}>
      {children}
      <div className="toasts" aria-live="polite">
        {toasts.map((t) => {
          const I = Icon(t.tone);
          return (
            <div key={t.id} className={`toast tone-${t.tone}`}>
              <I size={16} /><span>{t.text}</span>
              <button onClick={() => dismiss(t.id)} aria-label="Dismiss"><X size={14} /></button>
            </div>
          );
        })}
      </div>
    </Ctx.Provider>
>>>>>>> 4279b1af1c3f1080bd8607165dfaaea1156e63b7
  );
}

export function useToast() {
<<<<<<< HEAD
  return useContext(ToastContext).toast;
=======
  const v = useContext(Ctx);
  return v ? v.toast : () => {};
>>>>>>> 4279b1af1c3f1080bd8607165dfaaea1156e63b7
}
