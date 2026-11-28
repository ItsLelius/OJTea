import { displayCopy } from '../lib/displayCopy';
import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { CheckCircle2, AlertCircle, X } from 'lucide-react';

export type ToastMessage = { type: 'success' | 'error'; message: string };
type ToastItem = ToastMessage & { id: number };
const ToastContext = createContext<(toast: ToastMessage) => void>(() => undefined);
// eslint-disable-next-line react-refresh/only-export-components
export function useToast() { return useContext(ToastContext); }

function Toast({ item, dismiss }: { item: ToastItem; dismiss: (id: number) => void }) {
  const remaining = useRef(item.type === 'error' ? 8000 : 4000);
  const started = useRef(0);
  const timer = useRef<number | undefined>(undefined);
  const hovering = useRef(false);
  const focused = useRef(false);
  const pause = useCallback(() => {
    if (timer.current !== undefined) {
      window.clearTimeout(timer.current);
      timer.current = undefined;
      remaining.current = Math.max(0, remaining.current - (Date.now() - started.current));
    }
  }, []);
  const resume = useCallback(() => {
    if (timer.current !== undefined || hovering.current || focused.current) return;
    started.current = Date.now();
    timer.current = window.setTimeout(() => dismiss(item.id), remaining.current);
  }, [dismiss, item.id]);
  useEffect(() => { resume(); return pause; }, [resume, pause]);
  const Icon = item.type === 'success' ? CheckCircle2 : AlertCircle;
  return <div className={`oj-toast ${item.type}`} onMouseEnter={() => { hovering.current = true; pause(); }} onMouseLeave={() => { hovering.current = false; resume(); }} onFocus={() => { focused.current = true; pause(); }} onBlur={event => { if (!event.currentTarget.contains(event.relatedTarget)) { focused.current = false; resume(); } }}>
    <div className="oj-toast-message" role={item.type === 'error' ? 'alert' : 'status'}><Icon size={19} aria-hidden="true" /><span>{displayCopy(item.message)}</span></div>
    <button type="button" className="oj-icon-button" aria-label="Dismiss notification" onClick={() => dismiss(item.id)}><X size={16} /></button>
  </div>;
}
export function ToastProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<ToastItem[]>([]);
  const nextId = useRef(0);
  const push = useCallback((toast: ToastMessage) => { const id = ++nextId.current; setItems(old => [...old.slice(-3), { ...toast, id }]); }, []);
  const dismiss = useCallback((id: number) => setItems(old => old.filter(item => item.id !== id)), []);
  return <ToastContext.Provider value={push}>{children}<div className="toast-container oj-toast-stack">{items.map(item => <Toast key={item.id} item={item} dismiss={dismiss} />)}</div></ToastContext.Provider>;
}
