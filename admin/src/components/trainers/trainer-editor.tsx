"use client";

import { Pencil, Plus } from "lucide-react";
import { useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { useId, useState } from "react";

import { Dialog } from "@/components/dialog";
import { FormFooter, useForm, type Values } from "@/components/form";
import { Button, Field, Select, Textarea } from "@/components/ui";
import { api } from "@/lib/api";
import * as rules from "@/lib/rules";

export type Trainer = {
  id: string;
  fullName: string;
  fullNameAr?: string | null;
  title?: string | null;
  titleAr?: string | null;
  bio?: string | null;
  bioAr?: string | null;
  photoFileId?: string | null;
  photoUrl?: string | null;
  displayOrder: number;
  isPublished: boolean;
};

// A trainer's profile: the copy the public page shows, in both languages, plus the photo and whether it is published.
// Publishing is a field here and a separate action in the list, because an edit must not publish by accident.
export function TrainerEditor({ trainer }: { trainer?: Trainer }) {
  const t = useTranslations("trainers");
  const common = useTranslations("common");
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const idPrefix = useId();

  function check(values: Values): Record<string, rules.RuleError> {
    return {
      fullName: rules.first(rules.required(values.fullName), rules.maxLength(values.fullName, 200)),
      fullNameAr: rules.maxLength(values.fullNameAr, 200),
      title: rules.maxLength(values.title, 200),
      titleAr: rules.maxLength(values.titleAr, 200),
      bio: rules.maxLength(values.bio, 4000),
      bioAr: rules.maxLength(values.bioAr, 4000),
    };
  }
  const form = useForm<unknown>({
    idPrefix,
    fields: ["fullName", "fullNameAr", "title", "titleAr", "bio", "bioAr", "displayOrder", "published"],
    check,
    success: trainer ? common("saved") : t("added"),
  });

  return (
    <>
      {trainer ? (
        <Button variant="outline" size="sm" onClick={() => setOpen(true)}><Pencil size={14} aria-hidden />{common("edit")}</Button>
      ) : (
        <Button onClick={() => setOpen(true)}><Plus size={16} aria-hidden />{t("add")}</Button>
      )}
      <Dialog open={open} onClose={() => setOpen(false)} tone="info" title={trainer ? t("editTitle") : t("add")}>
        <form
          className="flex flex-col gap-4"
          noValidate
          onSubmit={form.handle(async (values) => {
            const body = {
              fullName: values.fullName?.trim(),
              fullNameAr: values.fullNameAr?.trim() || null,
              title: values.title?.trim() || null,
              titleAr: values.titleAr?.trim() || null,
              bio: values.bio?.trim() || null,
              bioAr: values.bioAr?.trim() || null,
              displayOrder: values.displayOrder ? Number(values.displayOrder) : 0,
              isPublished: values.published === "true",
            };
            const result = trainer ? await api.put(`trainers/${trainer.id}`, body) : await api.post("trainers", body);
            if (result.success) { setOpen(false); router.refresh(); }
            return result;
          })}
        >
          <Field label={t("name")} required maxLength={200} defaultValue={trainer?.fullName ?? ""} {...form.field("fullName")} />
          <Field label={t("nameAr")} dir="rtl" maxLength={200} defaultValue={trainer?.fullNameAr ?? ""} {...form.field("fullNameAr")} />
          <Field label={t("role")} maxLength={200} defaultValue={trainer?.title ?? ""} {...form.field("title")} />
          <Field label={t("roleAr")} dir="rtl" maxLength={200} defaultValue={trainer?.titleAr ?? ""} {...form.field("titleAr")} />
          <Textarea label={t("bio")} rows={4} maxLength={4000} defaultValue={trainer?.bio ?? ""} {...form.field("bio")} />
          <Textarea label={t("bioAr")} dir="rtl" rows={4} maxLength={4000} defaultValue={trainer?.bioAr ?? ""} {...form.field("bioAr")} />
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label={t("order")} type="number" min={0} dir="ltr" defaultValue={trainer?.displayOrder ?? 0} {...form.field("displayOrder")} />
            <Select label={t("published")} defaultValue={trainer?.isPublished ? "true" : "false"} {...form.field("published")}>
              <option value="true">{t("published")}</option>
              <option value="false">{t("draft")}</option>
            </Select>
          </div>
          <FormFooter form={form} submit={trainer ? common("save") : t("add")} cancel={{ label: common("cancel"), onClick: () => setOpen(false) }} />
        </form>
      </Dialog>
    </>
  );
}

// The photo: its own upload, so replacing a picture never means resubmitting the text.
export function TrainerPhoto({ trainer }: { trainer: Trainer }) {
  const t = useTranslations("trainers");
  const common = useTranslations("common");
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function send(file: File | undefined) {
    if (!file || busy) return;
    setBusy(true);
    setError(null);
    const form = new FormData();
    form.append("file", file);
    const result = await api.upload(`trainers/${trainer.id}/photo`, form);
    setBusy(false);
    if (result.success) router.refresh();
    else setError(result.message ?? t("loadFailed"));
  }

  async function remove() {
    if (busy) return;
    setBusy(true);
    setError(null);
    const result = await api.del(`trainers/${trainer.id}/photo`);
    setBusy(false);
    if (result.success) router.refresh();
    else setError(result.message ?? t("loadFailed"));
  }

  return (
    <div className="flex items-center gap-4">
      {trainer.photoFileId ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={`/api/backend/trainers/${trainer.id}/photo`}
          alt=""
          className="size-16 rounded-full border border-line object-cover"
        />
      ) : (
        <span className="grid size-16 place-items-center rounded-full border border-dashed border-line text-xs text-ink-muted">{t("photo")}</span>
      )}
      <div className="flex flex-col gap-1">
        <label className="cursor-pointer text-sm font-semibold text-accent-ink">
          {busy ? common("loading") : t("photo")}
          <input
            type="file"
            accept="image/png,image/jpeg"
            className="sr-only"
            onChange={(e) => void send(e.target.files?.[0])}
          />
        </label>
        <span className="text-xs text-ink-muted">{t("photoHint")}</span>
        {trainer.photoFileId ? (
          <button type="button" onClick={() => void remove()} className="self-start text-xs text-revoked underline">{t("removePhoto")}</button>
        ) : null}
        {error ? <span role="alert" className="text-xs text-revoked">{error}</span> : null}
      </div>
    </div>
  );
}

// Publishing is one click and one state: the list says which, and the public page follows it.
export function PublishToggle({ trainer }: { trainer: Trainer }) {
  const t = useTranslations("trainers");
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  async function toggle() {
    if (busy) return;
    setBusy(true);
    const result = await api.put(`trainers/${trainer.id}/published`, { isPublished: !trainer.isPublished });
    setBusy(false);
    if (result.success) router.refresh();
  }

  return (
    <Button variant="outline" size="sm" onClick={() => void toggle()} disabled={busy}>
      {trainer.isPublished ? t("unpublish") : t("publish")}
    </Button>
  );
}
