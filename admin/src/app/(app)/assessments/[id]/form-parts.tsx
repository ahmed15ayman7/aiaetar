"use client";

import { Check, Paperclip, TriangleAlert } from "lucide-react";
import { useTranslations } from "next-intl";
import { useRef, type ReactNode } from "react";

import { Key } from "@/components/result-key";
import { useAction } from "@/components/form";
import { Button } from "@/components/ui";
import { api } from "@/lib/api";
import type { Gate } from "@/lib/quality";
import type { SaveState } from "@/lib/save-queue";

// What the assessment form and its readiness measurement draw the same way.
export const resultClass = { Met: "p", Partial: "l", Unmet: "a", NotApplicable: "n" };
const bars = [["met", "fill-met", "Met"], ["partial", "fill-partial", "Partial"], ["unmet", "fill-unmet", "Unmet"], ["notApplicable", "fill-na", "NotApplicable"]] as const;

// Where the record stands: the verdict, how much of it is answered, and the seven gates. `open` is how many are left,
// and `verdict` picks the colour.
export function Strip({ score: s, gateNames, open, verdict, title, note, progress, state, retry }: {
  score: { total: number; met: number; partial: number; unmet: number; notApplicable: number; gates: Gate[] }; gateNames: string[];
  open: number; verdict: string; title: string; note: string; progress: string; state: SaveState | null; retry: () => void;
}) {
  const t = useTranslations("assessments");
  return (
    <section className="ai-card pro-card" aria-label={t("position")}>
      <div className="fa-strip">
        <div className={`fa-verdict ${verdict}`} role="status"><b>{title}</b><span>{note}</span></div>
        <div className="stack-rows">
          <div className="ai-row" style={{ justifyContent: "space-between" }}><b>{progress}</b><span className="ai-mono">{Math.round(((s.total - open) / s.total) * 100)}%</span></div>
          <div className="stack-bar" aria-hidden>{bars.map(([k, cls]) => <i key={k} className={cls} style={{ flex: s[k] }} />)}<i className="fill-rest" style={{ flex: open }} /></div>
          <Key items={bars.map(([k, cls, name]) => [cls, `${t(`result.${name}`)} ${s[k]}`])} />
        </div>
        <div className="stack-rows">
          <b>{t("gatesTitle")}</b>
          <div className="fa-gates">{s.gates.map((g, i) => <span key={i} role="img" className={`gate ${g}`} title={`${gateNames[i]}: ${t(`gate.${g}`)}`} aria-label={`${gateNames[i]}: ${t(`gate.${g}`)}`}>G{i + 1}</span>)}</div>
        </div>
      </div>
      {state ? (
        <p role="status" className="small muted ai-row" style={{ margin: 0 }}>
          {state === "failed" ? <><TriangleAlert className="ai-icon" aria-hidden />{t("saveFailed")}<Button type="button" size="sm" variant="outline" onClick={retry}>{t("retry")}</Button></>
            : <><Check className="ai-icon" aria-hidden />{t(state === "saving" ? "saving" : "autosaved")}</>}
        </p>
      ) : null}
    </section>
  );
}

export function Steps({ labels, step, go }: { labels: string[]; step: number; go: (step: number) => void }) {
  return (
    <section className="ai-card">
      <ol className="ai-steps fa-steps" style={{ gridTemplateColumns: `repeat(${labels.length}, minmax(0, 1fr))` }}>
        {labels.map((label, i) => (
          <li key={label} className={`ai-step${i < step ? " ai-step-done" : i === step ? " ai-step-current" : ""}`}>
            <button type="button" aria-current={i === step ? "step" : undefined} aria-label={label} onClick={() => go(i)}><span className="ai-step-dot">{i + 1}</span><span className="ai-step-label">{label}</span></button>
          </li>
        ))}
      </ol>
    </section>
  );
}

export function Section({ title, sub, end, children }: { title: string; sub?: string; end?: ReactNode; children: ReactNode }) {
  return <section className="ai-card pro-card" style={{ minWidth: 0 }}><div className="pro-h"><div><h2>{title}</h2>{sub ? <p>{sub}</p> : null}</div>{end}</div>{children}</section>;
}

// Uploads one file (a PDF or a picture) and hands back its id; what the file belongs to is the caller's to save.
export function UploadButton({ label, success, onUploaded, variant = "outline", disabled }: {
  label: string; success: string | null; onUploaded: (fileId: string) => void; variant?: "ghost" | "outline"; disabled?: boolean;
}) {
  const t = useTranslations("assessments");
  const file = useRef<HTMLInputElement>(null);
  const uploading = useAction();
  return (
    <>
      <input ref={file} type="file" hidden accept="application/pdf,image/png,image/jpeg,image/webp" onChange={(e) => {
        const picked = e.target.files?.[0];
        e.target.value = "";
        if (!picked) return;
        const form = new FormData();
        form.append("file", picked);
        void uploading.run(() => api.upload<{ id: string }>("assessments/files", form), success, (d) => { if (d) onUploaded(d.id); });
      }} />
      <Button type="button" variant={variant} size="sm" disabled={disabled || uploading.busy} onClick={() => file.current?.click()}><Paperclip className="ai-icon" aria-hidden />{uploading.busy ? t("saving") : label}</Button>
    </>
  );
}
