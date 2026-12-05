"use client";

import { Moon, Sun } from "lucide-react";
import { useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { useTransition } from "react";

import { setTheme } from "@/lib/theme-actions";
import type { Theme } from "@/lib/theme";

// The design system's theme control: one icon button, the moon while the navy theme is on and the
// sun while the light one is.
export function ThemeSwitch({ theme }: { theme: Theme }) {
  const t = useTranslations("common");
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const next: Theme = theme === "dark" ? "light" : "dark";
  const label = theme === "dark" ? t("themeToLight") : t("themeToDark");

  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      disabled={pending}
      onClick={() => startTransition(async () => { await setTheme(next); router.refresh(); })}
      className="inline-flex items-center gap-2 rounded-sm p-2 text-ink-muted hover:bg-surface-sunken hover:text-ink"
    >
      {theme === "dark" ? <Moon size={16} aria-hidden /> : <Sun size={16} aria-hidden />}
      <span className="text-sm">{theme === "dark" ? t("themeDark") : t("themeLight")}</span>
    </button>
  );
}
