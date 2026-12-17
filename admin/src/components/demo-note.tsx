import { FlaskConical } from "lucide-react";
import { getTranslations } from "next-intl/server";

// Every screen whose figures are sample data says so, on the screen itself. The shell carries the same badge so a
// reviewer always knows which side of the line a number sits on.
export async function DemoNote() {
  const t = await getTranslations("demo");
  return (
    <p className="flex items-start gap-2 rounded-md border border-line border-dashed bg-surface-sunken px-3 py-2 text-xs text-ink-muted">
      <FlaskConical size={14} aria-hidden className="mt-0.5 shrink-0 text-accent-ink" />
      <span>{t("note")}</span>
    </p>
  );
}
