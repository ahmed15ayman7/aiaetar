"use client";

import { useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { Alert, Button } from "@/components/ui";
import { api } from "@/lib/api";

// Publishing an article makes it public and links it from its issue. The backend refuses it on an unpublished issue.
export function ArticlePublish({ id, status }: { id: string; status: string }) {
  const t = useTranslations("journal.articleAction");
  const common = useTranslations("common");
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  if (status === "Published") return null;

  async function publish() {
    setBusy(true);
    setError(null);
    const result = await api.post(`magazine/articles/${id}/publish`);
    setBusy(false);
    if (!result.success) return setError(Object.values(result.errors ?? {}).flat()[0] ?? result.message ?? common("error"));
    router.refresh();
  }

  return (
    <div className="flex flex-col items-end gap-2">
      <Button disabled={busy} onClick={publish}>{busy ? common("loading") : t("publish")}</Button>
      {error ? <Alert>{error}</Alert> : null}
    </div>
  );
}
