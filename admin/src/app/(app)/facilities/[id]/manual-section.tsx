"use client";

import { FileText, Send } from "lucide-react";
import { useTranslations } from "next-intl";
import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from "react";

import { useAction } from "@/components/form";
import { Alert, Button, Card, StatusBadge, buttonClass } from "@/components/ui";
import { api } from "@/lib/api";
import { day } from "@/lib/format";
import { splitQuote } from "@/lib/quote";

export type Manual = {
  id: string; fileId: string; fileName: string; status: "Reading" | "Ready" | "Failed"; failure?: string | null;
  pageCount: number; pagesRead: number; unreadablePages: number[]; createdAt: string;
};
export type Manuals = { current?: Manual | null; incoming?: Manual | null };

type Source = { page: number; quote?: string | null };
type Turn = { role: "user" | "assistant"; content: string; sources?: Source[] };
type Shown = Source & { text: string };

// The system takes the last 12 turns of up to 1,000 characters (ChatRequestDtoValidator).
const MAX_TURNS = 12;
const MAX_LENGTH = 1000;

// A facility's operating manual: uploading it, watching it being read, and asking it. The manual in use keeps
// answering while a newer one is read.
export function ManualSection({ facilityId, initial, canManage }: { facilityId: string; initial: Manuals; canManage: boolean }) {
  const t = useTranslations("manual");
  const [manuals, setManuals] = useState(initial);
  const { current, incoming } = manuals;
  const reading = incoming?.status === "Reading";

  useEffect(() => {
    if (!reading) return;
    const timer = setInterval(async () => {
      const result = await api.get<Manuals>(`facilities/${facilityId}/manual`);
      if (result.success && result.data) setManuals(result.data);
    }, 3000);
    return () => clearInterval(timer);
  }, [reading, facilityId]);

  return (
    <>
      <Card
        title={t("title")}
        extra={current ? <StatusBadge status="Active" label={t("ready")} /> : reading ? <StatusBadge status="Scheduled" label={t("reading")} /> : incoming ? <StatusBadge status="Failed" label={t("failed")} /> : <StatusBadge status="Draft" label={t("none")} />}
      >
        <div className="flex flex-col gap-4">
          {current ? (
            <div className="flex flex-wrap items-center gap-3">
              <FileText className="ai-icon shrink-0 text-accent-ink" aria-hidden />
              <div className="min-w-0 flex-1 basis-56">
                <p className="font-semibold [overflow-wrap:anywhere]"><bdi>{current.fileName}</bdi></p>
                <p className="text-sm text-ink-muted">{t("meta", { pages: current.pageCount, date: day(current.createdAt) })}</p>
              </div>
              <a className={buttonClass("outline", "sm")} href={`/api/backend/files/${current.fileId}`}>{t("download")}</a>
            </div>
          ) : null}
          {current?.unreadablePages.length ? <Alert tone="warning">{t("unreadable", { count: current.unreadablePages.length, pages: current.unreadablePages.join("، ") })}</Alert> : null}
          {incoming ? <Incoming manual={incoming} replacing={!!current} /> : null}
          {canManage ? <Upload facilityId={facilityId} replacing={!!current} onUploaded={setManuals} /> : !current && !incoming ? <p className="text-sm text-ink-muted">{t("noneYet")}</p> : null}
        </div>
      </Card>
      {/* A new version starts a new conversation: the old answers' pages are gone. */}
      {current ? <Ask key={current.id} facilityId={facilityId} /> : null}
    </>
  );
}

function Incoming({ manual, replacing }: { manual: Manual; replacing: boolean }) {
  const t = useTranslations("manual");
  if (manual.status === "Failed") return <Alert><bdi>{manual.fileName}</bdi>: {t(`failure.${manual.failure ?? "Damaged"}`)}</Alert>;
  return (
    <div className="flex flex-col gap-2" role="status">
      <p className="flex flex-wrap justify-between gap-2 text-sm">
        <span className="[overflow-wrap:anywhere]"><bdi>{manual.fileName}</bdi></span>
        <span className="font-semibold">{manual.pageCount ? t("progress", { read: manual.pagesRead, pages: manual.pageCount }) : t("opening")}</span>
      </p>
      <progress className="ai-progress" value={manual.pagesRead} max={manual.pageCount || 1} aria-label={t("reading")} />
      <p className="text-sm text-ink-muted">{t(replacing ? "readingKeepsOld" : "readingNote")}</p>
    </div>
  );
}

function Upload({ facilityId, replacing, onUploaded }: { facilityId: string; replacing: boolean; onUploaded: (manuals: Manuals) => void }) {
  const t = useTranslations("manual");
  const action = useAction();
  const [over, setOver] = useState(false);

  function pick(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    const form = new FormData();
    form.append("file", file);
    void action.run(() => api.upload<Manuals>(`facilities/${facilityId}/manual`, form), t("uploaded"), (data) => { if (data) onUploaded(data); });
  }

  // The real input lies over the box, unseen, so a click, a dropped file and the keyboard all reach it (as in FileInput).
  return (
    <div className={`dropzone ai-drop${over ? " on" : ""}`} onDragOver={() => setOver(true)} onDragLeave={() => setOver(false)} onDrop={() => setOver(false)}>
      <input type="file" accept="application/pdf" aria-label={t(replacing ? "replace" : "upload")} disabled={action.busy} onChange={pick} />
      {replacing ? null : <FileText className="ai-icon" aria-hidden />}
      <span className="font-semibold" aria-hidden>{action.busy ? t("uploading") : t(replacing ? "replace" : "upload")}</span>
      <span className="text-xs text-ink-muted">{t("uploadHint")}</span>
    </div>
  );
}

function Ask({ facilityId }: { facilityId: string }) {
  const t = useTranslations("manual");
  const [turns, setTurns] = useState<Turn[]>([]);
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [shown, setShown] = useState<Shown | null>(null);
  const list = useRef<HTMLDivElement>(null);
  const panel = useRef<HTMLElement>(null);

  useEffect(() => {
    list.current?.scrollTo({ top: list.current.scrollHeight });
  }, [turns, busy, error]);

  async function open(source: Source, scroll: boolean) {
    const result = await api.get<{ number: number; text: string }>(`facilities/${facilityId}/manual/pages/${source.page}`);
    if (!result.success || !result.data) {
      if (scroll) setError(result.message || t("unavailable"));
      return;
    }
    setShown({ ...source, text: result.data.text });
    // On a phone the page sits below the chat.
    if (scroll) requestAnimationFrame(() => panel.current?.scrollIntoView({ block: "nearest" }));
  }

  async function ask(event: FormEvent) {
    event.preventDefault();
    const question = draft.trim();
    if (!question || busy) return;
    const next: Turn[] = [...turns, { role: "user", content: question }];
    setTurns(next);
    setDraft("");
    setError(null);
    setBusy(true);
    const messages = next.slice(-MAX_TURNS).map(({ role, content }) => ({ role, content: content.slice(0, MAX_LENGTH) }));
    const result = await api.post<{ reply: string; sources: Source[] }>(`facilities/${facilityId}/manual/chat`, { messages });
    setBusy(false);
    if (!result.success || !result.data?.reply) {
      // The question goes back in the box, so trying again is one press.
      setTurns(turns);
      setDraft(question);
      setError(result.statusCode === 429 ? t("tooMany") : result.message || t("unavailable"));
      return;
    }
    const { reply, sources } = result.data;
    setTurns([...next, { role: "assistant", content: reply, sources }]);
    if (sources[0]) void open(sources[0], false);
  }

  return (
    <div className="grid items-stretch gap-6 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
      <section className="ai-card flex flex-col overflow-hidden" style={{ padding: 0 }} aria-label={t("ask")}>
        <header className="bg-navy px-5 py-3 text-white">
          <h2 className="font-semibold">{t("ask")}</h2>
          <p className="text-xs text-on-navy-muted">{t("askSub")}</p>
        </header>
        <div ref={list} className="flex h-96 flex-col gap-3 overflow-y-auto p-5 text-sm" aria-live="polite">
          {turns.length ? null : <p className="text-ink-muted">{t("empty")}</p>}
          {turns.map((turn, i) => (
            <div key={i} dir="auto" className={`max-w-[88%] rounded-lg px-3 py-2 ${turn.role === "user" ? "self-end bg-gold text-midnight" : "self-start bg-surface-sunken"}`}>
              <p className="whitespace-pre-line [overflow-wrap:anywhere]">{turn.content}</p>
              {turn.sources?.length ? (
                <p className="mt-2 flex flex-wrap items-center gap-2 text-xs text-ink-muted">
                  {t("from")}
                  {turn.sources.map((source) => <Button key={source.page} type="button" variant="outline" size="sm" onClick={() => void open(source, true)}>{t("page", { page: source.page })}</Button>)}
                </p>
              ) : turn.role === "assistant" ? <p className="mt-2 text-xs text-ink-muted">{t("noSource")}</p> : null}
            </div>
          ))}
          {busy ? <p className="text-xs text-ink-muted">{t("thinking")}</p> : null}
          {error ? <Alert>{error}</Alert> : null}
        </div>
        <form onSubmit={ask} className="flex gap-2 border-t border-line p-4">
          <input value={draft} onChange={(e) => setDraft(e.target.value)} maxLength={MAX_LENGTH} dir="auto" aria-label={t("placeholder")} placeholder={t("placeholder")} className="ai-input min-w-0 flex-1" />
          <Button type="submit" size="md" disabled={busy || !draft.trim()} aria-label={t("send")}><Send size={16} className="ai-flip" aria-hidden /></Button>
        </form>
      </section>
      <section ref={panel} className="ai-card flex flex-col gap-3" aria-live="polite">
        <h2 className="card-h">{shown ? t("pageTitle", { page: shown.page }) : t("sourceTitle")}</h2>
        {shown ? <PageText shown={shown} /> : <p className="text-sm text-ink-muted">{t("sourceEmpty")}</p>}
      </section>
    </div>
  );
}

export function PageText({ shown }: { shown: Shown }) {
  const t = useTranslations("manual");
  const [before, quote, after] = splitQuote(shown.text, shown.quote);
  const mark = useRef<HTMLElement>(null);
  const box = useRef<HTMLDivElement>(null);

  // Brings the passage into view inside the box, without moving the page under the person's hands.
  useEffect(() => {
    if (box.current) box.current.scrollTop = mark.current ? mark.current.offsetTop - box.current.offsetTop - 40 : 0;
  }, [shown]);

  return (
    <>
      <div ref={box} tabIndex={0} role="region" aria-label={t("pageTitle", { page: shown.page })} dir="auto" className="h-96 overflow-y-auto whitespace-pre-wrap rounded-md border border-line p-4 text-sm leading-7 [overflow-wrap:anywhere]">
        {before}{quote ? <mark ref={mark} className="ai-quote">{quote}</mark> : null}{after}
      </div>
      <p className="text-xs text-ink-muted">{t(quote ? "marked" : "notMarked")}</p>
    </>
  );
}
