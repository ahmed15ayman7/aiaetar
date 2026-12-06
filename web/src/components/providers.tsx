"use client";

import { BodyFont } from "@/components/body-font";
import { DocumentLang } from "@/components/document-lang";
import { ToastProvider } from "@/components/ui/toast";
import { IntlProvider } from "@/lib/intl-provider";

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <IntlProvider>
      <DocumentLang />
      <BodyFont>
        <ToastProvider>{children}</ToastProvider>
      </BodyFont>
    </IntlProvider>
  );
}
