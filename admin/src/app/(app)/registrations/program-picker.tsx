"use client";

import { useTranslations } from "next-intl";
import { useRouter } from "next/navigation";

import { Select } from "@/components/ui";

// Moves between the programs' requests, or their settings.
export function ProgramPicker({ pages, current, suffix = "" }: { pages: { programId: string; programTitle: string }[]; current: string; suffix?: string }) {
  const t = useTranslations("registrations");
  const router = useRouter();
  return (
    <div style={{ maxInlineSize: 460 }}>
      <Select label={t("program")} id="program-picker" value={current} onChange={(e) => router.push(`/registrations/${e.target.value}${suffix}`)}>
        {pages.map((p) => <option key={p.programId} value={p.programId}>{p.programTitle}</option>)}
      </Select>
    </div>
  );
}
