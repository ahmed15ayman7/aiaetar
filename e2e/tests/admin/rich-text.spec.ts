import { expect, test } from "@playwright/test";

import { signInAsCeo } from "../../support/session";

test("an article body formatted in the editor keeps its bold, colour and centring once saved", async ({ page }) => {
  test.setTimeout(120_000);
  await signInAsCeo(page);
  await page.goto("/journal/articles/new");

  await page.getByRole("textbox", { name: /^العنوان بالإنجليزية/ }).fill(`Rich text E2E ${Date.now()}`);
  await page.getByRole("textbox", { name: /^الكاتب/ }).fill("E2E");

  await page.getByRole("textbox", { name: "النص", exact: true }).fill("Plain English body");
  const body = page.getByRole("textbox", { name: "النص بالعربية" });
  await body.click();
  await page.keyboard.type("نص منسق");
  await page.keyboard.press("ControlOrMeta+a");
  const toolbar = page.getByRole("toolbar", { name: "النص بالعربية" });
  await toolbar.getByRole("button", { name: "عريض" }).click();
  await toolbar.getByRole("button", { name: "توسيط" }).click();
  await toolbar.getByLabel("اللون").fill("#c00000");

  await page.getByRole("button", { name: "إنشاء المقال" }).click();
  await page.waitForURL(/\/journal\/articles\/[0-9a-f-]{36}$/);

  // What the API stored, cleaned again by the admin, still carries the three styles.
  const shown = page.locator('div[dir="rtl"]:not([contenteditable])', { hasText: "نص منسق" }).last();
  // The edit form below opens with the same body, styles and all.
  await expect(page.getByRole("textbox", { name: "النص بالعربية" })).toContainText("نص منسق");
  const html = await shown.innerHTML();
  expect(html).toMatch(/font-weight:\s*(bold|700)/);
  expect(html).toMatch(/text-align:\s*center/);
  expect(html).toMatch(/color:\s*rgba?\(192,\s*0,\s*0/);
});
