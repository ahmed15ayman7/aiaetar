import type { Metadata } from "next";
import { Amiri, Cairo, IBM_Plex_Mono, Montserrat, Open_Sans } from "next/font/google";
import { NextIntlClientProvider } from "next-intl";
import { getLocale, getTranslations } from "next-intl/server";
import { cookies } from "next/headers";

import { FileViewer } from "@/components/file-viewer";
import { Pickers } from "@/components/pickers";
import { Toaster, ToastProvider } from "@/components/ui/toast";
import { direction, type Locale } from "@/i18n/config";
import { THEME_COOKIE, defaultTheme, isTheme } from "@/lib/theme";

import "./globals.css";

const cairo = Cairo({ subsets: ["arabic", "latin"], variable: "--font-cairo" });
const montserrat = Montserrat({ subsets: ["latin"], variable: "--font-montserrat" });
const openSans = Open_Sans({ subsets: ["latin"], variable: "--font-open-sans" });
// The certificate's serif (design system "--f-cer").
const amiri = Amiri({ subsets: ["arabic"], weight: ["400", "700"], variable: "--font-amiri" });
const plexMono = IBM_Plex_Mono({ subsets: ["latin"], weight: ["400", "500"], variable: "--font-plex-mono" });

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("app");
  const name = `${t("console")} · ${t("name")}`;
  return {
    title: { default: name, template: `%s · ${name}` },
    description: t("staffOnly"),
    applicationName: t("name"),
    robots: { index: false, follow: false },
  };
}

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const locale = (await getLocale()) as Locale;
  const theme = (await cookies()).get(THEME_COOKIE)?.value;
  return (
    <html
      lang={locale}
      dir={direction(locale)}
      data-theme={isTheme(theme) ? theme : defaultTheme}
      className={`${cairo.variable} ${montserrat.variable} ${openSans.variable} ${plexMono.variable} ${amiri.variable}`}
    >
      <body className="min-h-screen antialiased">
        <NextIntlClientProvider>
          <ToastProvider>
            {children}
            <Toaster />
            <Pickers />
            <FileViewer />
          </ToastProvider>
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
