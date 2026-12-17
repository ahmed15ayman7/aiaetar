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
// `item` draws it as an entry of a table row's actions menu instead of a button.
export function DeleteButton({ path, back, size = "md", item = false }: { path: string; back?: string; size?: "sm" | "md" | "lg"; item?: boolean }) {
  const t = useTranslations("common");
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const action = useAction();

  return (
    <>
      {item ? (
        <button type="button" role="menuitem" className="ai-menu-i danger" onClick={() => { action.reset(); setOpen(true); }}>
          <Trash2 className="ai-icon" aria-hidden />
          {t("delete")}
        </button>
      ) : (
        <Button variant="danger" size={size} onClick={() => { action.reset(); setOpen(true); }}>
          <Trash2 size={16} aria-hidden />
          {t("delete")}
        </Button>
      )}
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
