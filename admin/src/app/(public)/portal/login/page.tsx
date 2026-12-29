import { ShieldCheck } from "lucide-react";
import Image from "next/image";
import { getTranslations } from "next-intl/server";

import { LanguageSwitch } from "@/components/language-switch";
import { titled } from "@/lib/metadata";

import { LoginForm } from "../../login/login-form";
import "../../../portal/portal.css";

export const generateMetadata = titled("portal.login", "title");

// The facilities' own front door: the same sign-in, with the portal's look and only portal pages after it.
export default async function PortalLoginPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const t = await getTranslations("portal.login");
  const { next } = await searchParams;
  return (
    <div className="fp fp-login">
      <aside>
        <Image className="fp-gl" src="/img/guilloche-round.webp" alt="" width={600} height={600} unoptimized />
        <Image src="/img/seal.webp" alt="AIAETAR" width={112} height={112} unoptimized priority />
        <h2>{t("pitch")}</h2>
        <ul>{(["readiness", "badges", "assistant"] as const).map((x) => <li key={x}><ShieldCheck className="fp-i" />{t(x)}</li>)}</ul>
      </aside>
      <main>
        <div className="fp-lang"><LanguageSwitch /></div>
        <div className="fp-door"><h1>{t("title")}</h1><p>{t("sub")}</p><LoginForm next={next && /^\/portal(\/|\?|$)/.test(next) ? next : "/portal"} /></div>
      </main>
    </div>
  );
}
