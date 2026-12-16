"use client";

import { Languages } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { useTransition } from "react";

import { setLocale } from "@/i18n/actions";

// The prototype's "LangBtn": the icon and the other language's short mark ("EN" or "ع").
export function LanguageSwitch({ tone = "light" }: { tone?: "light" | "navy" }) {
  const t = useTranslations("common");
  const locale = useLocale();
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  return (
    <button
      type="button"
      aria-label={t("languageLabel")}
      title={t("language")}
      disabled={pending}
      onClick={() => startTransition(async () => { await setLocale(locale === "ar" ? "en" : "ar"); router.refresh(); })}
      className={`hbtn${tone === "navy" ? " dark" : ""}`}
    >
      <Languages className="ai-icon" aria-hidden />
      <span className="hbtn-t">{locale === "ar" ? "EN" : "ع"}</span>
    </button>
  );
}
