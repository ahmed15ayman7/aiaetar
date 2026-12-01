import Link from "next/link";
import { LogOut } from "lucide-react";
import { getTranslations } from "next-intl/server";

// The account chip. Sign-out opens its own confirmation page (design system "Iconography").
export async function AccountMenu({ name, role }: { name: string; role: string }) {
  const t = await getTranslations("auth");
  return (
    <div className="flex items-center gap-3">
      <div className="text-end leading-tight">
        <p className="text-sm font-semibold text-ink">{name}</p>
        <p className="text-xs text-ink-muted">{role}</p>
      </div>
      <Link href="/sign-out" aria-label={t("signOut")} title={t("signOut")} className="rounded-sm p-2 text-ink-muted hover:bg-surface-sunken hover:text-ink">
        <LogOut size={16} aria-hidden className="rtl:-scale-x-100" />
      </Link>
    </div>
  );
}
