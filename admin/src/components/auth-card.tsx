import { Award, History, ShieldCheck } from "lucide-react";
import Image from "next/image";
import { getTranslations } from "next-intl/server";
import type { ReactNode } from "react";

import { LanguageSwitch } from "./language-switch";

// The prototype's sign-in screen (app.js "Login"): the brand panel, and the form on the site's navy theme.
// Every page reached without a session uses it: sign-in, and the pages emails link to.
export async function AuthCard({ title, sub, children }: { title: string; sub?: string; children: ReactNode }) {
  const t = await getTranslations("app");
  return (
    <div className="site-scope">
      <div className="login-wrap">
        <aside className="brand-panel">
          <div className="inst-id">
            <Image src="/seal.png" alt="" width={104} height={104} priority />
            <div><b>{t("name")}</b><span>{t("institute")}</span></div>
          </div>
          <h2>{t("platform")}</h2>
          <ul>
            <li><Award className="ai-icon" aria-hidden />{t("pitch.documents")}</li>
            <li><History className="ai-icon" aria-hidden />{t("pitch.record")}</li>
            <li><ShieldCheck className="ai-icon" aria-hidden />{t("pitch.permissions")}</li>
          </ul>
        </aside>
        <main className="form-panel" style={{ position: "relative" }}>
          <div className="form-tools"><LanguageSwitch tone="navy" /></div>
          <div className="login">
            <div>
              <h1>{title}</h1>
              <p className="muted" style={{ margin: "4px 0 0" }}>{sub ?? t("staffOnly")}</p>
            </div>
            {children}
          </div>
        </main>
      </div>
    </div>
  );
}
