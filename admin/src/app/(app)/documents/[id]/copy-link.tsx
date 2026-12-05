"use client";

import { Check, Copy } from "lucide-react";
import { useTranslations } from "next-intl";
import { useState } from "react";

import { Button } from "@/components/ui";

// Copies the public verification link. If the browser refuses (no clipboard permission), the link stays visible to select.
export function CopyLink({ url }: { url: string }) {
  const t = useTranslations("document");
  const [state, setState] = useState<"idle" | "done" | "failed">("idle");
  async function copy() {
    try {
      await navigator.clipboard.writeText(url);
      setState("done");
    } catch {
      setState("failed");
    }
    setTimeout(() => setState("idle"), 2500);
  }
  return (
    <div className="flex items-center gap-2">
      <Button type="button" variant="outline" onClick={() => void copy()}>
        {state === "done" ? <Check size={16} aria-hidden /> : <Copy size={16} aria-hidden />}
        {state === "done" ? t("copied") : t("copyLink")}
      </Button>
      <span role="status" className="text-sm text-ink-muted">{state === "failed" ? t("copyFailed") : ""}</span>
    </div>
  );
}
