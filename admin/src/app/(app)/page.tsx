import { Award, Stamp } from "lucide-react";
import Link from "next/link";
import { getLocale, getTranslations } from "next-intl/server";

import { visibleSections } from "@/lib/navigation";
import { backendGet } from "@/lib/server/backend";
import { currentUser } from "@/lib/server/current-user";

type Count = { totalItems: number };

// The prototype's home: the navy hero card (greeting, the role's actions, what waits for it), then the sections.
// Only numbers the backend has are shown; the prototype's illustrative KPIs and charts wait for the reports backend.
export default async function HomePage() {
  const me = await currentUser();
  const can = (p: string) => me.permissions.includes(p);
  // Scope R1: the CEO's first card is "مستني اعتمادك" (drafts and corrections + transfers). One row each is enough,
  // the backend counts.
  const [t, nav, issue, locale, docs, transfers] = await Promise.all([
    getTranslations("home"),
    getTranslations("nav"),
    getTranslations("issue"),
    getLocale(),
    can("certificates.approve") ? backendGet<Count>("certificates/approvals?pageSize=1") : null,
    can("payments.confirm") ? backendGet<Count>("enrollments?paymentStatus=ReceiptSubmitted&pageSize=1") : null,
  ]);
  const waiting = [
    docs ? { label: t("waitingDocs"), count: docs.data?.totalItems ?? 0, href: "/approvals?tab=docs" } : null,
    transfers ? { label: t("waitingTransfers"), count: transfers.data?.totalItems ?? 0, href: "/approvals?tab=pay" } : null,
  ].filter((x) => x !== null);
  const today = new Intl.DateTimeFormat(locale === "ar" ? "ar-EG-u-nu-latn" : "en-GB", {
    weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: "Africa/Cairo",
  }).format(new Date());

  return (
    <>
      <section className="hero-card">
        <div className="hero-main">
          <span className="hero-eyebrow">{today}{me.roleDisplayName ? ` · ${me.roleDisplayName}` : ""}</span>
          <h1 className="hero-h">{t("welcome", { name: me.fullName })}</h1>
          <p className="hero-p">{t("intro")}</p>
          <div className="hero-actions">
            {waiting.length ? (
              <Link href="/approvals" className="hero-btn primary"><Stamp className="ai-icon" aria-hidden />{t("openQueue")}</Link>
            ) : null}
            {can("certificates.draft") ? (
              <Link href="/certificates/new" className="hero-btn"><Award className="ai-icon" aria-hidden />{issue("open")}</Link>
            ) : null}
          </div>
        </div>
        {waiting.length ? (
          <div className="hero-stats" aria-label={nav("approvals")}>
            {waiting.map((w) => (
              <Link key={w.href} href={w.href} className="hero-stat">
                <span>{w.label}</span>
                <b className="ai-mono">{w.count}</b>
              </Link>
            ))}
          </div>
        ) : null}
      </section>

      <section aria-labelledby="sections" className="stack">
        <h2 id="sections" className="card-h" style={{ margin: 0 }}>{nav("sections")}</h2>
        <div className="grid-3">
          {visibleSections(me.permissions).map(({ id, href, icon: Icon }) => (
            <Link key={id} href={href} className="qa" style={{ textDecoration: "none" }}>
              <span className="ic"><Icon className="ai-icon" aria-hidden /></span>
              <b>{nav(id)}</b>
              <span>{t(`about.${id}`)}</span>
            </Link>
          ))}
        </div>
      </section>
    </>
  );
}
