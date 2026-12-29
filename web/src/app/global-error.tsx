"use client";

// The last resort: the root layout itself broke, so there are no styles, no fonts and no chosen language to lean on.
const button = { display: "inline-block", padding: "12px 24px", borderRadius: 8, border: "1px solid #c4854a", font: "inherit", fontWeight: 700, cursor: "pointer", textDecoration: "none" };

export default function GlobalError({ error, retry }: { error: unknown; retry: () => void }) {
  const digest = (error as { digest?: string } | null)?.digest;
  return (
    <html lang="ar" translate="no">
      <body style={{ margin: 0, minHeight: "100vh", display: "grid", placeContent: "center", justifyItems: "center", gap: 14, padding: 24, boxSizing: "border-box", textAlign: "center", background: "#0c2c59", color: "#f1f5f9", font: "16px/1.6 system-ui, sans-serif" }}>
        <title>AIAETAR</title>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/logo.png" alt="AIAETAR" width={112} height={113} />
        <h1 dir="rtl" style={{ margin: "10px 0 0", fontSize: 26, fontWeight: 700 }}>تعذّر فتح الصفحة</h1>
        <p dir="rtl" style={{ margin: 0 }}>حدث خطأ عندنا. حاول مرة أخرى بعد لحظات.</p>
        <p dir="ltr" style={{ margin: 0, color: "#cbd5e1" }}>This page couldn’t open. Something failed on our side. Try again in a moment.</p>
        <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "center", gap: 12, marginTop: 10 }}>
          <button type="button" onClick={retry} style={{ ...button, background: "#c4854a", color: "#0c1a33" }}>حاول مرة أخرى | Try again</button>
          {/* A full load on purpose: the app that would handle a client navigation is what broke. */}
          {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
          <a href="/" style={{ ...button, color: "#ebd190" }}>الرئيسية | Home</a>
        </div>
        {digest ? <p dir="ltr" style={{ margin: 0, fontSize: 13, color: "#94a3b8" }}>{digest}</p> : null}
      </body>
    </html>
  );
}
