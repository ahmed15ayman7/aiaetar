import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";

import { Register } from "@/components/register";
import { StatusBadge } from "@/components/ui";
import { day } from "@/lib/format";
import { currentUser } from "@/lib/server/current-user";

type Row = {
  id: string;
  personId: string;
  personName: string;
  cohortCode: string;
  programTitle: string;
  paymentStatus: "Unpaid" | "ReceiptSubmitted" | "Confirmed" | "Rejected";
  amountDue: number;
  discountAmount: number;
  paidAmount?: number | null;
  amountDiffers: boolean;
  paymentRef?: string | null;
  receiptSubmittedAt?: string | null;
  receiptFileId?: string | null;
  createdAt: string;
};

const STATUSES = ["Unpaid", "ReceiptSubmitted", "Confirmed", "Rejected"] as const;
const money = (n: number) => new Intl.NumberFormat("en-US", { maximumFractionDigits: 2 }).format(n);

// Payment state of every enrollment, read from the enrollments API (the same data the confirm and reject calls act on).
export default async function PaymentsPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const me = await currentUser();
  if (!me.permissions.includes("people.view")) notFound();
  const [t, f] = await Promise.all([getTranslations("payments"), searchParams]);
  return (
    <Register<Row>
      path="/payments"
      endpoint="enrollments"
      title={t("title")}
      subtitle={t("subtitle")}
      searchLabel={t("title")}
      searchable={false}
      filters={f}
      toQuery={(x): Record<string, string> => (x.status && (STATUSES as readonly string[]).includes(x.status) ? { paymentStatus: x.status } : {})}
      chips={[{ param: "status", label: t("statusLabel"), options: STATUSES.map((s) => ({ value: s, label: t(`status.${s}`) })) }]}
      emptyText={t("empty")}
      rowKey={(r) => r.id}
      rowActions={(r) => [
        { kind: "open", href: `/individuals/${r.personId}` },
        // A receipt is read by whoever confirms payments or manages programs (FileService.ReadPermissions).
        ...(r.receiptFileId && (me.permissions.includes("payments.confirm") || me.permissions.includes("programs.manage"))
          ? [{ kind: "receipt", href: `/api/backend/files/${r.receiptFileId}` } as const] : []),
        ...(r.paymentStatus === "ReceiptSubmitted" && me.permissions.includes("payments.confirm") ? [{ kind: "review", href: "/approvals?tab=pay" } as const] : []),
      ]}
      columns={[
        { label: t("payer"), cell: (r) => <span className="font-semibold text-ink">{r.personName}</span> },
        { label: t("program"), cell: (r) => <span className="text-ink-muted">{r.programTitle} <span className="font-mono text-[13px]" dir="ltr">{r.cohortCode}</span></span> },
        { label: t("amountDue"), cell: (r) => <span className="font-mono">{money(r.amountDue)}</span> },
        { label: t("paidAmount"), cell: (r) => <span className="font-mono">{r.paidAmount == null ? "—" : money(r.paidAmount)}{r.amountDiffers ? ` (${t("differs")})` : ""}</span> },
        { label: t("reference"), cell: (r) => <span className="font-mono text-[13px]" dir="ltr">{r.paymentRef ?? "—"}</span> },
        { label: t("submittedAt"), cell: (r) => <span className="font-mono text-ink-muted">{r.receiptSubmittedAt ? day(r.receiptSubmittedAt) : "—"}</span> },
        { label: t("statusLabel"), cell: (r) => <StatusBadge status={r.paymentStatus} label={t(`status.${r.paymentStatus}`)} /> },
      ]}
    />
  );
}
