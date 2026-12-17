import Link from "next/link";
import { notFound } from "next/navigation";
import { getLocale, getTranslations } from "next-intl/server";

import { Card, PageHead, StatusBadge, buttonClass } from "@/components/ui";
import { backendGet } from "@/lib/server/backend";
import { currentUser } from "@/lib/server/current-user";
import { DeleteButton } from "@/components/delete-button";
import { CategoryForm, type Category } from "./category-form";

// The journal's categories: the eight the scope names, plus any the editors add. Order is the reader's order.
export default async function CategoriesPage() {
  const me = await currentUser();
  if (!me.permissions.includes("magazine.edit")) notFound();

  const [t, nav, list, locale] = await Promise.all([
    getTranslations("journal.categories"),
    getTranslations("nav"),
    backendGet<Category[]>("magazine/categories"),
    getLocale(),
  ]);
  const categories = [...(list.data ?? [])].sort((a, b) => (a.order ?? 0) - (b.order ?? 0));

  return (
    <div className="flex flex-col gap-6">
      <PageHead
        title={t("title")}
        subtitle={t("subtitle")}
        actions={<Link href="/journal" className={buttonClass("outline")}>{nav("journal")}</Link>}
      />

      <Card title={t("add")}>
        <CategoryForm />
      </Card>

      <section className="ai-table" aria-labelledby="register">
        <div className="ai-table-bar"><h3 id="register" className="ai-table-title">{t("register")}</h3></div>
        {categories.length === 0 ? <p className="ai-table-empty" style={{ display: "block", margin: 0 }}>{t("empty")}</p> : null}
        <div className="flex flex-col gap-5">
          {categories.map((c) => (
            <div key={c.id} className="border-t border-line pt-5 first:border-t-0 first:pt-0">
              <div className="mb-3 flex flex-wrap items-center gap-3 text-sm">
                <span className="font-semibold text-ink">{locale === "ar" ? c.nameAr || c.name : c.name}</span>
                <span className="font-mono text-[13px] text-ink-muted" dir="ltr">{c.slug}</span>
                <StatusBadge status={c.isActive ? "Active" : "Inactive"} label={t(c.isActive ? "active" : "inactive")} />
                <span className="ms-auto"><DeleteButton path={`magazine/categories/${c.id}`} size="sm" /></span>
              </div>
              <CategoryForm category={c} />
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
