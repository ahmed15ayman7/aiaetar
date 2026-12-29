"use client";

import Link from "next/link";
import { useTranslations } from "next-intl";

import { StatusPage } from "@/components/status-page";
import { Button, buttonClass } from "@/components/ui";

export function ErrorPage({ error, retry, full }: { error: unknown; retry: () => void; full?: boolean }) {
  const t = useTranslations("error");
  const nav = useTranslations("nav");
  // The number the server's log carries for the same failure; an error of the browser's own has none.
  const digest = (error as { digest?: string } | null)?.digest;
  return (
    <StatusPage broken full={full} title={t("title")} body={t("body")} note={digest ? <>{t("reference")} <bdi className="ai-mono select-all">{digest}</bdi></> : null}>
      <Button variant="navy" size="md" onClick={retry}>{t("retry")}</Button>
      <Link href="/" className={buttonClass("outline", "md")}>{nav("home")}</Link>
    </StatusPage>
  );
}
