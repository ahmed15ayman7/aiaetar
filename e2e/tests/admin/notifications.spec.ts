import { expect, test, type Page } from "@playwright/test";

import { signInAsCeo, signInAsOfficer, submitDocumentForApproval } from "../../support/session";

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
