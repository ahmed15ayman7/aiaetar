"use client";

import { Home } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useTranslations } from "next-intl";

import { visibleSections } from "@/lib/navigation";

// The UI hides what a role can't use; the backend is what enforces it (admin/CLAUDE.md).
export function Sidebar({ permissions, counts = {} }: { permissions: string[]; counts?: Partial<Record<"approvals", number>> }) {
  const t = useTranslations("nav");
  const app = useTranslations("app");
  const pathname = usePathname();
  const items = [{ id: "home", href: "/", icon: Home }, ...visibleSections(permissions)];

  return (
    <aside className="hidden w-64 shrink-0 flex-col border-e border-sidebar-edge bg-navy text-on-navy md:flex">
      <div className="flex items-center gap-3 px-5 py-5">
        <Image src="/seal.png" alt="" width={40} height={40} />
        <div className="leading-tight">
          <p className="font-bold tracking-wide">{app("name")}</p>
          <p className="text-xs text-on-navy-muted">{app("console")}</p>
        </div>
      </div>
      <nav aria-label={t("sections")} className="flex flex-col gap-1 px-3">
        {items.map(({ id, href, icon: Icon }) => {
          const active = href === "/" ? pathname === "/" : pathname.startsWith(href);
          return (
            <Link
              key={id}
              href={href}
              aria-current={active ? "page" : undefined}
              className={`flex items-center gap-3 rounded-md border-s-2 px-3 py-2.5 text-sm transition-colors ${
                active ? "border-gold-light bg-sidebar-active text-on-navy" : "border-transparent text-on-navy-muted hover:bg-navy-light hover:text-on-navy"
              }`}
            >
              <Icon size={16} aria-hidden className="rtl:-scale-x-100" />
              <span className="flex-1">{t(id)}</span>
              {(() => {
                const section = visibleSections(permissions).find((x) => x.id === id);
                const n = section?.count ? counts[section.count] : undefined;
                return n ? (
                  <span className="rounded-full bg-accent px-1.5 py-0.5 text-[11px] font-bold text-on-accent">{n}</span>
                ) : null;
              })()}
            </Link>
          );
        })}
      </nav>
    </aside>
  );
}
