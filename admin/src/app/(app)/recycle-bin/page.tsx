import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";

import { DataTable } from "@/components/data-table";
import { PageHead } from "@/components/ui";
import { dateTime } from "@/lib/format";
import { backendGet } from "@/lib/server/backend";
import { currentUser } from "@/lib/server/current-user";
import { BinActions } from "./bin-actions";

type Item = { kind: string; id: string; title: string; deletedAt: string };

// The CEO's recycle bin: every record a register deleted waits here, with no expiry, until it is restored or
// deleted for good with the 2FA code.
export default async function RecycleBinPage() {
  const me = await currentUser();
  if (!me.permissions.includes("records.recycle-bin")) notFound();
  const [t, nav, list] = await Promise.all([getTranslations("recycleBin"), getTranslations("nav"), backendGet<Item[]>("recycle-bin")]);
  const items = list.data ?? [];
  const kind = (k: string) => (t.has(`kinds.${k}`) ? t(`kinds.${k}`) : k);

  return (
    <div className="flex flex-col gap-6">
      <PageHead title={nav("recycleBin")} subtitle={t("subtitle")} />
      <DataTable
        tableId="/recycle-bin"
        label={nav("recycleBin")}
        title={<h2 className="ai-table-title">{nav("recycleBin")}<span className="ai-table-n ai-mono">{items.length}</span></h2>}
        empty={t("empty")}
        lead={1}
        columns={[t("kind"), t("record"), t("deletedAt")]}
        rows={items.map((x) => ({
          id: `${x.kind}-${x.id}`,
          actions: [{ kind: "custom", key: "bin", node: <BinActions kind={x.kind} id={x.id} title={x.title} /> }],
          texts: [kind(x.kind), x.title, dateTime(x.deletedAt)],
          cells: [
            <span key="k" className="text-ink-muted">{kind(x.kind)}</span>,
            <bdi key="t" className="font-semibold text-ink">{x.title}</bdi>,
            <bdi key="d" className="whitespace-nowrap font-mono text-[13px]">{dateTime(x.deletedAt)}</bdi>,
          ],
        }))}
      />
    </div>
  );
}
