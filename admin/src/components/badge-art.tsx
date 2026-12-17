// The prototype's qualification badge (app.js "BadgeArt"): drawn, not an image, so every field gets its colour and
// standard from the same artwork. Decorative beside the facility's name, so the label is optional.
const FIELDS: Record<string, { std: string; color: string }> = {
  Ims: { std: "IMS", color: "#072448" },
  Iso9001: { std: "ISO 9001", color: "#0A4096" },
  Iso14001: { std: "ISO 14001", color: "#086038" },
  Iso45001: { std: "ISO 45001", color: "#BA4E0C" },
  Iso22000: { std: "ISO 22000", color: "#8E1A2E" },
  QualificationCompleted: { std: "COMPLETED", color: "#072448" },
};
const GOLD = "#CDA637";
const LIGHT = "#EED669";
const font = { fontFamily: "var(--font-cairo), Cairo, sans-serif" };

// The laurel: nine leaves a side around the medal.
const leaves = Array.from({ length: 9 }, (_, i) => [130 + i * 13, 50 - i * 13]).flat().map((deg) => {
  const a = (deg * Math.PI) / 180;
  return { deg, x: (100 + 88 * Math.cos(a)).toFixed(1), y: (104 + 88 * Math.sin(a)).toFixed(1) };
});

export function BadgeArt({ type, size = 96, label }: { type: string; size?: number; label?: string }) {
  const f = FIELDS[type] ?? FIELDS.Ims;
  return (
    <svg className="badge-art" viewBox="0 0 200 232" width={size} height={size * 1.16} role={label ? "img" : undefined} aria-label={label} aria-hidden={label ? undefined : true}>
      <g>
        {leaves.map((l) => <ellipse key={`${l.deg}`} cx={l.x} cy={l.y} rx={9} ry={4} fill={GOLD} transform={`rotate(${l.deg + 90} ${l.x} ${l.y})`} />)}
      </g>
      <path d="M78 22 L86 6 L94 18 L100 2 L106 18 L114 6 L122 22 Z" fill={GOLD} />
      <rect x={78} y={21} width={44} height={6} rx={2} fill={LIGHT} />
      <circle cx={100} cy={104} r={76} fill={GOLD} />
      <circle cx={100} cy={104} r={70} fill={f.color} />
      <circle cx={100} cy={104} r={62} fill="none" stroke={LIGHT} strokeWidth={1.4} strokeDasharray="2 3" />
      <text x={100} y={76} textAnchor="middle" fill={LIGHT} fontSize={11} fontWeight={700} letterSpacing={2} style={font}>AIAETAR</text>
      <text x={100} y={112} textAnchor="middle" fill="#fff" fontSize={f.std.length > 6 ? 21 : 30} fontWeight={800} style={font}>{f.std}</text>
      <text x={100} y={132} textAnchor="middle" fill={LIGHT} fontSize={9} fontWeight={600} letterSpacing={1.5} style={font}>
        {type === "QualificationCompleted" ? "QUALIFICATION" : "QUALIFIED"}
      </text>
      <path d="M18 170 L182 170 L172 184 L182 198 L18 198 L28 184 Z" fill={GOLD} />
      <path d="M30 172 L170 172 L170 196 L30 196 Z" fill={LIGHT} />
      <text x={100} y={188} textAnchor="middle" fill="#0c1a33" fontSize={8.4} fontWeight={800} letterSpacing={0.4} textLength={132} lengthAdjust="spacingAndGlyphs" style={font}>
        QUALIFIED THROUGH AIAETAR
      </text>
    </svg>
  );
}
