"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";

import { Alert, Button, Card, Field, Select, StatusBadge } from "@/components/ui";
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

  const secretBox = (title: string, value: string, note: string, close: () => void) => (
    <Card title={title} extra={<Button type="button" variant="ghost" size="sm" onClick={close}>{t("dismiss")}</Button>}>
      <code className="ai-mono" dir="ltr" style={{ display: "block", overflowWrap: "anywhere" }}>{value}</code>
      <p className="small muted" dir="ltr">{note}</p>
    </Card>
  );
  const checks = (legend: string, all: string[], picked: string[], set: (fn: (list: string[]) => string[]) => void) => (
    <fieldset className="ai-field span-2" style={{ border: 0, padding: 0, margin: 0 }}>
      <legend className="ai-field-label">{legend}</legend>
      <div className="tabs" dir="ltr">
        {all.map((value) => (
          <label key={value} className="small" style={{ display: "inline-flex", gap: 6, alignItems: "center" }}>
            <input type="checkbox" className="ai-check" checked={picked.includes(value)} onChange={() => set((list) => toggle(list, value))} />
            {value}
          </label>
        ))}
      </div>
    </fieldset>
  );
  const state = (on: boolean, yes: string, no: string) => <StatusBadge status={on ? "Active" : "Inactive"} label={on ? yes : no} />;

  return (
    <div className="stack">
      <nav className="tabs" aria-label={t("tabs")}>
        {(["parties", "webhooks"] as Tab[]).map((name) => (
          <button key={name} type="button" className="tab" aria-pressed={tab === name} onClick={() => setTab(name)}>
            {t(`${name}.tab`)}
          </button>
        ))}
      </nav>

      {error ? <Alert>{error}</Alert> : null}
      {issuedKey ? secretBox(t("parties.keyOnce"), issuedKey.key, issuedKey.party, () => setIssuedKey(null)) : null}
      {issuedSecret ? secretBox(t("webhooks.secretOnce"), issuedSecret.secret, issuedSecret.url, () => setIssuedSecret(null)) : null}

      {tab === "parties" ? (
        <>
          {canManage ? (
            <Card title={t("parties.create")}>
              <form
                className="form-grid"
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
                <Field label={t("parties.name")} required value={partyName} onChange={(e) => setPartyName(e.target.value)} dir="ltr" />
                <Field label={t("parties.nameAr")} required value={partyNameAr} onChange={(e) => setPartyNameAr(e.target.value)} />
                <Field label={t("parties.email")} type="email" value={partyEmail} onChange={(e) => setPartyEmail(e.target.value)} dir="ltr" />
                <div className="span-2">
                  <Button type="submit" size="md" disabled={busy}>{busy ? common("loading") : t("parties.create")}</Button>
                </div>
              </form>
            </Card>
          ) : null}

          {clients.length === 0 ? <p className="small muted">{t("parties.empty")}</p> : null}

          {clients.map((client, index) => (
            <Card
              key={client.id}
              title={<span>{client.nameAr} <span className="small muted ai-mono" dir="ltr">{client.name}{client.contactEmail ? ` · ${client.contactEmail}` : ""}</span></span>}
              extra={state(client.isActive, t("parties.active"), t("parties.retired"))}
            >
              <h3 className="small">{t("parties.keys")}</h3>
              {keys[index].length === 0 ? <p className="small muted">{t("parties.noKeys")}</p> : null}
              {keys[index].map((key) => (
                <div key={key.id} className="list-row">
                  <span className="small">
                    <b>{key.label}</b> <code className="ai-mono muted" dir="ltr">aia_{key.prefix}_…</code>{" "}
                    <span className="muted" dir="ltr">{key.scopes.join(", ")}</span>
                  </span>
                  <span className="tabs">
                    <StatusBadge status={key.isUsable ? "Active" : "Revoked"} label={key.isUsable ? t("parties.usable") : t("parties.revoked")} />
                    {canManage && key.isUsable ? (
                      <Button type="button" variant="danger" size="sm" disabled={busy} onClick={() => void run(() => api.post(`integrations/clients/${client.id}/keys/${key.id}/revoke`))}>
                        {t("parties.revoke")}
                      </Button>
                    ) : null}
                  </span>
                </div>
              ))}

              {canManage ? (
                <form
                  className="form-grid"
                  style={{ marginTop: 16 }}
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
                  <Field label={t("parties.keyLabel")} required value={keyLabel} onChange={(e) => setKeyLabel(e.target.value)} className="span-2" />
                  {checks(t("parties.scopes"), SCOPES, keyScopes, setKeyScopes)}
                  <div className="span-2">
                    <Button type="submit" variant="navy" size="md" disabled={busy || keyScopes.length === 0}>{t("parties.createKey")}</Button>
                  </div>
                </form>
              ) : null}
            </Card>
          ))}
        </>
      ) : (
        <>
          {canManage ? (
            <Card title={t("webhooks.create")}>
              <form
                className="form-grid"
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
                <Select label={t("webhooks.party")} value={hookParty || clients[0]?.id || ""} onChange={(e) => setHookParty(e.target.value)}>
                  {clients.map((client) => (
                    <option key={client.id} value={client.id}>{client.nameAr}</option>
                  ))}
                </Select>
                <Field label={t("webhooks.url")} required type="url" value={hookUrl} onChange={(e) => setHookUrl(e.target.value)} placeholder="https://partner.example/hooks/aiaetar" dir="ltr" />
                {checks(t("webhooks.events"), EVENTS, hookEvents, setHookEvents)}
                <div className="span-2">
                  <Button type="submit" size="md" disabled={busy || hookEvents.length === 0 || clients.length === 0}>{t("webhooks.create")}</Button>
                </div>
              </form>
            </Card>
          ) : null}

          {hooks.length === 0 ? <p className="small muted">{t("webhooks.empty")}</p> : null}

          {hooks.map((hook, index) => (
            <Card
              key={hook.id}
              title={<span>{hook.clientName} <code className="small muted ai-mono" dir="ltr" style={{ overflowWrap: "anywhere" }}>{hook.url}</code></span>}
              extra={state(hook.isActive, t("webhooks.active"), t("webhooks.paused"))}
            >
              <p className="small muted" dir="ltr">{hook.events.join(", ")}</p>
              <h3 className="small">{t("webhooks.deliveries")}</h3>
              {deliveries[index].length === 0 ? <p className="small muted">{t("webhooks.noDeliveries")}</p> : null}
              {deliveries[index].length > 0 ? (
                <div className="ai-table">
                  <div className="ai-table-scroll">
                    <table>
                      <thead>
                        <tr>
                          <th>{t("webhooks.columns.event")}</th>
                          <th>{t("webhooks.columns.status")}</th>
                          <th>{t("webhooks.columns.attempts")}</th>
                          <th>{t("webhooks.columns.response")}</th>
                          <th>{t("webhooks.columns.body")}</th>
                          <th>{t("webhooks.columns.when")}</th>
                          <th />
                        </tr>
                      </thead>
                      <tbody>
                        {deliveries[index].map((delivery) => (
                          <tr key={delivery.id}>
                            <td className="ai-mono" dir="ltr">{delivery.eventType}</td>
                            <td><StatusBadge status={delivery.status} label={delivery.status} /></td>
                            <td>{delivery.attempts}</td>
                            <td className="ai-mono" dir="ltr">{delivery.responseStatus ?? "—"}</td>
                            <td className="ai-mono muted" dir="ltr" title={delivery.responseBody ?? ""} style={{ maxWidth: 260, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{delivery.responseBody ?? "—"}</td>
                            <td className="ai-mono muted" dir="ltr">{new Date(delivery.createdAt).toISOString().slice(0, 16).replace("T", " ")}</td>
                            <td>
                              {canManage && delivery.status !== "Delivered" ? (
                                <Button type="button" variant="outline" size="sm" disabled={busy} onClick={() => void run(() => api.post(`integrations/deliveries/${delivery.id}/retry`))}>
                                  {t("webhooks.retry")}
                                </Button>
                              ) : null}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              ) : null}
            </Card>
          ))}
        </>
      )}
    </div>
  );
}
