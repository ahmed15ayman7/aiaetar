"use client";

import { ArrowUp, Plus, Trash2 } from "lucide-react";
import { useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { FormFooter, useForm } from "@/components/form";
import { Button, Field, Select, Textarea } from "@/components/ui";
import { api } from "@/lib/api";
import * as rules from "@/lib/rules";

import { RegistrationLink } from "../../registration-link";
import { QUESTION_TYPES, type PageDetails, type Question } from "../../types";

// The options are edited as the text that was typed, and split on save. `key` only keeps React's inputs apart.
type Draft = Question & { key: number; optionsText: string };
const drafts = (questions: Question[]): Draft[] => questions.map((q, i) => ({ ...q, key: i, optionsText: q.options.join("\n") }));

// The page's address and texts, and the questions asked after name, email and phone.
export function SetupForm({ page }: { page: PageDetails }) {
  const t = useTranslations("registrations");
  const router = useRouter();
  const [questions, setQuestions] = useState<Draft[]>(() => drafts(page.questions));
  const [nextKey, setNextKey] = useState(page.questions.length);

  const form = useForm<PageDetails>({
    fields: ["slug", "feeTextAr", "feeText", "receivesAr", "receives"],
    check: (v) => ({
      slug: rules.first(rules.required(v.slug), /^[a-z0-9]+(-[a-z0-9]+)*$/i.test((v.slug ?? "").trim()) ? null : { key: "slug" }),
    }),
    success: t("saved"),
  });

  const edit = (i: number, change: Partial<Draft>) => setQuestions(questions.map((q, j) => (j === i ? { ...q, ...change } : q)));
  const raise = (i: number) => setQuestions([...questions.slice(0, i - 1), questions[i], questions[i - 1], ...questions.slice(i + 1)]);
  function add() {
    setQuestions([...questions, { key: nextKey, labelAr: "", type: "Text", required: false, options: [], optionsText: "" }]);
    setNextKey(nextKey + 1);
  }

  return (
    <form
      className="flex flex-col gap-5"
      onSubmit={form.handle(
        (v, data) =>
          api.put<PageDetails>(`registration-pages/${page.programId}`, {
            slug: v.slug,
            isOpen: data.has("isOpen"),
            feeTextAr: v.feeTextAr,
            feeText: v.feeText,
            receivesAr: v.receivesAr,
            receives: v.receives,
            questions: questions.map(({ id, labelAr, label, type, required, optionsText }) => ({
              id, labelAr, label, type, required, options: type === "Choice" ? optionsText.split("\n").filter((o) => o.trim()) : [],
            })),
          }),
        (saved) => {
          // The new questions now have their own ids: without them, saving again would replace them.
          if (saved) setQuestions(saved.questions.map((q, i) => ({ ...questions[i], ...q, optionsText: q.options.join("\n") })));
          router.refresh();
        },
      )}
    >
      <section className="ai-card form-sec">
        <div className="form-sec-h"><span className="step-n ai-mono">1</span><h2>{t("linkSection")}</h2></div>
        <label className="reg-check"><input type="checkbox" name="isOpen" defaultChecked={page.isOpen} />{t("isOpen")}</label>
        <div className="grid items-start gap-5 sm:grid-cols-2">
          <Field label={t("slug")} hint={t("slugHint", { url: page.url.replace(/^https?:\/\//, "") })} required dir="ltr" maxLength={60} defaultValue={page.slug} {...form.field("slug")} />
          {page.exists ? (
            <RegistrationLink url={page.url + page.slug} slug={page.slug} />
          ) : (
            <p className="text-[13px] text-ink-muted">{t("linkAfterSave")}</p>
          )}
        </div>
      </section>

      <section className="ai-card form-sec">
        <div className="form-sec-h"><span className="step-n ai-mono">2</span><h2>{t("textSection")}</h2></div>
        <p className="text-[13px] text-ink-muted">{t("fromProgram")}</p>
        <div className="grid gap-5 sm:grid-cols-2">
          <Textarea label={t("receivesAr")} hint={t("linesHint")} dir="rtl" rows={4} maxLength={2000} defaultValue={page.receivesAr ?? ""} {...form.field("receivesAr")} />
          <Textarea label={t("receives")} hint={t("optionalEnglish")} dir="ltr" rows={4} maxLength={2000} defaultValue={page.receives ?? ""} {...form.field("receives")} />
          <Field label={t("feeTextAr")} hint={t("feeTextHint")} dir="rtl" maxLength={80} defaultValue={page.feeTextAr ?? ""} {...form.field("feeTextAr")} />
          <Field label={t("feeText")} hint={t("optionalEnglish")} dir="ltr" maxLength={80} defaultValue={page.feeText ?? ""} {...form.field("feeText")} />
        </div>
      </section>

      <section className="ai-card form-sec">
        <div className="form-sec-h"><span className="step-n ai-mono">3</span><h2>{t("questionsSection")}</h2></div>
        <p className="text-[13px] text-ink-muted">{t("fixedFields")}</p>
        {questions.map((q, i) => (
          <fieldset key={q.key} className="reg-q">
            <legend className="sr-only">{t("question", { n: i + 1 })}</legend>
            <Field label={t("labelAr")} hint={t("labelHint")} dir="rtl" required maxLength={200} value={q.labelAr} onChange={(e) => edit(i, { labelAr: e.target.value })} />
            <Field label={t("labelEn")} dir="ltr" maxLength={200} value={q.label ?? ""} onChange={(e) => edit(i, { label: e.target.value })} />
            <Select label={t("type")} value={q.type} onChange={(e) => edit(i, { type: e.target.value })}>
              {QUESTION_TYPES.map((type) => <option key={type} value={type}>{t(`types.${type}`)}</option>)}
            </Select>
            <label className="reg-check"><input type="checkbox" checked={q.required} onChange={(e) => edit(i, { required: e.target.checked })} />{t("required")}</label>
            <span className="ai-row">
              <button type="button" className="ai-tbtn" disabled={i === 0} aria-label={t("raise", { n: i + 1 })} title={t("raise", { n: i + 1 })} onClick={() => raise(i)}><ArrowUp className="ai-icon" aria-hidden /></button>
              <button type="button" className="ai-tbtn" aria-label={t("remove", { n: i + 1 })} title={t("remove", { n: i + 1 })} onClick={() => setQuestions(questions.filter((_, j) => j !== i))}><Trash2 className="ai-icon" aria-hidden /></button>
            </span>
            {q.type === "Choice" ? (
              <div className="reg-options"><Textarea label={t("options")} hint={t("optionsHint")} required rows={3} dir="auto" value={q.optionsText} onChange={(e) => edit(i, { optionsText: e.target.value })} /></div>
            ) : null}
          </fieldset>
        ))}
        {questions.length < 20 ? <div><Button type="button" variant="outline" size="sm" onClick={add}><Plus size={16} aria-hidden />{t("addQuestion")}</Button></div> : null}

        {/* What the visitor will read, as it is typed: an answer written in place of a question shows itself here. */}
        <div className="reg-preview" role="group" aria-labelledby="reg-preview-title">
          <h3 id="reg-preview-title">{t("preview")}</h3>
          <p className="text-[13px] text-ink-muted">{t("previewHint")}</p>
          <div className="grid gap-4 sm:grid-cols-2">
            {[t("fixedName"), t("email"), t("phone")].map((label) => <Field key={label} label={label} disabled />)}
            {questions.map((q) => {
              const label = `${q.labelAr.trim() || t("previewEmpty")}${q.required ? "" : ` ${t("previewOptional")}`}`;
              if (q.type === "LongText") return <Textarea key={q.key} label={label} rows={2} disabled />;
              if (q.type === "Choice")
                return (
                  <Select key={q.key} label={label}>
                    {q.optionsText.split("\n").filter((o) => o.trim()).map((o, i) => <option key={i}>{o}</option>)}
                  </Select>
                );
              return <Field key={q.key} label={label} disabled />;
            })}
          </div>
        </div>
      </section>
      <FormFooter form={form} submit={t("save")} className="flex flex-wrap justify-end gap-3" />
    </form>
  );
}
