"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";

import { api } from "@/lib/api";

export type ApiClient = {
  id: string;
  name: string;
  nameAr: string;
  contactEmail?: string | null;
  notes?: string | null;
  isActive: boolean;
  keys: number;
  createdAt: string;
};

export type ApiKey = {
  id: string;
  label: string;
  prefix: string;
  scopes: string[];
  createdAt: string;
  expiresAt?: string | null;
  revokedAt?: string | null;
  lastUsedAt?: string | null;
  isUsable: boolean;
};

export type WebhookEndpoint = {
  id: string;
  apiClientId: string;
  clientName: string;
  url: string;
  description?: string | null;
  events: string[];
  isActive: boolean;
  createdAt: string;
};

export type WebhookDelivery = {
  id: string;
  eventType: string;
  status: string;
  attempts: number;
  createdAt: string;
  lastAttemptAt?: string | null;
  nextAttemptAt: string;
  deliveredAt?: string | null;
  responseStatus?: number | null;
  responseBody?: string | null;
  payload: string;
};

const SCOPES = ["verification.read", "certificates.read", "programs.read"];
const EVENTS = ["certificate.issued", "certificate.revoked", "enrollment.completed"];

type Tab = "parties" | "webhooks";

// One screen for the three things an integrations admin does: hand a party a key, point a party's webhook somewhere, and
// read what came back. The key and the signing secret are shown once, in the answer that created them, and never again.
export function IntegrationsPanel({
  canManage,
  clients,
  keys,
  hooks,
  deliveries,
}: {
  canManage: boolean;
  clients: ApiClient[];
  keys: ApiKey[][];
  hooks: WebhookEndpoint[];
  deliveries: WebhookDelivery[][];
}) {
  const t = useTranslations("settings.integrations");
  const common = useTranslations("common");
  const router = useRouter();
  const [tab, setTab] = useState<Tab>("parties");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [issuedKey, setIssuedKey] = useState<{ party: string; key: string } | null>(null);
  const [issuedSecret, setIssuedSecret] = useState<{ url: string; secret: string } | null>(null);

  const [partyName, setPartyName] = useState("");
  const [partyNameAr, setPartyNameAr] = useState("");
  const [partyEmail, setPartyEmail] = useState("");

  const [keyParty, setKeyParty] = useState("");
  const [keyLabel, setKeyLabel] = useState("");
  const [keyScopes, setKeyScopes] = useState<string[]>(["verification.read"]);

  const [hookParty, setHookParty] = useState("");
  const [hookUrl, setHookUrl] = useState("");
  const [hookEvents, setHookEvents] = useState<string[]>(["certificate.issued"]);

  async function run(action: () => Promise<{ success: boolean; message?: string | null }>) {
    setBusy(true);
    setError(null);
    const result = await action();
    setBusy(false);
    if (!result.success) {
      setError(result.message ?? t("actionFailed"));
      return false;
    }
    router.refresh();
    return true;
  }

  function toggle(list: string[], value: string) {
    return list.includes(value) ? list.filter((x) => x !== value) : [...list, value];
  }

  return (
    <div className="flex flex-col gap-6">
      <nav className="flex flex-wrap gap-2" aria-label={t("tabs")}>
        {(["parties", "webhooks"] as Tab[]).map((name) => (
          <button
            key={name}
            type="button"
            onClick={() => setTab(name)}
            className={`rounded-md px-3 py-1.5 text-[13px] font-semibold transition ${
              tab === name ? "bg-accent-ink text-surface" : "bg-surface-sunken text-ink-muted hover:text-ink"
            }`}
          >
            {t(`${name}.tab`)}
          </button>
        ))}
      </nav>

      {error ? <p role="alert" className="rounded-md bg-revoked-soft px-3 py-2 text-[13px] text-revoked">{error}</p> : null}

      {issuedKey ? (
        <div className="rounded-lg border border-dashed border-line-strong bg-surface p-4">
          <p className="text-[13px] font-semibold text-ink">{t("parties.keyOnce")}</p>
          <code className="mt-2 block w-full break-all rounded-md bg-surface-sunken px-3 py-2 text-[13px]" dir="ltr">{issuedKey.key}</code>
          <p className="mt-2 text-[12px] text-ink-muted">{issuedKey.party}</p>
          <button type="button" className="mt-2 text-[13px] text-accent-ink underline" onClick={() => setIssuedKey(null)}>{t("dismiss")}</button>
        </div>
      ) : null}

      {issuedSecret ? (
        <div className="rounded-lg border border-dashed border-line-strong bg-surface p-4">
          <p className="text-[13px] font-semibold text-ink">{t("webhooks.secretOnce")}</p>
          <code className="mt-2 block w-full break-all rounded-md bg-surface-sunken px-3 py-2 text-[13px]" dir="ltr">{issuedSecret.secret}</code>
          <p className="mt-2 text-[12px] text-ink-muted" dir="ltr">{issuedSecret.url}</p>
          <button type="button" className="mt-2 text-[13px] text-accent-ink underline" onClick={() => setIssuedSecret(null)}>{t("dismiss")}</button>
        </div>
      ) : null}

      {tab === "parties" ? (
        <div className="flex flex-col gap-6">
          {canManage ? (
            <form
              className="flex flex-wrap items-end gap-3 rounded-lg bg-surface p-4 shadow-card"
              onSubmit={(event) => {
                event.preventDefault();
                void run(() => api.post("integrations/clients", { name: partyName, nameAr: partyNameAr, contactEmail: partyEmail || null })).then((ok) => {
                  if (ok) {
                    setPartyName("");
                    setPartyNameAr("");
                    setPartyEmail("");
                  }
                });
              }}
            >
              <label className="flex flex-col gap-1 text-[13px]">
                <span className="text-ink-muted">{t("parties.name")}</span>
                <input required value={partyName} onChange={(e) => setPartyName(e.target.value)} className="rounded-md border border-line px-2 py-1.5" dir="ltr" />
              </label>
              <label className="flex flex-col gap-1 text-[13px]">
                <span className="text-ink-muted">{t("parties.nameAr")}</span>
                <input required value={partyNameAr} onChange={(e) => setPartyNameAr(e.target.value)} className="rounded-md border border-line px-2 py-1.5" />
              </label>
              <label className="flex flex-col gap-1 text-[13px]">
                <span className="text-ink-muted">{t("parties.email")}</span>
                <input type="email" value={partyEmail} onChange={(e) => setPartyEmail(e.target.value)} className="rounded-md border border-line px-2 py-1.5" dir="ltr" />
              </label>
              <button type="submit" disabled={busy} className="rounded-md bg-accent-ink px-3 py-2 text-[13px] font-semibold text-surface disabled:opacity-60">
                {busy ? common("loading") : t("parties.create")}
              </button>
            </form>
          ) : null}

          {clients.length === 0 ? <p className="text-[13px] text-ink-muted">{t("parties.empty")}</p> : null}

          {clients.map((client, index) => (
            <section key={client.id} className="rounded-lg bg-surface p-4 shadow-card">
              <header className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-col">
                  <h2 className="text-[16px] font-bold text-heading">{client.nameAr}</h2>
                  <span className="text-[12px] text-ink-muted" dir="ltr">{client.name}{client.contactEmail ? ` · ${client.contactEmail}` : ""}</span>
                </div>
                <span className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${client.isActive ? "bg-accent-soft text-accent-ink" : "bg-surface-sunken text-ink-muted"}`}>
                  {client.isActive ? t("parties.active") : t("parties.retired")}
                </span>
              </header>

              <div className="mt-3 flex flex-col gap-2">
                <h3 className="text-[13px] font-semibold text-ink">{t("parties.keys")}</h3>
                {keys[index].length === 0 ? <p className="text-[12px] text-ink-muted">{t("parties.noKeys")}</p> : null}
                <ul className="flex flex-col gap-1">
                  {keys[index].map((key) => (
                    <li key={key.id} className="flex flex-wrap items-center justify-between gap-2 rounded-md bg-surface-sunken px-3 py-2 text-[13px]">
                      <span className="flex flex-wrap items-center gap-2">
                        <span className="font-semibold text-ink">{key.label}</span>
                        <code dir="ltr" className="text-[12px] text-ink-muted">aia_{key.prefix}_…</code>
                        <span className="text-[12px] text-ink-muted" dir="ltr">{key.scopes.join(", ")}</span>
                      </span>
                      <span className="flex items-center gap-2">
                        <span className={`text-[11px] font-semibold ${key.isUsable ? "text-accent-ink" : "text-revoked"}`}>
                          {key.isUsable ? t("parties.usable") : t("parties.revoked")}
                        </span>
                        {canManage && key.isUsable ? (
                          <button
                            type="button"
                            disabled={busy}
                            className="text-[12px] text-revoked underline disabled:opacity-60"
                            onClick={() => void run(() => api.post(`integrations/clients/${client.id}/keys/${key.id}/revoke`))}
                          >
                            {t("parties.revoke")}
                          </button>
                        ) : null}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>

              {canManage ? (
                <form
                  className="mt-3 flex flex-wrap items-end gap-3 border-t border-line pt-3"
                  onSubmit={(event) => {
                    event.preventDefault();
                    void run(async () => {
                      const result = await api.post<{ key: string }>(`integrations/clients/${client.id}/keys`, { label: keyLabel, scopes: keyScopes });
                      if (result.success && result.data) setIssuedKey({ party: client.nameAr, key: result.data.key });
                      return result;
                    }).then((ok) => {
                      if (ok) setKeyLabel("");
                    });
                  }}
                >
                  <label className="flex flex-col gap-1 text-[13px]">
                    <span className="text-ink-muted">{t("parties.keyLabel")}</span>
                    <input required value={keyLabel} onChange={(e) => setKeyLabel(e.target.value)} className="rounded-md border border-line px-2 py-1.5" />
                  </label>
                  <fieldset className="flex flex-wrap items-center gap-2">
                    <legend className="text-[12px] text-ink-muted">{t("parties.scopes")}</legend>
                    {SCOPES.map((scope) => (
                      <label key={scope} className="flex items-center gap-1 text-[12px]" dir="ltr">
                        <input type="checkbox" checked={keyScopes.includes(scope)} onChange={() => setKeyScopes((list) => toggle(list, scope))} />
                        {scope}
                      </label>
                    ))}
                  </fieldset>
                  <button type="submit" disabled={busy || keyScopes.length === 0} className="rounded-md bg-accent-ink px-3 py-2 text-[13px] font-semibold text-surface disabled:opacity-60">
                    {t("parties.createKey")}
                  </button>
                </form>
              ) : null}
            </section>
          ))}
        </div>
      ) : (
        <div className="flex flex-col gap-6">
          {canManage ? (
            <form
              className="flex flex-wrap items-end gap-3 rounded-lg bg-surface p-4 shadow-card"
              onSubmit={(event) => {
                event.preventDefault();
                void run(async () => {
                  const result = await api.post<{ secret: string; url: string }>("integrations/webhooks", { apiClientId: hookParty || clients[0]?.id, url: hookUrl, events: hookEvents });
                  if (result.success && result.data) setIssuedSecret({ url: result.data.url, secret: result.data.secret });
                  return result;
                }).then((ok) => {
                  if (ok) setHookUrl("");
                });
              }}
            >
              <label className="flex flex-col gap-1 text-[13px]">
                <span className="text-ink-muted">{t("webhooks.party")}</span>
                <select value={hookParty || clients[0]?.id || ""} onChange={(e) => setHookParty(e.target.value)} className="rounded-md border border-line px-2 py-1.5">
                  {clients.map((client) => (
                    <option key={client.id} value={client.id}>{client.nameAr}</option>
                  ))}
                </select>
              </label>
              <label className="flex flex-1 flex-col gap-1 text-[13px]">
                <span className="text-ink-muted">{t("webhooks.url")}</span>
                <input required type="url" value={hookUrl} onChange={(e) => setHookUrl(e.target.value)} placeholder="https://partner.example/hooks/aiaetar" className="rounded-md border border-line px-2 py-1.5" dir="ltr" />
              </label>
              <fieldset className="flex flex-wrap items-center gap-2">
                <legend className="text-[12px] text-ink-muted">{t("webhooks.events")}</legend>
                {EVENTS.map((event) => (
                  <label key={event} className="flex items-center gap-1 text-[12px]" dir="ltr">
                    <input type="checkbox" checked={hookEvents.includes(event)} onChange={() => setHookEvents((list) => toggle(list, event))} />
                    {event}
                  </label>
                ))}
              </fieldset>
              <button type="submit" disabled={busy || hookEvents.length === 0 || clients.length === 0} className="rounded-md bg-accent-ink px-3 py-2 text-[13px] font-semibold text-surface disabled:opacity-60">
                {t("webhooks.create")}
              </button>
            </form>
          ) : null}

          {hooks.length === 0 ? <p className="text-[13px] text-ink-muted">{t("webhooks.empty")}</p> : null}

          {hooks.map((hook, index) => (
            <section key={hook.id} className="rounded-lg bg-surface p-4 shadow-card">
              <header className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-col">
                  <span className="text-[13px] font-semibold text-ink">{hook.clientName}</span>
                  <code className="break-all text-[12px] text-ink-muted" dir="ltr">{hook.url}</code>
                  <span className="text-[12px] text-ink-muted" dir="ltr">{hook.events.join(", ")}</span>
                </div>
                <span className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${hook.isActive ? "bg-accent-soft text-accent-ink" : "bg-surface-sunken text-ink-muted"}`}>
                  {hook.isActive ? t("webhooks.active") : t("webhooks.paused")}
                </span>
              </header>

              <h3 className="mt-3 text-[13px] font-semibold text-ink">{t("webhooks.deliveries")}</h3>
              {deliveries[index].length === 0 ? <p className="text-[12px] text-ink-muted">{t("webhooks.noDeliveries")}</p> : null}
              {deliveries[index].length > 0 ? (
                <div className="mt-2 overflow-x-auto">
                  <table className="w-full text-right text-[12px]">
                    <thead className="text-ink-muted">
                      <tr>
                        <th className="px-2 py-1">{t("webhooks.columns.event")}</th>
                        <th className="px-2 py-1">{t("webhooks.columns.status")}</th>
                        <th className="px-2 py-1">{t("webhooks.columns.attempts")}</th>
                        <th className="px-2 py-1">{t("webhooks.columns.response")}</th>
                        <th className="px-2 py-1">{t("webhooks.columns.body")}</th>
                        <th className="px-2 py-1">{t("webhooks.columns.when")}</th>
                        <th className="px-2 py-1" />
                      </tr>
                    </thead>
                    <tbody>
                      {deliveries[index].map((delivery) => (
                        <tr key={delivery.id} className="border-t border-line">
                          <td className="px-2 py-1" dir="ltr">{delivery.eventType}</td>
                          <td className={`px-2 py-1 font-semibold ${delivery.status === "Delivered" ? "text-accent-ink" : delivery.status === "Failed" ? "text-revoked" : "text-ink-muted"}`}>
                            {delivery.status}
                          </td>
                          <td className="px-2 py-1">{delivery.attempts}</td>
                          <td className="px-2 py-1" dir="ltr">{delivery.responseStatus ?? "—"}</td>
                          <td className="max-w-[260px] truncate px-2 py-1 text-ink-muted" dir="ltr" title={delivery.responseBody ?? ""}>{delivery.responseBody ?? "—"}</td>
                          <td className="whitespace-nowrap px-2 py-1 text-ink-muted" dir="ltr">{new Date(delivery.createdAt).toISOString().slice(0, 16).replace("T", " ")}</td>
                          <td className="px-2 py-1">
                            {canManage && delivery.status !== "Delivered" ? (
                              <button
                                type="button"
                                disabled={busy}
                                className="text-[12px] text-accent-ink underline disabled:opacity-60"
                                onClick={() => void run(() => api.post(`integrations/deliveries/${delivery.id}/retry`))}
                              >
                                {t("webhooks.retry")}
                              </button>
                            ) : null}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : null}
            </section>
          ))}
        </div>
      )}
    </div>
  );
}
