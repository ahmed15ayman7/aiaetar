import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";

import { Card, PageHead } from "@/components/ui";
import { backendGet } from "@/lib/server/backend";
import { currentUser } from "@/lib/server/current-user";
import { ArticleForm } from "../article-form";

type Issues = { items: { id: string; number: number; year: number; month: number; title: string; status: string }[] };
type Category = { id: string; name: string; nameAr?: string | null };

export default async function NewArticlePage() {
  const me = await currentUser();
  if (!me.permissions.includes("magazine.edit")) notFound();

  const [t, issues, categories] = await Promise.all([
    getTranslations("journal.articleForm"),
    backendGet<Issues>("magazine/issues?pageSize=100"),
    backendGet<Category[]>("magazine/categories"),
  ]);

  return (
    <div className="flex flex-col gap-6">
      <PageHead title={t("newTitle")} subtitle={t("newSubtitle")} />
      <Card title={t("newTitle")}>
        <ArticleForm
          issues={(issues.data?.items ?? []).map((x) => ({ id: x.id, label: `#${x.number} · ${x.year}-${String(x.month).padStart(2, "0")} · ${x.title}` }))}
          categories={(categories.data ?? []).map((c) => ({ id: c.id, label: c.name }))}
        />
      </Card>
    </div>
  );
}
