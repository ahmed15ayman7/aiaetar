"use client";

import { ListChecks } from "lucide-react";
import { useTranslations } from "next-intl";
import { useRouter } from "next/navigation";

import { useAction } from "@/components/form";
import { Button } from "@/components/ui";
import { api } from "@/lib/api";

export function OpenMeasurement({ id }: { id: string }) {
  const t = useTranslations("assessments.measurement");
  const router = useRouter();
  const action = useAction();
  const open = () => { router.push(`/assessments/${id}/measurement`); router.refresh(); };
  return (
    <Button type="button" variant="outline" disabled={action.busy} onClick={() => void action.run(async () => {
      const result = await api.post(`assessments/${id}/measurement`);
      // Someone else opened it since this page was loaded: it is there to work on either way.
      return result.errorCode === "Measurements.Exists" ? { success: true, statusCode: 200 } : result;
    }, null, open)}><ListChecks className="ai-icon" aria-hidden />{t("open")}</Button>
  );
}
