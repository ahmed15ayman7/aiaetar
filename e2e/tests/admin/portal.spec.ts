import { expect, test, type Browser, type Page } from "@playwright/test";

import { PASSWORD, ceoCode, signInAsCeo } from "../../support/session";

// The facility portal: a facility's own people under /portal, and the institute's side of each thing they send.

const file = { name: "evidence.pdf", mimeType: "application/pdf", buffer: Buffer.from("%PDF-1.4\n1 0 obj<<>>endobj\ntrailer<<>>\n%%EOF") };

async function signInTo(page: Page, account: string) {
  await page.goto("/portal/login");
  await page.waitForLoadState("networkidle");
  await page.locator("input[name=email]").fill(`${account}@dev.aiaetar.local`);
  await page.locator("input[name=password]").fill(PASSWORD);
  await page.locator("button[type=submit]").click();
  await expect(page).toHaveURL(/\/portal$/);
}

async function institute(browser: Browser) {
  const page = await (await browser.newContext()).newPage();
  await signInAsCeo(page);
  return page;
}

const modal = (page: Page) => page.locator("dialog[open]");

test.describe("facility portal", () => {
  test("a facility account lives in the portal, and only in its own role's pages", async ({ page }) => {
    await page.goto("/portal/findings");
    await expect(page).toHaveURL(/\/portal\/login/);
    await signInTo(page, "facility-head");
    await page.goto("/facilities");
    await expect(page).toHaveURL(/\/portal$/);
    for (const closed of ["payments", "users", "requests", "badges"]) {
      await page.goto(`/portal/${closed}`);
      await expect(page.getByRole("heading", { name: "الصفحة مش موجودة" }), closed).toBeVisible();
      await expect(page.locator(`nav a[href="/portal/${closed}"]`)).toHaveCount(0);
    }
    expect(await page.evaluate(async () => (await fetch("/api/backend/facilities")).status)).toBe(403);
    await page.goto("/portal/findings");
    await expect(page.getByText("NCR-", { exact: false }).first()).toBeVisible();
    await expect(page.getByText("NCR-2", { exact: false }).filter({ hasText: "-9003" })).toHaveCount(0);
  });

  test("evidence for a finding reaches the institute with its department", async ({ page, browser }) => {
    await signInTo(page, "facility-head");
    await page.goto("/portal/findings");
    await page.waitForLoadState("networkidle");
    const row = page.getByRole("row").filter({ hasText: "-9001" });
    await row.getByRole("button").click();
    await modal(page).getByRole("button", { name: "ارفع دليل الإغلاق" }).click();
    // Without a file the form says so and sends nothing.
    await modal(page).locator("textarea[name=resolution]").fill("الكشافات اتغيرت واتجربت.");
    await modal(page).locator("button[type=submit]").click();
    await expect(modal(page).locator("[id$='file-error'], .fp-err").first()).toBeVisible();
    await modal(page).locator("input[type=file]").setInputFiles(file);
    await modal(page).locator("button[type=submit]").click();
    await expect(modal(page)).toHaveCount(0);
    await expect(row).toContainText("مستنية تحقق");

    const ceo = await institute(browser);
    await ceo.goto("/findings?q=9001");
    await ceo.locator("a[href^='/findings/']:not([href$='/new'])").first().click();
    await expect(ceo.getByText("السلامة والصيانة")).toBeVisible();
    await expect(ceo.getByText("الكشافات اتغيرت واتجربت.")).toBeVisible();
    await ceo.context().close();
  });

  test("a transfer receipt is refused with a reason, sent again and confirmed", async ({ page, browser }) => {
    await signInTo(page, "facility-gm");
    const send = async (reference: string) => {
      await page.goto("/portal/payments");
      await page.waitForLoadState("networkidle");
      await page.getByRole("button", { name: "ارفع الإيصال" }).click();
      await modal(page).locator("input[name=reference]").fill(reference);
      await modal(page).locator("input[type=file]").setInputFiles(file);
      await modal(page).locator("button[type=submit]").click();
      await expect(modal(page)).toHaveCount(0);
    };
    await send("TRF-E2E-1");
    const ceo = await institute(browser);
    const open = async (button: string) => {
      await ceo.goto("/approvals?tab=pay");
      await ceo.waitForLoadState("networkidle");
      await ceo.getByRole("listitem").filter({ hasText: "TRF-E2E" }).getByRole("button", { name: button }).click();
    };
    await open("رفض بسبب");
    await modal(ceo).locator("input[name=reason]").fill("المبلغ مش واضح");
    await modal(ceo).locator("button[type=submit]").click();
    await expect(ceo.getByText("TRF-E2E-1")).toHaveCount(0);

    await page.goto("/portal/payments");
    await expect(page.getByText("المبلغ مش واضح")).toBeVisible();
    await send("TRF-E2E-2");
    await open("تأكيد السداد");
    await expect(modal(ceo).locator("input[name=paymentRef]")).toHaveValue("TRF-E2E-2");
    await modal(ceo).locator("input[name=code]").fill(await ceoCode(ceo));
    await modal(ceo).locator("button[type=submit]").click();
    await expect(ceo.getByText("TRF-E2E-2")).toHaveCount(0);
    await page.goto("/portal/payments");
    await expect(page.getByRole("row").filter({ hasText: "TRF-E2E-2" })).toContainText("مدفوع");
    await ceo.context().close();
  });

  test("a request comes back answered", async ({ page, browser }) => {
    const title = `ميعاد الزيارة ${Date.now()}`;
    await signInTo(page, "nile-gm");
    await page.goto("/portal/requests");
    await page.waitForLoadState("networkidle");
    await page.getByRole("button", { name: "طلب جديد" }).click();
    await modal(page).locator("input[name=title]").fill(title);
    await modal(page).locator("button[type=submit]").click();
    await expect(page.getByRole("listitem").filter({ hasText: title })).toBeVisible();

    const ceo = await institute(browser);
    await ceo.goto("/facility-requests?status=Received");
    await ceo.waitForLoadState("networkidle");
    await ceo.getByRole("row").filter({ hasText: title }).getByRole("button", { name: /^افتح الطلب/ }).click();
    await modal(ceo).locator("select[name=status]").selectOption("Done", { force: true });
    await modal(ceo).locator("button[type=submit]").click();
    await expect(modal(ceo).locator("#answer-reply-error")).toBeVisible();
    await modal(ceo).locator("textarea[name=reply]").fill("الأحد الجاي الساعة 10.");
    await modal(ceo).locator("button[type=submit]").click();
    await expect(ceo.getByRole("row").filter({ hasText: title })).toHaveCount(0);
    await ceo.context().close();
    await page.reload();
    await expect(page.getByRole("listitem").filter({ hasText: title })).toContainText("الأحد الجاي الساعة 10.");
  });

  test("the institute accepts the badge evidence the facility sent", async ({ page, browser }) => {
    await signInTo(page, "facility-quality");
    await page.goto("/portal/badges");
    await page.waitForLoadState("networkidle");
    await page.getByRole("button", { name: "ارفع", exact: true }).first().click();
    await modal(page).locator("input[type=file]").setInputFiles(file);
    await modal(page).locator("button[type=submit]").click();
    await expect(modal(page)).toHaveCount(0);
    await expect(page.getByText("2 من 8")).toBeVisible();

    const ceo = await institute(browser);
    await ceo.goto("/badges?q=09001");
    await ceo.locator("a[href^='/badges/']").filter({ hasText: /09001|البحر الأحمر/ }).first().click();
    await ceo.waitForLoadState("networkidle");
    await ceo.getByRole("button", { name: /^اقبل مستند الشرط/ }).click();
    await expect(ceo.getByRole("button", { name: /^اقبل مستند الشرط/ })).toHaveCount(0);
    await ceo.context().close();
    await page.reload();
    await expect(page.getByText("اتقبل", { exact: true })).toHaveCount(2);
  });

  test("the institute sets up a facility: holding, contract, department and the general manager", async ({ page }) => {
    const stamp = Date.now();
    await signInAsCeo(page);
    await page.goto("/facilities/new");
    await page.waitForLoadState("networkidle");
    await page.getByRole("button", { name: "شركة قابضة جديدة" }).click();
    await modal(page).locator("input[name=name]").fill(`Sample Holding ${stamp}`);
    await modal(page).locator("button[type=submit]").click();
    await expect(modal(page)).toHaveCount(0);
    await page.locator("input[name=name]").fill(`Sample Facility ${stamp}`);
    await expect(page.locator("select[name=holdingId] option", { hasText: String(stamp) })).toHaveCount(1);
    await page.locator("select[name=holdingId]").selectOption({ label: `Sample Holding ${stamp}` }, { force: true });
    await page.locator("input[name=contractNumber]").fill("AG-E2E-1");
    await page.getByRole("button", { name: "تسجيل المنشأة" }).click();
    await expect(page).toHaveURL(/\/facilities\/[0-9a-f-]{36}$/);
    await page.waitForLoadState("networkidle");
    await expect(page.getByText("AG-E2E-1").first()).toBeVisible();
    await expect(page.locator("dd, span", { hasText: `Sample Holding ${stamp}` }).first()).toBeVisible();

    await page.locator("#department-name").fill("Front office");
    await page.getByRole("button", { name: "ضيف القسم" }).click();
    await expect(page.getByRole("button", { name: "امسح Front office" })).toBeVisible();
    await page.getByRole("button", { name: "ضيف مستخدم" }).click();
    await page.locator("#account-name").fill("Sample Owner");
    await page.locator("#account-email").fill(`owner-${stamp}@dev.aiaetar.local`);
    await modal(page).locator("button[type=submit]").click();
    await expect(page.getByRole("listitem").filter({ hasText: "Sample Owner" })).toContainText("مستني يقبل الدعوة");
  });

  test("an old contract cohort is linked and shows in that facility's portal", async ({ page, browser }) => {
    await signInAsCeo(page);
    await page.goto("/facilities");
    await page.getByRole("link", { name: "ربط دفعات التعاقد" }).click();
    await page.getByRole("link", { name: "مش مربوطة" }).click();
    await expect(page).toHaveURL(/linked=false/);
    const row = page.getByRole("row").filter({ hasText: "النيل للتموين" });
    const code = (await row.locator(".ai-mono").first().innerText()).trim();
    await row.getByRole("button", { name: `اربط الدفعة ${code}` }).click();
    // Nothing is chosen for the person: saving without a facility is refused.
    await modal(page).locator("button[type=submit]").click();
    await expect(modal(page).locator(".ai-field-error")).toBeVisible();
    await modal(page).locator("select[name=facilityId]").selectOption({ label: "النيل لخدمات التموين" }, { force: true });
    await modal(page).locator("button[type=submit]").click();
    await expect(modal(page)).toHaveCount(0);
    await expect(row).toHaveCount(0);

    const nile = await (await browser.newContext()).newPage();
    await signInTo(nile, "nile-gm");
    await nile.goto("/portal/payments");
    await expect(nile.getByText(code).first()).toBeVisible();
    await nile.context().close();
  });

  test("the general manager changes what a role and one person open", async ({ page, browser }) => {
    await signInTo(page, "facility-gm");
    await page.goto("/portal/users");
    await page.waitForLoadState("networkidle");
    await page.getByRole("button", { name: "عدّل الصلاحيات" }).click();
    // The users page is not on offer to anyone else.
    await expect(page.getByRole("switch", { name: /^المستخدمون ·/ })).toHaveCount(0);
    await page.getByRole("switch", { name: "التعاقد والمدفوعات · مدير الجودة" }).click();
    await page.getByRole("button", { name: "حفظ", exact: true }).click();
    await expect(page.getByRole("button", { name: "عدّل الصلاحيات" })).toBeVisible();

    const employee = page.getByRole("row").filter({ hasText: "facility-employee@" });
    await employee.getByRole("button", { name: /^صلاحيات/ }).click();
    await modal(page).getByRole("radio", { name: "صلاحيات خاصة" }).click();
    await modal(page).getByLabel("المخالفات").check();
    await modal(page).getByRole("button", { name: "احفظ الصلاحيات" }).click();
    await expect(modal(page)).toHaveCount(0);
    await expect(employee).toContainText("صلاحيات خاصة");

    const quality = await (await browser.newContext()).newPage();
    await signInTo(quality, "facility-quality");
    await quality.goto("/portal/payments");
    await expect(quality.getByRole("heading", { level: 1, name: "التعاقد والمدفوعات" })).toBeVisible();
    await quality.context().close();

    // Their portal has no home, so it opens on their first section: the findings of their own department.
    const worker = await (await browser.newContext()).newPage();
    await worker.goto("/portal/login");
    await worker.waitForLoadState("networkidle");
    await worker.locator("input[name=email]").fill("facility-employee@dev.aiaetar.local");
    await worker.locator("input[name=password]").fill(PASSWORD);
    await worker.locator("button[type=submit]").click();
    await expect(worker).toHaveURL(/\/portal\/findings$/);
    await expect(worker.getByText("NCR-", { exact: false }).first()).toBeVisible();
    await expect(worker.locator('nav a[href="/portal/readiness"]')).toHaveCount(0);
    await worker.context().close();
  });

  test("language, theme and search work from any page", async ({ page }) => {
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(e.message));
    await signInTo(page, "facility-gm");
    await page.waitForLoadState("networkidle");
    await page.keyboard.press("Control+k");
    await modal(page).locator("input").first().fill("المدفوعات");
    await page.keyboard.press("Enter");
    await expect(page).toHaveURL(/\/portal\/payments/);
    await expect(modal(page)).toHaveCount(0);
    const dark = () => page.evaluate(() => document.documentElement.dataset.theme ?? document.documentElement.className);
    const before = await dark();
    await page.getByRole("button", { name: "الوضع الفاتح والغامق" }).click();
    await expect.poll(dark).not.toBe(before);
    await page.getByRole("button", { name: "English" }).click();
    await expect(page.locator("html")).toHaveAttribute("dir", "ltr");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Contract and payments");
    await page.getByRole("button", { name: "العربية" }).click(); // the choice is saved on the account
    await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
    expect(errors).toEqual([]);
  });
});
