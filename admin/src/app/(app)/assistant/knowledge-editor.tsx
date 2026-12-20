"use client";

import { MessageSquarePlus, Pencil, Plus } from "lucide-react";
import { useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { useId, useState } from "react";

import { Dialog } from "@/components/dialog";
import { FormFooter, useForm, type Values } from "@/components/form";
import { Button, Field, Select, Textarea } from "@/components/ui";
import { api } from "@/lib/api";
import * as rules from "@/lib/rules";
import { AUDIENCES, SOURCES, TOOLS, type Entry } from "./knowledge";

// Adding or editing one question of the assistant's bank. Saving as published needs both languages, as
// SaveKnowledgeEntryDtoValidator does; a draft may be half written. From an unanswered question (`from`), the question
// is filled in and the question leaves the unanswered list once the entry is saved.
export function KnowledgeEditor({ entry, menu, from }: { entry?: Entry; menu?: boolean; from?: { id: string; question: string } }) {
  const t = useTranslations("assistant");
  const common = useTranslations("common");
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const idPrefix = useId();

  function check(v: Values): Record<string, rules.RuleError> {
    const publish = v.status === "Published";
    const needed = (x?: string) => (publish ? rules.required(x) : null);
    return {
      questionAr: rules.first(rules.required(v.questionAr), rules.maxLength(v.questionAr, 300)),
      questionEn: rules.first(needed(v.questionEn), rules.maxLength(v.questionEn, 300)),
      variants: rules.maxLength(v.variants, 2000),
      answerAr: rules.first(needed(v.answerAr), rules.maxLength(v.answerAr, 2000)),
      answerEn: rules.first(needed(v.answerEn), rules.maxLength(v.answerEn, 2000)),
      tool: v.source === "Live" ? rules.required(v.tool) : null,
    };
  }
  const fields = ["audience", "source", "tool", "questionAr", "questionEn", "variants", "answerAr", "answerEn", "permission", "status"];
  const form = useForm<unknown>({ idPrefix, fields, check, success: entry ? common("saved") : t("added") });

  return (
    <>
      {from ? (
        <button type="button" role="menuitem" className="ai-menu-i" onClick={() => setOpen(true)}><MessageSquarePlus size={14} aria-hidden />{t("answerIt")}</button>
      ) : entry ? (
        menu ? (
          <button type="button" role="menuitem" className="ai-menu-i" onClick={() => setOpen(true)}><Pencil size={14} aria-hidden />{common("edit")}</button>
        ) : (
          <Button variant="outline" size="sm" onClick={() => setOpen(true)}><Pencil size={14} aria-hidden />{common("edit")}</Button>
        )
      ) : (
        <Button onClick={() => setOpen(true)}><Plus size={16} aria-hidden />{t("add")}</Button>
      )}
      <Dialog open={open} onClose={() => setOpen(false)} tone="info" title={entry ? t("editTitle") : t("add")}>
        <form
          className="flex flex-col gap-4"
          noValidate
          onSubmit={form.handle(async (v) => {
            const body = Object.fromEntries(fields.map((k) => [k, v[k]?.trim() || null]));
            const result = entry ? await api.put(`assistant/knowledge/${entry.id}`, body) : await api.post("assistant/knowledge", body);
            if (result.success) {
              if (from) await api.del(`assistant/knowledge/unanswered/${from.id}`);
              setOpen(false);
              router.refresh();
            }
            return result;
          })}
        >
          <div className="grid gap-4 sm:grid-cols-2">
            <Select label={t("audience")} defaultValue={entry?.audience ?? "Visitor"} {...form.field("audience")}>
              {AUDIENCES.map((a) => <option key={a} value={a}>{t(`audiences.${a}`)}</option>)}
            </Select>
            <Select label={t("source")} defaultValue={entry?.source ?? "Static"} {...form.field("source")}>
              {SOURCES.map((s) => <option key={s} value={s}>{t(`sources.${s}`)}</option>)}
            </Select>
            <Select label={t("tool")} hint={t("toolHint")} defaultValue={entry?.tool ?? ""} {...form.field("tool")}>
              <option value="">—</option>
              {TOOLS.map((x) => <option key={x} value={x}>{t(`tools.${x}`)}</option>)}
            </Select>
            <Field label={t("permission")} hint={t("permissionHint")} dir="ltr" maxLength={64} defaultValue={entry?.permission ?? ""} {...form.field("permission")} />
          </div>
          <Field label={t("questionAr")} required dir="rtl" maxLength={300} defaultValue={entry?.questionAr ?? from?.question} {...form.field("questionAr")} />
          <Field label={t("questionEn")} dir="ltr" maxLength={300} defaultValue={entry?.questionEn ?? ""} {...form.field("questionEn")} />
          <Textarea label={t("variants")} hint={t("variantsHint")} maxLength={2000} defaultValue={entry?.variants ?? ""} {...form.field("variants")} />
          <Textarea label={t("answerAr")} dir="rtl" maxLength={2000} defaultValue={entry?.answerAr ?? ""} {...form.field("answerAr")} />
          <Textarea label={t("answerEn")} dir="ltr" maxLength={2000} defaultValue={entry?.answerEn ?? ""} {...form.field("answerEn")} />
          <Select label={t("statusLabel")} hint={t("statusHint")} defaultValue={entry?.status ?? "Draft"} {...form.field("status")}>
            <option value="Draft">{t("status.Draft")}</option>
            <option value="Published">{t("status.Published")}</option>
          </Select>
          <FormFooter form={form} submit={entry ? common("save") : t("add")} cancel={{ label: common("cancel"), onClick: () => setOpen(false) }} />
        </form>
      </Dialog>
    </>
  );
}
