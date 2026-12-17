import { expect, test } from "@playwright/test";

import { EDITOR, PASSWORD } from "../../support/session";

test("an editor adds a passkey and then signs in with it alone", async ({ page, context, baseURL }) => {
  test.setTimeout(120_000);
  // A passkey can't belong to an IP address, so this test runs on localhost (the stack accepts it: Passkeys__*).
  const ADMIN = `http://localhost:${new URL(baseURL!).port}`;
  // Chromium's virtual authenticator: a platform passkey that always passes the fingerprint check.
  const cdp = await context.newCDPSession(page);
  await cdp.send("WebAuthn.enable");
  await cdp.send("WebAuthn.addVirtualAuthenticator", {
    options: { protocol: "ctap2", transport: "internal", hasResidentKey: true, hasUserVerification: true, isUserVerified: true, automaticPresenceSimulation: true },
  });

  await page.goto(`${ADMIN}/login`);
  await page.waitForLoadState("networkidle");
  await page.locator("input[name=email]").fill(EDITOR);
  await page.locator("input[name=password]").fill(PASSWORD);
  await page.locator("button[type=submit]").click();
  await expect(page).toHaveURL(`${ADMIN}/`);

  await page.goto(`${ADMIN}/passkeys`);
  await page.getByRole("button", { name: "ضيف مفتاح مرور" }).click();
  await page.getByLabel("الاسم").fill("E2E laptop");
  await page.getByLabel("كلمة السر الحالية").fill(PASSWORD);
  await page.getByRole("button", { name: "ضيف مفتاح مرور" }).click();
  await expect(page.getByText("E2E laptop")).toBeVisible();

  // Signed out, the login page signs in with the passkey: no email, no password.
  await context.clearCookies();
  await page.goto(`${ADMIN}/login`);
  await page.waitForLoadState("networkidle");
  await page.getByRole("button", { name: "ادخل بمفتاح المرور" }).click();
  await expect(page).toHaveURL(`${ADMIN}/`);

  // Removed again, so the next run starts from no passkeys.
  await page.goto(`${ADMIN}/passkeys`);
  await page.getByRole("button", { name: "شيل E2E laptop" }).click();
  await expect(page.getByText("مفيش مفاتيح مرور لسه.")).toBeVisible();
});

test("on a phone the login page offers the passkey before the password", async ({ browser, baseURL }) => {
  const phone = await browser.newContext({ baseURL, locale: "ar-EG", viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  const page = await phone.newPage();
  await page.goto("/login");
  await page.waitForLoadState("networkidle");
  const passkey = page.getByRole("button", { name: "ادخل بمفتاح المرور" });
  const signIn = page.getByRole("button", { name: "دخول", exact: true });
  await expect(passkey).toBeVisible();
  expect((await passkey.boundingBox())!.y).toBeLessThan((await signIn.boundingBox())!.y);
  await phone.close();
});
