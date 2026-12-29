import { expect, test, type Page } from "@playwright/test";

import { signInAsCeo } from "../../support/session";

test.use({ actionTimeout: 15_000 });

const PROOF = { name: "proof.pdf", mimeType: "application/pdf", buffer: Buffer.from("%PDF-1.4\n%%EOF\n") };

// Answers through the form's own endpoint, so the test only clicks what it is about.
const fill = (page: Page, from: number, to: number) => page.evaluate(async ([a, b]) => {
  const answers = Array.from({ length: b - a + 1 }, (_, i) => ({ position: a + i, evidenceReference: "DOC", result: "Met" }));
  return (await fetch(`/api/backend${location.pathname}/answers`, { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ answers }) })).status;
}, [from, to] as const);

test("a readiness measurement goes from evidence to a decision, a closure and another round", async ({ page }) => {
  await signInAsCeo(page);
  await page.goto("/assessments/new");
  await page.locator("select[name=facilityId]").selectOption({ index: 2 });
  await page.getByRole("button", { name: "افتح التقييم" }).click();
  await page.waitForURL(/\/assessments\/[0-9a-f-]{36}$/);
  await page.getByRole("button", { name: "افتح قياس الجاهزية" }).click();
  await page.waitForURL(/\/measurement$/);

  // "Met" is refused on nothing, taken on a reference, and saves itself.
  const first = page.getByRole("group", { name: "نتيجة OWN-01", exact: true });
  await first.getByRole("button", { name: "مستوفٍ ومتحقق" }).click();
  await expect(page.getByText("مينفعش «مستوفٍ» من غير مرجع أو ملف دليل.")).toBeVisible();
  await page.getByLabel("مرجع الدليل OWN-01").fill("LIC-01");
  await first.getByRole("button", { name: "مستوفٍ ومتحقق" }).click();
  await expect(page.getByText("اتقاس 1 من 57 سؤال")).toBeVisible();
  // A file is evidence too.
  const second = page.locator("article").filter({ hasText: "OWN-02" });
  await second.locator("input[type=file]").setInputFiles(PROOF);
  await expect(second.getByRole("link", { name: "افتح الدليل" })).toBeVisible();
  await second.getByRole("button", { name: "مستوفٍ ومتحقق" }).click();
  await expect(page.getByText("اتقاس 2 من 57 سؤال")).toBeVisible();

  // A critical shortfall stops everything, whatever the rest says.
  expect(await fill(page, 4, 57)).toBe(200);
  await page.reload();
  const third = page.locator("article").filter({ hasText: "OWN-03" });
  await third.getByRole("button", { name: "جزئي" }).click();
  await expect(page.getByText("غير مسموح بالتشغيل").first()).toBeVisible();
  await page.getByRole("button", { name: "الاعتماد", exact: true }).first().click();
  await page.getByRole("button", { name: "وقّع وأغلق القياس" }).click();
  await expect(page.getByText(/كمّل الناقص والمسؤول والميعاد.*OWN-03/).first()).toBeVisible();

  // The treatment plan leads back to the question, where the gap is explained.
  await page.getByRole("button", { name: "الملخص والقرار" }).first().click();
  await page.getByRole("button", { name: /OWN-03/ }).click();
  await third.getByLabel("إيه الناقص").fill("تقرير الإطفاء مش مؤرخ");
  await third.getByLabel("مين هيكمّله").fill("استشاري الحريق");
  await third.getByLabel("الميعاد").fill("2030-01-15");
  await expect(page.getByText("كل حاجة محفوظة")).toBeVisible();
  await page.reload();
  await expect(third.getByLabel("مين هيكمّله")).toHaveValue("استشاري الحريق");

  const report = page.getByRole("link", { name: "معاينة التقرير PDF" });
  expect(await page.evaluate(async (href) => (await fetch(href)).headers.get("content-type"), (await report.getAttribute("href"))!)).toContain("application/pdf");

  await page.getByRole("button", { name: "الاعتماد", exact: true }).first().click();
  await page.getByRole("button", { name: "وقّع وأغلق القياس" }).click();
  await expect(page.getByText("القياس اتقفل.")).toBeVisible();
  await page.locator(".fa-sign input[type=file]").first().setInputFiles(PROOF);
  await expect(page.getByText("النسخة الموقّعة موجودة")).toBeVisible();
  await page.reload();
  await expect(page.getByText("النسخة الموقّعة موجودة")).toBeVisible();

  await page.getByRole("button", { name: "افتحه لجولة جديدة" }).click();
  await page.getByRole("button", { name: "ابدأ إصدار جديد" }).click();
  await expect(page.getByText("Rev.01")).toBeVisible();
  await expect(third.getByLabel("مين هيكمّله")).toHaveValue("استشاري الحريق");
});

test("the measurement fits a phone", async ({ page }) => {
  await signInAsCeo(page);
  await page.goto("/assessments?status=Approved");
  // The seeded measurement is on this year's first assessment.
  await page.goto(`${await page.locator("tbody tr", { hasText: `FAR-${new Date().getFullYear()}-001` }).locator("a[href^='/assessments/']").first().getAttribute("href")}/measurement`);
  await page.setViewportSize({ width: 390, height: 844 });
  for (const step of ["الأسئلة والأدلة", "الملخص والقرار", "الاعتماد"]) {
    await page.getByRole("button", { name: step, exact: true }).first().click();
    expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth), step).toBeLessThanOrEqual(0);
  }
});
