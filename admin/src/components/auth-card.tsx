import Image from "next/image";
import { getTranslations } from "next-intl/server";
import type { ReactNode } from "react";

import { LanguageSwitch } from "./language-switch";

// The frame of every page reached without a session: sign-in, and the pages emails link to.
export async function AuthCard({ title, children }: { title: string; children: ReactNode }) {
  const t = await getTranslations("app");
  return (
    <main className="flex min-h-screen items-center justify-center bg-navy px-4 py-12">
      <div className="w-full max-w-md">
        <div className="mb-6 flex flex-col items-center gap-3 text-center">
          <Image src="/seal.png" alt="" width={72} height={72} priority />
          <p className="text-sm text-on-navy-muted">{t("institute")}</p>
        </div>
        <div className="rounded-xl bg-surface p-8 shadow-dialog">
          <h1 className="mb-6 text-[22px] font-bold text-heading">{title}</h1>
          {children}
        </div>
        <div className="mt-4 flex justify-center">
          <LanguageSwitch tone="navy" />
        </div>
      </div>
    </main>
  );
}
