import { QrCode } from "lucide-react";
import { useId, type ReactNode } from "react";

// The design system's certificate (docs/design/prototype ds/bundle.js "CertificateTemplate"), class for class, for
// previews. The certificate is an Arabic document in every UI language, so its fixed wording stays in Arabic here,
// as in the prototype and the backend's PDF (CertificateHtmlBuilder).
const INSTITUTE = "المعهد الأمريكي للتعليم التطبيقي للبحوث السياحية والإدارية";
const DISCLAIMER = "مستند تأهيل / تدريب صادر عن AIAETAR وفق نطاقه المبيّن، ولا يُعد اعتمادًا حكوميًا أو شهادة مطابقة ISO صادرة عن جهة منح شهادات معتمدة.";
const STAMP: Record<string, string> = { revoked: "ملغاة", superseded: "إصدار أقدم", draft: "مسودة", suspended: "معلّقة", expired: "منتهية" };

// Diagonal gold and navy bands at the corners, the paper card, a gold rule and a navy hairline, and the micro-text line.
function ornament(family: "individual" | "institution", gid: string) {
  const W = 2970, H = 2100, ind = family === "individual";
  const met = ["#9a6c3a", "#ebd190", "#c4854a", "#f5e6b8", "#b98251"];
  const grad = `<linearGradient id="${gid}" x1="0" y1="0" x2="1" y2="1">${met.map((c, k) => `<stop offset="${k / (met.length - 1)}" stop-color="${c}"/>`).join("")}</linearGradient>`;
  const stripe = (d1: number, d2: number, fill: string) => `<polygon points="${d1},0 ${d2},0 0,${d2 * 0.72} 0,${d1 * 0.72}" fill="${fill}"/>`;
  const gold = `url(#${gid})`, navy = "#0c2c59", acc2 = "#c4854a";
  const tl = ind
    ? stripe(0, 360, gold) + stripe(360, 640, navy) + stripe(668, 712, gold) + stripe(740, 760, acc2)
    : stripe(0, 380, navy) + stripe(380, 600, gold) + stripe(628, 680, navy) + stripe(708, 730, acc2);
  const tr = `<polygon points="${W - 760},0 ${W},0 ${W},560" fill="${navy}"/><polygon points="${W - 860},0 ${W - 800},0 ${W},590 ${W},634" fill="${gold}"/>`;
  const micro = Array(40).join("AIAETAR · QMS · IMS · VERIFIED RECORD · ");
  const cx = 38, cy = 32, cw = W - 76, ch = H - 64, rot = `<g transform="rotate(180 ${W / 2} ${H / 2})">`;
  return `<svg class="ai-cert-orn" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" aria-hidden="true" xmlns="http://www.w3.org/2000/svg"><defs>${grad}` +
    `<filter id="${gid}s" x="-5%" y="-5%" width="110%" height="110%"><feDropShadow dx="0" dy="6" stdDeviation="10" flood-color="#0c1a33" flood-opacity=".22"/></filter>` +
    `<clipPath id="${gid}c"><rect x="${cx + 40}" y="${cy}" width="${cw - 80}" height="${ch}"/></clipPath></defs>` +
    `<rect width="${W}" height="${H}" fill="#eef1f5"/><g>${tl}</g>${rot}${tl}</g><g>${tr}</g>${rot}${tr}</g>` +
    `<rect x="${cx}" y="${cy}" width="${cw}" height="${ch}" fill="#fdfcf8" filter="url(#${gid}s)"/>` +
    `<rect x="${cx + 20}" y="${cy + 20}" width="${cw - 40}" height="${ch - 40}" fill="none" stroke="${gold}" stroke-width="6"/>` +
    `<rect x="${cx + 30}" y="${cy + 30}" width="${cw - 60}" height="${ch - 60}" fill="none" stroke="${navy}" stroke-width="1.5" opacity=".55"/>` +
    `<g clip-path="url(#${gid}c)"><text x="${W / 2}" y="${cy + ch - 22}" font-size="10" text-anchor="middle">${micro}</text></g></svg>`;
}

export type CertificateCell = { label: string; value: string; mono?: boolean };

export function CertificatePreview({ family = "individual", eyebrow, title, statement, name, lines, cells, number, issued, status, signs }: {
  family?: "individual" | "institution";
  eyebrow?: string;
  title: string;
  statement?: string;
  name: string;
  lines: { text: ReactNode; strong?: boolean }[];
  cells: CertificateCell[];
  number: string;
  issued: string;
  status?: keyof typeof STAMP;
  signs: [string, string][];
}) {
  const gid = `aicm${useId().replace(/[^a-zA-Z0-9]/g, "")}`;
  const stamp = status ? STAMP[status] : undefined;
  return (
    <article className={`ai-cert ai-cert-${family}`} dir="rtl" lang="ar" aria-label={`${title} – ${name}`} style={{ ["--wm-g" as string]: ".12", ["--wm-s" as string]: ".075" }}>
      <div className="ai-cert-ornw" dangerouslySetInnerHTML={{ __html: ornament(family, gid) }} />
      <div className="ai-cert-guil" style={{ backgroundImage: "url(/img/guilloche.png)" }} />
      <div className="ai-cert-wm" style={{ backgroundImage: "url(/seal.png)" }} />
      <div className="ai-cert-wm-text" aria-hidden>AIAETAR</div>
      <div className="ai-cert-body">
        <div className="ai-cert-logos">
          <div className="ai-cert-logo ai-cert-logo-empty" aria-hidden />
          <div className="ai-cert-logo main">
            {/* eslint-disable-next-line @next/next/no-img-element -- sized by the certificate's container units, not a fixed box */}
            <img src="/seal.png" alt="شارة AIAETAR" />
            <span>{INSTITUTE}</span>
          </div>
          <div className="ai-cert-logo ai-cert-logo-empty" aria-hidden />
        </div>
        <div className="ai-cert-head">
          {eyebrow ? <div className="ai-cert-eyebrow">{eyebrow}</div> : null}
          <h2 className="ai-cert-title">{title}</h2>
          <span className="ai-cert-div" aria-hidden><i /></span>
        </div>
        <div className="ai-cert-main">
          <div className="ai-cert-state">{statement}</div>
          <div className="ai-cert-name">{name}</div>
          {lines.map((l, k) => <div key={k} className={l.strong ? "ai-cert-strong" : "ai-cert-line"}>{l.text}</div>)}
          {cells.length ? (
            <div className="ai-cert-detrow">
              <div className="ai-cert-details">
                {cells.map((c) => <div key={c.label} className="ai-cert-cell"><i>{c.label}</i><b className={c.mono ? "m" : undefined}>{c.value}</b></div>)}
              </div>
            </div>
          ) : null}
        </div>
        <div className="ai-cert-note">{DISCLAIMER}</div>
        <div className="ai-cert-foot">
          <div className="ai-cert-id">
            {/* The verification code is reserved at approval: until then the QR is a placeholder. */}
            <div className="ai-cert-qr"><figure className="ai-qr ai-qr-missing" style={{ margin: 0 }}><div className="ai-qr-box"><QrCode className="ai-icon" aria-hidden /></div></figure></div>
            <div className="ai-cert-idt">
              <span className="scan">امسح للتحقق من الوثيقة</span>
              <span>رقم الشهادة: <b>{number}</b></span>
              <span>تاريخ الإصدار: <b>{issued}</b></span>
            </div>
          </div>
          {signs.slice(0, 2).map(([role, who], k) => (
            <div key={k} className="ai-cert-sign">
              {k === 1 ? <span className="ai-cert-stamp">مكان<br />الختم</span> : null}
              <div className="sigspace"><em>التوقيع</em></div>
              <hr />
              <b>{role}</b>
              <span>{who}</span>
            </div>
          ))}
        </div>
      </div>
      {stamp ? <div className={`ai-cert-void ai-cert-void-${status}`}><span>{stamp}</span></div> : null}
    </article>
  );
}
