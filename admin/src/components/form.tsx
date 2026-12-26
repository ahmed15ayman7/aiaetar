"use client";

import { usePathname } from "next/navigation";
import { useTranslations } from "next-intl";
import { useEffect, useRef, useState, useSyncExternalStore, type FocusEvent, type FormEvent, type FormEvent as InputEvent, type ReactNode } from "react";

import { useToast } from "@/components/ui/toast";
import { Alert, Button } from "@/components/ui";
import type { ApiResult } from "@/lib/api";
import { errorsFor, firstError, focusFirst } from "@/lib/form-errors";
import type { RuleError } from "@/lib/rules";

// One foundation for every form in the admin. Before this, 29 forms each carried their own copy of the same submit
// logic: its own busy flag, its own first-error expression, its own alert at the bottom. Here that logic exists once,
// so a form is only its fields, its rules and its wording.

export type Values = Record<string, string>;

// The client mirrors of the API's rules, per field. Returning null means the API would accept the value.
export type Checks = (values: Values) => Record<string, RuleError>;

export type FormOptions<T> = {
  // The API's field names this form can place. An error for one of them lands under the field; anything else is
  // reported in the toast and the footer, so a refusal is never swallowed.
  fields: string[];
  // Where the API's name differs from the input's name attribute, e.g. twoFactorCode -> code.
  toField?: Record<string, string>;
  // The API's rules, mirrored. Run on blur (one field) and again before the request (all of them).
  check?: Checks;
  // What a successful save says: one wording per action, in the form's own words. Null for the form whose success
  // is not a save the person needs telling about: signing in, which leaves the page.
  success: string | ((data: T | null | undefined) => string) | null;
  // For a form drawn more than once on a page (one editor per row): its inputs get ids of their own, so each label
  // points at its own input. Without it, inputs are f-<name>.
  idPrefix?: string;
  // What is typed is kept in this browser (localStorage) until the save goes through, and put back after a reload
  // or a crash. False for forms whose values must not linger (signing in). Off for a form drawn more than once
  // (idPrefix), whose copies can't tell their drafts apart.
  draft?: boolean;
  // Editing an existing record: the form also saves itself 2 s after the person stops typing, without leaving the
  // page. Only for a submit that just sends the request; where it goes afterwards belongs in handle's onSuccess.
  autosave?: boolean;
};

// Passwords, one-time codes and a person's ID number and phone never go into a draft: it sits in this browser's
// storage, readable by whoever uses the machine next.
const SECRET_FIELD = /password|token|secret|^confirm|^(code|twoFactorCode|recoveryCode|idNumber|phone)$/i;
const DRAFT_EVENT = "aiaetar-draft";

function readDraft(key: string): Values | null {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as Values) : null;
  } catch {
    return null;
  }
}

function writeDraft(key: string, values: Values | null) {
  try {
    if (values && Object.keys(values).length) localStorage.setItem(key, JSON.stringify(values));
    else localStorage.removeItem(key);
  } catch {
    // Storage blocked or full: the form still works, it only forgets on reload.
  }
  window.dispatchEvent(new Event(DRAFT_EVENT));
}

const subscribeDrafts = (onChange: () => void) => {
  window.addEventListener(DRAFT_EVENT, onChange);
  return () => window.removeEventListener(DRAFT_EVENT, onChange);
};

export type Form<T> = ReturnType<typeof useForm<T>>;

export function useForm<T>({ fields, toField = {}, check, success, idPrefix, draft = true, autosave = false }: FormOptions<T>) {
  const v = useTranslations("validation");
  const toast = useToast();
  const pathname = usePathname();
  const draftKey = draft && !idPrefix ? `aiaetar:draft:${pathname}:${fields.join(",")}` : null;
  // Whether a draft from an earlier visit is on screen (the footer offers to throw it away).
  const hasDraft = useSyncExternalStore(subscribeDrafts, () => draftKey !== null && readDraft(draftKey) !== null, () => false);
  const [autoSavedAt, setAutoSavedAt] = useState<Date | null>(null);
  const submitRef = useRef<((values: Values, data: FormData) => Promise<ApiResult<T> | null>) | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const [busy, setBusy] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  // A refusal the form cannot place under a field: shown in the footer and in the toast, never dropped.
  const [failure, setFailure] = useState<string | null>(null);

  function messages(found: Record<string, RuleError>): Record<string, string> {
    const placed: Record<string, string> = {};
    for (const [field, error] of Object.entries(found)) {
      if (error) placed[field] = v(error.key, error.values);
    }
    return placed;
  }

  function values(data: FormData): Values {
    const out: Values = {};
    for (const [key, value] of data.entries()) out[key] = typeof value === "string" ? value : "";
    return out;
  }

  // On blur, one field at a time: a person hears about a value they have finished typing, not one they are still in
  // the middle of. Errors from the server clear as soon as the field changes, so a fixed field stops looking wrong.
  function onBlur(event: FocusEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) {
    if (!check) return;
    const { name, value } = event.target;
    // The whole form, so a rule that compares fields (confirm vs password) sees both; only this field's error is kept.
    const form = event.target.form;
    const found = check(form ? values(new FormData(form)) : { [name]: value });
    setErrors((current) => {
      const next = { ...current };
      if (found[name]) next[name] = v(found[name]!.key, found[name]!.values);
      else delete next[name];
      return next;
    });
  }

  // A draft from an earlier visit goes back into its input once that input is in the browser (the server can't see
  // this browser's storage), once per element, so a form inside a dialog gets it when the dialog opens.
  const restored = useRef(new WeakSet<Element>());
  function restore(input: HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement | null) {
    if (!input || !draftKey || restored.current.has(input)) return;
    restored.current.add(input);
    const value = readDraft(draftKey)?.[input.name];
    if (value !== undefined) input.value = value;
  }
  useEffect(() => () => clearTimeout(timer.current), []);

  function onInput(event: InputEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) {
    const target = event.currentTarget;
    const form = target.form;
    if (draftKey && target.name && !SECRET_FIELD.test(target.name) && !["password", "file", "checkbox", "radio"].includes(target.type)) {
      writeDraft(draftKey, { ...readDraft(draftKey), [target.name]: target.value });
    }
    if (!autosave || !form) return;
    clearTimeout(timer.current);
    timer.current = setTimeout(async () => {
      const data = new FormData(form);
      const entered = values(data);
      // A value the API would refuse is not sent; the field says why, so the save doesn't just silently wait.
      const found = check ? messages(check(entered)) : {};
      if (Object.keys(found).length) return setErrors(found);
      const result = await submitRef.current?.(entered, data);
      if (!result) return;
      if (!result.success) return refused(result, false);
      setErrors({});
      setFailure(null);
      if (draftKey) writeDraft(draftKey, null);
      setAutoSavedAt(new Date());
    }, 2000);
  }

  function discardDraft() {
    if (!draftKey) return;
    for (const name of Object.keys(readDraft(draftKey) ?? {})) {
      const input = document.querySelector(`[name="${CSS.escape(name)}"]`);
      if (input instanceof HTMLInputElement || input instanceof HTMLTextAreaElement) input.value = input.defaultValue;
      if (input instanceof HTMLSelectElement) input.value = [...input.options].find((o) => o.defaultSelected)?.value ?? input.options[0]?.value ?? "";
      // A field that draws its value elsewhere (the article editor) hears that its value went back.
      input?.dispatchEvent(new Event("draftdiscarded"));
    }
    writeDraft(draftKey, null);
  }

  // The field's wiring for an input: its error, the blur that produces one, and the draft it feeds.
  const field = (name: string) => ({ name, error: errors[name], onBlur, onInput, ref: restore, ...(idPrefix ? { id: `${idPrefix}-${name}` } : {}) });

  // The API refused: its reasons go under the fields they name, anything else to the footer, and the toast says so.
  // An auto save doesn't move the focus out of the field being typed in.
  function refused(result: ApiResult<T>, focus: boolean) {
    const placed: Record<string, string> = {};
    for (const [apiField, message] of Object.entries(errorsFor(result, fields))) placed[toField[apiField] ?? apiField] = message;
    if (Object.keys(placed).length) {
      setErrors(placed);
      if (focus) focusFirst(placed, idPrefix);
      toast(v("checkFields"), "error");
    } else {
      const message = firstError(result, v("failed"));
      setFailure(message);
      toast(message, "error");
    }
  }

  // Wraps a submit: mirror the rules, refuse before the request, then place the API's own refusals under the same
  // fields, and confirm the save in the toast. Everything a form used to do by hand, done the same way every time.
  // A submit that returns null took the values and sent nothing (a form that asks once more before it acts), so
  // there is nothing to confirm and nothing to report.
  function handle(submit: (values: Values, data: FormData) => Promise<ApiResult<T> | null>, onSuccess?: (data: T | null | undefined) => void) {
    submitRef.current = submit;
    return async (event: FormEvent<HTMLFormElement>) => {
      event.preventDefault();
      clearTimeout(timer.current);
      const data = new FormData(event.currentTarget);
      const entered = values(data);
      if (check) {
        const found = messages(check(entered));
        if (Object.keys(found).length) {
          setErrors(found);
          setFailure(null);
          focusFirst(found, idPrefix);
          toast(v("checkFields"), "error");
          return;
        }
      }
      setErrors({});
      setFailure(null);
      setBusy(true);
      const result = await submit(entered, data);
      setBusy(false);
      if (result === null) return;
      if (!result.success) return refused(result, true);
      setErrors({});
      setFailure(null);
      if (draftKey) writeDraft(draftKey, null);
      if (success !== null) toast(typeof success === "function" ? success(result.data) : success);
      onSuccess?.(result.data);
    };
  }

  const reset = () => {
    setErrors({});
    setFailure(null);
  };

  return { busy, errors, failure, field, handle, reset, setErrors, setFailure, hasDraft, discardDraft, autoSavedAt };
}

// The end of every form: the form-level refusal, the "check the highlighted fields" line when a field carries the
// message, and the two buttons. Rendered once so no form forgets the message or the disabled state.
export function FormFooter({
  form,
  submit,
  cancel,
  variant = "primary",
  className = "flex justify-end gap-3",
  children,
}: {
  form: Pick<Form<unknown>, "busy" | "failure" | "errors"> & Partial<Pick<Form<unknown>, "hasDraft" | "discardDraft" | "autoSavedAt">>;
  submit: ReactNode;
  cancel?: { label: string; onClick: () => void };
  variant?: "primary" | "navy" | "danger";
  className?: string;
  children?: ReactNode;
}) {
  const common = useTranslations("common");
  const v = useTranslations("validation");
  const hasFieldErrors = Object.keys(form.errors).length > 0;
  return (
    <>
      <DraftStatus form={form} />
      {form.failure ? <Alert>{form.failure}</Alert> : null}
      {hasFieldErrors ? (
        <p role="status" className="text-[13px] font-semibold text-revoked">
          {v("checkFields")}
        </p>
      ) : null}
      {/* Pressing a button here must not blur the field first: its error would appear, push the buttons down between
          press and release, and the click would land on nothing. */}
      <div className={className} onMouseDown={(e) => e.preventDefault()}>
        {children}
        {cancel ? (
          <Button type="button" variant="outline" onClick={cancel.onClick}>
            {cancel.label ?? common("cancel")}
          </Button>
        ) : null}
        <Button type="submit" variant={variant} disabled={form.busy}>
          {form.busy ? common("loading") : submit}
        </Button>
      </div>
    </>
  );
}

// The auto-save line: when the form last saved itself, or that an earlier draft is back with a way to throw it away.
// Part of FormFooter; a form that draws its own footer renders it directly.
export function DraftStatus({ form }: { form: Partial<Pick<Form<unknown>, "hasDraft" | "discardDraft" | "autoSavedAt">> }) {
  const common = useTranslations("common");
  return form.autoSavedAt ? (
    <p role="status" className="text-[13px] text-ink-muted">
      {common("autoSaved", { time: form.autoSavedAt.toLocaleTimeString(undefined, { hour: "2-digit", minute: "2-digit" }) })}
    </p>
  ) : form.hasDraft ? (
    <p role="status" className="text-[13px] text-ink-muted">
      {common("draftRestored")}{" "}
      <button type="button" className="font-semibold text-accent-ink underline" onClick={form.discardDraft}>{common("discardDraft")}</button>
    </p>
  ) : null;
}

// A button that acts without a form: sending a draft on, retrying a PDF, publishing an issue, signing out. It has
// no field to place a refusal under, so the reason goes to the toast and to the alert beside the button, and the
// button owns its own busy state instead of every one of them keeping a flag and a copy of the same three lines.
export function useAction() {
  const v = useTranslations("validation");
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState<string | null>(null);

  // Success is null for a call that only reads: it fills the page rather than saving anything, so there is nothing
  // to confirm.
  async function run<T>(
    call: () => Promise<ApiResult<T>>,
    success: string | null,
    onSuccess?: (data: T | null | undefined) => void,
    // What to say when the API gives no reason of its own. A read that fails is not a save that failed, so the
    // caller can word it for what it was doing.
    fallback?: string,
  ) {
    setBusy(true);
    setFailure(null);
    const result = await call();
    setBusy(false);
    if (!result.success) {
      const message = firstError(result, fallback ?? v("failed"));
      setFailure(message);
      toast(message, "error");
      return;
    }
    if (success !== null) toast(success);
    onSuccess?.(result.data);
  }

  return { busy, failure, run, reset: () => setFailure(null) };
}
