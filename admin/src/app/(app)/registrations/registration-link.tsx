"use client";

import { useTranslations } from "next-intl";

import { CopyLink } from "@/components/copy-link";
import { QrCode } from "@/components/qr-code";
import { QrDownload } from "@/components/qr-download";
import { buttonClass } from "@/components/ui";

// A registration page's link to copy and its QR to download, on the page's settings and on the program itself.
export function RegistrationLink({ url, slug }: { url: string; slug: string }) {
  const t = useTranslations("registrations");

  return (
    <div className="flex flex-wrap items-center gap-4">
      <QrCode value={url} logoSrc="/seal.png" label={t("qrLabel")} className="w-[140px]" />
      <div className="flex min-w-0 flex-col items-start gap-2">
        <code className="w-full break-all rounded-md bg-surface-sunken px-3 py-2 text-[13px]" dir="ltr">{url}</code>
        <a href={url} target="_blank" rel="noreferrer" className={buttonClass("navy")}>{t("openPage")}</a>
        <CopyLink url={url} />
        <QrDownload url={url} name={slug} />
      </div>
    </div>
  );
}
