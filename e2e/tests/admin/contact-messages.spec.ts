import { expect, test } from "@playwright/test";

import { signInAsCeo } from "../../support/session";

const WEB_URL = process.env.WEB_URL ?? "http://127.0.0.1:3000";

// The public contact form, end to end: a visitor sends a message on the site, the institute's inbox shows it, and
// whoever holds settings.manage marks it handled. Two contexts, because the visitor and the holder are two people.
test("a visitor's message reaches the settings inbox and is marked handled", async ({ page, browser }) => {
  const stamp = Date.now();
  const name = `زائر تجريبي ${stamp}`;
  const body = `رسالة اختبار آلية رقم ${stamp}: عايز أعرف مواعيد دورة إدارة الفنادق.`;

  // The visitor: the public site, no session, Arabic by default.
  const visitor = await (await browser.newContext({ baseURL: WEB_URL })).newPage();
  // The site pulls fonts and map tiles from other hosts; in the gate those are refused so the page's own bundle
  // loads and hydrates instead of waiting on the network.
  await visitor.route("**/*", (route) => {
    const url = new URL(route.request().url());
    if (url.hostname === "127.0.0.1" || url.hostname === "localhost") return route.continue();
    return route.abort();
  });
  // The public site loads a few things from outside; the page is ready for typing at domcontentloaded.
  await visitor.goto("/contact", { waitUntil: "domcontentloaded" });
  // Give the client bundle time to hydrate (the site keeps a few external requests open, so idle may never come).
  await visitor.waitForLoadState("networkidle", { timeout: 25_000 }).catch(() => {});
  // The form posts through React: wait until it is the hydrated form, not the server-rendered one.
  await expect(visitor.getByLabel("Full Name")).toBeVisible();
  await visitor.getByLabel("Full Name").fill(name);
  await visitor.getByLabel("Email Address").fill(`visitor${stamp}@example.com`);
  await visitor.getByLabel("Phone Number").fill("+201000000001");
  await visitor.getByLabel("Your Message").fill(body);
  await visitor.getByRole("button", { name: "Send Message" }).click();
  await expect(visitor.getByText("Thank you — your request has been received")).toBeVisible({ timeout: 20_000 });
  await visitor.screenshot({ path: "/downloads/e2e-contact-form-sent.png", fullPage: true });
  await visitor.context().close();

  // The holder: settings.manage, the website messages screen.
  await signInAsCeo(page);
  await page.goto("/settings/messages");
  const row = page.locator("tbody tr", { hasText: name });
  await expect(row).toBeVisible({ timeout: 20_000 });
  await expect(row).toContainText("جديدة");
  await page.screenshot({ path: "/downloads/e2e-contact-inbox.png", fullPage: true });

  await row.getByRole("link", { name }).click();
  await expect(page.getByText(body)).toBeVisible();
  await page.getByRole("button", { name: "علّم إنها اتعالجت" }).click();
  await expect(page.getByText("اتعلم عليها إنها اتعالجت")).toBeVisible({ timeout: 20_000 });
  await expect(page.getByText("اتعالجت").first()).toBeVisible();
  await page.screenshot({ path: "/downloads/e2e-contact-handled.png", fullPage: true });

  // It leaves the waiting list: the same message is now under Handled, not New.
  await page.goto("/settings/messages?status=New");
  await expect(page.locator("tbody tr", { hasText: name })).toHaveCount(0);
});
