import Image from "next/image";
import type { ReactNode } from "react";

// The institute's seal is the zero of a 404, and it is snapped in two when a page breaks.
const halves = [
  { clipPath: "polygon(0 0, 54% 0, 47% 22%, 56% 41%, 45% 60%, 53% 79%, 46% 100%, 0 100%)", transform: "translateX(-8px) rotate(-6deg)" },
  { clipPath: "polygon(54% 0, 100% 0, 100% 100%, 46% 100%, 53% 79%, 45% 60%, 56% 41%, 47% 22%)", transform: "translate(8px, 5px) rotate(6deg)" },
];

// A page that isn't there, or that broke. `full` is for the one drawn outside the dashboard's shell.
export function StatusPage({ broken = false, full = false, title, body, note, children }: { broken?: boolean; full?: boolean; title: string; body: string; note?: ReactNode; children: ReactNode }) {
  return (
    // A div, because the prototype lays out every <main> as its own grid.
    <div role={full ? "main" : undefined} className={`status-page ${full ? "min-h-screen" : ""}`}>
      {broken ? (
        <div aria-hidden className="status-seal">
          {halves.map((half) => <Image key={half.transform} src="/seal.png" alt="" fill sizes="150px" style={half} />)}
        </div>
      ) : (
        <div aria-hidden dir="ltr" className="status-code">
          4<Image src="/seal.png" alt="" width={124} height={125} priority />4
        </div>
      )}
      <h1>{title}</h1>
      <p>{body}</p>
      <div className="panel-actions">{children}</div>
      {note ? <p className="status-note">{note}</p> : null}
    </div>
  );
}
