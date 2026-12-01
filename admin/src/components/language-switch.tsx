"use client";

import { Languages } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { useTransition } from "react";

import { setLocale } from "@/i18n/actions";

export function LanguageSwitch({ tone = "light" }: { tone?: "light" | "navy" }) {
  const t = useTranslations("common");
  const locale = useLocale();
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const colors = tone === "navy" ? "text-on-navy-muted hover:text-on-navy" : "text-ink-muted hover:text-ink";

  return (
    <button
      type="button"
      aria-label={t("languageLabel")}
      disabled={pending}
      onClick={() => startTransition(async () => { await setLocale(locale === "ar" ? "en" : "ar"); router.refresh(); })}
      className={`inline-flex items-center gap-2 rounded-sm px-2 py-1 text-sm ${colors}`}
    >
      <Languages size={16} aria-hidden />
      {t("language")}
    </button>
  );
}
