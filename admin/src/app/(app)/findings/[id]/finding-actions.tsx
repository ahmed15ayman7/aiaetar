"use client";

import { useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { FileInput } from "@/components/file-input";
import { FormFooter, useAction, useForm } from "@/components/form";
import { Alert, Button, Card, Field, FieldError, Textarea } from "@/components/ui";
import { api } from "@/lib/api";
import type { Finding } from "@/lib/quality";
import * as rules from "@/lib/rules";
import { FindingForm } from "../finding-form";

// The one thing a finding's state asks for next: evidence while it is open, then a check by someone else.
export function FindingActions({ finding }: { finding: Finding }) {
  const t = useTranslations("findings");
  const router = useRouter();
  const [editing, setEditing] = useState(false);

  if (finding.status === "Open") {
    return (
      <>
        <Card title={t("resolve")}><Resolve id={finding.id} /></Card>
        <Card title={t("edit")}>
          {editing
            ? <FindingForm finding={finding} onDone={() => { setEditing(false); router.refresh(); }} onCancel={() => setEditing(false)} />
            : <Button variant="outline" onClick={() => setEditing(true)}>{t("edit")}</Button>}
        </Card>
      </>
    );
  }
  return (
    <Card title={t(finding.status === "Closed" ? "reopen" : "verify")}>
      {finding.status === "AwaitingVerification" && finding.resolvedByCaller ? <Alert tone="info">{t("selfVerify")}</Alert> : <Verify finding={finding} />}
    </Card>
  );
}

function Resolve({ id }: { id: string }) {
  const t = useTranslations("findings");
  const router = useRouter();
  const form = useForm<unknown>({
    fields: ["resolution", "fileId"],
    toField: { fileId: "file" },
    check: (v) => ({ resolution: rules.first(rules.required(v.resolution), rules.maxLength(v.resolution, 2000)) }),
    success: t("resolved"),
  });
  return (
    <form className="flex flex-col gap-4" noValidate onSubmit={form.handle(async (v, data) => {
      const file = data.get("file");
      if (!(file instanceof File) || !file.size) return { success: false, statusCode: 422, errors: { fileId: [t("proofRequired")] } };
      const upload = new FormData();
      upload.append("file", file);
      const stored = await api.upload<{ id: string }>("assessments/files", upload);
      return stored.success ? api.post(`findings/${id}/resolve`, { resolution: v.resolution, fileId: stored.data!.id }) : stored;
    }, () => router.refresh())}>
      <Textarea label={t("resolution")} required rows={3} maxLength={2000} hint={t("resolutionHint")} {...form.field("resolution")} />
      <div className="ai-field">
        <label className="ai-field-label" htmlFor="f-file">{t("proof")}<span className="ai-req" aria-hidden>*</span></label>
        <FileInput id="f-file" name="file" accept="application/pdf,image/png,image/jpeg,image/webp" aria-describedby={form.errors.file ? "f-file-error" : undefined} />
        <FieldError name="file" error={form.errors.file} />
      </div>
      <FormFooter form={form} submit={t("resolve")} />
    </form>
  );
}

function Verify({ finding }: { finding: Finding }) {
  const t = useTranslations("findings");
  const router = useRouter();
  const accept = useAction();
  const closed = finding.status === "Closed";
  const form = useForm<unknown>({
    fields: ["note"],
    check: (v) => ({ note: rules.first(rules.required(v.note), rules.maxLength(v.note, 1000)) }),
    success: t("sentBack"),
  });
  return (
    <div className="flex flex-col gap-4">
      {closed ? null : (
        <div className="ai-row">
          <p className="muted small" style={{ margin: 0, flex: 1, minWidth: 220 }}>{t("verifyHint")}</p>
          <Button disabled={accept.busy} onClick={() => void accept.run(() => api.post(`findings/${finding.id}/verify`, { effective: true }), t("closed"), () => router.refresh())}>{t("accept")}</Button>
        </div>
      )}
      {accept.failure ? <Alert>{accept.failure}</Alert> : null}
      <form className="flex flex-col gap-4" noValidate onSubmit={form.handle((v) => api.post(`findings/${finding.id}/verify`, { effective: false, note: v.note }), () => router.refresh())}>
        <Field label={t("backNote")} required maxLength={1000} hint={t("backNoteHint")} {...form.field("note")} />
        <FormFooter form={form} submit={t(closed ? "reopen" : "sendBack")} variant="danger" />
      </form>
    </div>
  );
}
