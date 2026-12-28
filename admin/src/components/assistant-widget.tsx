"use client";

import { MessageCircle, Send, X } from "lucide-react";
import { useTranslations } from "next-intl";
import { useEffect, useRef, useState, type FormEvent } from "react";

import { api } from "@/lib/api";

type Turn = { role: "user" | "assistant"; content: string };

// The system takes the last 12 turns of up to 1,000 characters (ChatRequestDtoValidator).
const MAX_TURNS = 12;
const MAX_LENGTH = 1000;

// The dashboard's help: answers from the staff entries the signed-in user's permissions allow (StaffChatAsync).
// The conversation lives only in this component; navigating keeps it (the shell stays mounted), reloading forgets it.
export function AssistantWidget() {
  const t = useTranslations("assistant.chat");
  const [open, setOpen] = useState(false);
  const [turns, setTurns] = useState<Turn[]>([]);
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const list = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);

  useEffect(() => {
    list.current?.scrollTo({ top: list.current.scrollHeight });
  }, [turns, busy, error]);
  useEffect(() => {
    if (open) input.current?.focus();
  }, [open]);

  async function ask(event: FormEvent) {
    event.preventDefault();
    const question = draft.trim().slice(0, MAX_LENGTH);
    if (!question || busy) return;
    const next: Turn[] = [...turns, { role: "user", content: question }];
    setTurns(next);
    setDraft("");
    setError(null);
    setBusy(true);
    const result = await api.post<{ reply: string }>("assistant/chat", { messages: next.slice(-MAX_TURNS).map((m) => ({ ...m, content: m.content.slice(0, MAX_LENGTH) })) });
    setBusy(false);
    if (result.success && result.data?.reply) setTurns([...next, { role: "assistant", content: result.data.reply }]);
    else setError(result.statusCode === 429 ? t("tooMany") : result.statusCode === 503 ? t("unavailable") : result.message || t("unavailable"));
  }

  return (
    <div className="fixed bottom-4 z-40 flex flex-col items-end gap-3 end-4 print:hidden">
      {open ? (
        <section
          role="dialog"
          aria-label={t("title")}
          className="flex h-[min(32rem,calc(100dvh-6rem))] w-[min(23rem,calc(100vw-2rem))] flex-col overflow-hidden rounded-lg border border-line bg-surface text-ink shadow-card"
          onKeyDown={(e) => e.key === "Escape" && setOpen(false)}
        >
          <header className="flex items-center gap-3 bg-navy px-4 py-3 text-white">
            <div className="min-w-0 flex-1">
              <p className="font-semibold leading-tight">{t("title")}</p>
              <p className="text-xs text-white/70">{t("subtitle")}</p>
            </div>
            <button type="button" onClick={() => setOpen(false)} aria-label={t("close")} className="grid size-10 place-items-center rounded-full hover:bg-white/10">
              <X size={18} aria-hidden />
            </button>
          </header>
          <div ref={list} className="flex flex-1 flex-col gap-2.5 overflow-y-auto p-4 text-sm" aria-live="polite">
            <p className="max-w-[86%] self-start rounded-lg bg-surface-sunken px-3 py-2">{t("greeting")}</p>
            {turns.map((turn, i) => (
              <p
                key={i}
                dir="auto"
                className={`max-w-[86%] whitespace-pre-line rounded-lg px-3 py-2 [overflow-wrap:anywhere] ${turn.role === "user" ? "self-end bg-gold text-midnight" : "self-start bg-surface-sunken"}`}
              >
                {turn.content}
              </p>
            ))}
            {busy ? <p className="self-start text-xs text-ink-muted">{t("thinking")}</p> : null}
            {error ? <p role="alert" className="self-start rounded-md border border-red-500/30 bg-red-500/10 px-3 py-2 text-xs">{error}</p> : null}
          </div>
          <form onSubmit={ask} className="flex gap-2 border-t border-line p-3">
            <input
              ref={input}
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              maxLength={MAX_LENGTH}
              dir="auto"
              aria-label={t("placeholder")}
              placeholder={t("placeholder")}
              className="min-w-0 flex-1 rounded-md border border-line bg-surface px-3 py-2 text-ink placeholder:text-ink-muted"
            />
            <button type="submit" disabled={busy || !draft.trim()} aria-label={t("send")} className="grid size-10 shrink-0 place-items-center rounded-md bg-navy text-white disabled:opacity-50">
              <Send size={16} className="ai-flip" aria-hidden />
            </button>
          </form>
        </section>
      ) : null}
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-label={open ? t("close") : t("open")}
        className="grid size-12 place-items-center rounded-full bg-navy text-gold-light shadow-card hover:bg-navy-mid"
      >
        {open ? <X size={20} aria-hidden /> : <MessageCircle size={20} aria-hidden />}
      </button>
    </div>
  );
}
