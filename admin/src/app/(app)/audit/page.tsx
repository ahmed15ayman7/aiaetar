import { Ban, Download, Eye, FilePen, History, LogIn, Plus, ShieldAlert } from "lucide-react";
import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";

import { Card, FilterChips, PageHead, Pagination, buttonClass } from "@/components/ui";
import { dateTime, filterHref, pageHref, pageNumber } from "@/lib/format";
import { backendGet } from "@/lib/server/backend";
import { currentUser } from "@/lib/server/current-user";

type Entry = { id: string; at: string; actorName?: string | null; ipAddress?: string | null; action: string; entity: string; entityId?: string | null; changes: Record<string, (string | null)[]> };
type Page = { items: Entry[]; pageIndex: number; totalPages: number; totalItems: number };
type Filters = { action?: string; entity?: string; from?: string; to?: string; page?: string };

const PATH = "/audit";
const ACTIONS = ["Created", "Updated", "SignedIn", "SignInFailed", "SensitiveDataRevealed", "Exported"];
const ENTITIES = ["Certificate", "CertificateVersion", "BulkIssueJob", "Person", "Enrollment", "Cohort", "Program", "Facility", "Badge", "User", "StoredFile"];
// The prototype's timeline kinds (ai-tl-*) and icons, per backend action.
const KIND: Record<string, [string, typeof History]> = {
  Created: ["issue", Plus], Updated: ["edit", FilePen], SignedIn: ["view", LogIn], SignInFailed: ["revoke", Ban],
  SensitiveDataRevealed: ["view", Eye], Exported: ["export", Download],
};

// The electronic audit log (prototype Users › "سجل التدقيق"): every operation, newest first, nothing ever deleted.
export default async function AuditPage({ searchParams }: { searchParams: Promise<Filters> }) {
  const me = await currentUser();
  if (!me.permissions.includes("audit.view")) notFound();

  const f = await searchParams;
  const query = new URLSearchParams({ pageIndex: String(pageNumber(f.page)), pageSize: "50" });
  for (const k of ["action", "entity", "from", "to"] as const) if (f[k]) query.set(k, f[k]!);

  const [t, nav, list] = await Promise.all([getTranslations("audit"), getTranslations("nav"), backendGet<Page>(`audit?${query}`)]);
  const page = list.data ?? { items: [], pageIndex: 1, totalPages: 0, totalItems: 0 };
  const label = (prefix: string, key: string) => (t.has(`${prefix}.${key}`) ? t(`${prefix}.${key}`) : key);

  return (
    <>
      <PageHead title={nav("audit")} sub={t("subtitle")} crumbs={[[nav("home"), "/"], [nav("audit")]]} />
      <FilterChips
        label={t("action")}
        options={[{ label: t("all"), href: filterHref(PATH, f, { action: undefined }), current: !f.action }].concat(
          ACTIONS.map((a) => ({ label: label("actions", a), href: filterHref(PATH, f, { action: a }), current: f.action === a })),
        )}
      />
      <form action={PATH} className="ai-row" style={{ flexWrap: "wrap" }}>
        {f.action ? <input type="hidden" name="action" value={f.action} /> : null}
        <select name="entity" defaultValue={f.entity ?? ""} aria-label={t("entity")} className="ai-select" style={{ width: 220 }}>
          <option value="">{t("allEntities")}</option>
          {ENTITIES.map((e) => <option key={e} value={e}>{label("entities", e)}</option>)}
        </select>
        <input name="from" type="date" defaultValue={f.from} aria-label={t("from")} className="ai-input" style={{ width: 170 }} dir="ltr" />
        <input name="to" type="date" defaultValue={f.to} aria-label={t("to")} className="ai-input" style={{ width: 170 }} dir="ltr" />
        <button type="submit" className={buttonClass("navy")}>{t("filter")}</button>
      </form>

      <Card title={t("title")} extra={<span className="small muted">{t("never")}</span>}>
        {page.items.length === 0 ? (
          <p className="muted" style={{ margin: 0 }}>{t("empty")}</p>
        ) : (
          <ol className="ai-timeline">
            {page.items.map((e) => {
              const [kind, Icon] = KIND[e.action] ?? ["edit", ShieldAlert];
              const fields = Object.entries(e.changes ?? {});
              return (
                <li key={e.id} className={`ai-tl-item ai-tl-${kind}`}>
                  <span className="ai-tl-dot"><Icon className="ai-icon" aria-hidden /></span>
                  <div style={{ minWidth: 0 }}>
                    <div className="ai-tl-head">
                      <b>{label("actions", e.action)} · {label("entities", e.entity)}</b>
                      <time className="ai-mono">{dateTime(e.at)}</time>
                    </div>
                    <div className="ai-tl-actor">
                      {e.actorName ?? t("system")}
                      {e.ipAddress ? <> · <bdi className="ai-mono muted" dir="ltr">{e.ipAddress}</bdi></> : null}
                      {e.entityId ? <> · <bdi className="ai-mono muted" dir="ltr">{e.entityId}</bdi></> : null}
                    </div>
                    {fields.length ? (
                      <details className="ai-tl-note">
                        <summary>{t("changes", { count: fields.length })}</summary>
                        <dl className="kv">
                          {fields.map(([k, [before, after]]) => (
                            <div key={k} style={{ display: "contents" }}>
                              <dt className="ai-mono">{k}</dt>
                              <dd><bdi>{before ?? "—"}</bdi> → <bdi>{after ?? "—"}</bdi></dd>
                            </div>
                          ))}
                        </dl>
                      </details>
                    ) : null}
                  </div>
                </li>
              );
            })}
          </ol>
        )}
        <Pagination
          pageIndex={page.pageIndex}
          totalPages={page.totalPages}
          totalItems={page.totalItems}
          label={t("page", { page: page.pageIndex, pages: page.totalPages, total: page.totalItems })}
          prev={t("prev")}
          next={t("next")}
          hrefFor={(n) => pageHref(PATH, { action: f.action, entity: f.entity, from: f.from, to: f.to }, n)}
        />
      </Card>
    </>
  );
}
