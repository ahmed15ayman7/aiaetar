"use client";

import { Ban, FileText } from "lucide-react";
import { useEffect, useId, useRef, type ReactNode } from "react";

// The prototype's dialog on the native <dialog>: showModal gives the focus trap, Escape and the backdrop for free.
export function Dialog({ open, onClose, title, body, tone = "danger", children, foot }: {
  open: boolean;
  onClose: () => void;
  title: string;
  body?: ReactNode;
  tone?: "danger" | "info";
  children?: ReactNode;
  foot?: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  // Unique per dialog: a page can hold several (delete and revoke), each named by its own title.
  const titleId = useId();
  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  return (
    <dialog ref={ref} onClose={onClose} aria-labelledby={titleId} className={`ai-dialog${tone === "info" ? " ai-dialog-info" : ""}`} style={{ padding: 0, margin: "auto" }}>
      <div className="ai-dialog-head">
        <div className="ai-dialog-icon">{tone === "info" ? <FileText className="ai-icon" aria-hidden /> : <Ban className="ai-icon" aria-hidden />}</div>
        <div>
          <h3 className="ai-dialog-title" id={titleId}>{title}</h3>
          {body ? <p className="ai-dialog-body">{body}</p> : null}
        </div>
      </div>
      {children ? <div className="ai-dialog-main">{children}</div> : null}
      {foot ? <div className="ai-dialog-foot">{foot}</div> : null}
    </dialog>
  );
}
