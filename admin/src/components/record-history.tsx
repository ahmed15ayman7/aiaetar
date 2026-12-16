import { getTranslations } from "next-intl/server";

import { Card } from "@/components/ui";
import { dateTime } from "@/lib/format";
import { backendGet } from "@/lib/server/backend";

type Entry = { id: string; at: string; actorName?: string | null; action: string; changes: Record<string, unknown> };

// A record's own "سجل التغييرات" card (prototype RecordTimeline), read from the audit log by entity and id.
// Only for holders of audit.view; the caller checks that.
export async function RecordHistory({ entity, id }: { entity: string; id: string }) {
  const [t, list] = await Promise.all([getTranslations("audit"), backendGet<{ items: Entry[] }>(`audit?entity=${entity}&entityId=${id}&pageSize=20`)]);
  const items = list.data?.items ?? [];
  const label = (key: string) => (t.has(`actions.${key}`) ? t(`actions.${key}`) : key);
  return (
    <Card title={t("history")}>
      {items.length === 0 ? (
        <p className="muted small" style={{ margin: 0 }}>{t("empty")}</p>
      ) : (
        <ol className="ai-timeline">
          {items.map((e) => (
            <li key={e.id} className={`ai-tl-item ai-tl-${e.action === "Created" ? "issue" : "edit"}`}>
              <span className="ai-tl-dot" aria-hidden />
              <div>
                <div className="ai-tl-head">
                  <b>{label(e.action)}</b>
                  <time className="ai-mono">{dateTime(e.at)}</time>
                </div>
                <div className="ai-tl-actor">
                  {e.actorName ?? t("system")}
                  {Object.keys(e.changes ?? {}).length ? <span className="muted"> · {Object.keys(e.changes).join("، ")}</span> : null}
                </div>
              </div>
            </li>
          ))}
        </ol>
      )}
    </Card>
  );
}
