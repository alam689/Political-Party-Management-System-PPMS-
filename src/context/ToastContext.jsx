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
  );
}

export function useToast() {
  return useContext(ToastContext).toast;
}
