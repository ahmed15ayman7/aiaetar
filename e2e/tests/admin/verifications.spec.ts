import { expect, test } from "@playwright/test";

import { signInAsCeo } from "../../support/session";

const API = process.env.API_URL ?? "http://127.0.0.1:5200";

test("the reports cards open the verifications page, which names the checked certificate, and the reports list", async ({ page }) => {
  test.setTimeout(120_000);
  await signInAsCeo(page);

  // A certificate checked twice on the public page, through the API the site calls.
  const issued: { id: string; serial: string; verifyUrl: string } = await page.evaluate(async () => {
    const list = await (await fetch("/api/backend/certificates?status=Issued&pageSize=1")).json();
    const details = await (await fetch(`/api/backend/certificates/${list.data.items[0].id}`)).json();
    return { id: details.data.id, serial: details.data.serial, verifyUrl: details.data.verifyUrl };
  });
  const code = issued.verifyUrl.split("/verify/")[1].replace(/\/+$/, "");
  for (let i = 0; i < 2; i++) expect((await page.request.get(`${API}/api/v1/public/verify/${code}`)).status()).toBe(200);

  await page.goto("/reports");
  await page.getByRole("link", { name: /عمليات تحقق/ }).click();
  await page.waitForURL(/\/reports\/verifications\?from=\d{4}-01-01$/);
  await expect(page.getByRole("heading", { name: "عمليات التحقق", level: 1 })).toBeVisible();

  const chart = page.getByRole("list", { name: "أكتر الشهادات اللي اتحقق منها" });
  await expect(chart.getByRole("link", { name: issued.serial })).toBeVisible();
  // The newest check is the first row of the log, and it names the certificate.
  await expect(page.locator("table tbody tr").first()).toContainText(issued.serial);

  await page.goto("/reports");
  await page.getByRole("link", { name: /بلاغات تحقق مفتوحة/ }).click();
  await page.waitForURL(/\/reports\/verification-reports\?status=New$/);
  await expect(page.getByRole("heading", { name: "بلاغات التحقق", level: 1 })).toBeVisible();
  await expect(page.getByRole("link", { name: "مستني", exact: true })).toHaveAttribute("aria-current", "page");
});
