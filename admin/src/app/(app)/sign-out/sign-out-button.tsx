"use client";

import { useTranslations } from "next-intl";
import { useRouter } from "next/navigation";

import { useAction } from "@/components/form";
import { Alert, Button } from "@/components/ui";
import { api } from "@/lib/api";

export function SignOutButton() {
  const t = useTranslations("auth");
  const common = useTranslations("common");
  const router = useRouter();
  // Signing out is not a save: the page becomes the sign-in form, and that is the confirmation.
  const action = useAction();

  return (
    <div className="flex flex-col items-end gap-2">
      <div className="flex gap-2">
        <Button
          variant="navy"
          disabled={action.busy}
          onClick={() => void action.run(() => api.session("logout"), null, () => { router.replace("/login"); router.refresh(); })}
        >
          {action.busy ? common("loading") : t("signOut")}
        </Button>
        <Button variant="outline" onClick={() => router.back()}>{common("cancel")}</Button>
      </div>
      {action.failure ? <Alert>{action.failure}</Alert> : null}
    </div>
  );
}
