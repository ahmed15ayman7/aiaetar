import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";

import { Alert, PageHead } from "@/components/ui";
import { backendGet } from "@/lib/server/backend";
import { currentUser } from "@/lib/server/current-user";

import { IntegrationsPanel, type ApiClient, type ApiKey, type WebhookDelivery, type WebhookEndpoint } from "./integrations-panel";

// "التكامل": the parties that call the system with a key, the keys they hold, and what their webhooks received. Reading
// needs integrations.view; everything that changes needs integrations.manage, which is sensitive and needs 2FA, so the
// buttons are not even drawn for a role that lacks it.
export default async function IntegrationsPage() {
  const me = await currentUser();
  if (!me.permissions.includes("integrations.view")) notFound();

  const t = await getTranslations("settings");
  const canManage = me.permissions.includes("integrations.manage");

  const [clientsResult, hooksResult] = await Promise.all([
    backendGet<ApiClient[]>("integrations/clients"),
    backendGet<WebhookEndpoint[]>("integrations/webhooks"),
  ]);

  const head = <PageHead title={t("integrations.title")} subtitle={t("integrations.subtitle")} />;
  if (!clientsResult.success || !clientsResult.data || !hooksResult.success || !hooksResult.data) {
    return (
      <div className="flex flex-col gap-6">
        {head}
        <Alert>{t("integrations.loadFailed")}</Alert>
      </div>
    );
  }

  const clients = clientsResult.data;
  const hooks = hooksResult.data;
  const keys = await Promise.all(
    clients.map(async (client) => (await backendGet<ApiKey[]>(`integrations/clients/${client.id}/keys`)).data ?? []),
  );
  const deliveries = await Promise.all(
    hooks.map(async (hook) => (await backendGet<WebhookDelivery[]>(`integrations/webhooks/${hook.id}/deliveries?pageIndex=1&pageSize=20`)).data ?? []),
  );

  return (
    <div className="flex flex-col gap-6">
      {head}
      <IntegrationsPanel canManage={canManage} clients={clients} keys={keys} hooks={hooks} deliveries={deliveries} />
    </div>
  );
}
