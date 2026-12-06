"use client";

import { useTranslations } from "next-intl";
import { useRouter } from "next/navigation";

import { useAction } from "@/components/form";
import { Alert, Button } from "@/components/ui";
import { api } from "@/lib/api";

// Publishing an article makes it public and links it from its issue. The backend refuses it on an unpublished issue.
export function ArticlePublish({ id, status }: { id: string; status: string }) {
  const t = useTranslations("journal.articleAction");
  const common = useTranslations("common");
  const router = useRouter();
  const action = useAction();
  if (status === "Published") return null;

  return (
    <div className="flex flex-col items-end gap-2">
      <Button
        disabled={action.busy}
        onClick={() => void action.run(() => api.post(`magazine/articles/${id}/publish`), t("published"), () => router.refresh())}
      >
        {action.busy ? common("loading") : t("publish")}
      </Button>
      {action.failure ? <Alert>{action.failure}</Alert> : null}
    </div>
  );
}
