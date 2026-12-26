import Link from "next/link";
import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";

import { Alert, PageHead, buttonClass } from "@/components/ui";
import { backendGet } from "@/lib/server/backend";
import { currentUser } from "@/lib/server/current-user";
import { inTestEnvironment } from "@/lib/server/environment";

import { ProgramPicker } from "../../program-picker";
import type { PageCard, PageDetails } from "../../types";
import { SetupForm } from "./setup-form";

export default async function SetupPage({ params }: { params: Promise<{ programId: string }> }) {
  const me = await currentUser();
  if (!me.permissions.includes("programs.manage")) notFound();
  const { programId } = await params;
  const [t, pages, page, inTest] = await Promise.all([
    getTranslations("registrations"),
    backendGet<PageCard[]>("registration-pages"),
    backendGet<PageDetails>(`registration-pages/${programId}`),
    inTestEnvironment(),
  ]);
  if (!page.data) notFound();
  const p = page.data;

  return (
    <div className="flex flex-col gap-6">
      <PageHead title={t("setupTitle")} subtitle={p.programTitle} actions={
        <>
          {p.exists ? <Link href={`/registrations/${programId}`} className={buttonClass("outline")}>{t("requests")}</Link> : null}
          <Link href={`/programs/${programId}/edit`} className={buttonClass("outline")}>{t("editProgram")}</Link>
        </>
      } />
      {p.exists && pages.data ? <ProgramPicker pages={pages.data} current={programId} suffix="/setup" /> : null}
      {inTest ? <Alert tone="info">{t("testNote")}</Alert> : null}
      <SetupForm key={programId} page={p} />
    </div>
  );
}
