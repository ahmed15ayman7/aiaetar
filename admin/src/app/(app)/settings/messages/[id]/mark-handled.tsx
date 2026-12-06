"use client";

import { useTranslations } from "next-intl";
import { useRouter } from "next/navigation";

import { useAction } from "@/components/form";
import { Button } from "@/components/ui";
import { api } from "@/lib/api";

// One message, answered: the row keeps the time and the person who dealt with it, and the waiting list stops counting
// it. Marking an already handled message handled again changes nothing, so a double click is harmless.
export function MarkHandled({ id }: { id: string }) {
  const t = useTranslations("contactMessages");
  const router = useRouter();
  const action = useAction();

  return (
    <span className="flex flex-col items-start gap-1">
      <Button
        type="button"
        variant="primary"
        disabled={action.busy}
        onClick={() => void action.run(() => api.post(`contact-messages/${id}/handled`, {}), t("handled"), () => router.refresh(), t("markFailed"))}
      >
        {t("markHandled")}
      </Button>
      {action.failure ? <span className="text-[13px] text-revoked">{action.failure}</span> : null}
    </span>
  );
}
