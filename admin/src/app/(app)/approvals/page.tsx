import Link from "next/link";
import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";

import { StatusBadge, buttonClass } from "@/components/ui";
import { backendGet } from "@/lib/server/backend";
import { currentUser } from "@/lib/server/current-user";
import { ApprovalQueue, type QueueItem } from "./approval-queue";
import { DelegationPanel, type Delegate, type Delegation } from "./delegation-panel";

type Paged<T> = { items: T[]; pageIndex: number; totalPages: number; totalItems: number };
type DocRow = {
  id: string; serial?: string | null; templateCode: string; templateName: string; holderName: string;
  currentVersion: number; hasPendingVersion: boolean; warnings: string[]; submittedAt?: string | null;
};
type PayRow = {
  id: string; personId: string; personName: string; cohortCode: string; programTitle: string; amountDue: number; discountAmount: number;
  paidAmount?: number | null; amountDiffers: boolean; paymentRef?: string | null; receiptSubmittedAt?: string | null; receiptFileId?: string | null;
};
type User = Delegate & { twoFactorEnabled: boolean };

const PAGE = 50;
const empty = { items: [], pageIndex: 1, totalPages: 0, totalItems: 0 };

// "مستني اعتمادك" (prototype "approvals"): documents and corrections, and InstaPay transfers, oldest first; plus the
// CEO's temporary delegation. Badges arrive with the facilities module (R1b).
export default async function ApprovalsPage({ searchParams }: { searchParams: Promise<{ tab?: string; page?: string }> }) {
  const me = await currentUser();
  const can = (p: string) => me.permissions.includes(p);
  if (!can("certificates.approve") && !can("payments.confirm")) notFound();

  const asked = await searchParams;
  const tabs = [can("certificates.approve") ? "docs" : null, can("payments.confirm") ? "pay" : null].filter((x): x is "docs" | "pay" => x !== null);
  const tab = tabs.find((x) => x === asked.tab) ?? tabs[0];
  const page = (x: string) => (x === tab ? Math.max(1, Number(asked.page) || 1) : 1);

  const [t, nav, list, docs, pay, delegations, users] = await Promise.all([
    getTranslations("approvals"),
    getTranslations("nav"),
    getTranslations("certificates"),
    tabs.includes("docs") ? backendGet<Paged<DocRow>>(`certificates/approvals?pageIndex=${page("docs")}&pageSize=${PAGE}`) : null,
    tabs.includes("pay") ? backendGet<Paged<PayRow>>(`enrollments?paymentStatus=ReceiptSubmitted&pageIndex=${page("pay")}&pageSize=${PAGE}`) : null,
    can("certificates.delegate") ? backendGet<Delegation[]>("certificates/delegations") : null,
    can("certificates.delegate") && can("users.manage") ? backendGet<Paged<User>>("users?isActive=true&pageSize=100") : null,
  ]);
  const docPage = docs?.data ?? empty;
  const payPage = pay?.data ?? empty;
  const current = tab === "docs" ? docPage : payPage;
  const warning = (code: string) => (t.has(`warnings.${code}`) ? t(`warnings.${code}`) : code);
  const money = (n: number) => t("money", { amount: n.toLocaleString("en-US") });
  const day = (iso?: string | null) => <span className="whitespace-nowrap font-mono">{iso?.slice(0, 10) ?? "—"}</span>;

  const docRows: QueueItem[] = docPage.items.map((r) => ({
    id: r.id,
    label: r.holderName,
    href: `/certificates/${r.id}`,
    cells: [
      <span key="s" className="whitespace-nowrap font-mono" dir="ltr">{r.serial ?? "—"}</span>,
      <Link key="h" href={`/certificates/${r.id}`} className="font-semibold text-accent-ink hover:underline">{r.holderName}</Link>,
      <span key="t"><span className="whitespace-nowrap font-mono">{r.templateCode}</span> · {r.templateName}</span>,
      <span key="k" className="whitespace-nowrap">{r.hasPendingVersion && r.serial ? t("correction", { version: r.currentVersion + 1 }) : t("newIssue")}</span>,
      r.warnings.length ? <span key="w" className="flex flex-wrap gap-1">{r.warnings.map((w) => <StatusBadge key={w} status="Suspended" label={warning(w)} />)}</span> : <span key="w" className="text-ink-muted">—</span>,
      day(r.submittedAt),
    ],
  }));
  const payRows: QueueItem[] = payPage.items.map((r) => ({
    id: r.id,
    label: r.personName,
    cells: [
      <span key="n" className="font-semibold">{r.personName}</span>,
      <span key="p">{r.programTitle} · <bdi className="font-mono text-[13px]">{r.cohortCode}</bdi></span>,
      <span key="a" className="whitespace-nowrap font-mono">{money(r.paidAmount ?? 0)}</span>,
      r.amountDiffers
        ? <StatusBadge key="d" status="Suspended" label={t("pay.differs", { due: money(r.amountDue) })} />
        : <StatusBadge key="d" status="Issued" label={r.discountAmount ? t("pay.discount", { amount: money(r.discountAmount) }) : t("pay.matches")} />,
      <bdi key="r" className="font-mono text-[13px]">{r.paymentRef ?? "—"}</bdi>,
      r.receiptFileId
        ? <a key="f" href={`/api/backend/files/${r.receiptFileId}`} target="_blank" rel="noreferrer" className="whitespace-nowrap text-accent-ink hover:underline">{t("pay.receipt")}</a>
        : <span key="f" className="text-ink-muted">—</span>,
      day(r.receiptSubmittedAt),
    ],
  }));
  const delegates = (users?.data?.items ?? []).filter((u) => u.id !== me.id && u.twoFactorEnabled);

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-[30px] font-bold leading-[42px] text-heading">{nav("approvals")}</h1>
        <p className="text-sm text-ink-muted">{t("subtitle")}</p>
      </div>

      {delegations ? <DelegationPanel delegations={delegations.data ?? []} delegates={delegates} /> : null}

      {tabs.length > 1 ? (
        <nav aria-label={t("tabs")} className="flex flex-wrap gap-2 text-sm">
          {tabs.map((x) => (
            <Link
              key={x}
              href={`/approvals?tab=${x}`}
              aria-current={tab === x ? "page" : undefined}
              className={`flex items-center gap-2 rounded-full px-3 py-1 ${tab === x ? "bg-navy text-on-navy" : "bg-surface-sunken text-ink hover:bg-line"}`}
            >
              {t(`${x}.tab`)}
              <span className="font-mono">{(x === "docs" ? docPage : payPage).totalItems}</span>
            </Link>
          ))}
        </nav>
      ) : null}

      {tab === "docs" ? (
        <ApprovalQueue key="docs" kind="docs" title={t("docs.title")} rows={docRows} headers={[list("serial"), list("holder"), list("type"), t("kind"), t("warning"), t("since")]} />
      ) : (
        <ApprovalQueue key="pay" kind="pay" title={t("pay.title")} rows={payRows} headers={[t("pay.trainee"), t("pay.program"), t("pay.amount"), t("pay.against"), t("pay.ref"), t("pay.receipt"), t("pay.uploaded")]} />
      )}

      {current.totalPages > 1 ? (
        <div className="flex items-center justify-between gap-3 text-sm text-ink-muted">
          <span>{t("page", { page: current.pageIndex, pages: current.totalPages, total: current.totalItems })}</span>
          <div className="flex gap-2">
            {current.pageIndex > 1 ? <Link href={`/approvals?tab=${tab}&page=${current.pageIndex - 1}`} className={buttonClass("outline")}>{list("prev")}</Link> : null}
            {current.pageIndex < current.totalPages ? <Link href={`/approvals?tab=${tab}&page=${current.pageIndex + 1}`} className={buttonClass("outline")}>{list("next")}</Link> : null}
          </div>
        </div>
      ) : null}
    </div>
  );
}
