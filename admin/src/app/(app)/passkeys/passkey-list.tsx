"use client";

import { KeyRound, Trash2 } from "lucide-react";
import { useTranslations } from "next-intl";
import { useId, useState, useSyncExternalStore } from "react";

import { FormFooter, useAction, useForm, type Values } from "@/components/form";
import { Alert, Button, Field } from "@/components/ui";
import { api } from "@/lib/api";
import { day } from "@/lib/format";
import { cancelled, createPasskey, noSubscription, passkeysSupported } from "@/lib/passkey";
import * as rules from "@/lib/rules";

export type Passkey = { id: string; name: string; createdAt: string };

// Adding asks for the password again (AddPasskeyDtoValidator: a name of 60 characters at most, the current password),
// then the browser's own prompt (fingerprint, face or PIN).
export function PasskeyList({ initial }: { initial: Passkey[] }) {
  const t = useTranslations("passkeys");
  const [items, setItems] = useState(initial);
  const [adding, setAdding] = useState(false);
  // Known only in the browser; null on the server, so its render and the first client render agree.
  const supported = useSyncExternalStore(noSubscription, passkeysSupported, () => null);
  const idPrefix = useId();
  const remove = useAction();
  const check = (values: Values): Record<string, rules.RuleError> => ({
    name: rules.first(rules.required(values.name), rules.maxLength(values.name, 60)),
    currentPassword: rules.required(values.currentPassword),
  });
  const form = useForm<Passkey[]>({ idPrefix, fields: ["name", "currentPassword"], check, success: t("added") });

  return (
    <section className="ai-card flex flex-col gap-4 p-5">
      {items.length === 0 ? <p className="text-ink-muted">{t("empty")}</p> : (
        <ul className="flex flex-col divide-y divide-line">
          {items.map((p) => (
            <li key={p.id} className="flex items-center gap-3 py-3">
              <KeyRound size={18} className="shrink-0 text-accent-ink" aria-hidden />
              <div className="min-w-0 flex-1">
                <b className="block truncate">{p.name}</b>
                <small className="font-mono text-ink-muted">{t("addedOn", { date: day(p.createdAt) })}</small>
              </div>
              <Button variant="outline" size="sm" disabled={remove.busy} aria-label={t("removeNamed", { name: p.name })}
                onClick={() => void remove.run(() => api.del<Passkey[]>(`auth/passkeys/${p.id}`), t("removed"), (data) => setItems(data ?? []))}>
                <Trash2 size={14} aria-hidden />{t("remove")}
              </Button>
            </li>
          ))}
        </ul>
      )}
      {remove.failure ? <Alert>{remove.failure}</Alert> : null}
      {supported === null ? null : !supported ? <Alert tone="info">{t("unsupported")}</Alert> : adding ? (
        <form
          noValidate
          className="flex flex-col gap-4 border-t border-line pt-4"
          onSubmit={form.handle(async (values) => {
            const options = await api.post<{ requestId: string; options: string }>("auth/passkeys/options", {});
            if (!options.success || !options.data) return { ...options, data: null };
            let credential: string;
            try {
              credential = await createPasskey(options.data.options);
            } catch (error) {
              return { success: false, statusCode: 0, message: cancelled(error) ? t("cancelled") : t("failed") };
            }
            return api.post<Passkey[]>("auth/passkeys", { requestId: options.data.requestId, credential, name: values.name?.trim(), currentPassword: values.currentPassword });
          }, (data) => { setItems(data ?? []); setAdding(false); })}
        >
          <Field label={t("name")} required maxLength={60} placeholder={t("namePlaceholder")} {...form.field("name")} />
          <Field label={t("currentPassword")} required type="password" autoComplete="current-password" dir="ltr" {...form.field("currentPassword")} />
          <FormFooter form={form} submit={t("add")} cancel={{ label: t("cancel"), onClick: () => setAdding(false) }} />
        </form>
      ) : (
        <div><Button onClick={() => { form.reset(); setAdding(true); }}><KeyRound size={16} aria-hidden />{t("add")}</Button></div>
      )}
    </section>
  );
}
