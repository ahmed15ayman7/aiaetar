"use client";

import { useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { Dialog } from "@/components/dialog";
import { FormFooter, useForm } from "@/components/form";
import { Button, Select, Textarea } from "@/components/ui";
import { api } from "@/lib/api";
import { requestStatuses, type FacilityRequest } from "@/lib/portal";
import * as rules from "@/lib/rules";

export function AnswerRequest({ request, canManage }: { request: FacilityRequest; canManage: boolean }) {
  const t = useTranslations("facilityRequests");
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button size="sm" variant="outline" aria-label={t("openOf", { number: request.number })} onClick={() => setOpen(true)}>{t(canManage ? "answer" : "open")}</Button>
      <Dialog open={open} onClose={() => setOpen(false)} tone="info" title={request.title} body={`${request.number} · ${request.facilityName}`}>
        {open ? (
          <div className="flex flex-col gap-4">
            {request.details ? <p className="whitespace-pre-line">{request.details}</p> : null}
            {canManage ? <Answer request={request} close={() => setOpen(false)} /> : request.reply ? <p className="notice whitespace-pre-line">{request.reply}</p> : null}
          </div>
        ) : null}
      </Dialog>
    </>
  );
}

function Answer({ request, close }: { request: FacilityRequest; close: () => void }) {
  const t = useTranslations("facilityRequests");
  const names = useTranslations("portal.requests.status");
  const common = useTranslations("common");
  const router = useRouter();
  const form = useForm<FacilityRequest>({
    fields: ["status", "reply"], idPrefix: "answer", success: t("saved"),
    // A finished request always carries an answer the facility can read.
    check: (v) => ({ reply: rules.first(v.status === "Done" ? rules.required(v.reply) : null, rules.maxLength(v.reply, 2000)) }),
  });
  return (
    <form noValidate className="flex flex-col gap-4" onSubmit={form.handle((v) => api.put<FacilityRequest>(`facility-requests/${request.id}`, { status: v.status, reply: v.reply.trim() || null }), () => { close(); router.refresh(); })}>
      <Select label={t("state")} defaultValue={request.status} {...form.field("status")}>{requestStatuses.map((s) => <option key={s} value={s}>{names(s)}</option>)}</Select>
      <Textarea label={t("reply")} rows={4} maxLength={2000} hint={t("replyHint")} defaultValue={request.reply ?? ""} {...form.field("reply")} />
      <FormFooter form={form} submit={common("save")} cancel={{ label: common("cancel"), onClick: close }} />
    </form>
  );
}
