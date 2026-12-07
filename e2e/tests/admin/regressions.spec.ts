import { expect, test } from "@playwright/test";

import { EDITOR, pickEligibleTrainee, signIn, signInAsCeo, signInAsOfficer } from "../../support/session";

// The admin's regressions: each one is a bug a staff member hit, written to fail on the code before its fix.
const WEB = process.env.WEB_URL ?? "http://127.0.0.1:3000";

test("the quality section the sidebar offers is a page, not a 404", async ({ page }) => {
  // Before 8e5c635 the sidebar listed /quality for quality.view and no page existed behind it.
  await signInAsCeo(page);
  await page.getByRole("navigation", { name: "الأقسام" }).getByRole("link", { name: "الجودة" }).click();

  await expect(page).toHaveURL(/\/quality$/);
  await expect(page.getByRole("heading", { name: "الجودة" })).toBeVisible();
  await expect(page.getByText("الصفحة غير موجودة")).toHaveCount(0);
});

test("resending an invitation leaves the button again, in one state or the other", async ({ page }) => {
  // Before 59aaf15 the button set itself to Loading and never left it: the toast said sent, the button said loading.
  await signInAsCeo(page);
  await page.goto("/users");
  const resend = page.getByRole("button", { name: "ابعت الدعوة تاني" }).first();
  await expect(resend).toBeVisible();

  await resend.click();

  // Whatever the answer, the button is usable again and says what it is: it does not sit on "loading" forever.
  await expect(page.getByRole("button", { name: "جارٍ التحميل" })).toHaveCount(0, { timeout: 15_000 });
  await expect(page.getByText("اتبعتت").first()).toBeVisible();
});

test("the invite screen accepts the addresses the API accepts", async ({ page }) => {
  // The API's CreateUserDtoValidator does not check the address' shape, so a one-label address is a user the system
  // will create. Before the form foundation the screen carried its own stricter expression and refused it.
  await signInAsCeo(page);
  await page.goto("/users");
  await page.getByRole("button", { name: "دعوة موظف" }).click();

  const email = `e2e-${Date.now()}@localhost`;
  await page.getByLabel("الاسم بالإنجليزي").fill("E2E Invite");
  await page.getByLabel("الإيميل").fill(email);
  await page.getByRole("button", { name: "ابعت الدعوة" }).click();

  await expect(page.getByText(`الدعوة اتبعتت على ${email}.`)).toBeVisible({ timeout: 15_000 });
});

test("every section the sidebar shows is a section the page lets that person open", async ({ page }) => {
  // Before 688d7b4 the sidebar was drawn from the role, not from the pages' own gates, so it offered doors that
  // answered "not found".
  await signIn(page, EDITOR);
  const links = page.getByRole("navigation", { name: "الأقسام" }).getByRole("link");
  const hrefs: string[] = [];
  for (const link of await links.all()) {
    const href = await link.getAttribute("href");
    if (href) hrefs.push(href);
  }
  expect(hrefs.length).toBeGreaterThan(0);

  for (const href of hrefs) {
    const response = await page.goto(href);
    expect(response?.status(), `the sidebar offers ${href}`).toBe(200);
    await expect(page.getByText("الصفحة غير موجودة"), `${href} opens`).toHaveCount(0);
  }
});

test("the document wizard reaches its review step instead of refusing a field it keeps on that step", async ({ page, browser }) => {
  // The dead end: the form requires the eligibility confirmation on every step, but the only such checkbox lives on
  // the review step, so "next" refused a field the officer could not reach. Nothing leaves the page; it is the
  // screen's own rule. This is the regression test for that bug.
  await signInAsOfficer(page, browser);
  await page.goto("/certificates");
  await page.getByRole("link", { name: "إصدار وثيقة" }).click();
  await page.waitForLoadState("networkidle");

  await pickEligibleTrainee(page);
  await page.getByRole("combobox", { name: "نوع الوثيقة" }).selectOption("QLF");
  for (const field of await page.locator("input[name^='field.']").all()) await field.fill("Hotel Operations");
  await page.getByRole("button", { name: "التالي: مراجعة السجل" }).click();

  await expect(page.getByRole("heading", { name: "مراجعة السجل" })).toBeVisible();
  await expect(page.getByText("السجل مستحق للإصدار")).toBeVisible();
  await expect(page.getByRole("checkbox", { name: /أؤكد/ })).toBeVisible();
});

test("a second qualification for a holder is refused, and the officer is told why", async ({ page, browser }) => {
  // The API refuses a second certificate for the same enrollment and template with 409 Certificates.AlreadyExists, and
  // attaches the existing one to the answer. The screen only looked at whether data came back, so it took the 409 for
  // a create, submitted the already-issued certificate, and told the officer "the draft was saved, but sending was
  // refused" - when nothing had been saved. The test issues one itself, then asks for the same one again.
  await signInAsOfficer(page, browser);
  const holder = await pickEligibleTrainee(page, "QLF");

  async function issueOnce() {
    await page.goto("/certificates");
    await page.getByRole("link", { name: "إصدار وثيقة" }).click();
    await page.waitForLoadState("networkidle");
    await page.getByRole("searchbox").fill(holder.fullName);
    await page.getByRole("button", { name: "بحث", exact: true }).click();
    await page.getByRole("button", { name: new RegExp(holder.fullName) }).first().click();
    await page.getByRole("combobox", { name: "نوع الوثيقة" }).selectOption("QLF");
    for (const field of await page.locator("input[name^='field.']").all()) await field.fill("Hotel Operations");
    await page.getByRole("button", { name: "التالي: مراجعة السجل" }).click();
    await page.getByRole("checkbox", { name: /أؤكد/ }).check();
    await page.getByRole("button", { name: "التالي: الحفظ والإرسال" }).click();
    await page.getByRole("button", { name: "حفظ وإرسال للاعتماد" }).click();
  }

  await issueOnce();
  await expect(page).toHaveURL(/\/certificates\/[0-9a-f-]{36}$/);

  // The same qualification again: the system refuses it, and the officer is told that, not told a draft was saved.
  await issueOnce();
  await expect(page.getByText(/توجد شهادة من هذا القالب لهذا التسجيل بالفعل/)).toBeVisible();
  await expect(page).toHaveURL(/\/certificates\/new$/);
});

test("the certificate's PDF downloads from the site's own route", async ({ page }) => {
  // Before 46fa8e3 the button pointed the browser straight at the API's file, which iPhone Safari shows instead of
  // saving, and the site had no route of its own. The site now serves it and hands the file over.
  await signInAsCeo(page);
  const verifyUrl: string = await page.evaluate(async () => {
    const list = await (await fetch("/api/backend/certificates?status=Issued&pageSize=1")).json();
    const id = list.data.items[0].id;
    const details = await (await fetch(`/api/backend/certificates/${id}`)).json();
    return details.data.verifyUrl;
  });
  const code = verifyUrl.split("/verify/")[1].replace(/\/+$/, "");

  const file = await page.request.get(`${WEB}/api/verify-pdf/${code}`);
  expect(file.status()).toBe(200);
  expect(file.headers()["content-type"]).toContain("pdf");

  await page.goto(`${WEB}/verify/${code}`);
  const [download] = await Promise.all([
    page.waitForEvent("download"),
    page.getByRole("link", { name: /Download PDF|تحميل الشهادة/ }).click(),
  ]);
  expect(download.suggestedFilename()).toMatch(/\.pdf$/);
  const bytes = await (await download.createReadStream()).read();
  expect(bytes?.subarray(0, 4).toString("latin1")).toBe("%PDF");
});
