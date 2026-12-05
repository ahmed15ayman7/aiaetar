import Link from "next/link";
import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";

import { backendGet } from "@/lib/server/backend";
import { currentUser } from "@/lib/server/current-user";
import { IssueForm, type IssueTemplate } from "./issue-form";

// Issue one document (prototype "issue"): it is saved as a draft and, once eligibility is confirmed, sent for approval.
export default async function IssuePage() {
  const me = await currentUser();
  if (!me.permissions.includes("certificates.draft")) notFound();

  const [t, nav, templates] = await Promise.all([
    getTranslations("issue"),
    getTranslations("nav"),
    backendGet<(IssueTemplate & { isActive: boolean; holderKind: string })[]>("certificates/templates"),
  ]);

  return (
    <div className="flex flex-col gap-6">
      <div>
        <p className="text-sm text-ink-muted"><Link href="/certificates" className="hover:underline">{nav("certificates")}</Link> / {t("title")}</p>
        <h1 className="text-[30px] font-bold leading-[42px] text-heading">{t("title")}</h1>
        <p className="text-sm text-ink-muted">{t("subtitle")}</p>
      </div>
      {/* Facility holders come with the Facilities module (R1b). */}
      <IssueForm templates={(templates.data ?? []).filter((x) => x.isActive && x.holderKind !== "Facility")} />
    </div>
  );
}
