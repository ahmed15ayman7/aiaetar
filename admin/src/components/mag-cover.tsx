import { useTranslations } from "next-intl";

// The prototype's issue cover (app.js "MagCover"): the cover photo under the masthead, or plain navy without one.
// A published cover is public; a draft's goes through the signed-in file route, which checks the reader's permission.
export function MagCover({ title, label, coverFileId, published }: { title: string; label: string; coverFileId?: string | null; published: boolean }) {
  const t = useTranslations("journal.cover");
  const src = coverFileId ? (published ? `/api/backend/public/magazine/assets/${coverFileId}` : `/api/backend/files/${coverFileId}`) : null;
  return (
    <div className="mcover sm" style={src ? { backgroundImage: `url(${src})` } : undefined}>
      <div className="mc-top">
        {/* eslint-disable-next-line @next/next/no-img-element -- a small static seal inside a CSS-sized cover */}
        <img src="/seal.png" alt="" />
        <div><b>AIAETAR</b><span>{t("masthead")}</span></div>
      </div>
      <div className="mc-ar">{t("arabicTitle")}</div>
      <div className="mc-bot"><b>{title}</b><span>{label}</span></div>
    </div>
  );
}
