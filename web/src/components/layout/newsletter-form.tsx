"use client";

import { Send } from "lucide-react";
import { useTranslations } from "next-intl";
import { useState } from "react";

import { useForm, type Values } from "@/components/form";
import { Input } from "@/components/ui/input";
import { buttonVariants } from "@/components/ui/button";
import * as rules from "@/lib/rules";
import { cn } from "@/lib/utils";

// The footer's subscribe box. It used to answer "✓ Subscribe" without sending anything anywhere, which is the worst
// thing a form can do: the visitor believes they are on a list nobody has joined. It now asks the system to record the
// request, and the visitor is told to open the link in their inbox, because nothing is sent until they do.
export function NewsletterForm() {
  const t = useTranslations("footer");
  const [sent, setSent] = useState(false);

  const form = useForm<unknown>({
    fields: ["email"],
    check: (values: Values) => ({ email: rules.first(rules.required(values.email), rules.email(values.email), rules.maxLength(values.email, 200)) }),
    success: t("newsletterSent"),
  });

  if (sent) {
    return (
      <p className="rounded-lg border border-[#c4854a]/30 bg-[#c4854a]/10 px-4 py-3 text-sm text-[#ebd190]" role="status">
        {t("newsletterSent")}
      </p>
    );
  }

  return (
    <form
      onSubmit={form.handle(async (values) => {
        try {
          const response = await fetch("/api/newsletter", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ email: values.email }),
          });
          if (!response.ok) return { ok: false };
          return { ok: true };
        } catch {
          return { ok: false };
        }
      }, () => setSent(true))}
      className="space-y-2"
      noValidate
    >
      <div className="flex gap-2">
        <Input
          type="email"
          autoComplete="email"
          placeholder={t("newsletterPlaceholder")}
          name="email"
          onBlur={form.field("email").onBlur}
          aria-invalid={form.errors.email ? true : undefined}
          className="border-[#c4854a]/30 bg-white/5 text-white placeholder:text-slate-500"
        />
        <button
          type="submit"
          disabled={form.busy}
          className={cn(buttonVariants({ size: "icon" }), "gold-shimmer shrink-0 bg-gold-gradient text-[#0c1a33] disabled:opacity-60")}
          aria-label={t("newsletterCta")}
        >
          <Send className="size-4" />
        </button>
      </div>
      {form.errors.email ? (
        <p className="text-xs text-red-300" role="alert">{form.errors.email}</p>
      ) : form.failure ? (
        <p className="text-xs text-red-300" role="alert">{form.failure}</p>
      ) : null}
    </form>
  );
}
