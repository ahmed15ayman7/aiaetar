import Link from "next/link";
import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";

import { Alert, PageHead, StatusBadge, buttonClass } from "@/components/ui";
import { backendGet } from "@/lib/server/backend";
import { currentUser } from "@/lib/server/current-user";

import type { PageCard } from "./types";

// Every program that has a registration page, with how many requests it received.
export default async function RegistrationPagesPage() {
  const me = await currentUser();
  if (!me.permissions.includes("programs.manage")) notFound();
  const [t, result] = await Promise.all([getTranslations("registrations"), backendGet<PageCard[]>("registration-pages")]);

  return (
    <div className="flex flex-col gap-6">
      <PageHead title={t("title")} subtitle={t("subtitle")} actions={<Link href="/programs" className={buttonClass("primary")}>{t("openForProgram")}</Link>} />
      {!result.success ? <Alert>{t("loadFailed")}</Alert> : null}
      {result.data?.length === 0 ? <Alert tone="info">{t("none")}</Alert> : null}
      <div className="reg-cards">
        {result.data?.map((p) => (
          <section key={p.programId} className="ai-card">
            <div><StatusBadge status={p.isOpen ? "Active" : "Inactive"} label={t(p.isOpen ? "open" : "closed")} /></div>
            <h2>{p.programTitle}</h2>
            <div className="dept-nums">
              <div><b>{p.counts.new}</b><span>{t("status.New")}</span></div>
              <div><b>{p.counts.new + p.counts.contacted + p.counts.accepted + p.counts.declined}</b><span>{t("all")}</span></div>
              <div><b>{p.counts.accepted}</b><span>{t("status.Accepted")}</span></div>
            </div>
            <div className="ai-row" style={{ flexWrap: "wrap" }}>
              <Link href={`/registrations/${p.programId}`} className={buttonClass("navy")}>{t("requests")}</Link>
              <Link href={`/registrations/${p.programId}/setup`} className={buttonClass("outline")}>{t("setup")}</Link>
              <a href={p.url} target="_blank" rel="noreferrer" className={buttonClass("outline")}>{t("page")}</a>
            </div>
          </section>
        ))}
      </div>
    </div>
  );
}
