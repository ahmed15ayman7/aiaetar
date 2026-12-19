"use client";

import { FlaskConical } from "lucide-react";
import { useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { useTransition } from "react";

import type { DataEnvironment } from "@/lib/environment";
import { setEnvironment } from "@/lib/environment-actions";

// Beside the language picker: live data, or the test database staff try things in.
export function EnvironmentSwitch({ current }: { current: DataEnvironment }) {
  const t = useTranslations("environment");
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const test = current === "test";

  return (
    <button
      type="button"
      aria-pressed={test}
      aria-label={t(test ? "switchToLive" : "switchToTest")}
      title={t(test ? "switchToLive" : "switchToTest")}
      disabled={pending}
      onClick={() => startTransition(async () => { await setEnvironment(test ? "live" : "test"); router.refresh(); })}
      className={`hbtn env-switch${test ? " is-test" : ""}`}
    >
      <FlaskConical className="ai-icon" aria-hidden />
      <span className="hbtn-t">{t(test ? "test" : "live")}</span>
    </button>
  );
}
