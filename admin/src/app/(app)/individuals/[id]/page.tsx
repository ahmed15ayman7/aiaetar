import { Mail, Pencil } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";

import { RecordHistory } from "@/components/record-history";
import { Card, Detail, PageHead, StatusBadge, buttonClass } from "@/components/ui";
import { day } from "@/lib/format";
import { backendGet } from "@/lib/server/backend";
import { currentUser } from "@/lib/server/current-user";
import { inTestEnvironment } from "@/lib/server/environment";
import { PromoteButton } from "@/components/promote-button";
import { Reveal } from "./reveal";
import { DeleteButton } from "@/components/delete-button";

// The detail rows are data for <Detail>, which keys each row when it renders it.
/* eslint-disable react/jsx-key */

type Role = { role: string; specialty?: string | null; specialtyAr?: string | null; bio?: string | null; bioAr?: string | null };
type Details = {
  id: string; displayName: string; fullName: string; fullNameAr?: string | null; idDocumentType: string; idNumberMasked: string; nationality: string;
  gender?: string | null; birthDate?: string | null; phoneMasked?: string | null; email?: string | null; isComplete: boolean; roles: Role[]; createdAt: string;
};
type Enrollment = { id: string; cohortCode: string; programTitle: string; status: string; paymentStatus: string; amountDue: number; discountAmount: number; createdAt: string };

// One person's profile (prototype ProfilePage): identity with masked data, contact, trainer profile, programmes.
export default async function PersonPage({ params }: { params: Promise<{ id: string }> }) {
  const me = await currentUser();
  if (!me.permissions.includes("people.view")) notFound();
  const sensitive = me.permissions.includes("people.view-sensitive");

  const { id } = await params;
  const [t, nav, result, enrollments, inTest] = await Promise.all([
    getTranslations("people"),
    getTranslations("nav"),
    backendGet<Details>(`people/${id}`),
    backendGet<{ items: Enrollment[] }>(`enrollments?personId=${id}&pageSize=50`),
    inTestEnvironment(),
  ]);
  if (!result.success || !result.data) notFound();
  const p = result.data;
  const trainer = p.roles.find((r) => r.role === "Trainer");
  const other = p.fullNameAr && p.fullNameAr !== p.displayName ? p.fullNameAr : p.fullName !== p.displayName ? p.fullName : null;
  const money = (n: number) => `${n.toLocaleString("en-US")} ${t("egp")}`;

  return (
    <>
      <PageHead title={p.displayName} crumbs={[[nav("home"), "/"], [nav("individuals"), "/individuals"], [p.displayName]]}>
        {me.permissions.includes("people.manage") && sensitive ? (
          <Link href={`/individuals/${p.id}/edit`} className={buttonClass("navy")}><Pencil size={16} aria-hidden />{t("editTitle")}</Link>
        ) : null}
        {me.permissions.includes("people.manage") && inTest ? <PromoteButton kind="people" id={p.id} /> : null}
        {me.permissions.includes("people.manage") ? <DeleteButton path={`people/${p.id}`} back="/individuals" /> : null}
      </PageHead>

      <section className="pf-head enter">
        <div className="pf-avw"><span className="av lg" aria-hidden>{p.displayName.trim().charAt(0)}</span></div>
        <div className="pf-id">
          <div className="ai-row">
            <h2>{p.displayName}</h2>
            <StatusBadge status={p.isComplete ? "Active" : "Draft"} label={t(p.isComplete ? "complete" : "incomplete")} />
          </div>
          {other ? <p className="pf-other">{other}</p> : null}
          <p className="pf-sub">{p.roles.map((r) => t(`roles.${r.role}`)).join(" · ")}</p>
        </div>
        <div className="pf-contact">
          {p.email ? <a className="pf-c" href={`mailto:${p.email}`}><Mail className="ai-icon" aria-hidden /><span className="ai-mono" dir="ltr">{p.email}</span></a> : null}
        </div>
      </section>

      <div className="grid-2">
        <div className="stack">
          <Card title={t("identity")}>
            <Detail
              items={[
                [t("fullNameAr"), p.fullNameAr ? <span dir="rtl">{p.fullNameAr}</span> : null],
                [t("fullName"), <span dir="ltr">{p.fullName}</span>],
                [t(`idTypes.${p.idDocumentType}`), sensitive ? <Reveal id={p.id} masked={p.idNumberMasked} field="idNumber" /> : <bdi className="ai-mono" dir="ltr">{p.idNumberMasked}</bdi>],
                [t("nationality"), <span className="ai-mono">{p.nationality}</span>],
                [t("gender"), p.gender ? t(`genders.${p.gender}`) : null],
                [t("birthDate"), p.birthDate ? <span className="ai-mono">{p.birthDate}</span> : null],
              ]}
            />
          </Card>
          <Card title={t("contact")}>
            <Detail
              items={[
                [t("phone"), p.phoneMasked ? (sensitive ? <Reveal id={p.id} masked={p.phoneMasked} field="phone" /> : <bdi className="ai-mono" dir="ltr">{p.phoneMasked}</bdi>) : null],
                [t("email"), p.email ? <bdi>{p.email}</bdi> : null],
              ]}
            />
          </Card>
          {trainer ? (
            <Card title={t("trainerProfile")}>
              {trainer.bioAr || trainer.bio ? <p className="pf-bio">{trainer.bioAr || trainer.bio}</p> : null}
              <Detail items={[[t("specialtyAr"), trainer.specialtyAr], [t("specialty"), trainer.specialty]]} />
            </Card>
          ) : null}
        </div>
        <div className="stack">
          <Card title={t("programmes")} extra={<span className="count-pill">{enrollments.data?.items.length ?? 0}</span>}>
            {enrollments.data?.items.length ? (
              <div className="ai-table-scroll">
                <table className="w-full">
                  <thead><tr>{[t("cohort"), t("status"), t("payment"), t("due")].map((h) => <th key={h} scope="col">{h}</th>)}</tr></thead>
                  <tbody>
                    {enrollments.data.items.map((e) => (
                      <tr key={e.id}>
                        <td><b>{e.programTitle}</b><div className="ai-mono small muted">{e.cohortCode} · {day(e.createdAt)}</div></td>
                        <td>{t(`enrollment.${e.status}`)}</td>
                        <td>{t(`paymentState.${e.paymentStatus}`)}</td>
                        <td className="ai-mono">{money(e.amountDue - e.discountAmount)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <p className="muted small" style={{ margin: 0 }}>{t("noProgrammes")}</p>
            )}
          </Card>
          {me.permissions.includes("audit.view") ? <RecordHistory entity="Person" id={p.id} /> : null}
        </div>
      </div>
    </>
  );
}
