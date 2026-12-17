import { expect, test } from "@playwright/test";

import { ceoCode, signInAsCeo } from "../../support/session";

test("the CEO records an expense, corrects it, deletes it, restores it from the bin and deletes it for good", async ({ page }) => {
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

  // Edit, mark paid and delete live in the row's ⋮ menu.
  await row.getByRole("button", { name: "إجراءات الصف" }).click();
  await page.getByRole("menuitem", { name: "تعديل" }).click();
  await page.getByRole("dialog").getByLabel("المبلغ").fill("300");
  await page.getByRole("dialog").getByRole("button", { name: "حفظ" }).click();
  await expect(row).toContainText("300");

  await page.keyboard.press("Escape");
  await row.getByRole("button", { name: "إجراءات الصف" }).click();
  await page.getByRole("menuitem", { name: "مسح" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "أيوه، امسح" }).click();
  await expect(row).toHaveCount(0);

  // It waits in the recycle bin: restored, it is back in the register.
  await page.goto("/recycle-bin");
  const binned = page.getByRole("row", { name: new RegExp(description) });
  await binned.getByRole("button", { name: "إجراءات الصف" }).click();
  await page.getByRole("menuitem", { name: "رجّعه" }).click();
  await expect(binned).toHaveCount(0);
  await page.goto("/expenses");
  await expect(row).toBeVisible();

  // Deleted again, then deleted for good from the bin with the 2FA code.
  await row.getByRole("button", { name: "إجراءات الصف" }).click();
  await page.getByRole("menuitem", { name: "مسح" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "أيوه، امسح" }).click();
  await expect(row).toHaveCount(0);
  await page.goto("/recycle-bin");
  await binned.getByRole("button", { name: "إجراءات الصف" }).click();
  await page.getByRole("menuitem", { name: "امسح نهائيًا" }).click();
  await page.getByRole("dialog").getByLabel("كود التحقق بخطوتين").fill(await ceoCode(page));
  await page.getByRole("dialog").getByRole("button", { name: "امسح نهائيًا" }).click();
  await expect(binned).toHaveCount(0);
});

test("an issued certificate offers no delete button", async ({ page }) => {
  test.setTimeout(180_000);
  await signInAsCeo(page);
  await page.goto("/certificates?status=Issued");
  await page.locator("tbody tr a").first().click();
  await page.waitForLoadState("networkidle");
  await expect(page.getByRole("button", { name: "مسح", exact: true })).toHaveCount(0);
});

test("the CEO uploads a cover and a PDF to a draft issue and the issue links both", async ({ page }) => {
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
  const pdf = Buffer.from("%PDF-1.4\n1 0 obj<</Type/Catalog/Pages 2 0 R>>endobj 2 0 obj<</Type/Pages/Kids[]/Count 0>>endobj\ntrailer<</Root 1 0 R>>\n%%EOF\n");
  await page.getByLabel("ملف العدد PDF").setInputFiles({ name: "issue.pdf", mimeType: "application/pdf", buffer: pdf });
  await page.getByRole("button", { name: "حفظ", exact: true }).click();
  await expect(page.getByText("العدد اتحفظ.")).toBeVisible();
  await page.reload();
  // The cover's row comes before the PDF's in the details list.
  const link = page.getByRole("link", { name: "افتح الملف" }).first();
  await expect(link).toBeVisible();
  const types = await page.evaluate(async (urls) => Promise.all(urls.map(async (url) => (await fetch(url!)).headers.get("content-type"))),
    await page.getByRole("link", { name: "افتح الملف" }).evaluateAll((links) => links.map((a) => a.getAttribute("href"))));
  expect(types[0]).toContain("image/png");
  expect(types[1]).toContain("application/pdf");
});
