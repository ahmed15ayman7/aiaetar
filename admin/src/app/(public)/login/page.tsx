import { getTranslations } from "next-intl/server";

import { AuthCard } from "@/components/auth-card";

import { LoginForm } from "./login-form";
import { titled } from "@/lib/metadata";

export const generateMetadata = titled("auth", "signInTitle");

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const t = await getTranslations("auth");
  const { next } = await searchParams;
  // Only paths inside this app: a "next" pointing elsewhere would make the sign-in page an open redirect.
  const safeNext = next?.startsWith("/") && !next.startsWith("//") ? next : "/";
  return (
    <AuthCard title={t("signInTitle")}>
      <LoginForm next={safeNext} />
    </AuthCard>
  );
}
