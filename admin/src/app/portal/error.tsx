"use client";

import { useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { startTransition } from "react";

import { Btn } from "@/components/portal/kit";

export default function PortalError({ reset }: { reset: () => void }) {
  const t = useTranslations("portal.failed");
  const router = useRouter();
  return (
    <main>
      <h1>{t("title")}</h1>
      <p>{t("sub")}</p>
      <div className="fp-row"><Btn k="fp-p" onClick={() => startTransition(() => { router.refresh(); reset(); })}>{t("retry")}</Btn></div>
    </main>
  );
}
