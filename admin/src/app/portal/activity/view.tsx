"use client";

import { useTranslations } from "next-intl";

import { Card, Page, useDates, vars } from "@/components/portal/kit";
import { Pager } from "@/components/portal/pager";
import type { Paged, PortalActivity } from "@/lib/portal";

export function ActivityView({ activity }: { activity: Paged<PortalActivity> }) {
  const t = useTranslations("portal.activity");
  const names = useTranslations("portal");
  const { time } = useDates();
  return (
    <Page section="activity" title={t("title")} sub={t("sub")}>
      <Card title={t("all")}>
        {activity.items.length ? (
          <ol className="fp-flow">
            {activity.items.map((a, i) => <li key={a.id} style={vars({ "--n": i })}><b>{t(`did.${a.type}`, { subject: a.subject ?? "" })}</b><small>{a.name} · {names(`role.${a.role}`)} · {time(a.at)}</small></li>)}
          </ol>
        ) : <p className="fp-empty">{t("empty")}</p>}
        <Pager data={activity} />
      </Card>
    </Page>
  );
}
