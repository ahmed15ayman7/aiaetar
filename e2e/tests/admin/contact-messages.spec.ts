import { expect, test, type Page } from "@playwright/test";

import { signInAsCeo } from "../../support/session";

const WEB_URL = process.env.WEB_URL ?? "http://127.0.0.1:3000";

// The public contact form, end to end: a visitor sends a message on the site, the institute's inbox shows it, and
// whoever holds settings.manage marks it handled. Two contexts, because the visitor and the holder are two people.
test("a visitor's message reaches the settings inbox and is marked handled", async ({ page, browser }) => {
  const stamp = Date.now();
  const name = `زائر تجريبي ${stamp}`;
  const body = `رسالة اختبار آلية رقم ${stamp}: عايز أعرف مواعيد دورة إدارة الفنادق.`;

  // The visitor: the public site, no session, English (the site's default).
  const visitor = await (await browser.newContext({ baseURL: WEB_URL })).newPage();
  const consoleErrors: string[] = [];
  visitor.on("console", (m) => {
    if (m.type() === "error") consoleErrors.push(`console: ${m.text()}`);
  });
  visitor.on("pageerror", (e) => consoleErrors.push(`pageerror: ${e.message}`));
  visitor.on("requestfailed", (r) => consoleErrors.push(`requestfailed: ${r.url()} ${r.failure()?.errorText ?? ""}`));

  await visitor.goto("/contact", { waitUntil: "domcontentloaded" });
  await expect(visitor.getByLabel("Full Name")).toBeVisible({ timeout: 30_000 });
  await visitor.getByLabel("Full Name").fill(name);
  await visitor.getByLabel("Email Address").fill(`visitor${stamp}@example.com`);
  await visitor.getByLabel("Phone Number").fill("+201000000001");
  await visitor.getByLabel("Your Message").fill(body);
  await visitor.getByRole("button", { name: "Send Message" }).click();

  // The form posts through React; if the bundle never took over, nothing reaches /api/contact and this is where the
  // run stops - so say what the page's own console said, rather than only "the text did not appear".
  try {
    await expect(visitor.getByText("Thank you — your request has been received")).toBeVisible({ timeout: 25_000 });
  } catch (error) {
    console.log("BROWSER CONSOLE:\n" + (consoleErrors.join("\n") || "(nothing)"));
    await visitor.screenshot({ path: "/downloads/e2e-contact-form-failure.png", fullPage: true });
    throw error;
  }
  await visitor.screenshot({ path: "/downloads/e2e-contact-form-sent.png", fullPage: true });
  await visitor.context().close();

  // The holder: settings.manage, the website messages screen.
  await signInAsCeo(page);
  await page.goto("/settings/messages");
  const row = page.locator("tbody tr", { hasText: name });
  await expect(row).toBeVisible({ timeout: 20_000 });
  await expect(row).toContainText("جديدة");
  await page.screenshot({ path: "/downloads/e2e-contact-inbox.png", fullPage: true });

  await expect(row.getByRole("link", { name: "رد على واتساب" })).toHaveAttribute("href", "https://wa.me/201000000001");
  await row.getByText(body.slice(0, 20)).click(); // anywhere on the row opens the message
  // Exact: the bell row carries the notification's sentence, which quotes the message body too.
  await expect(page.getByText(body, { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "علّم إنها اتعالجت" }).click();
  await expect(page.getByText("اتعلم عليها إنها اتعالجت")).toBeVisible({ timeout: 20_000 });
  await expect(page.getByText("اتعالجت").first()).toBeVisible();
  await page.screenshot({ path: "/downloads/e2e-contact-handled.png", fullPage: true });

  // It leaves the waiting list: the same message is now under Handled, not New.
  await page.goto("/settings/messages?status=New");
  await expect(page.locator("tbody tr", { hasText: name })).toHaveCount(0);
});

// The holder is meant to be told when a message arrives. There is no contact notification type in the API yet
// (InAppNotificationTypes), so this waits for that to land rather than asserting something the system does not do.
test.fixme("the message raises a notification for the holder", async ({ page, browser }) => {
  const stamp = Date.now();
  await signInAsCeo(page);
  await page.waitForLoadState("networkidle");
  const badge = page.locator("summary span").first();
  const before = (await badge.count()) ? Number.parseInt((await badge.innerText()).trim(), 10) || 0 : 0;

  const visitor = await (await browser.newContext({ baseURL: WEB_URL })).newPage();
  await visitor.goto("/contact", { waitUntil: "domcontentloaded" });
  await expect(visitor.getByLabel("Full Name")).toBeVisible({ timeout: 30_000 });
  await visitor.getByLabel("Full Name").fill(`منبّه ${stamp}`);
  await visitor.getByLabel("Email Address").fill(`bell${stamp}@example.com`);
  await visitor.getByLabel("Phone Number").fill("+201000000002");
  await visitor.getByLabel("Your Message").fill(`رسالة ${stamp}`);
  await visitor.getByRole("button", { name: "Send Message" }).click();
  await expect(visitor.getByText("Thank you — your request has been received")).toBeVisible({ timeout: 25_000 });
  await visitor.context().close();

  await expect(badge).toHaveText(String(before + 1), { timeout: 30_000 });
});
