import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { RegistrationPage, RegistrationUnavailable } from "@/components/register/registration-page";
import { getRegistrationPage } from "@/lib/registration";

// These addresses are printed in QR codes. What each page says is the dashboard's, read on every request.
export const dynamic = "force-dynamic";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const page = await getRegistrationPage((await params).slug);
  if (typeof page === "string") return { title: "Registration | التسجيل" };
  return {
    title: page.en.title === page.ar.title ? page.ar.title : `${page.en.title} | ${page.ar.title}`,
    description: (page.en.description ?? page.ar.description ?? undefined)?.slice(0, 200),
  };
}

export default async function Page({ params }: Props) {
  const page = await getRegistrationPage((await params).slug);
  if (page === "missing") notFound();
  return page === "unavailable" ? <RegistrationUnavailable /> : <RegistrationPage pages={page} />;
}
