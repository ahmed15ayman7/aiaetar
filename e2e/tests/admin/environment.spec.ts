import { expect, test } from "@playwright/test";

import { signInAsCeo } from "../../support/session";

// The live/test switch beside the language picker: what is added in test lives in the test database only.
test("a facility added in the test environment shows there and not in live data", async ({ page }) => {
  await signInAsCeo(page);

  await page.getByRole("button", { name: "التبديل إلى بيئة الاختبار" }).click();
  await expect(page.getByRole("status").filter({ hasText: "أنت في بيئة الاختبار" })).toBeVisible();

  const name = `Test-only academy ${Date.now()}`;
  // Through the page, the way the facility form sends it: the BFF adds the session and the environment.
  const { status, id } = await page.evaluate(async (facility: string) => {
    const response = await fetch("/api/backend/facilities", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ name: facility, nameAr: "أكاديمية للتجربة" }),
    });
    return { status: response.status, id: (await response.json()).data?.id as string };
  }, name);
  expect(status).toBe(201);

  await page.goto(`/facilities/${id}`);
  await expect(page.getByText(name).first()).toBeVisible();

  await page.getByRole("button", { name: "الرجوع إلى البيانات الحقيقية" }).click();
  await expect(page.getByText("أنت في بيئة الاختبار")).toHaveCount(0);
  await page.goto(`/facilities/${id}`);
  await expect(page.getByText(name)).toHaveCount(0);
});
