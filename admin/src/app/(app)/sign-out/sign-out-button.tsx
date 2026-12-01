"use client";

import { useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { Button } from "@/components/ui";
import { api } from "@/lib/api";

export function SignOutButton() {
  const t = useTranslations("auth");
  const common = useTranslations("common");
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  return (
    <div className="flex gap-2">
      <Button variant="navy" disabled={busy} onClick={async () => { setBusy(true); await api.session("logout"); router.replace("/login"); router.refresh(); }}>
        {t("signOut")}
      </Button>
      <Button variant="outline" onClick={() => router.back()}>{common("cancel")}</Button>
    </div>
  );
}
