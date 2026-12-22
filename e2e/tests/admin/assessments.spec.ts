import { expect, test } from "@playwright/test";

import { ceoCode, signIn, signInAsCeo } from "../../support/session";

test.use({ actionTimeout: 15_000 });

// Seeded with English as its language.
const QUALITY = "quality@dev.aiaetar.local";
const PROOF = { name: "proof.pdf", mimeType: "application/pdf", buffer: Buffer.from("%PDF-1.4\n%%EOF\n") };

// The whole form as staff use it: the CEO audits, quality control reviews, and nobody signs their own work.
test("an assessment is answered, saved by itself, and signed by someone else", async ({ page, browser }) => {
  await signInAsCeo(page);
  await page.goto("/assessments/new");
  await page.locator("select[name=facilityId]").selectOption({ index: 1 });
  await page.getByRole("button", { name: "افتح التقييم" }).click();
  await page.waitForURL(/\/assessments\/[0-9a-f-]{36}$/);
  const url = page.url();

  // One item is not met, and every other item in every group is.
  await page.getByRole("button", { name: "بنود التحقق" }).first().click();
  await page.getByRole("group", { name: "نتيجة البند 001" }).getByRole("button", { name: "غير مستوفٍ" }).click();
  const groups = page.locator(".fa-groups button");
  for (let i = 0; i < (await groups.count()); i++) {
    await groups.nth(i).click();
    await page.getByRole("button", { name: "الباقي مستوفٍ" }).click();
  }
  await expect(page.getByText("كل حاجة محفوظة")).toBeVisible();
  await page.reload();
  await expect(page.getByText("اتراجع 78 من 78 بند")).toBeVisible();
  await expect(page.getByText("جاهز بشروط").first()).toBeVisible();

  // The unmet item blocks the signature until a finding is recorded on it.
  await page.getByRole("button", { name: "القرار والاعتماد" }).first().click();
  await page.getByRole("button", { name: "وقّع وابعت لمراقب الجودة" }).click();
  await expect(page.getByText("سجّل مخالفة لكل بند غير مستوفٍ").first()).toBeVisible();
  await page.getByRole("button", { name: "بنود التحقق" }).first().click();
  await page.locator(".fa-groups button").first().click();
  await page.getByRole("button", { name: "تسجيل مخالفة" }).click();
  await page.locator("[name=requirement]").fill("ISO 41001 · 8.1");
  await page.locator("[name=evidence]").fill("الترخيص مش موجود في الملف.");
  await page.locator("[name=responsible]").fill("إدارة المنشأة");
  await page.locator("[name=dueOn]").fill("2030-01-15");
  await page.locator("form").getByRole("button", { name: "تسجيل مخالفة" }).click();
  await expect(page.getByRole("cell", { name: "الترخيص مش موجود في الملف." })).toBeVisible();

  await page.getByRole("button", { name: "القرار والاعتماد" }).first().click();
  await page.locator("[name=conclusion]").fill("المنشأة محتاجة تجديد الترخيص.");
  await page.getByRole("button", { name: "وقّع وابعت لمراقب الجودة" }).click();
  await expect(page.getByText("إنت اللي عملت التقييم ده")).toBeVisible();

  const context = await browser.newContext({ locale: "ar-EG" });
  const reviewer = await context.newPage();
  await signIn(reviewer, QUALITY);
  await reviewer.waitForURL((u) => u.pathname === "/");
  await reviewer.goto(url);
  await expect(reviewer.getByText("المنشأة محتاجة تجديد الترخيص.")).toBeVisible();
  await reviewer.getByRole("button", { name: "Reviewed, send for final approval" }).click();
  await expect(reviewer.getByText("Awaiting final approval").first()).toBeVisible();
  await context.close();

  // The CEO was the auditor, so the last signature is not theirs either.
  await page.reload();
  await expect(page.getByText("إنت اللي عملت التقييم ده")).toBeVisible();
  await expect(page.locator("input[name=twoFactorCode]")).toHaveCount(0);
  const report = await page.getByRole("link", { name: "معاينة التقرير PDF" }).getAttribute("href");
  expect(await page.evaluate(async (href) => (await fetch(href)).headers.get("content-type"), report!)).toContain("application/pdf");
});

test("the final approval takes the CEO's code", async ({ page }) => {
  await signInAsCeo(page);
  await page.goto("/assessments?status=PendingReview");
  await page.locator("tbody a[href^='/assessments/']").first().click();
  await page.getByRole("button", { name: "راجعت، ابعت للاعتماد النهائي" }).click();
  await page.locator("input[name=twoFactorCode]").fill(await ceoCode(page));
  await page.getByRole("button", { name: "اعتماد نهائي" }).click();
  await expect(page.getByText("التقييم اتعتمد.")).toBeVisible();
  await expect(page.locator("input[name=twoFactorCode]")).toHaveCount(0);
});

test("a finding closes only when someone else checks the evidence", async ({ page, browser }) => {
  await signInAsCeo(page);
  await page.goto("/findings/new");
  await page.locator("select[name=facilityId]").selectOption({ index: 1 });
  await page.locator("[name=requirement]").fill("ISO 45001 · 8.2");
  await page.locator("[name=evidence]").fill("مخرج الطوارئ مقفول.");
  await page.locator("[name=responsible]").fill("مدير السلامة");
  await page.locator("[name=dueOn]").fill("2030-01-15");
  await page.locator("form").getByRole("button", { name: "تسجيل مخالفة" }).click();
  await page.waitForURL(/\/findings\/[0-9a-f-]{36}$/);

  await page.locator("[name=resolution]").fill("المخرج اتفتح واتعلّم.");
  await page.getByRole("button", { name: "تسجيل دليل الإغلاق" }).click();
  await expect(page.getByText("ارفع ملف الدليل.")).toBeVisible();
  await page.locator("input[name=file]").setInputFiles(PROOF);
  await page.getByRole("button", { name: "تسجيل دليل الإغلاق" }).click();
  await expect(page.getByText("إنت اللي سجّلت الدليل")).toBeVisible();

  const context = await browser.newContext({ locale: "ar-EG" });
  const other = await context.newPage();
  await signIn(other, QUALITY);
  await other.waitForURL((u) => u.pathname === "/");
  await other.goto(page.url());
  await other.getByRole("button", { name: "It works, close it" }).click();
  await expect(other.getByText("Finding closed.")).toBeVisible();
  await context.close();
});
