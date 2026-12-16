import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";

import { PageHead } from "@/components/ui";
import { backendGet } from "@/lib/server/backend";
import { currentUser } from "@/lib/server/current-user";
import { CorrectionForm, type Current } from "./correction-form";

type Certificate = { id: string; serial?: string | null; status: string; currentVersion: number; versions: (Current & { number: number; state: string })[] };

// CERT-F06 (prototype "replace-…"): a new version with the same number and QR, sent for approval.
export default async function CorrectionPage({ params }: { params: Promise<{ id: string }> }) {
  const me = await currentUser();
  if (!me.permissions.includes("certificates.draft")) notFound();
  const { id } = await params;
  const c = (await backendGet<Certificate>(`certificates/${id}`)).data;
  // Only a valid document with no correction already waiting can be corrected; the backend says the same.
  if (!c || c.status !== "Issued" || c.versions.some((v) => v.state === "PendingApproval")) notFound();

  const [t, nav] = await Promise.all([getTranslations("correction"), getTranslations("nav")]);
  const current = c.versions.find((v) => v.number === c.currentVersion)!;
  return (
    <>
      <PageHead
        title={t("title", { version: c.currentVersion + 1 })}
        crumbs={[[nav("home"), "/"], [nav("certificates"), "/certificates"], [c.serial ?? "—", `/certificates/${c.id}`], [t("title", { version: c.currentVersion + 1 })]]}
      />
      <CorrectionForm id={c.id} current={current} />
    </>
  );
}
