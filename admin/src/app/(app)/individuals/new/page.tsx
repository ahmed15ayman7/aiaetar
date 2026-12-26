import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";

import { Card, PageHead } from "@/components/ui";
import { backendGet } from "@/lib/server/backend";
import { currentUser } from "@/lib/server/current-user";
import { PersonForm } from "../person-form";

export default async function NewPersonPage({ searchParams }: { searchParams: Promise<{ registration?: string }> }) {
  const me = await currentUser();
  if (!me.permissions.includes("people.manage")) notFound();

  const { registration } = await searchParams;
  const [t, nav, applicant] = await Promise.all([
    getTranslations("individuals"),
    getTranslations("nav"),
    registration && me.permissions.includes("programs.manage")
      ? backendGet<{ name: string; email: string; phone: string }>(`registrations/${encodeURIComponent(registration)}`)
      : null,
  ]);
  return (
    <div className="flex flex-col gap-6">
      <PageHead title={t("newTitle")} subtitle={t("newSubtitle")} />
      <Card title={nav("individuals")}>
        <PersonForm initial={applicant?.data ?? undefined} />
      </Card>
    </div>
  );
}
