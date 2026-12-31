"use client";

import { useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { FileInput } from "@/components/file-input";
import { useToast } from "@/components/ui/toast";
import { api } from "@/lib/api";
import type { SourceField } from "../document-kinds";
import { uploadSource } from "../upload-source";

// Puts a PDF on a draft, or a newer one in its place: a manual's PDF is finished only after its QR is printed in it.
// `path` is the draft it goes on and `store` the upload of its register.
export function SourceFile({ path, field, store }: { path: string; field: SourceField; store?: string }) {
  const t = useTranslations("document");
  const common = useTranslations("common");
  const router = useRouter();
  const toast = useToast();
  const [busy, setBusy] = useState(false);

  async function upload(file: File) {
    setBusy(true);
    const stored = await uploadSource(file, store);
    const failure = !("id" in stored)
      ? ("problem" in stored ? t(stored.problem) : stored.message ?? common("error"))
      : await api.put(path, { [field]: stored.id }).then((r) => (r.success ? null : r.message ?? common("error")));
    setBusy(false);
    toast(failure ?? t("fileUploaded", { name: file.name }), failure ? "error" : undefined);
    if (!failure) router.refresh();
  }

  return (
    <FileInput
      accept="application/pdf"
      aria-label={t(field)}
      disabled={busy}
      onChange={(e) => { const file = e.target.files?.[0]; e.target.value = ""; if (file) void upload(file); }}
      className="text-sm text-ink"
    />
  );
}
