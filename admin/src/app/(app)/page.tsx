import Link from "next/link";
import { getTranslations } from "next-intl/server";

import { Card } from "@/components/ui";
import { visibleSections } from "@/lib/navigation";
import { currentUser } from "@/lib/server/current-user";

export default async function HomePage() {
  const me = await currentUser();
  const t = await getTranslations("home");
  const nav = await getTranslations("nav");
  return (
    <div className="flex flex-col gap-8">
      <div>
        <h1 className="text-[30px] font-bold leading-[42px] text-heading">{t("welcome", { name: me.fullName })}</h1>
        {me.roleDisplayName ? <p className="text-sm text-ink-muted">{t("role", { role: me.roleDisplayName })}</p> : null}
      </div>
      <Card title={nav("sections")}>
        <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {visibleSections(me.permissions).map(({ id, href, icon: Icon }) => (
            <li key={id}>
              <Link href={href} className="flex items-center gap-3 rounded-lg border border-line p-4 text-ink transition-colors hover:bg-gold-pale hover:text-navy">
                <Icon size={18} aria-hidden className="text-accent-ink" />
                <span className="font-semibold">{nav(id)}</span>
              </Link>
            </li>
          ))}
        </ul>
      </Card>
    </div>
  );
}
