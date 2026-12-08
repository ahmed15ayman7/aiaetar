import { expect, test, type Page } from "@playwright/test";

import { signInAsCeo, signInAsOfficer, submitDocumentForApproval } from "../../support/session";

const WEB = process.env.WEB_URL ?? "http://127.0.0.1:3000";

// The bell is fed by the API's SignalR hub through the BFF (/api/backend/notifications/hub). What this proves is the
// part no unit test can: a person who is already sitting on a page sees the count change without touching anything.
async function badgeCount(page: Page): Promise<number> {
  const badge = page.locator("summary span").first();
  if (!(await badge.count())) return 0;
  const text = (await badge.innerText()).trim();
  return Number.parseInt(text, 10) || 0;
}

test("another user's submission reaches a signed-in bell without a reload", async ({ page, browser }) => {
  // The approver, on the dashboard, with the bell open.
  await signInAsCeo(page);
  await page.waitForLoadState("networkidle");
  const before = await badgeCount(page);

  await page.locator("summary").first().click();
  const panel = page.getByRole("region", { name: "الإشعارات" });
  await expect(panel).toBeVisible();
  const feed = panel.locator("ul").first();
  const itemsBefore = await feed.locator("li").count();

  // Someone else prepares a document and sends it for approval, through the screen they use.
  const officer = await (await browser.newContext()).newPage();
  await signInAsOfficer(officer, browser);
  await submitDocumentForApproval(officer);
  await officer.context().close();

  // Nothing on the approver's page is reloaded or re-navigated: the hub pushes the row and the badge moves.
  await expect(page.locator("summary span").first()).toHaveText(String(before + 1), { timeout: 30_000 });
  await expect(feed.locator("li")).toHaveCount(itemsBefore + 1, { timeout: 30_000 });
  await expect(panel).toContainText("اعتماد");

  await page.screenshot({ path: "/downloads/e2e-notifications-bell.png", fullPage: true });
});

// The contact form is open to anyone and its message is stored by the API. What the unit tests cannot show is the
// whole path a visitor's message takes: the site's own form, the API storing it, the notification it raises for the
// people who answer messages, the bell moving without a reload, and the row opening the message it came from.
test("a contact message from the public site reaches the bell, and its row opens it", async ({ page, browser }) => {
  // settings.manage is the audience the event names, and the CEO holds it.
  await signInAsCeo(page);
  await page.waitForLoadState("networkidle");
  const before = await badgeCount(page);

  const stamp = Date.now().toString().slice(-6);
  const name = `E2E Visitor ${stamp}`;
  const text = `A question about enrolment ${stamp}`;
  const visitor = await (await browser.newContext()).newPage();
  // The page embeds a Google map and this machine has no route to the internet: that request would hang and the page
  // would never look idle. The map is not what this test is about.
  await visitor.route(/google\.com/, (route) => route.abort());
  await visitor.goto(`${WEB}/contact`);
  await visitor.waitForLoadState("networkidle");
  // The footer carries a subscribe box with its own email field, so the form is named by a field only it has.
  const form = visitor.locator("form:has(input[name=name])");
  await form.locator("input[name=name]").fill(name);
  await form.locator("input[name=email]").fill(`visitor-${stamp}@example.invalid`);
  await form.locator("input[name=phone]").fill("+201234567890");
  await form.locator("textarea[name=message]").fill(text);
  await form.locator("button[type=submit]").click();
  await expect(visitor.getByText(/تم استلام طلبك|Thank you/)).toBeVisible();
  await visitor.context().close();

  // Nothing on the approver's page is reloaded or re-navigated: the hub pushes the row and the badge moves.
  await expect(page.locator("summary span").first()).toHaveText(String(before + 1), { timeout: 30_000 });
  await page.locator("summary").first().click();
  const panel = page.getByRole("region", { name: "الإشعارات" });
  // The pushed row goes to the top of the feed, and a feed row is a button that routes.
  const row = panel.locator("ul").first().locator("li button").first();
  await expect(row).toBeVisible();
  // The row shows its sentence, not its type key. Every type goes through the same helper, so this one row is the
  // render proof for all of them - the part a unit test cannot see.
  await expect(row).toContainText(name);
  await expect(row).not.toContainText("types.");
  await expect(row).not.toContainText("contact.received");
  await row.click();

  // The row opens the message itself, not a list to search in.
  await expect(page).toHaveURL(/\/settings\/messages\/[0-9a-f-]{36}$/);
  await expect(page.getByRole("heading", { name })).toBeVisible();
  // Exact: the bell row above now carries the sentence, which quotes the message, so a loose match finds three nodes.
  await expect(page.getByText(text, { exact: true })).toBeVisible();
  await page.screenshot({ path: "/downloads/e2e-contact-notification.png", fullPage: true });
});
