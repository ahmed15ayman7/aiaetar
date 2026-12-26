import { readFileSync } from "node:fs";

import { expect, test } from "@playwright/test";

import { CEO, PASSWORD, ceoCode, signInAsCeo } from "../../support/session";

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

  // Answered from the list itself.
  const row = page.locator("tbody tr", { hasText: name });
  await row.getByRole("button", { name: "علّم إنها اتعالجت" }).click();
  await expect(row).toContainText("اتعالجت");
});

// Both screens draw the same button: the registrations with a passkey, the certificates with the code.
test("an export asks in a dialog and takes a passkey instead of the code", async ({ page, context, baseURL }) => {
  test.setTimeout(120_000);
  const ADMIN = `http://localhost:${new URL(baseURL!).port}`; // a passkey can't belong to an IP address
  const cdp = await context.newCDPSession(page);
  await cdp.send("WebAuthn.enable");
  await cdp.send("WebAuthn.addVirtualAuthenticator", {
    options: { protocol: "ctap2", transport: "internal", hasResidentKey: true, hasUserVerification: true, isUserVerified: true, automaticPresenceSimulation: true },
  });
  await page.goto(`${ADMIN}/login`, { waitUntil: "networkidle" });
  await page.locator("input[name=email]").fill(CEO);
  await page.locator("input[name=password]").fill(PASSWORD);
  await page.locator("button[type=submit]").click();
  await page.locator("input[name=code]").fill(await ceoCode(page));
  await page.locator("button[type=submit]").click();
  await expect(page).toHaveURL(`${ADMIN}/`);

  // Without a passkey on the account, only the code is offered.
  const dialog = page.getByRole("dialog");
  await page.goto(`${ADMIN}/certificates`, { waitUntil: "networkidle" });
  await page.getByRole("button", { name: "تصدير Excel" }).click();
  await expect(dialog.locator("input[name=code]")).toBeFocused();
  await expect(dialog.getByRole("button", { name: "بمفتاح المرور" })).toHaveCount(0);
  await dialog.locator("input[name=code]").fill(await ceoCode(page));
  const [certificates] = await Promise.all([page.waitForEvent("download"), dialog.getByRole("button", { name: "تصدير", exact: true }).click()]);
  expect(certificates.suggestedFilename()).toMatch(/\.xlsx$/);
  await expect(dialog).toBeHidden();

  await page.goto(`${ADMIN}/passkeys`, { waitUntil: "networkidle" });
  await page.getByRole("button", { name: "ضيف مفتاح مرور" }).click();
  await page.getByLabel("الاسم").fill("E2E export");
  await page.getByLabel("كلمة السر الحالية").fill(PASSWORD);
  await page.getByRole("button", { name: "ضيف مفتاح مرور" }).click();
  await expect(page.getByText("E2E export")).toBeVisible();

  await page.goto(`${ADMIN}/settings/messages`, { waitUntil: "networkidle" });
  await page.getByRole("button", { name: "تنزيل التسجيلات Excel" }).click();
  const [registrations] = await Promise.all([page.waitForEvent("download"), dialog.getByRole("button", { name: "بمفتاح المرور" }).click()]);
  expect(registrations.suggestedFilename()).toMatch(/^registrations-.*\.xlsx$/);
  await expect(dialog).toBeHidden();

  // Removed again, so the next run starts from no passkeys.
  await page.goto(`${ADMIN}/passkeys`, { waitUntil: "networkidle" });
  await page.getByRole("button", { name: "شيل E2E export" }).click();
  await expect(page.getByText("مفيش مفاتيح مرور لسه.")).toBeVisible();
});
