"use client";

import { Bot, ChevronLeft, ChevronRight, Download } from "lucide-react";
import { useTranslations } from "next-intl";
import { useRef, useState } from "react";

import { Btn, Card, Code, FileLink, LinkBtn, Page, Table, useDates } from "@/components/portal/kit";
import { api } from "@/lib/api";
import type { PortalDocument } from "@/lib/portal";

import type { Manual } from "../../(app)/facilities/[id]/manual-section";

type Shown = { number: number; text: string };

export function GuidesView({ manual, first, documents }: { manual: Manual | null; first: Shown | null; documents: PortalDocument[] }) {
  const t = useTranslations("portal.guides");
  const { date } = useDates();
  const [page, setPage] = useState(first);
  const [typed, setTyped] = useState(String(first?.number ?? 1));
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState("");
  const top = useRef<HTMLElement>(null);

  async function turn(to: number) {
    if (!manual || busy) return;
    const number = Math.max(1, Math.min(manual.pageCount, to || 1));
    setBusy(true); setFailure(""); setTyped(String(number));
    const result = await api.get<Shown>(`portal/manual/pages/${number}`);
    setBusy(false);
    if (!result.success || !result.data) return setFailure(result.message || t("failed"));
    setPage(result.data);
    top.current?.scrollIntoView({ block: "start" });
  }
  const at = page?.number ?? 1;

  return (
    <Page section="guides" title={t("title")} sub={t("sub")}>
      {manual ? (
        <section className="fp-card fp-read" ref={top} style={{ scrollMarginTop: 90 }}>
          <div className="fp-toc fp-col">
            <h3>{t("manual")}</h3>
            <p className="fp-hint" style={{ padding: "0 10px" }}><bdi>{manual.fileName}</bdi><br />{t("meta", { pages: manual.pageCount, date: date(manual.createdAt) })}</p>
            <a className="fp-btn" href="/api/backend/portal/manual/file" target="_blank" rel="noreferrer"><Download className="fp-i" />{t("open")}</a>
            <LinkBtn href="/portal/assistant" icon={<Bot className="fp-i" />}>{t("ask")}</LinkBtn>
          </div>
          <article aria-busy={busy}>
            <h2>{t("page", { page: at })}</h2>
            <div className="fp-page-text" dir="auto" aria-live="polite">{page?.text.trim() || t("unreadable")}</div>
            {failure ? <p className="fp-err" role="alert">{failure}</p> : null}
            <form className="fp-page-nav" onSubmit={(e) => { e.preventDefault(); void turn(Number(typed)); }}>
              <Btn k="fp-s" disabled={busy || at <= 1} icon={<ChevronRight className="fp-i ltr:-scale-x-100" />} onClick={() => void turn(at - 1)}>{t("previous")}</Btn>
              <div className="fp-box"><input inputMode="numeric" value={typed} dir="ltr" aria-label={t("goTo")} onChange={(e) => setTyped(e.target.value.replace(/\D/g, ""))} /></div>
              <small>{t("of", { pages: manual.pageCount })}</small>
              <Btn type="submit" k="fp-s" disabled={busy || !typed}>{t("go")}</Btn>
              <Btn k="fp-s" disabled={busy || at >= manual.pageCount} onClick={() => void turn(at + 1)}>{t("next")}<ChevronLeft className="fp-i ltr:-scale-x-100" /></Btn>
            </form>
          </article>
        </section>
      ) : <Card title={t("manual")}><p className="fp-pad">{t("noManual")}</p></Card>}
      <Card title={t("documents")}>
        <Table empty={t("noDocuments")} h={[t("document"), t("kind"), t("number"), t("issued"), ""]} r={documents.map((d) => [
          <b key="t">{d.title}</b>, d.kindName, d.number ? <Code key="n">{d.number}</Code> : "—", date(d.issuedAt),
          d.hasFile ? <FileLink key="f" path={`documents/${d.id}/file`}>{t("openFile")}</FileLink> : null,
        ])} />
      </Card>
    </Page>
  );
}
