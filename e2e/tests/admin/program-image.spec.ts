import { expect, test } from "@playwright/test";

import { signInAsCeo } from "../../support/session";

// A 1x1 PNG.
const PNG = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==", "base64");

test("a programme's picture is uploaded from its edit screen and shown after a reload", async ({ page }) => {
  test.setTimeout(120_000);
  await signInAsCeo(page);
  await page.goto("/programs");
  const hrefs = await page.locator('a[href^="/programs/"]').evaluateAll((links) => links.map((a) => a.getAttribute("href") ?? ""));
  const programme = hrefs.find((href) => /^\/programs\/[0-9a-f-]{36}$/.test(href));
  await page.goto(`${programme}/edit`);

  const link = page.getByRole("textbox", { name: /^رابط الصورة/ });
  const original = await link.inputValue();
  await page.getByLabel(/^ارفع صورة/).setInputFiles({ name: "course.png", mimeType: "image/png", buffer: PNG });
  await expect(page.getByText(/اتحفظ تلقائيًا/)).toBeVisible({ timeout: 15_000 });
  await expect(link).toHaveValue(/\/api\/v1\/public\/programs\/images\/[0-9a-f-]{36}$/);

  await page.reload();
  const picture = page.getByRole("img", { name: "صورة البرنامج" });
  await expect(picture).toBeVisible();
  expect(await picture.evaluate((img: HTMLImageElement) => img.naturalWidth)).toBe(1);

  // Back to what the seed had, so the public catalogue other tests read is unchanged.
  await link.fill(original);
  await expect(page.getByText(/اتحفظ تلقائيًا/)).toBeVisible({ timeout: 15_000 });
});
