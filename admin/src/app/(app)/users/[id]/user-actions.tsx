"use client";

import { useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { Alert, Button } from "@/components/ui";
import { api } from "@/lib/api";

// Account help: a new invitation link (before a password is chosen) and a 2FA reset for a lost phone.
export function UserActions({ id, invite, reset }: { id: string; invite: boolean; reset: boolean }) {
  const t = useTranslations("users");
  const common = useTranslations("common");
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<{ tone: "success" | "error"; text: string } | null>(null);

  async function run(path: string, done: string) {
    setBusy(true);
    setNote(null);
    const result = await api.post(`users/${id}/${path}`);
    setBusy(false);
    setNote(result.success ? { tone: "success", text: done } : { tone: "error", text: result.message ?? common("error") });
    if (result.success) router.refresh();
  }

  return (
    <div className="flex flex-col items-end gap-3">
      <div className="ai-row">
        {invite ? <Button variant="outline" disabled={busy} onClick={() => run("invitation", t("invited"))}>{t("invite")}</Button> : null}
        {reset ? <Button variant="danger" disabled={busy} onClick={() => run("2fa/reset", t("resetDone"))}>{t("reset2fa")}</Button> : null}
      </div>
      {note ? <Alert tone={note.tone}>{note.text}</Alert> : null}
    </div>
  );
}
