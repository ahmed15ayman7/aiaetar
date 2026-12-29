import { expect, test } from "@playwright/test";

import { EDITOR, PASSWORD, signInAsCeo } from "../../support/session";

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

test.describe("confirming with a passkey", () => {
  test.use({ baseURL: `http://localhost:${new URL(process.env.ADMIN_URL ?? "http://127.0.0.1:3001").port}` });

  test("the CEO approves a document they prepared with a passkey instead of the code", async ({ page, context }) => {
    test.setTimeout(120_000);
    const cdp = await context.newCDPSession(page);
    await cdp.send("WebAuthn.enable");
    await cdp.send("WebAuthn.addVirtualAuthenticator", {
      options: { protocol: "ctap2", transport: "internal", hasResidentKey: true, hasUserVerification: true, isUserVerified: true, automaticPresenceSimulation: true },
    });
    await signInAsCeo(page);

    // A draft of their own, sent for approval.
    const id = await page.evaluate(async () => {
      const post = async (path: string, body: BodyInit, headers?: HeadersInit) => (await (await fetch(`/api/backend/${path}`, { method: "POST", body, headers })).json()).data;
      const json = { "Content-Type": "application/json" };
      const file = new FormData();
      file.append("file", new File(["%PDF-1.4\n%%EOF"], "manual.pdf", { type: "application/pdf" }));
      const facilityId = (await (await fetch("/api/backend/facilities?pageSize=1")).json()).data.items[0].id;
      const sourceFileArId = (await post("documents/files", file)).id;
      const draft = await post("documents", JSON.stringify({ kind: "InstitutionalManual", facilityId, sourceFileArId, title: "Passkey approval" }), json);
      await post(`documents/${draft.id}/submit`, "{}", json);
      return draft.id as string;
    });

    // No passkey on the account yet: the code is the only way offered.
    const passkey = page.getByRole("dialog").getByRole("button", { name: "بمفتاح المرور" });
    await page.goto(`/documents/${id}`);
    await page.waitForLoadState("networkidle");
    await page.getByRole("button", { name: "اعتماد", exact: true }).click();
    await expect(page.locator("input[name=code]")).toBeVisible();
    await page.waitForLoadState("networkidle");
    await expect(passkey).toHaveCount(0);

    await page.goto("/passkeys");
    await page.waitForLoadState("networkidle");
    await page.getByRole("button", { name: "ضيف مفتاح مرور" }).click();
    await page.getByLabel("الاسم").fill("E2E approval");
    await page.getByLabel("كلمة السر الحالية").fill(PASSWORD);
    await page.getByRole("button", { name: "ضيف مفتاح مرور" }).click();
    await expect(page.getByText("E2E approval")).toBeVisible();

    await page.goto(`/documents/${id}`);
    await page.waitForLoadState("networkidle");
    await page.getByRole("button", { name: "اعتماد", exact: true }).click();
    await passkey.click();
    await expect(page.getByText(/DOC-INS-/).first()).toBeVisible();

    // Removed again, so the next run starts from no passkeys.
    await page.goto("/passkeys");
    await page.getByRole("button", { name: "شيل E2E approval" }).click();
    await expect(page.getByText("مفيش مفاتيح مرور لسه.")).toBeVisible();
  });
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
