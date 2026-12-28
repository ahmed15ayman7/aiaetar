import { readFileSync } from "node:fs";

import { expect, test } from "@playwright/test";

import { CEO, PASSWORD, ceoCode, signInAsCeo } from "../../support/session";

const WEB_URL = process.env.WEB_URL ?? "http://127.0.0.1:3000";

// The page's questions are written in the dashboard, drawn and checked on the site, and come back as a request.
test("staff add a question, a visitor answers it on the site, and the request is followed up", async ({ page, browser }) => {
  test.setTimeout(150_000);
  const stamp = Date.now();
  const name = `E2E Trainee ${stamp}`;
  const question = `الميعاد المناسب ${stamp}`;

  await signInAsCeo(page);
  await page.goto("/registrations", { waitUntil: "networkidle" });
  const card = page.locator(".reg-cards section", { hasText: "(IMS)" });
  await card.getByRole("link", { name: "إعداد الصفحة" }).click();
  await expect(page.locator("input[name=slug]")).toHaveValue("ims");
  await page.waitForLoadState("networkidle");
  await page.getByRole("button", { name: "ضيف سؤال" }).click();
  const added = page.locator("fieldset.reg-q").last();
  await added.getByLabel(/^نص السؤال/).fill(question);
  await expect(page.locator(".reg-preview")).toContainText(question);
  await added.getByLabel("نوع الإجابة").selectOption("Choice");
  await added.getByLabel("الاختيارات").fill("صباحي\nمسائي");
  await added.getByLabel("إجباري").check();
  await page.getByRole("button", { name: "حفظ", exact: true }).click();
  await expect(page.getByText("اتحفظت، والصفحة اتحدثت على الموقع.").first()).toBeVisible();
  const [qr] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: "تنزيل QR" }).click()]);
  expect(qr.suggestedFilename()).toBe("qr-ims.png");
  expect(readFileSync(await qr.path()).length).toBeGreaterThan(20_000);

  const visitor = await (await browser.newContext({ baseURL: WEB_URL })).newPage();
  await visitor.goto("/register/ims", { waitUntil: "networkidle" });
  const form = visitor.locator("#register");
  for (const [label, value] of Object.entries({ "Full name": name, "Email address": "trainee@example.com", "Mobile / WhatsApp": "+201000000002", "Country of residence": "Egypt", "Job title": "QA officer" }))
    await form.getByLabel(label, { exact: true }).fill(value);
  await form.getByRole("button", { name: "Send registration" }).click();
  await expect(form.getByText("This field is required.")).toBeVisible(); // the new question
  // The site's own list, opened and chosen from as a visitor does.
  await form.getByLabel(question).click();
  await visitor.locator("#picker-popup").getByRole("option", { name: "مسائي" }).click();
  await form.getByRole("button", { name: "Send registration" }).click();
  await expect(visitor.getByText("Your registration has been received")).toBeVisible();

  await page.getByRole("link", { name: "الطلبات", exact: true }).click();
  const row = page.locator("tbody tr", { hasText: name });
  await expect(row).toContainText("QA officer");
  await row.getByRole("button", { name: "علّم إنه تم التواصل" }).click();
  await expect(row).toContainText("تم التواصل");
  await page.locator(".reg-tiles a", { hasText: "تم التواصل" }).click();
  await expect(page).toHaveURL(/status=Contacted/);

  await page.waitForLoadState("networkidle");
  await page.getByRole("button", { name: "تنزيل Excel" }).click();
  await page.locator("input[name=code]").fill(await ceoCode(page));
  const [download] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: "تصدير", exact: true }).click()]);
  expect(download.suggestedFilename()).toMatch(/^ims-.*\.xlsx$/);
  expect(readFileSync(await download.path()).subarray(0, 2).toString()).toBe("PK");

  // The request itself: every answer, then accepted, then the trainee form with what they wrote.
  await page.getByRole("link", { name }).click();
  await expect(page.getByText("مسائي")).toBeVisible();
  await page.getByRole("button", { name: "مقبول" }).click();
  await page.getByRole("link", { name: "ضيفه كمتدرب" }).click();
  await expect(page.locator("input[name=fullName]")).toHaveValue(name);
  await expect(page.locator("input[name=email]")).toHaveValue("trainee@example.com");

  // Put back as it was, so another run starts from the same questions.
  await page.goto("/registrations", { waitUntil: "networkidle" });
  await card.getByRole("link", { name: "إعداد الصفحة" }).click();
  await page.waitForLoadState("networkidle");
  await page.getByRole("button", { name: /^امسح السؤال/ }).last().click();
  await page.getByRole("button", { name: "حفظ", exact: true }).click();
  await expect(page.getByText("اتحفظت، والصفحة اتحدثت على الموقع.").first()).toBeVisible();

  // A closed page says so and has no form; an address nobody made is a 404.
  await visitor.goto("/register/closed-diploma");
  await expect(visitor.getByRole("heading", { name: "Registration is closed" })).toBeVisible();
  await expect(visitor.locator("form#register, #register form")).toHaveCount(0);
  expect((await visitor.goto("/register/no-such-page"))!.status()).toBe(404);
  await visitor.context().close();
});

// The program's own page adds its registration page, then holds the link and the QR.
test("a program without a registration page gets one from its own page", async ({ page }) => {
  await signInAsCeo(page);
  // A program of its own each run, because a page can't be removed.
  const code = `PRG-E2E-${Date.now()}`;
  const id = await page.evaluate(async (code) => {
    const body = { code, title: "E2E program", titleAr: "برنامج تجربة", category: "Diploma", status: "Draft", hours: 10, fee: 0, modules: [] };
    const answer = await fetch("/api/backend/programs", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    return (await answer.json()).data.id as string;
  }, code);

  await page.goto(`/programs/${id}`);
  await page.getByRole("link", { name: "ضيف صفحة تسجيل" }).click();
  await expect(page.locator("input[name=slug]")).toHaveValue(code.toLowerCase());
  await page.waitForLoadState("networkidle");
  await page.getByRole("button", { name: "حفظ", exact: true }).click();
  await expect(page.getByText("اتحفظت، والصفحة اتحدثت على الموقع.").first()).toBeVisible();

  await page.goto(`/programs/${id}`, { waitUntil: "networkidle" });
  await expect(page.locator("code", { hasText: `/register/${code.toLowerCase()}` })).toBeVisible();
  await expect(page.getByRole("button", { name: "نسخ الرابط" })).toBeVisible();
  const [qr] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: "تنزيل QR" }).click()]);
  expect(qr.suggestedFilename()).toBe(`qr-${code.toLowerCase()}.png`);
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

  await page.goto(`${ADMIN}/registrations`, { waitUntil: "networkidle" });
  await page.getByRole("link", { name: "الطلبات", exact: true }).first().click();
  await page.waitForLoadState("networkidle");
  await page.getByRole("button", { name: "تنزيل Excel" }).click();
  const [registrations] = await Promise.all([page.waitForEvent("download"), dialog.getByRole("button", { name: "بمفتاح المرور" }).click()]);
  expect(registrations.suggestedFilename()).toMatch(/\.xlsx$/);
  await expect(dialog).toBeHidden();

  // Removed again, so the next run starts from no passkeys.
  await page.goto(`${ADMIN}/passkeys`, { waitUntil: "networkidle" });
  await page.getByRole("button", { name: "شيل E2E export" }).click();
  await expect(page.getByText("مفيش مفاتيح مرور لسه.")).toBeVisible();
});
