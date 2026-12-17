import QRCode from "qrcode";

// The QR from the institute's system design (docs/design/design-system/components/QRCode): navy modules on white,
// rounded finder eyes with gold-deep centres, the seal in the middle, the verification code under it. Error
// correction is level H, which is what lets the seal cover the middle of the code and still scan.
const NAVY = "#0c2c59";
const GOLD_DEEP = "#9a6c3a";
const QUIET_ZONE = 4; // modules of white the code needs around it, as in the design

const XML: Record<string, string> = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&apos;" };
const escapeXml = (s: string) => s.replace(/[&<>"']/g, (c) => XML[c] ?? c);

export type QrSvgOptions = {
  /** the full verification URL, e.g. https://aiaetar.com/ar/verify/K7Q2-9XMA */
  value: string;
  /** the seal drawn in the middle of the code */
  logoSrc?: string;
  /** square corners, for print; the screen version has rounded ones */
  square?: boolean;
  label?: string;
};

/** The design's QR as SVG markup. Pure, so the same string can be rendered and decoded in a test. */
export function qrSvgMarkup({ value, logoSrc, square = false, label = "QR code to verify the document" }: QrSvgOptions): string {
  const qr = QRCode.create(value, { errorCorrectionLevel: "H" });
  const n = qr.modules.size;
  const modules = qr.modules.data;
  const size = n + QUIET_ZONE * 2;

  // The seal covers a quarter of the code's width. It is kept an even/odd match with the matrix so it lands dead
  // centre on whole modules rather than half a module off.
  let seal = 0;
  if (logoSrc) {
    seal = Math.max(5, Math.round(n * 0.24));
    if (seal % 2 !== n % 2) seal += 1;
  }
  const sealStart = (n - seal) / 2;

  const inEye = (r: number, c: number) => (r < 7 && c < 7) || (r < 7 && c >= n - 7) || (r >= n - 7 && c < 7);
  const underSeal = (r: number, c: number) =>
    seal > 0 && r >= sealStart - 1 && r <= sealStart + seal && c >= sealStart - 1 && c <= sealStart + seal;

  let d = "";
  for (let r = 0; r < n; r++)
    for (let c = 0; c < n; c++)
      if (modules[r * n + c] && !inEye(r, c) && !underSeal(r, c)) d += `M${c + QUIET_ZONE} ${r + QUIET_ZONE}h1v1h-1z`;

  const eyes = [
    [0, 0],
    [0, n - 7],
    [n - 7, 0],
  ]
    .map(([r, c]) => {
      const x = c + QUIET_ZONE;
      const y = r + QUIET_ZONE;
      return (
        `<g><rect x="${x + 0.5}" y="${y + 0.5}" width="6" height="6" rx="1.7" fill="none" stroke="${NAVY}" stroke-width="1"/>` +
        `<rect x="${x + 2}" y="${y + 2}" width="3" height="3" rx="0.9" fill="${GOLD_DEEP}"/></g>`
      );
    })
    .join("");

  const sealMarkup = seal
    ? `<rect x="${sealStart + QUIET_ZONE - 0.6}" y="${sealStart + QUIET_ZONE - 0.6}" width="${seal + 1.2}" height="${seal + 1.2}" rx="${(seal + 1.2) / 2}" fill="#ffffff"/>` +
      `<image href="${escapeXml(logoSrc!)}" x="${sealStart + QUIET_ZONE}" y="${sealStart + QUIET_ZONE}" width="${seal}" height="${seal}" preserveAspectRatio="xMidYMid meet"/>`
    : "";

  return (
    `<svg class="qr" viewBox="0 0 ${size} ${size}" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${escapeXml(label)}">` +
    `<rect width="${size}" height="${size}" rx="${square ? 0 : 2}" fill="#ffffff"/>` +
    `<path d="${d}" fill="${NAVY}" shape-rendering="crispEdges"/>` +
    eyes +
    sealMarkup +
    `</svg>`
  );
}

export type QrCodeProps = QrSvgOptions & { caption?: string | null; className?: string };

/** The design's QR with its verification code underneath. */
export function QrCode({ caption, className, ...svg }: QrCodeProps) {
  return (
    <figure className={`m-0 flex flex-col items-center gap-1.5 ${className ?? ""}`}>
      <div className="w-full [&>svg]:block [&>svg]:h-auto [&>svg]:w-full" dangerouslySetInnerHTML={{ __html: qrSvgMarkup(svg) }} />
      {caption ? (
        <figcaption className="text-center font-mono text-[12px] leading-4 text-ink-muted" dir="ltr">
          {caption}
        </figcaption>
      ) : null}
    </figure>
  );
}
