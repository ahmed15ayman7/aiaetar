import { expect, test } from "@playwright/test";

import { signInAsCeo } from "../../support/session";

const WEB = process.env.WEB_URL ?? "http://127.0.0.1:3000";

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
  // From the list, by mouse: the selection in the page has to survive it.
  await toolbar.getByLabel("اللون").click();
  await page.locator("#picker-popup").getByRole("option", { name: "أحمر" }).click();

  await page.getByRole("button", { name: "إنشاء المقال" }).click();
  await page.waitForURL(/\/journal\/articles\/[0-9a-f-]{36}$/);

  // What the API stored, cleaned again by the admin, still carries the three styles.
  const shown = page.locator('div[dir="rtl"]:not([contenteditable])', { hasText: "نص منسق" }).last();
  // The edit form below opens with the same body, styles and all.
  await expect(page.getByRole("textbox", { name: "النص بالعربية" })).toContainText("نص منسق");
  const html = await shown.innerHTML();
  expect(html).toMatch(/font-weight:\s*(bold|700)/);
  expect(html).toMatch(/text-align:\s*center/);
  expect(html).toMatch(/color:\s*rgba?\(180,\s*35,\s*24/);

  // Published, the public article page shows the same styles.
  await page.getByRole("button", { name: "نشر المقال" }).click();
  await expect(page.getByText("منشور").first()).toBeVisible({ timeout: 15_000 });
  const slug = (await page.locator("span.font-mono[dir=ltr]").first().textContent())?.trim();
  await page.goto(`${WEB}/magazine/articles/${slug}`);
  const published = page.locator("span", { hasText: "نص منسق" }).last();
  await expect(published).toHaveCSS("color", "rgb(180, 35, 24)");
  await expect(published).toHaveCSS("font-weight", "700");
});

test("discarding a new article's draft empties the editor too", async ({ page }) => {
  test.setTimeout(120_000);
  await signInAsCeo(page);
  await page.goto("/journal/articles/new");
  const body = page.getByRole("textbox", { name: "النص بالعربية" });
  await body.click();
  await page.keyboard.type("مسودة المحرر");
  await page.reload();
  await expect(body).toContainText("مسودة المحرر");
  await page.getByRole("button", { name: "امسحها" }).click();
  await expect(body).toHaveText("");
});
