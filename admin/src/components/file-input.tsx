"use client";

import { Upload } from "lucide-react";
import { useTranslations } from "next-intl";
import { useState, type ComponentProps } from "react";

// The browser writes "Choose file" in its own language and look. The real input lies over ours, unseen, so a click, a
// dropped file, the label and the keyboard all still reach it.
export function FileInput({ onChange, ...props }: ComponentProps<"input">) {
  const t = useTranslations("picker");
  const [name, setName] = useState("");
  return (
    <span className="ai-file">
      <input {...props} type="file" title={name || t("noFile")} onChange={(e) => { setName(e.target.files?.[0]?.name ?? ""); onChange?.(e); }} />
      <span className="ai-file-b" aria-hidden><Upload className="ai-icon" />{t("chooseFile")}</span>
      <span className="ai-file-n" aria-hidden><bdi>{name || t("noFile")}</bdi></span>
    </span>
  );
}
