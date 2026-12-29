import { readFile } from "node:fs/promises";

import { expect, test } from "@playwright/test";

import { EDITOR, INVITED_ACCOUNT, eligibleTrainee, pickEligibleTrainee, signIn, signInAsCeo, signInAsOfficer } from "../../support/session";

// The admin's regressions: each one is a bug a staff member hit, written to fail on the code before its fix.
const WEB = process.env.WEB_URL ?? "http://127.0.0.1:3000";

test("the quality section the sidebar offers is a page, not a 404", async ({ page }) => {
  // Before 8e5c635 the sidebar listed /quality for quality.view and no page existed behind it.
  await signInAsCeo(page);
  await page.getByRole("navigation", { name: "الأقسام" }).getByRole("link", { name: "التأهيل والجودة" }).click();
  await page.getByRole("navigation", { name: "الأقسام" }).getByRole("link", { name: "بلاغات التحقق" }).click();

  await expect(page).toHaveURL(/\/quality$/);
  await expect(page.getByRole("heading", { name: "بلاغات التحقق" })).toBeVisible();
  await expect(page.getByText("الصفحة غير موجودة")).toHaveCount(0);
});

test("resending an invitation leaves the button again, in one state or the other", async ({ page }) => {
  // Before 59aaf15 the button set itself to Loading and never left it: the toast said sent, the button said loading.
  await signInAsCeo(page);

  // The list is 20 rows of a 31-account seed ordered by name, and the faker accounts in it are named at random on every
  // seed, so the invited account lands on the first page only by luck: the test asks the list for it by name instead,
  // the way "an account still waiting on its invitation" already does.
  await page.goto(`/users?q=${encodeURIComponent(INVITED_ACCOUNT)}`);
  const row = page.getByRole("row", { name: new RegExp(INVITED_ACCOUNT.replace(".", "\\.")) });
  await expect(row).toBeVisible();
  const resend = row.getByRole("button", { name: "ابعت الدعوة تاني" });
  await expect(resend).toBeVisible();

  await resend.click();

  // Whatever the answer, the button is usable again and says what it is: it does not sit on "loading" forever.
  await expect(page.getByRole("button", { name: "جارٍ التحميل" })).toHaveCount(0, { timeout: 15_000 });
  await expect(page.getByText("اتبعتت").first()).toBeVisible();
});

test("the person screen accepts the addresses the API accepts", async ({ page }) => {
  // The API validates an address with FluentValidation's EmailAddress, which accepts a domain with no dot. Before the
  // form foundation the screen carried its own stricter expression, a local part, an @, and a dotted domain, so it
  // refused addresses the system would have created: nothing left the page.
  await signInAsCeo(page);
  await page.goto("/individuals/new");
  await page.waitForLoadState("networkidle");

  // A real Egyptian national ID: century digit, birth date, governorate, a serial that changes every run.
  const serial = String(Date.now()).slice(-5);
  const nationalId = `302071501${serial}`;
  const address = `e2e-${Date.now()}@localhost`;

  const created = page.waitForResponse(
    (response) => response.url().includes("/api/backend/people") && response.request().method() === "POST",
    { timeout: 15_000 },
  );

  await page.getByRole("textbox", { name: /الاسم بالإنجليزية/ }).fill("Ahmed Test");
  await page.locator("#f-idNumber").fill(nationalId);
  await page.getByRole("textbox", { name: /^الإيميل/ }).fill(address);
  await page.getByRole("button", { name: "إضافة" }).click();

  // The address is not refused here, and not refused there either: the person the API creates is one the screen
  // would have blocked.
  const response = await created;
  const body = await response.text();
  expect(response.status(), body).toBeLessThan(400);
});

test("every section the sidebar shows is a section the page lets that person open", async ({ page }) => {
  // Before 688d7b4 the sidebar was drawn from the role, not from the pages' own gates, so it offered doors that
  // answered "not found".
  await signIn(page, EDITOR);
  const links = page.getByRole("navigation", { name: "الأقسام" }).getByRole("link");
  // signIn clicks submit and returns: the sidebar only exists once the form has actually signed in.
  await expect(links.first()).toBeVisible();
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
  // refused" - when nothing had been saved.
  await signInAsOfficer(page, browser);
  const holder = await eligibleTrainee(page, "QLF");

  // The first qualification exists already, put there the way the screen puts it there (same endpoint, same body).
  const before = await page.evaluate(async (fullName: string) => {
    const people = await (await fetch(`/api/backend/people?search=${encodeURIComponent(fullName)}&pageSize=8`)).json();
    const person = people.data.items[0];
    const enrollments = await (await fetch(`/api/backend/enrollments?personId=${person.id}&pageSize=50`)).json();
    const enrollment = enrollments.data.items.find((e: { paymentStatus: string; status: string }) => e.paymentStatus === "Confirmed" && e.status === "Completed");
    const created = await fetch("/api/backend/certificates", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ templateCode: "QLF", personId: person.id, enrollmentId: enrollment.id, fields: { field: "Hotel Operations" }, eligibilityConfirmed: true }),
    });
    const list = await (await fetch(`/api/backend/certificates?search=${encodeURIComponent(fullName)}&pageSize=50`)).json();
    const qlf = (list.data?.items ?? []).filter((c: { templateCode: string }) => (c.templateCode ?? "").split("-")[0] === "QLF");
    return { created: created.status, count: qlf.length };
  }, holder.fullName);
  // 409 means the qualification was already there, which is the same collision the test needs.
  expect([200, 201, 409], "the first qualification exists for the test to collide with").toContain(before.created);
  // The register's templateCode is the template's own code ("QLF-004"), so a count taken with the raw type code
  // is always 0 and the last assertion of this test would pass without proving anything.
  expect(before.count, "the holder has a QLF to collide with").toBeGreaterThan(0);

  // The same qualification again, through the screen an officer uses.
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

  // The system's own refusal, in its own words, and no second record.
  await expect(page.getByText(/توجد شهادة من هذا القالب لهذا التسجيل بالفعل/).first()).toBeVisible();
  await expect(page).toHaveURL(/\/certificates\/new$/);
  const after = await page.evaluate(async (fullName: string) => {
    const list = await (await fetch(`/api/backend/certificates?search=${encodeURIComponent(fullName)}&pageSize=50`)).json();
    return (list.data?.items ?? []).filter((c: { templateCode: string }) => (c.templateCode ?? "").split("-")[0] === "QLF").length;
  }, holder.fullName);
  expect(after).toBe(before.count);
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
  // The file Playwright saved, read whole: read() on the download's stream returns null until a chunk is buffered,
  // so it says nothing about what the server sent.
  const saved = await download.path();
  const bytes = await readFile(saved!);
  expect(bytes.subarray(0, 4).toString("latin1")).toBe("%PDF");
});

// The certificate preview frames the PDF from /api/backend; the admin answered DENY and frame-ancestors 'none' there,
// so the browser showed a broken frame. Files may be framed by the admin itself, pages by nothing.
test("a certificate's PDF can be framed by the admin's own pages, and its pages by nothing", async ({ page }) => {
  test.setTimeout(180_000);
  await signInAsCeo(page);
  await page.goto("/certificates?status=Revoked");
  await page.getByRole("button", { name: "إجراءات الصف" }).first().click();
  await expect(page.getByRole("menuitem", { name: "معاينة PDF" })).toBeVisible();
  await page.getByRole("menuitem", { name: "فتح الصفحة" }).click();
  await page.waitForURL(/certificates\/[0-9a-f-]{36}/);
  const src = (await page.locator("iframe").getAttribute("src"))!;
  const headers = await page.evaluate(async (url) => {
    const pdf = await fetch(url);
    const self = await fetch(location.pathname);
    return { type: pdf.headers.get("content-type"), frame: pdf.headers.get("x-frame-options"), csp: pdf.headers.get("content-security-policy"), page: self.headers.get("x-frame-options") };
  }, src);
  expect(headers).toEqual({ type: "application/pdf", frame: "SAMEORIGIN", csp: "script-src 'none'; frame-ancestors 'self'", page: "DENY" });

  // The row menu's delete asks first; cancelling leaves the row.
  await page.goto("/programs");
  await page.getByRole("button", { name: "إجراءات الصف" }).first().click();
  await page.getByRole("menuitem", { name: "مسح" }).click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await page.getByRole("dialog").getByRole("button", { name: "إلغاء" }).click();
  await expect(page.getByRole("dialog")).toHaveCount(0);

  // A payment's menu opens the trainee and, for a submitted receipt, the receipt and its review in the queue. Other
  // tests decide the seeded receipts, so this one records its own on an open-cohort registration still unpaid (or sent
  // back), with a file, as staff do for a transfer that came another way.
  const ref = `E2E${Date.now()}`;
  const recorded = await page.evaluate(async (paymentRef) => {
    for (const paymentStatus of ["Unpaid", "Rejected"]) {
      const list = await (await fetch(`/api/backend/enrollments?paymentStatus=${paymentStatus}&cohortType=Open&status=Registered&pageSize=1`)).json();
      const enrollment = list.data?.items?.[0];
      if (!enrollment) continue;
      const form = new FormData();
      form.set("paymentRef", paymentRef);
      form.set("paidAmount", String(enrollment.amountDue || 1));
      form.set("file", new Blob([Uint8Array.from(atob("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg=="), (c) => c.charCodeAt(0))], { type: "image/png" }), "receipt.png");
      return (await fetch(`/api/backend/enrollments/${enrollment.id}/receipt`, { method: "POST", body: form })).status;
    }
    return 0;
  }, ref);
  expect(recorded).toBe(200);
  // Oldest first, 20 a page: the receipt just recorded is on the last page.
  const waiting = await page.evaluate(async () => (await (await fetch("/api/backend/enrollments?paymentStatus=ReceiptSubmitted&pageSize=1")).json()).data.totalItems as number);
  await page.goto(`/payments?status=ReceiptSubmitted&page=${Math.ceil(waiting / 20)}`);
  await page.locator("tbody tr", { hasText: ref }).getByRole("button", { name: "إجراءات الصف" }).click();
  await expect(page.getByRole("menuitem", { name: "عرض الإيصال" })).toBeVisible();
  await page.getByRole("menuitem", { name: "مراجعة في طابور الاعتماد" }).click();
  await page.waitForURL(/approvals\?tab=pay/);
});

test("every page names itself in the browser tab and the icon loads without a session", async ({ page, request }) => {
  await page.goto("/login");
  await expect(page).toHaveTitle("تسجيل الدخول · لوحة التحكم · AIAETAR");
  for (const icon of ["/favicon.ico", "/icon.png", "/apple-icon.png"]) expect((await request.get(icon, { maxRedirects: 0 })).status()).toBe(200);

  await signInAsCeo(page);
  await expect(page).toHaveTitle("الرئيسية · لوحة التحكم · AIAETAR");
  await page.goto("/certificates/bulk-issues");
  await expect(page).toHaveTitle("الشهادات · لوحة التحكم · AIAETAR");
});

test("revoking a certificate asks in a dialog over the page, not a form pushed into its header", async ({ page }) => {
  await signInAsCeo(page);
  await page.goto("/certificates?status=Issued");
  await page.locator("tbody tr a").first().click();
  await page.getByRole("button", { name: "إلغاء الوثيقة" }).click();
  const dialog = page.getByRole("dialog", { name: "إلغاء الوثيقة" });
  await expect(dialog).toBeVisible();
  await expect(dialog.getByLabel("كود التحقق بخطوتين")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
});
