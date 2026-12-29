"use client";

import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";

import { useAction } from "@/components/form";
import { Card, Field } from "@/components/ui";
import { api } from "@/lib/api";

export type Logo = { path: string; name: string; fileId?: string | null; holding?: boolean };

// The logos printed on this facility's reports: its own and, when it belongs to one, its holding's.
export function LogoSection({ logos, canManage }: { logos: Logo[]; canManage: boolean }) {
  const t = useTranslations("facility");
  return (
    <Card title={t("logos")} extra={<p className="text-sm text-ink-muted">{t("logosHint")}</p>}>
      <div className="grid gap-6 sm:grid-cols-2">
        {logos.map((logo) => <LogoSlot key={logo.path} logo={logo} canManage={canManage} />)}
      </div>
    </Card>
  );
}

function LogoSlot({ logo, canManage }: { logo: Logo; canManage: boolean }) {
  const t = useTranslations("facility");
  const router = useRouter();
  const { busy, failure, run } = useAction();

  function send(file: File | undefined) {
    if (!file) return;
    const form = new FormData();
    form.append("file", file);
    void run(() => api.upload(logo.path, form), t("logoSaved"), () => router.refresh());
  }

  return (
    <div className="flex min-w-0 flex-col gap-3">
      {logo.fileId ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={`/api/backend/files/${logo.fileId}`} alt={t("logoOf", { name: logo.name })} className="h-24 w-40 rounded-md border border-line bg-white object-contain p-2" />
      ) : (
        <span className="grid h-24 w-40 place-items-center rounded-md border border-dashed border-line text-xs text-ink-muted">{t("noLogo")}</span>
      )}
      {canManage ? (
        <Field
          type="file"
          accept="image/png,image/jpeg"
          label={t("logoOf", { name: logo.name })}
          hint={t(logo.holding ? "holdingLogoHint" : "logoHint")}
          error={failure ?? undefined}
          disabled={busy}
          onChange={(e) => send(e.target.files?.[0])}
        />
      ) : <span className="text-sm">{logo.name}</span>}
    </div>
  );
}
