"use client";

import Image from "next/image";
import Link from "next/link";
import { useTranslations } from "next-intl";

import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const button = cn(buttonVariants({ size: "lg" }), "h-11 px-6 font-semibold");
const gold = cn(button, "bg-gold-gradient border border-[#ebd190]/30 text-[#0c1a33]");
const outline = cn(button, "border-white/20 bg-transparent text-white [a]:hover:bg-white/5");

// The institute's seal is the zero of a 404, and it is snapped in two when a page breaks.
const halves = [
  { clip: "polygon(0 0, 54% 0, 47% 22%, 56% 41%, 45% 60%, 53% 79%, 46% 100%, 0 100%)", move: "-translate-x-2.5 -rotate-6" },
  { clip: "polygon(54% 0, 100% 0, 100% 100%, 46% 100%, 53% 79%, 45% 60%, 56% 41%, 47% 22%)", move: "translate-x-2.5 translate-y-1.5 rotate-6" },
];

export function NotFoundPage() {
  const t = useTranslations("status");
  return (
    <Page
      mark={
        <div dir="ltr" aria-hidden className="flex items-center justify-center gap-2 font-heading text-[7.5rem] leading-none font-bold text-[#c4854a] sm:gap-4 sm:text-[12rem]">
          4
          <Image src="/logo.png" alt="" width={176} height={177} priority className="size-28 sm:size-44" />
          4
        </div>
      }
      title={t("notFoundTitle")}
      body={t("notFoundBody")}
    >
      <Link href="/" className={gold}>{t("home")}</Link>
      <Link href="/verify" className={outline}>{t("verify")}</Link>
    </Page>
  );
}

export function ErrorPage({ error, retry }: { error: unknown; retry: () => void }) {
  const t = useTranslations("status");
  // The number the server's log carries for the same failure; an error of the browser's own has none.
  const digest = (error as { digest?: string } | null)?.digest;
  return (
    <Page
      mark={
        <div aria-hidden className="relative mx-auto size-40 sm:size-52">
          {halves.map(({ clip, move }) => (
            <Image key={move} src="/logo.png" alt="" fill sizes="208px" className={move} style={{ clipPath: clip }} />
          ))}
        </div>
      }
      title={t("errorTitle")}
      body={t("errorBody")}
      note={digest ? <>{t("reference")} <bdi className="font-mono select-all">{digest}</bdi></> : null}
    >
      <button type="button" onClick={retry} className={gold}>{t("retry")}</button>
      <Link href="/contact" className={outline}>{t("contact")}</Link>
    </Page>
  );
}

function Page({ mark, title, body, note, children }: { mark: React.ReactNode; title: string; body: string; note?: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className="mx-auto flex min-h-[70vh] max-w-2xl flex-col items-center justify-center px-4 py-16 text-center sm:px-6">
      {mark}
      <h1 className="mt-10 font-heading text-2xl font-bold text-balance text-white sm:text-4xl">{title}</h1>
      <p className="mt-4 max-w-md leading-relaxed text-pretty text-slate-300">{body}</p>
      <div className="mt-8 flex flex-wrap justify-center gap-3">{children}</div>
      {note ? <p className="mt-8 text-sm text-slate-400">{note}</p> : null}
    </div>
  );
}
