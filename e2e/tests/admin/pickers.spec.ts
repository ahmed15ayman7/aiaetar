import { expect, test, type Page } from "@playwright/test";

import { signInAsCeo } from "../../support/session";

// No list or calendar is the system's: components/pickers.tsx opens its own over the real control.
const popup = (page: Page) => page.locator("#picker-popup");
const shot = (page: Page, name: string) => (process.env.SHOTS ? page.screenshot({ path: `${process.env.SHOTS}/${name}.png` }) : null);

test("a list opens as ours, by mouse, by keyboard and by touch", async ({ page, browser }) => {
  await signInAsCeo(page);
  await page.goto("/assessments/new", { waitUntil: "networkidle" });
  const type = page.locator("select[name=type]");
  await type.click();
  await expect(popup(page)).toBeVisible();
  await shot(page, "list");
  const last = popup(page).getByRole("option").last();
  const label = (await last.innerText()).trim();
  await last.click();
  await expect(popup(page)).toHaveCount(0);
  await expect(type.locator("option:checked")).toHaveText(label);
  await expect(type).toBeFocused();

  await page.keyboard.press("Enter");
  await page.keyboard.press("Home");
  await page.keyboard.press("Enter");
  await expect(type.locator("option").first()).toHaveJSProperty("selected", true);
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("End");
  await page.keyboard.press("Escape");
  await expect(popup(page)).toHaveCount(0);
  await expect(type.locator("option").first()).toHaveJSProperty("selected", true);

  const phone = await browser.newContext({ storageState: await page.context().storageState(), viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, baseURL: new URL(page.url()).origin });
  const mobile = await phone.newPage();
  await mobile.goto("/assessments/new", { waitUntil: "networkidle" });
  await mobile.getByText("تاريخ", { exact: false }).first().waitFor();
  await mobile.locator("select[name=type]").tap();
  await expect(popup(mobile)).toBeVisible();
  await shot(mobile, "list-phone");
  await popup(mobile).getByRole("option").last().tap();
  await expect(mobile.locator("select[name=type] option:checked")).toHaveText(label);
  // Not focused: a phone opens its own picker or keyboard on focus.
  await expect(mobile.locator("select[name=type]")).not.toBeFocused();
  await mobile.locator("[name=auditDate]").tap();
  await expect(popup(mobile)).toBeVisible();
  await shot(mobile, "calendar-phone");
  await phone.close();
});

test("a day is picked, typed or refused, and a dialog keeps its lists inside", async ({ page }) => {
  await signInAsCeo(page);
  await page.goto("/expenses", { waitUntil: "networkidle" });
  await page.getByRole("button", { name: "مصروف جديد" }).first().click();
  const dialog = page.getByRole("dialog").first();
  const due = dialog.locator("[name=dueAt]");
  await due.fill("2030-01-31");
  await due.press("ArrowDown");
  await expect(popup(page)).toBeVisible();
  await shot(page, "calendar-dialog");
  await page.keyboard.press("PageDown"); // a month on, February has no 31st
  await page.keyboard.press("Enter");
  await expect(due).toHaveValue("2030-02-28");
  await due.click();
  await popup(page).getByRole("button", { name: "الشهر اللي بعده" }).click();
  await popup(page).getByRole("button", { name: /15 مارس 2030/ }).click();
  await expect(due).toHaveValue("2030-03-15");
  await due.pressSequentially("9");
  await due.fill("2030-02-30");
  await dialog.locator("[name=category]").focus();
  await expect(due).toHaveValue("2030-03-15"); // not a day, so the last one stands

  await dialog.locator("[name=category]").click();
  await shot(page, "list-dialog");
  await page.keyboard.press("Escape");
  await expect(popup(page)).toHaveCount(0);
  await expect(dialog).toBeVisible(); // Escape closed the list, not the dialog
});
