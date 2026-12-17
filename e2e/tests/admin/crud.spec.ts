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
