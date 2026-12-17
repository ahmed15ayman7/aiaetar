import { expect, test } from "@playwright/test";

import { signInAsCeo } from "../../support/session";

test("the CEO records an expense, corrects it, and deletes it", async ({ page }) => {
  test.setTimeout(180_000);
  await signInAsCeo(page);
  await page.goto("/expenses");
  const description = `E2E stock ${Date.now()}`;

  await page.getByRole("button", { name: "مصروف جديد" }).click();
  const dialog = page.getByRole("dialog");
  await dialog.getByLabel("الوصف").fill(description);
  await dialog.getByLabel("المبلغ").fill("250");
  await dialog.getByLabel("الاستحقاق").fill("2030-01-15");
  await dialog.getByRole("button", { name: "مصروف جديد" }).click();
  const row = page.getByRole("row", { name: new RegExp(description) });
  await expect(row).toBeVisible();

  await row.getByRole("button", { name: "تعديل" }).click();
  await page.getByRole("dialog").getByLabel("المبلغ").fill("300");
  await page.getByRole("dialog").getByRole("button", { name: "حفظ" }).click();
  await expect(row).toContainText("300");

  await row.getByRole("button", { name: "مسح" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "أيوه، امسح" }).click();
  await expect(row).toHaveCount(0);
});

test("an issued certificate offers no delete button", async ({ page }) => {
  test.setTimeout(180_000);
  await signInAsCeo(page);
  await page.goto("/certificates?status=Issued");
  await page.locator("tbody tr a").first().click();
  await page.waitForLoadState("networkidle");
  await expect(page.getByRole("button", { name: "مسح", exact: true })).toHaveCount(0);
});

test("the CEO uploads a cover to a draft issue and the issue links it", async ({ page }) => {
  test.setTimeout(180_000);
  await signInAsCeo(page);
  const draft: string = await page.evaluate(async () => {
    const list = await (await fetch("/api/backend/magazine/issues?pageSize=100")).json();
    return list.data.items.find((x: { status: string }) => x.status !== "Published").id;
  });
  await page.goto(`/journal/issues/${draft}`);
  // A 1x1 PNG.
  const png = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==", "base64");
  await page.getByLabel("صورة الغلاف").setInputFiles({ name: "cover.png", mimeType: "image/png", buffer: png });
  await page.getByRole("button", { name: "حفظ", exact: true }).click();
  await expect(page.getByText("العدد اتحفظ.")).toBeVisible();
  await page.reload();
  // The cover's row comes before the PDF's in the details list.
  const link = page.getByRole("link", { name: "افتح الملف" }).first();
  await expect(link).toBeVisible();
  const href = (await link.getAttribute("href"))!;
  expect(await page.evaluate(async (url) => (await fetch(url)).headers.get("content-type"), href)).toContain("image/png");
});
