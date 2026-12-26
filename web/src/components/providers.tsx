"use client";

import { MotionConfig } from "framer-motion";

import { BodyFont } from "@/components/body-font";
import { DocumentLang } from "@/components/document-lang";
import { ToastProvider } from "@/components/ui/toast";
import { IntlProvider } from "@/lib/intl-provider";

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <IntlProvider>
      <DocumentLang />
      <BodyFont>
        {/* The one place reduced motion is handled: fades still finish, movement is skipped. Branching on
            useReducedMotion() instead leaves the server's opacity:0 in place after hydration. */}
        <MotionConfig reducedMotion="user">
          <ToastProvider>{children}</ToastProvider>
        </MotionConfig>
      </BodyFont>
    </IntlProvider>
  );
}
