import { expect, test } from "@playwright/test";

import { signInAsCeo } from "../../support/session";

test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });

// On a phone no screen scrolls sideways: a wide table turns into cards or scrolls in its own box. Three causes were
// fixed: main's grid column grew to the table's width, an absolutely placed header label escaped the table's scroll box
// in RTL, and the closed notifications panel was still laid out 320px past the bell.
test("on a phone every section fits the screen, and a register shows its rows as cards", async ({ page }) => {
  test.setTimeout(300_000);
  await signInAsCeo(page);
  const paths = ["/", "/individuals", "/facilities", "/programs", "/registrations", "/certificates", "/documents", "/badges", "/approvals", "/quality", "/journal",
    "/journal/articles", "/journal/submissions", "/reports", "/reports/verifications", "/reports/verification-reports", "/payments", "/expenses", "/library", "/audit", "/users", "/settings", "/recycle-bin",
    "/departments/quality", "/departments/training", "/assessments", "/assessments/new", "/findings", "/findings/new", "/certificates/new", "/certificates/bulk", "/documents/new", "/individuals/new"];
  const wide: string[] = [];
  for (const path of paths) {
    await page.goto(path);
    await page.waitForLoadState("networkidle");
    const width = await page.evaluate(() => document.documentElement.scrollWidth);
    if (width > 390) wide.push(`${path} ${width}px`);
  }
  expect(wide).toEqual([]);

  await page.goto("/certificates");
  await expect(page.locator(".ai-table.ai-cards")).toBeVisible();
});
