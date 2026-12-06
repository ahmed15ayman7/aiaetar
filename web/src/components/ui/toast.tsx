"use client";

import { createContext, useCallback, useContext, useState, type ReactNode } from "react";

import { cn } from "@/lib/utils";

// The public site's toast: one message at a time, over the page, gone by itself. It exists so a visitor who sends a
// form is told it worked, or why it did not, in the same place the dashboard tells its own users.
type Kind = "success" | "error";
type Message = { id: number; text: string; kind: Kind };

const ToastContext = createContext<{ show: (text: string, kind?: Kind) => void } | null>(null);

// Mounted once, around the whole site. The region lives with the provider so a message is announced without moving
// any page layout, and aria-live carries it to a screen reader.
export function ToastProvider({ children }: { children: ReactNode }) {
  const [message, setMessage] = useState<Message | null>(null);

  const show = useCallback((text: string, kind: Kind = "success") => {
    const id = Date.now();
    setMessage({ id, text, kind });
    window.setTimeout(() => setMessage((current) => (current && current.id === id ? null : current)), 3200);
  }, []);

  return (
    <ToastContext.Provider value={{ show }}>
      {children}
      <div aria-live="polite" className="pointer-events-none fixed inset-x-0 bottom-6 z-50 flex justify-center px-4">
        {message ? (
          <p
            className={cn(
              "pointer-events-auto rounded-xl px-5 py-3 text-sm font-semibold shadow-lg",
              message.kind === "error"
                ? "bg-red-500/95 text-white"
                : "bg-[#0c1a33] text-[#ebd190] ring-1 ring-[#c4854a]/40",
            )}
          >
            {message.text}
          </p>
        ) : null}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const context = useContext(ToastContext);
  if (!context) throw new Error("useToast must be used inside ToastProvider");
  return context;
}
