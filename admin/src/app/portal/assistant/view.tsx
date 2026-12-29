"use client";

import { BookOpen, Bot, Send } from "lucide-react";
import { useTranslations } from "next-intl";
import { useEffect, useRef, useState } from "react";

import { Btn, Card, LinkBtn, Page } from "@/components/portal/kit";
import { api } from "@/lib/api";
import type { Unanswered } from "@/lib/portal";

import { PageText } from "../../(app)/facilities/[id]/manual-section";

type Source = { page: number; quote?: string | null };
type Turn = { role: "user" | "assistant"; content: string; sources?: Source[] };

// The system takes the last 12 turns of up to 1,000 characters (ChatRequestDtoValidator).
const MAX_TURNS = 12;
const MAX_LENGTH = 1000;

export function AssistantView({ facility, ready, unanswered }: { facility: string; ready: boolean; unanswered: Unanswered[] | null }) {
  const t = useTranslations("portal.assistant");
  const manual = useTranslations("manual");
  const [turns, setTurns] = useState<Turn[]>([]);
  const [question, setQuestion] = useState("");
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState("");
  const [shown, setShown] = useState<(Source & { text: string }) | null>(null);
  const log = useRef<HTMLDivElement>(null);
  useEffect(() => { log.current?.scrollTo({ top: log.current.scrollHeight, behavior: "smooth" }); }, [turns.length, busy]);

  async function open(source: Source) {
    const page = await api.get<{ text: string }>(`portal/manual/pages/${source.page}`);
    if (page.success && page.data) setShown({ ...source, text: page.data.text });
    else setFailure(page.message || manual("unavailable"));
  }
  async function ask(text: string) {
    const content = text.trim();
    if (!content || busy) return;
    const next: Turn[] = [...turns, { role: "user", content }];
    setTurns(next); setQuestion(""); setFailure(""); setBusy(true);
    const answer = await api.post<{ reply: string; sources: Source[] }>("portal/manual/chat", { messages: next.slice(-MAX_TURNS).map((x) => ({ role: x.role, content: x.content.slice(0, MAX_LENGTH) })) });
    setBusy(false);
    if (!answer.success || !answer.data) {
      // The question goes back into the box, so asking again is one press.
      setTurns(turns); setQuestion(content);
      setFailure(answer.statusCode === 429 ? manual("tooMany") : answer.message || manual("unavailable"));
      return;
    }
    const { reply, sources } = answer.data;
    setTurns([...next, { role: "assistant", content: reply, sources }]);
    if (sources[0]) void open(sources[0]);
  }

  return (
    <Page section="assistant" title={t("title")} sub={t("sub", { facility })}>
      <div className="fp-g32">
        <section className="fp-card fp-chat" aria-label={t("title")}>
          <div className="fp-log" ref={log} aria-live="polite" tabIndex={0} role="log">
            {turns.length ? null : (
              <div className="fp-hello">
                <span className="fp-orb"><Bot className="fp-i" /></span>
                <b>{ready ? t("hello") : t("noManual")}</b>
                {ready ? <div className="fp-row">{(["one", "two", "three"] as const).map((k) => <Btn key={k} k="fp-s" onClick={() => void ask(t(`samples.${k}`))}>{t(`samples.${k}`)}</Btn>)}</div> : <p>{t("noManualSub")}</p>}
              </div>
            )}
            {turns.map((x, i) => (
              <div key={i} className={`fp-msg${x.role === "user" ? " fp-me" : ""}`} style={{ whiteSpace: "pre-wrap" }} dir="auto">
                {x.content}
                {x.sources?.map((s) => <button type="button" key={s.page} onClick={() => void open(s)}><BookOpen className="fp-i" />{manual("page", { page: s.page })}</button>)}
              </div>
            ))}
            {busy ? <div className="fp-msg fp-dots" role="status" aria-label={manual("thinking")}><i /><i /><i /></div> : null}
            {failure ? <p className="fp-err" role="alert">{failure}</p> : null}
          </div>
          <form className="fp-ask" onSubmit={(e) => { e.preventDefault(); void ask(question); }}>
            <div className="fp-box">
              <input value={question} maxLength={MAX_LENGTH} autoComplete="off" disabled={!ready} aria-label={t("yourQuestion")} placeholder={t("placeholder")} onChange={(e) => setQuestion(e.target.value)} />
              <button className="fp-btn fp-p" disabled={!ready || !question.trim() || busy}><Send className="fp-i fp-flip" />{t("ask")}</button>
            </div>
          </form>
        </section>
        <div className="fp-col">
          {shown
            ? <Card title={manual("pageTitle", { page: shown.page })} act={<LinkBtn k="fp-s" href="/portal/guides">{t("openManual")}</LinkBtn>}><div className="fp-pad"><PageText shown={shown} /></div></Card>
            : <Card title={t("how")}><p className="fp-pad">{t("howSub")}</p></Card>}
          {unanswered ? (
            <Card title={t("unanswered")} sub={t("unansweredSub")} act={unanswered.length ? <LinkBtn k="fp-s" href="/portal/requests?new=ManualAddition">{t("askToAdd")}</LinkBtn> : null}>
              <ul className="fp-list">
                {unanswered.map((q) => <li key={q.question}><span className="fp-grow">{q.question}</span><small>{q.count}×</small></li>)}
                {unanswered.length ? null : <li className="fp-empty">{t("noneUnanswered")}</li>}
              </ul>
            </Card>
          ) : null}
          <p className="fp-hint">{t("privacy")}</p>
        </div>
      </div>
    </Page>
  );
}
