import Link from "next/link";
import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";

import { DataTable } from "@/components/data-table";
import { Card, PageHead, Pagination, StatusBadge, buttonClass } from "@/components/ui";
import { dateTime, pageHref, pageNumber } from "@/lib/format";
import { backendGet } from "@/lib/server/backend";
import { currentUser } from "@/lib/server/current-user";

type Attempt = {
  id: string;
  method: string;
  result: string;
  certificateId?: string | null;
  certificateSerial?: string | null;
  holderName?: string | null;
  query?: string | null;
  nameMismatch: boolean;
  country?: string | null;
  city?: string | null;
  at: string;
};
type Top = { certificateId: string; serial?: string | null; holderName?: string | null; count: number };
type Paged<T> = { items: T[]; pageIndex: number; totalPages: number; totalItems: number };

const PATH = "/reports/verifications";
const RESULTS = ["Valid", "Expired", "Suspended", "Revoked", "OlderVersion", "NotFound"];
// A date the API would refuse is dropped rather than turning the whole page into an error.
const isoDay = (v?: string) => (v && /^\d{4}-\d{2}-\d{2}$/.test(v) ? v : undefined);

// Every check made on the public verification page in a period: when, on which certificate, with what answer, and
// the certificates people checked most. Read from the verification log (quality.view).
export default async function VerificationsPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const me = await currentUser();
  if (!me.permissions.includes("reports.view") || !me.permissions.includes("quality.view")) notFound();
  const params = await searchParams;
  const f = { from: isoDay(params.from), to: isoDay(params.to), result: RESULTS.includes(params.result ?? "") ? params.result : undefined };
  const page = pageNumber(params.page);
  const range = new URLSearchParams(Object.entries({ from: f.from, to: f.to }).filter((e): e is [string, string] => Boolean(e[1])));
  const query = new URLSearchParams(range);
  if (f.result) query.set("result", f.result);
  query.set("pageIndex", String(page));
  query.set("pageSize", "25");

  const [nav, t, quality, attempts, top] = await Promise.all([
    getTranslations("nav"),
    getTranslations("reports"),
    getTranslations("quality"),
    backendGet<Paged<Attempt>>(`verification/attempts?${query}`),
    backendGet<Top[]>(`verification/most-verified?${range}${range.size ? "&" : ""}take=10`),
  ]);
  const canOpen = me.permissions.includes("certificates.view");
  const certificate = (id?: string | null, serial?: string | null) =>
    !id ? <span className="text-ink-muted">—</span>
      : canOpen ? <Link href={`/certificates/${id}`} className="card-link ai-mono" dir="ltr">{serial ?? id.slice(0, 8)}</Link>
        : <bdi className="ai-mono">{serial ?? "—"}</bdi>;
  const bars = top.data ?? [];
  const max = Math.max(1, ...bars.map((b) => b.count));
  const log = attempts.data;

  return (
    <div className="flex flex-col gap-6">
      <PageHead title={t("verificationsTitle")} subtitle={t("verificationsSubtitle")} crumbs={[[nav("home"), "/"], [nav("reports"), "/reports"], [t("verificationsTitle")]]} />

      <form method="get" action={PATH} className="ai-card flex flex-wrap items-end gap-4 p-4">
        <label className="ai-field">
          <span className="ai-field-label">{t("from")}</span>
          <input type="date" name="from" defaultValue={f.from} className="ai-input" />
        </label>
        <label className="ai-field">
          <span className="ai-field-label">{t("to")}</span>
          <input type="date" name="to" defaultValue={f.to} className="ai-input" />
        </label>
        <label className="ai-field">
          <span className="ai-field-label">{t("result")}</span>
          <select name="result" defaultValue={f.result ?? ""} className="ai-select">
            <option value="">{t("allResults")}</option>
            {RESULTS.map((r) => <option key={r} value={r}>{quality(`result.${r}`)}</option>)}
          </select>
        </label>
        <button type="submit" className={buttonClass("primary")}>{t("apply")}</button>
        <Link href={PATH} className={buttonClass("ghost")}>{t("clear")}</Link>
      </form>

      <Card title={t("mostVerified")}>
        {!top.success ? (
          <p role="alert" className="text-ink-muted">{quality("loadFailed")}</p>
        ) : bars.length === 0 ? (
          <p className="text-ink-muted">{t("mostVerifiedEmpty")}</p>
        ) : (
          <ol className="flex flex-col gap-3" aria-label={t("mostVerified")}>
            {bars.map((b) => (
              <li key={b.certificateId} className="grid items-center gap-x-3 gap-y-1 sm:grid-cols-[minmax(0,14rem)_minmax(0,1fr)]">
                <span className="flex min-w-0 flex-col">
                  {certificate(b.certificateId, b.serial)}
                  <bdi className="truncate text-[13px] text-ink-muted" title={b.holderName ?? undefined}>{b.holderName ?? "—"}</bdi>
                </span>
                <span className="flex items-center gap-2">
                  <span aria-hidden className="h-3 rounded-full" style={{ inlineSize: `${(b.count / max) * 100}%`, minInlineSize: 4, background: "var(--accent)" }} />
                  <span className="ai-mono text-[13px]">{t("checks", { count: b.count })}</span>
                </span>
              </li>
            ))}
          </ol>
        )}
      </Card>

      {!attempts.success || !log ? (
        <Card title={quality("log")}><p role="alert" className="text-ink-muted">{quality("loadFailed")}</p></Card>
      ) : (
        <DataTable
          tableId={PATH}
          label={quality("log")}
          title={<h2 className="ai-table-title">{quality("log")}<span className="ai-table-n ai-mono">{log.totalItems}</span></h2>}
          empty={quality("logEmpty")}
          lead={1}
          columns={[t("when"), t("certificate"), t("result"), t("method")]}
          rows={log.items.map((a) => {
            const where = [a.city, a.country].filter(Boolean).join(", ");
            return {
              id: a.id,
              texts: [`${dateTime(a.at)} ${where}`, `${a.certificateSerial ?? ""} ${a.holderName ?? ""}`, quality(`result.${a.result}`), `${t(`methods.${a.method}`)} ${a.query ?? ""}`],
              // Four columns, each with its detail underneath, so the log stays a table on a laptop screen.
              cells: [
                <span key="w" className="flex flex-col">
                  <bdi className="whitespace-nowrap font-mono text-[13px]">{dateTime(a.at)}</bdi>
                  <span className="text-[13px] text-ink-muted">{where || "—"}</span>
                </span>,
                <span key="c" className="flex min-w-0 flex-col">
                  {certificate(a.certificateId, a.certificateSerial)}
                  <bdi className="block max-w-[14rem] truncate text-[13px] text-ink-muted" title={a.holderName ?? undefined}>{a.holderName ?? "—"}</bdi>
                </span>,
                <span key="r" className="flex flex-wrap gap-1">
                  <StatusBadge status={a.result} label={quality(`result.${a.result}`)} />
                  {a.nameMismatch ? <StatusBadge status="Warning" label={quality("nameMismatch")} /> : null}
                </span>,
                <span key="m" className="flex flex-col">
                  <span>{t(`methods.${a.method}`)}</span>
                  <bdi className="ai-mono block max-w-[12rem] truncate text-[13px] text-ink-muted" dir="ltr" title={a.query ?? undefined}>{a.query ?? "—"}</bdi>
                </span>,
              ],
            };
          })}
          foot={
            <Pagination
              pageIndex={log.pageIndex}
              totalPages={log.totalPages}
              totalItems={log.totalItems}
              label={t("page", { page: log.pageIndex, pages: log.totalPages, total: log.totalItems })}
              prev={t("prev")}
              next={t("next")}
              hrefFor={(n) => pageHref(PATH, f, n)}
            />
          }
        />
      )}
    </div>
  );
}
