"use client";

import { Check, Clock, Copy, RefreshCw, Upload } from "lucide-react";
import { useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { BadgeArt } from "@/components/badge-art";
import { useAction, useForm } from "@/components/form";
import { Btn, Card, Code, FileField, FileLink, FormFoot, Modal, Page, Tag, useDates, useNeedsFile, useOpen, vars } from "@/components/portal/kit";
import { useToast } from "@/components/ui/toast";
import { api } from "@/lib/api";
import { daysUntil, type PortalBadge, type PortalBadges, type PortalCondition } from "@/lib/portal";

const conditionTone = { Missing: "warn", Sent: "wait", Accepted: "ok" } as const;
const conditionIcon = { Missing: Upload, Sent: Clock, Accepted: Check } as const;

export function BadgesView({ facility, data, waiting }: { facility: string; data: PortalBadges; waiting: string[] }) {
  const t = useTranslations("portal.badges");
  const certificate = useTranslations("portal.status");
  const toast = useToast();
  const { date } = useDates();
  const [sending, setSending] = useState<{ badge: PortalBadge; condition: PortalCondition } | null>(null);
  const soon = data.badges.filter((b) => b.status === "Issued" && b.expiresAt && daysUntil(b.expiresAt) <= 60);
  const names = data.badges.filter((b) => b.status === "Issued").map((b) => b.typeName).join("، ");
  const wording = t("wording", { facility, badges: names });
  const copy = () => navigator.clipboard.writeText(wording).then(() => toast(t("copied")), () => toast(t("copyFailed"), "error"));
  return (
    <Page section="badges" title={t("title")} sub={t("sub")}>
      <section className="fp-card fp-bdg" aria-label={t("badges")}>
        {data.badges.map((b, i) => (
          <div key={b.id} style={vars({ "--n": i })}>
            <span className="fp-badge"><BadgeArt type={b.type} size={118} label={b.typeName} /></span>
            <div>
              <h3>{b.typeName}</h3>
              {b.status === "Issued" && b.expiresAt && daysUntil(b.expiresAt) <= 60 ? <Tag k="warn">{t("renewSoon")}</Tag> : <Tag k={b.status === "Issued" ? "ok" : ""}>{certificate(b.status)}</Tag>}
              {b.scope ? <small>{b.scope}</small> : null}
              {b.number ? b.verifyUrl ? <a className="fp-link" href={b.verifyUrl} target="_blank" rel="noreferrer"><Code>{b.number}</Code></a> : <Code>{b.number}</Code> : null}
              {b.expiresAt ? <small>{t("until", { date: date(b.expiresAt) })}</small> : null}
            </div>
          </div>
        ))}
        {data.badges.length ? null : <p className="fp-empty" style={{ gridColumn: "1 / -1" }}>{t("noBadges")}</p>}
      </section>
      <div className="fp-g32">
        <div className="fp-col">
          {soon.map((b) => <Renewal key={b.id} badge={b} sent={waiting.some((title) => title.includes(b.number ?? b.typeName))} upload={(condition) => setSending({ badge: b, condition })} />)}
          {soon.length ? null : <Card title={t("renewals")}><p className="fp-empty">{t("noRenewals")}</p></Card>}
        </div>
        <div className="fp-col">
          <Card title={t("certificates")}>
            <ul className="fp-list">
              {data.certificates.map((c) => (
                <li key={c.id}>
                  <div className="fp-grow"><b>{c.title}</b>{c.serial ? <small><Code>{c.serial}</Code></small> : null}<small>{t("issued", { date: date(c.issuedAt) })}{c.expiresAt ? ` · ${t("until", { date: date(c.expiresAt) })}` : ""}</small></div>
                  <Tag k={c.status === "Issued" ? "ok" : ""}>{certificate(c.status)}</Tag>
                  {c.hasFile ? <FileLink path={`certificates/${c.id}/file`}>{t("openFile")}</FileLink> : null}
                </li>
              ))}
              {data.certificates.length ? null : <li className="fp-empty">{t("noCertificates")}</li>}
            </ul>
          </Card>
          {names ? <Card title={t("allowed")} act={<Btn k="fp-s" icon={<Copy className="fp-i" />} onClick={() => void copy()}>{t("copy")}</Btn>}><div className="fp-pad"><p className="fp-note">{wording}</p><p className="fp-hint">{t("forbidden")}</p></div></Card> : null}
        </div>
      </div>
      {sending ? <Modal title={t("conditionTitle")} onClose={() => setSending(null)}><Condition {...sending} close={() => setSending(null)} /></Modal> : null}
    </Page>
  );
}

function Renewal({ badge, sent, upload }: { badge: PortalBadge; sent: boolean; upload: (condition: PortalCondition) => void }) {
  const t = useTranslations("portal.badges");
  const router = useRouter();
  const action = useAction();
  const { date } = useDates();
  const open = useOpen();
  const all = badge.conditions.length;
  const given = badge.conditions.filter((c) => c.state !== "Missing").length;
  // The request says which badge it is for by its number, which is how the page knows it was already sent.
  const send = () => action.run(() => api.post("portal/requests", { kind: "BadgeRenewal", title: t("requestTitle", { badge: badge.typeName, number: badge.number ?? badge.typeName }), details: null }), t("requestSent"), () => router.refresh());
  return (
    <Card title={t("renew", { badge: badge.typeName })} sub={t("renewSub", { date: date(badge.expiresAt) })}
      act={sent ? <Tag k="wait">{t("withInstitute")}</Tag> : open("requests") ? <Btn k="fp-p" icon={<RefreshCw className="fp-i" />} busy={action.busy} disabled={given < all || action.busy} onClick={() => void send()}>{t("sendRenewal")}</Btn> : null}>
      <div className="fp-prog"><span className="fp-bar"><i style={{ width: `${all ? (given / all) * 100 : 100}%`, background: "var(--c3)" }} /></span><b>{t("progress", { done: given, all })}</b></div>
      <ul className="fp-list">
        {badge.conditions.map((c, i) => {
          const Icon = conditionIcon[c.state];
          return (
            <li key={c.position} style={vars({ "--n": i })}>
              <span className={`fp-sq fp-${conditionTone[c.state]}`}><Icon className="fp-i" /></span><span className="fp-grow">{c.title}</span>
              {c.state === "Accepted" ? <small>{t("accepted")}</small> : <>{c.state === "Sent" ? <small>{t("waiting")}</small> : null}<Btn k="fp-s" onClick={() => upload(c)}>{c.state === "Sent" ? t("replace") : t("upload")}</Btn></>}
            </li>
          );
        })}
      </ul>
    </Card>
  );
}

function Condition({ badge, condition, close }: { badge: PortalBadge; condition: PortalCondition; close: () => void }) {
  const t = useTranslations("portal.badges");
  const router = useRouter();
  const needsFile = useNeedsFile();
  const form = useForm<PortalBadges>({ fields: ["file"], draft: false, success: t("conditionSent") });
  return (
    <form className="fp-body" noValidate onSubmit={form.handle(async (_, data) => needsFile(data) ?? api.upload(`portal/badges/${badge.id}/conditions/${condition.position}`, data), () => { close(); router.refresh(); })}>
      <p className="fp-note">{condition.title}</p>
      <FileField label={t("signedCopy")} {...form.field("file")} />
      <FormFoot busy={form.busy} failure={form.failure} submit={t("upload")} onCancel={close} />
    </form>
  );
}
