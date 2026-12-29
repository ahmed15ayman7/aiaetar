"use client";

import { useTranslations } from "next-intl";
import { usePathname } from "next/navigation";

import type { Paged } from "@/lib/portal";

import { LinkBtn } from "./kit";

export function Pager({ data }: { data: Paged<unknown> }) {
  const t = useTranslations("portal.pages");
  const pathname = usePathname();
  if (data.totalPages <= 1) return null;
  return (
    <nav className="fp-row fp-pad" aria-label={t("label")}>
      {data.pageIndex > 1 ? <LinkBtn k="fp-s" href={`${pathname}?page=${data.pageIndex - 1}`}>{t("newer")}</LinkBtn> : null}
      <small>{t("at", { page: data.pageIndex, pages: data.totalPages })}</small>
      {data.pageIndex < data.totalPages ? <LinkBtn k="fp-s" href={`${pathname}?page=${data.pageIndex + 1}`}>{t("older")}</LinkBtn> : null}
    </nav>
  );
}
