"use client";

import { MessageCircle, Send, X } from "lucide-react";
import { useTranslations } from "next-intl";
import { useEffect, useRef, useState, type FormEvent } from "react";

import { HandoffForm } from "./handoff-form";

type Turn = { role: "user" | "assistant"; content: string };

// The system takes the last 12 turns of up to 1,000 characters (ChatRequestDtoValidator).
const MAX_TURNS = 12;
const MAX_LENGTH = 1000;

// The assistant's window (design: "مساعد AIAETAR الذكي"). The greeting is the window's own text, not a model turn,
// so it is never sent. The conversation lives only in this component: closing the tab forgets it.
export function AssistantWidget() {
  const t = useTranslations("assistant");
  const [open, setOpen] = useState(false);
  const [turns, setTurns] = useState<Turn[]>([]);
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [handoff, setHandoff] = useState(false);
  const [sent, setSent] = useState(false);
  const list = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);

  useEffect(() => {
    list.current?.scrollTo({ top: list.current.scrollHeight });
  }, [turns, busy, error, sent]);
  useEffect(() => {
    if (open) input.current?.focus();
  }, [open]);

  async function ask(text: string) {
    const question = text.trim().slice(0, MAX_LENGTH);
    if (!question || busy) return;
    const next: Turn[] = [...turns, { role: "user", content: question }];
    setTurns(next);
    setDraft("");
    setError(null);
    setBusy(true);
    try {
      const response = await fetch("/api/assistant", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: next.slice(-MAX_TURNS).map((m) => ({ ...m, content: m.content.slice(0, MAX_LENGTH) })) }),
      });
      const body = (await response.json().catch(() => null)) as {
        reply?: string;
        error?: string | null;
      } | null;
      if (response.ok && body?.reply) setTurns([...next, { role: "assistant", content: body.reply }]);
      else setError(response.status === 429 ? t("tooMany") : body?.error || t("unavailable"));
    } catch {
      setError(t("unavailable"));
    } finally {
      setBusy(false);
    }
  }

  function submit(event: FormEvent) {
    event.preventDefault();
    void ask(draft);
  }

  return (
    <div className="fixed bottom-4 z-50 flex flex-col items-end gap-3 end-4">
      {open ? (
        <section
          role="dialog"
          aria-label={t("title")}
          className="flex h-[min(34rem,calc(100dvh-6rem))] w-[min(24rem,calc(100vw-2rem))] flex-col overflow-hidden rounded-2xl border border-white/10 bg-[#0f2852] text-slate-100 shadow-2xl"
          onKeyDown={(e) => e.key === "Escape" && setOpen(false)}
        >
          <header className="flex items-center gap-3 bg-[#153668] px-4 py-3">
            <span aria-hidden className="grid size-9 place-items-center rounded-full bg-[#c4854a] font-bold text-[#0c1a33]">
              A
            </span>
            <div className="min-w-0 flex-1">
              <p className="font-semibold leading-tight">{t("title")}</p>
              <p className="text-xs text-slate-300">{t("subtitle")}</p>
            </div>
            <button type="button" onClick={() => setOpen(false)} aria-label={t("close")} className="grid size-11 place-items-center rounded-full hover:bg-white/10">
              <X className="size-5" aria-hidden />
            </button>
          </header>

          {handoff ? (
            <HandoffForm
              turns={turns}
              onCancel={() => setHandoff(false)}
              onSent={() => {
                setHandoff(false);
                setSent(true);
              }}
            />
          ) : (
            <>
              <div ref={list} className="flex flex-1 flex-col gap-2.5 overflow-y-auto p-4 text-[15px]" aria-live="polite">
                <p className="max-w-[86%] self-start rounded-2xl rounded-ss-sm bg-white/10 px-3.5 py-2.5">{t("greeting")}</p>
                {turns.map((turn, i) => (
                  <p
                    key={i}
                    dir="auto"
                    className={`max-w-[86%] whitespace-pre-line rounded-2xl px-3.5 py-2.5 ${turn.role === "user" ? "self-end rounded-se-sm bg-[#c4854a] text-[#0c1a33]" : "self-start rounded-ss-sm bg-white/10"}`}
                  >
                    {turn.content}
                  </p>
                ))}
                {busy ? <p className="self-start text-sm text-slate-300">{t("thinking")}</p> : null}
                {sent ? (
                  <p role="status" className="max-w-[86%] self-start rounded-2xl rounded-ss-sm border border-[#c4854a]/40 bg-[#c4854a]/15 px-3.5 py-2.5">
                    {t("handoff.sent")}
                  </p>
                ) : null}
                {error ? (
                  <p role="alert" className="self-start rounded-xl border border-red-300/30 bg-red-500/10 px-3 py-2 text-sm">
                    {error}
                  </p>
                ) : null}
              </div>

              {turns.length === 0 ? (
                <div className="flex flex-wrap gap-2 px-4 pb-2">
                  {(["programs", "payment", "lost"] as const).map((k) => (
                    <button
                      key={k}
                      type="button"
                      onClick={() => void ask(t(`chips.${k}`))}
                      className="min-h-9 rounded-full border border-[#c4854a]/60 px-3 text-sm text-[#ebd190] hover:bg-[#c4854a]/15"
                    >
                      {t(`chips.${k}`)}
                    </button>
                  ))}
                </div>
              ) : null}
              <p className="px-4 pb-2 text-center text-xs text-slate-300">
                {t("human")}{" "}
                <button type="button" onClick={() => setHandoff(true)} className="min-h-9 font-semibold text-[#ebd190] underline-offset-2 hover:underline">
                  {t("handoff.open")}
                </button>
              </p>
              <form onSubmit={submit} className="flex gap-2 border-t border-white/10 p-3">
                <input
                  ref={input}
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                  maxLength={MAX_LENGTH}
                  dir="auto"
                  aria-label={t("placeholder")}
                  placeholder={t("placeholder")}
                  className="min-w-0 flex-1 rounded-full border border-white/15 bg-white/5 px-4 py-2.5 text-base text-white placeholder:text-slate-400 focus-visible:outline-2 focus-visible:outline-[#ebd190]"
                />
                <button
                  type="submit"
                  disabled={busy || !draft.trim()}
                  aria-label={t("send")}
                  className="grid size-11 shrink-0 place-items-center rounded-full bg-[#c4854a] text-[#0c1a33] disabled:opacity-50"
                >
                  <Send className="size-5 rtl:-scale-x-100" aria-hidden />
                </button>
              </form>
            </>
          )}
        </section>
      ) : null}
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-label={open ? t("close") : t("open")}
        className="grid size-14 place-items-center rounded-full bg-[#c4854a] text-[#0c1a33] shadow-xl transition-transform hover:scale-105 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-[#ebd190]"
      >
        {open ? <X className="size-6" aria-hidden /> : <MessageCircle className="size-6" aria-hidden />}
      </button>
    </div>
  );
}
