import { expect, test } from "@playwright/test";

import { signInAsCeo } from "../../support/session";

test("an edit saves itself, and a half-typed new record comes back after a reload until it is discarded", async ({ page }) => {
  test.setTimeout(120_000);
  await signInAsCeo(page);

  // Editing an existing record: no button press, the change is on the server after the pause.
  await page.goto("/settings/templates");
  await page.locator("a.card-link").first().click();
  const subject = page.getByLabel("الموضوع").first();
  const original = await subject.inputValue();
  await subject.fill(`${original} E2E`);
  await expect(page.getByText(/اتحفظ تلقائيًا/)).toBeVisible({ timeout: 10_000 });
  await page.reload();
  await expect(subject).toHaveValue(`${original} E2E`);
  await subject.fill(original);
  await expect(page.getByText(/اتحفظ تلقائيًا/)).toBeVisible({ timeout: 10_000 });
  await page.reload();
  await expect(subject).toHaveValue(original);

  // A new record keeps its button, but what was typed survives a reload in this browser.
  await page.goto("/facilities/new");
  const facility = page.getByRole("textbox", { name: /^الاسم بالإنجليزية/ });
  await facility.fill("Draft facility E2E");
  await page.reload();
  await expect(facility).toHaveValue("Draft facility E2E");
  await page.getByRole("button", { name: "امسحها" }).click();
  await expect(facility).toHaveValue("");
  await page.reload();
  await expect(facility).toHaveValue("");
});
