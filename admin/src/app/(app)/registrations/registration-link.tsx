"use client";

import { Download } from "lucide-react";
import { useTranslations } from "next-intl";

import { CopyLink } from "@/components/copy-link";
import { useAction } from "@/components/form";
import { QrCode, qrSvgMarkup } from "@/components/qr-code";
import { Button, buttonClass } from "@/components/ui";

// A file of its own can't load the seal by address, so it is embedded, then drawn large enough to print.
async function qrPng(value: string): Promise<Blob> {
  const seal = await (await fetch("/seal.png")).blob();
  const logoSrc = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = reject;
    reader.readAsDataURL(seal);
  });
  const image = new Image();
  const markup = qrSvgMarkup({ value, logoSrc, square: true }).replace("<svg ", '<svg width="1200" height="1200" ');
  image.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(markup)}`;
  await image.decode();
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 1200;
  canvas.getContext("2d")!.drawImage(image, 0, 0, 1200, 1200);
  return new Promise((resolve, reject) => canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("png"))), "image/png"));
}

// A registration page's link to copy and its QR to download, on the page's settings and on the program itself.
export function RegistrationLink({ url, slug }: { url: string; slug: string }) {
  const t = useTranslations("registrations");
  const png = useAction();

  async function download() {
    try {
      const file = URL.createObjectURL(await qrPng(url));
      Object.assign(document.createElement("a"), { href: file, download: `qr-${slug}.png` }).click();
      URL.revokeObjectURL(file);
      return { success: true, statusCode: 200 };
    } catch {
      return { success: false, statusCode: 0, message: t("qrFailed") };
    }
  }

  return (
    <div className="flex flex-wrap items-center gap-4">
      <QrCode value={url} logoSrc="/seal.png" label={t("qrLabel")} className="w-[140px]" />
      <div className="flex min-w-0 flex-col items-start gap-2">
        <code className="w-full break-all rounded-md bg-surface-sunken px-3 py-2 text-[13px]" dir="ltr">{url}</code>
        <a href={url} target="_blank" rel="noreferrer" className={buttonClass("navy")}>{t("openPage")}</a>
        <CopyLink url={url} />
        <Button type="button" variant="outline" disabled={png.busy} onClick={() => void png.run(download, null)}><Download size={16} aria-hidden />{t("qrPng")}</Button>
      </div>
    </div>
  );
}
