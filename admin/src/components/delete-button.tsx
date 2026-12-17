"use client";

import { Trash2 } from "lucide-react";
import { useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { Dialog } from "@/components/dialog";
import { useAction } from "@/components/form";
import { Alert, Button } from "@/components/ui";
import { api } from "@/lib/api";

// Deletes a record after one confirmation. The backend decides: a record that has gone out, or that others point
// at, is refused with its reason, which the dialog shows.
export function DeleteButton({ path, back, size = "md" }: { path: string; back?: string; size?: "sm" | "md" | "lg" }) {
  const t = useTranslations("common");
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const action = useAction();

  return (
    <>
      <Button variant="danger" size={size} onClick={() => { action.reset(); setOpen(true); }}>
        <Trash2 size={16} aria-hidden />
        {t("delete")}
      </Button>
      <Dialog
        open={open}
        onClose={() => setOpen(false)}
        title={t("deleteTitle")}
        body={t("deleteNotice")}
        foot={
          <>
            <Button variant="outline" onClick={() => setOpen(false)}>{t("cancel")}</Button>
            <Button
              variant="danger"
              disabled={action.busy}
              onClick={() => void action.run(() => api.del(path), t("deleted"), () => {
                setOpen(false);
                if (back) router.push(back);
                router.refresh();
              })}
            >
              {action.busy ? t("loading") : t("deleteConfirm")}
            </Button>
          </>
        }
      >
        {action.failure ? <Alert>{action.failure}</Alert> : null}
      </Dialog>
    </>
  );
}
