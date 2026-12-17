"use client";

import { Monitor, Moon, Sun } from "lucide-react";
import { useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { useTransition } from "react";

import { setTheme } from "@/lib/theme-actions";
import type { Theme } from "@/lib/theme";

// The design system's theme control: three choices, auto (follow the system), dark and light.
const options = [
  { value: "auto", Icon: Monitor, label: "themeAuto" },
  { value: "dark", Icon: Moon, label: "themeDark" },
  { value: "light", Icon: Sun, label: "themeLight" },
] as const;

export function ThemeSwitch({ theme }: { theme: Theme }) {
  const t = useTranslations("common");
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  return (
    <div role="radiogroup" aria-label={t("theme")} className="inline-flex items-center gap-0.5 rounded-full border border-line bg-surface-sunken p-0.5">
      {options.map(({ value, Icon, label }) => (
        <button
          key={value}
          type="button"
          role="radio"
          aria-checked={theme === value}
          aria-label={t(label)}
          title={t(label)}
          disabled={pending}
          onClick={() => startTransition(async () => { await setTheme(value); router.refresh(); })}
          className={`inline-flex size-7 items-center justify-center rounded-full ${theme === value ? "bg-accent text-on-accent" : "text-ink-muted hover:text-ink"}`}
        >
          <Icon size={14} aria-hidden />
        </button>
      ))}
    </div>
  );
}
