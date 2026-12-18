import { expect, test } from "@playwright/test";

import { signInAsCeo } from "../../support/session";

test("several people get a certificate at once, under a course typed by hand", async ({ page }) => {
  test.setTimeout(120_000);
  await signInAsCeo(page);
  await page.goto("/certificates/group");
  const names: string[] = await page.evaluate(async () => {
    const people = await (await fetch("/api/backend/people?role=Staff&pageSize=2")).json();
    return (people?.data?.items ?? []).map((p: { fullName: string }) => p.fullName);
  });
  expect(names).toHaveLength(2);

  for (const name of names) {
    await page.getByRole("searchbox").fill(name);
    await page.getByRole("button", { name: "بحث", exact: true }).click();
    await expect(page.getByRole("checkbox", { name: new RegExp(name) }).first()).toBeVisible();
    await expect(page.getByRole("checkbox", { name: /اختار الكل/ })).not.toBeChecked();
    await page.getByRole("checkbox", { name: /اختار الكل/ }).check();
  }
  await expect(page.getByText("اخترت 2 من أقصى 100.")).toBeVisible();

  await page.getByLabel("نوع الوثيقة").selectOption("ATT");
  await page.getByRole("combobox", { name: /^الدورة/ }).fill(`E2E course ${Date.now()}`);
  await page.getByRole("checkbox", { name: /أؤكد/ }).check();
  await page.getByRole("button", { name: "إصدار وإرسال للاعتماد (2)" }).click();

  await expect(page.getByRole("heading", { name: "اتصدر 2، وما اتصدرش 0." })).toBeVisible();
  await expect(page.getByText("الدورة ما كانتش موجودة")).toBeVisible();
  await expect(page.getByRole("link", { name: "افتح الشهادة" })).toHaveCount(2);
});
