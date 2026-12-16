"use client";

import { Check } from "lucide-react";
import { useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { Alert, Button, Card } from "@/components/ui";
import { api } from "@/lib/api";
import type { Catalog } from "../user-form";

// One user's permissions (prototype "صلاحيات المستخدمين"): the role's default plus per-user exceptions. A cell that
// differs from the role is marked off-role; saving sends the exceptions (grants and denials) the backend stores.
export function UserPermissions({ id, effective, role, catalog, locked }: { id: string; effective: string[]; role?: string | null; catalog: Catalog; locked: boolean }) {
  const t = useTranslations("users");
  const common = useTranslations("common");
  const router = useRouter();
  const defaults = catalog.roles.find((r) => r.name === role)?.permissions ?? [];
  const [on, setOn] = useState(() => new Set(effective));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const groups = new Map<string, Catalog["permissions"]>();
  for (const p of catalog.permissions) {
    const g = p.code.split(".")[0];
    groups.set(g, [...(groups.get(g) ?? []), p]);
  }
  const changes = catalog.permissions.filter((p) => on.has(p.code) !== effective.includes(p.code)).length;

  function toggle(code: string) {
    const next = new Set(on);
    if (next.has(code)) next.delete(code);
    else next.add(code);
    setOn(next);
  }

  async function save() {
    const codes = catalog.permissions.map((p) => p.code);
    setBusy(true);
    setError(null);
    const result = await api.put(`users/${id}/permissions`, {
      grants: codes.filter((c) => on.has(c) && !defaults.includes(c)),
      denials: codes.filter((c) => !on.has(c) && defaults.includes(c)),
    });
    setBusy(false);
    if (!result.success) return setError(result.message ?? common("error"));
    router.refresh();
  }

  return (
    <Card title={t("permissions")} extra={<span className="small muted">{locked ? t("permissionsLocked") : t("permissionsHint")}</span>}>
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {[...groups].map(([g, perms]) => (
          <fieldset key={g} style={{ border: 0, margin: 0, padding: 0, minWidth: 0 }}>
            <legend className="ai-field-label" style={{ marginBottom: 8 }}>{t.has(`group.${g}`) ? t(`group.${g}`) : g}</legend>
            <ul style={{ listStyle: "none", margin: 0, padding: 0, display: "grid", gap: 8 }}>
              {perms.map((p) => {
                const pressed = on.has(p.code);
                return (
                  <li key={p.code} className="ai-row" style={{ flexWrap: "nowrap", gap: 10 }}>
                    <button
                      type="button"
                      className={`perm${pressed !== effective.includes(p.code) ? " changed" : ""}${pressed !== defaults.includes(p.code) ? " off-role" : ""}`}
                      aria-pressed={pressed}
                      aria-label={p.name}
                      disabled={locked || busy}
                      onClick={() => toggle(p.code)}
                    >
                      {pressed ? <Check size={16} aria-hidden /> : "—"}
                    </button>
                    <span className="small">
                      {p.name}
                      {p.requiresTwoFactor ? <span className="muted"> · 2FA</span> : null}
                    </span>
                  </li>
                );
              })}
            </ul>
          </fieldset>
        ))}
      </div>
      <div className="up-legend small muted" style={{ marginTop: 16 }}>
        <span><span className="perm" aria-hidden aria-pressed="true"><Check size={14} /></span>{t("legendOn")}</span>
        <span><span className="perm off-role" aria-hidden>—</span>{t("legendOffRole")}</span>
        <span><span className="perm changed" aria-hidden>—</span>{t("legendChanged")}</span>
      </div>
      {error ? <div style={{ marginTop: 12 }}><Alert>{error}</Alert></div> : null}
      {changes ? (
        <div className="savebar" style={{ marginTop: 16 }}>
          <span>{t("unsaved", { count: changes })}</span>
          <div className="ai-row">
            <Button variant="ghost" style={{ color: "var(--on-navy)" }} onClick={() => setOn(new Set(effective))}>{t("discard")}</Button>
            <Button disabled={busy} onClick={save}>{busy ? common("loading") : t("savePermissions")}</Button>
          </div>
        </div>
      ) : null}
    </Card>
  );
}
