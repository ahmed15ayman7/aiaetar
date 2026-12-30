import { expect, test } from "@playwright/test";

import { signInAsOfficer } from "../../support/session";

test("the officer issues a facility its qualification certificate and sends it for approval", async ({ page, browser }) => {
  await signInAsOfficer(page, browser);
  await page.goto("/certificates/new");
  await page.waitForLoadState("networkidle");
  await page.getByRole("combobox", { name: "نوع الوثيقة" }).selectOption("FQE");
  await expect(page.getByRole("searchbox")).toHaveCount(0); // a facility is chosen, not searched for among people

  const facility = page.getByRole("combobox", { name: "المنشأة" });
  for (const field of await page.locator("input[name^='field.']").all()) await field.fill("Energy Management Systems");
  await page.getByRole("button", { name: "التالي: مراجعة السجل" }).click();
  await expect(facility).toHaveAttribute("aria-invalid", "true");

  const name = await facility.locator("option:not([disabled])").first().innerText();
  await facility.selectOption({ label: name });
  await page.getByRole("button", { name: "التالي: مراجعة السجل" }).click();
  await page.getByRole("checkbox").check();
  await page.getByRole("button", { name: "التالي: الحفظ والإرسال" }).click();
  await page.getByRole("button", { name: "حفظ وإرسال للاعتماد" }).click();
  await expect(page).toHaveURL(/\/certificates\/[0-9a-f-]{36}$/);
  await expect(page.getByText(name).first()).toBeVisible();
});
