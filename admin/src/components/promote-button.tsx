"use client";

import { CloudUpload } from "lucide-react";
import { useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { Dialog } from "@/components/dialog";
import { useAction } from "@/components/form";
import { Alert, Button } from "@/components/ui";
import { api } from "@/lib/api";

type Kind = "programs" | "cohorts" | "people" | "facilities" | "issues" | "articles" | "certificates" | "documents";

// In the test environment only: copies this record into live data (with its programme and trainers for a cohort,
// when live data doesn't have them yet). Activating again later overwrites the live copy.
export function PromoteButton({ kind, id, size = "md" }: { kind: Kind; id: string; size?: "sm" | "md" | "lg" }) {
  const t = useTranslations("environment");
  const common = useTranslations("common");
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const action = useAction();

  return (
    <>
      <Button variant="outline" size={size} onClick={() => { action.reset(); setOpen(true); }}>
        <CloudUpload size={16} aria-hidden />
        {t("promote")}
      </Button>
      <Dialog
        open={open}
        onClose={() => setOpen(false)}
        title={t("promoteTitle")}
        body={t(`promoteNotice.${kind}`)}
        foot={
          <>
            <Button variant="outline" onClick={() => setOpen(false)}>{common("cancel")}</Button>
            <Button
              variant="navy"
              disabled={action.busy}
              onClick={() => void action.run(() => api.post(`promotions/${kind}/${id}`), t("promoted"), () => { setOpen(false); router.refresh(); })}
            >
              {action.busy ? common("loading") : t("promoteConfirm")}
            </Button>
          </>
        }
      >
        {action.failure ? <Alert>{action.failure}</Alert> : null}
      </Dialog>
    </>
  );
}
