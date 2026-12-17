"use client";

import { CircleCheck, TriangleAlert } from "lucide-react";
import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";

export type ToastTone = "success" | "error";

type Toast = { id: number; message: string; tone: ToastTone };
type Show = (message: string, tone?: ToastTone) => void;

type Context = { show: Show; current: Toast | null };
const ToastContext = createContext<Context | null>(null);

// One toast at a time, bottom centre, navy with a gold icon, gone in 2.8s: the prototype's toast, which is the
// only place a save or a failure is announced. A second message replaces the first rather than stacking.
export function ToastProvider({ children }: { children: ReactNode }) {
  const [toast, setToast] = useState<Toast | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  const show = useCallback<Show>((message, tone = "success") => {
    if (!message) return;
    setToast({ id: Date.now(), message, tone });
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setToast(null), 2800);
  }, []);

  useEffect(() => () => clearTimeout(timer.current), []);

  return (
    <ToastContext.Provider value={{ show, current: toast }}>
      {children}
    </ToastContext.Provider>
  );
}

// The one place a message appears, mounted once in the app shell. A form submit and a hub event both end up here.
export function Toaster() {
  const context = useContext(ToastContext);
  if (!context) throw new Error("Toaster needs a ToastProvider above it");
  const toast = context.current;
  return (
    // The live region is always there, so a message that arrives is read out rather than appearing silently.
    <div aria-live="polite" aria-atomic="true" className="pointer-events-none fixed inset-x-0 bottom-5 z-[60] flex justify-center px-4">
      {toast ? (
        <p key={toast.id} className="toast flex max-w-[calc(100vw-32px)] items-center gap-2.5 rounded-lg px-4 py-2.5 text-sm font-semibold shadow-dialog">
          {toast.tone === "error" ? (
            <TriangleAlert size={18} aria-hidden className="shrink-0 text-revoked" />
          ) : (
            <CircleCheck size={18} aria-hidden className="shrink-0 text-gold-light" />
          )}
          <span>{toast.message}</span>
        </p>
      ) : null}
    </div>
  );
}

export function useToast(): Show {
  const context = useContext(ToastContext);
  if (!context) throw new Error("useToast needs a ToastProvider above it");
  return context.show;
}
