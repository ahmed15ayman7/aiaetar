import { notFound } from "next/navigation";
import { getLocale, getTranslations } from "next-intl/server";

import { ActiveFilters } from "@/components/active-filters";
import { DataTable } from "@/components/data-table";
import { FilterBar } from "@/components/filters";
import { FilterChips, PageHead, Pagination, StatusBadge } from "@/components/ui";
import { day, filterHref, pageHref, pageNumber } from "@/lib/format";
import { backendGet } from "@/lib/server/backend";
import { currentUser } from "@/lib/server/current-user";
import { AUDIENCES, SOURCES, type Entry } from "./knowledge";
import { KnowledgeEditor } from "./knowledge-editor";

type Page = { items: Entry[]; pageIndex: number; totalPages: number; totalItems: number };
type Unanswered = { id: string; question: string; count: number; lastAskedAt: string };
type Filters = { q?: string; audience?: string; source?: string; status?: string; page?: string };

const PATH = "/assistant";

// The assistant's knowledge base (design: "شاشة قاعدة المعرفة"): every question it can answer, in both languages,
// with where the answer comes from. Only published entries will reach the assistant.
export default async function AssistantPage({ searchParams }: { searchParams: Promise<Filters> }) {
  const me = await currentUser();
  if (!me.permissions.includes("assistant.manage")) notFound();

  const f = await searchParams;
  const query = new URLSearchParams({ pageIndex: String(pageNumber(f.page)), pageSize: "25" });
  if (f.q) query.set("search", f.q);
  if (f.audience) query.set("audience", f.audience);
  if (f.source) query.set("source", f.source);
  if (f.status) query.set("status", f.status);

  const [t, nav, locale, list, asked] = await Promise.all([
    getTranslations("assistant"),
    getTranslations("nav"),
    getLocale(),
    backendGet<Page>(`assistant/knowledge?${query}`),
    backendGet<{ items: Unanswered[]; totalItems: number }>("assistant/knowledge/unanswered?pageSize=10"),
  ]);
  const unanswered = asked.data ?? { items: [], totalItems: 0 };
  const page = list.data ?? { items: [], pageIndex: 1, totalPages: 0, totalItems: 0 };
  const question = (x: Entry) => (locale === "en" && x.questionEn ? x.questionEn : x.questionAr);

  return (
    <div className="flex flex-col gap-6">
      <PageHead title={nav("assistant")} subtitle={t("subtitle")} actions={<KnowledgeEditor />} />
      {unanswered.totalItems > 0 ? (
        <DataTable
          lead={0}
          tableId={`${PATH}#unanswered`}
          label={t("unanswered")}
          title={
            <div>
              <h2 className="ai-table-title">{t("unanswered")}<span className="ai-table-n ai-mono">{unanswered.totalItems}</span></h2>
              <p className="text-sm text-ink-muted">{t("unansweredHint")}</p>
            </div>
          }
          empty={t("unansweredEmpty")}
          columns={[t("question"), t("asked"), t("lastAsked")]}
          rows={unanswered.items.map((x) => ({
            id: x.id,
            actions: [
              { kind: "custom", key: "answer", node: <KnowledgeEditor from={{ id: x.id, question: x.question }} /> },
              { kind: "delete", path: `assistant/knowledge/unanswered/${x.id}` },
            ],
            texts: [x.question, String(x.count), day(x.lastAskedAt)],
            cells: [
              <bdi key="q" className="block font-semibold text-ink [overflow-wrap:anywhere]">{x.question}</bdi>,
              <span key="c" className="font-mono">{x.count}</span>,
              <span key="l" className="whitespace-nowrap font-mono">{day(x.lastAskedAt)}</span>,
            ],
          }))}
        />
      ) : null}
      <FilterChips
        label={t("statusLabel")}
        options={[
          { label: t("all"), href: filterHref(PATH, f, { status: undefined }), current: !f.status },
          ...["Draft", "Published"].map((s) => ({ label: t(`status.${s}`), href: filterHref(PATH, f, { status: s }), current: f.status === s })),
        ]}
      />
      <DataTable
        lead={0}
        tableId={PATH}
        label={t("bank")}
        title={<h2 className="ai-table-title">{t("bank")}<span className="ai-table-n ai-mono">{page.totalItems}</span></h2>}
        tools={
          <FilterBar
            path={PATH}
            initial={{ ...f }}
            carry={["status"]}
            submit={t("filter")}
            fields={[
              { kind: "select", name: "audience", label: t("audience"), allLabel: t("allAudiences"), options: AUDIENCES.map((a) => ({ value: a, label: t(`audiences.${a}`) })) },
              { kind: "select", name: "source", label: t("source"), allLabel: t("allSources"), options: SOURCES.map((s) => ({ value: s, label: t(`sources.${s}`) })) },
              { kind: "search", name: "q", label: t("search"), placeholder: t("search") },
            ]}
          />
        }
        chips={
          <ActiveFilters
            path={PATH}
            filters={f}
            items={[
              { param: "q", label: t("filter"), value: f.q ?? "" },
              { param: "status", label: t("statusLabel"), value: f.status ? t(`status.${f.status}`) : "" },
              { param: "audience", label: t("audience"), value: f.audience ? t(`audiences.${f.audience}`) : "" },
              { param: "source", label: t("source"), value: f.source ? t(`sources.${f.source}`) : "" },
            ]}
          />
        }
        empty={!list.success ? t("loadFailed") : t("empty")}
        columns={[t("question"), t("audience"), t("source"), t("statusLabel"), t("updatedAt")]}
        rows={page.items.map((x) => {
          const source = t(`sources.${x.source}`) + (x.tool ? ` · ${t(`tools.${x.tool}`)}` : "");
          const missing = !x.answerAr || !x.answerEn;
          return {
            id: x.id,
            actions: [
              { kind: "custom", key: "edit", node: <KnowledgeEditor entry={x} menu /> },
              { kind: "delete", path: `assistant/knowledge/${x.id}` },
            ],
            texts: [question(x), t(`audiences.${x.audience}`), source, t(`status.${x.status}`), day(x.updatedAt)],
            cells: [
              <div key="q" className="flex flex-col gap-1">
                <bdi className="font-semibold text-ink">{question(x)}</bdi>
                {missing ? <span className="text-xs text-ink-muted">{t("needsAnswer")}</span> : null}
              </div>,
              t(`audiences.${x.audience}`),
              source,
              <StatusBadge key="s" status={x.status} label={t(`status.${x.status}`)} />,
              <span key="u" className="whitespace-nowrap font-mono">{day(x.updatedAt)}</span>,
            ],
          };
        })}
        foot={
          <Pagination
            pageIndex={page.pageIndex}
            totalPages={page.totalPages}
            totalItems={page.totalItems}
            label={t("page", { page: page.pageIndex, pages: page.totalPages, total: page.totalItems })}
            prev={t("prev")}
            next={t("next")}
            hrefFor={(n) => pageHref(PATH, { q: f.q, audience: f.audience, source: f.source, status: f.status }, n)}
          />
        }
      />
    </div>
  );
}
