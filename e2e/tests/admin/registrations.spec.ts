import { readFileSync } from "node:fs";

import { expect, test } from "@playwright/test";

import { ceoCode, signInAsCeo } from "../../support/session";

const WEB_URL = process.env.WEB_URL ?? "http://127.0.0.1:3000";

// The site writes the registration's lines and the API reads them back into columns: this is the one place both run.
test("a diploma registration from the site is listed apart and downloads as Excel", async ({ page, browser }) => {
  const name = `E2E Trainee ${Date.now()}`;
  const visitor = await (await browser.newContext({ baseURL: WEB_URL })).newPage();
  await visitor.goto("/register/ims", { waitUntil: "networkidle" });
  const form = visitor.locator("#register");
  for (const [field, value] of Object.entries({ name, email: "trainee@example.com", phone: "+201000000002", country: "Egypt", jobTitle: "QA officer" }))
    await form.locator(`[name=${field}]`).fill(value);
  await form.getByRole("button", { name: "Send registration" }).click();
  await expect(visitor.getByText("Your registration has been received")).toBeVisible();
  await visitor.context().close();

  await signInAsCeo(page);
  await page.goto("/settings/messages");
  await page.getByRole("link", { name: "تسجيلات الدبلومة" }).click();
  await expect(page).toHaveURL(/kind=registration/);
  await expect(page.locator("tbody tr", { hasText: name })).toBeVisible();

  await page.getByRole("button", { name: "تنزيل التسجيلات Excel" }).click();
  await page.locator("input[name=code]").fill(await ceoCode(page));
  const [download] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: "تصدير", exact: true }).click()]);
  expect(download.suggestedFilename()).toMatch(/^registrations-.*\.xlsx$/);
  expect(readFileSync(await download.path()).subarray(0, 2).toString()).toBe("PK");
});
