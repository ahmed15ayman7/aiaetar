import { expect, test, type Browser, type Page } from "@playwright/test";

import { totp } from "./totp";
import { xlsx } from "./xlsx";

const PASSWORD = "Aiaetar-Dev-2026";
const CEO_KEY = "JBSWY3DPEHPK3PXPJBSWY3DPEHPK3PXP";

async function signIn(page: Page, email: string) {
  await page.goto("/login");
  await page.locator("input[name=email]").fill(email);
  await page.locator("input[name=password]").fill(PASSWORD);
  await page.locator("button[type=submit]").click();
}

test("without a session every page goes to sign-in, in Arabic and right-to-left", async ({ page }) => {
  await page.goto("/certificates");
  await expect(page).toHaveURL(/\/login\?next=%2Fcertificates/);
  await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
  await expect(page.getByRole("heading", { name: "تسجيل الدخول" })).toBeVisible();
});

test("a wrong password shows the backend's own message", async ({ page }) => {
  await page.goto("/login");
  await page.locator("input[name=email]").fill("editor@dev.aiaetar.local");
  await page.locator("input[name=password]").fill("Wrong-Password-1");
  await page.locator("button[type=submit]").click();
  await expect(page.locator("p[role=alert]")).toBeVisible();
  await expect(page).toHaveURL(/\/login/);
});

test("the CEO signs in with a 2FA code, sees only their sections, and the tokens never reach JavaScript", async ({ page, context }) => {
  await signInAsCeo(page);
  const nav = page.getByRole("navigation");
  await expect(nav.getByRole("link", { name: "مستني اعتمادك" })).toBeVisible();
  await expect(nav.getByRole("link", { name: "سجل التدقيق" })).toBeVisible();

  const cookies = await context.cookies();
  expect(cookies.filter((c) => c.name.startsWith("aiaetar_") && c.name !== "aiaetar_locale").every((c) => c.httpOnly)).toBe(true);
  expect(await page.evaluate(() => document.cookie)).not.toContain("aiaetar_rt");
});

test("an editor sees no certificate sections, and a section outside their permissions is not found", async ({ page }) => {
  await signIn(page, "editor@dev.aiaetar.local");
  await expect(page).toHaveURL("/");
  await expect(page.getByRole("navigation").getByRole("link", { name: "الشهادات" })).toHaveCount(0);
  const response = await page.goto("/certificates");
  expect(response?.status()).toBe(404);
});

test("the language switch turns the whole interface to English, left-to-right", async ({ page }) => {
  await signIn(page, "editor@dev.aiaetar.local");
  await expect(page).toHaveURL("/");
  await page.getByRole("button", { name: "تبديل اللغة" }).click();
  await expect(page.locator("html")).toHaveAttribute("dir", "ltr");
  await expect(page.getByRole("link", { name: "Home" })).toBeVisible();
  await page.getByRole("button", { name: "Switch language" }).click();
  await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
});

test("signing out ends the session", async ({ page }) => {
  await signIn(page, "editor@dev.aiaetar.local");
  await expect(page).toHaveURL("/");
  await page.getByRole("button", { name: "الحساب" }).click();
  await page.getByRole("menuitem", { name: "تسجيل الخروج" }).click();
  await page.getByRole("button", { name: "تسجيل الخروج" }).click();
  await expect(page).toHaveURL(/\/login/);
  await page.goto("/");
  await expect(page).toHaveURL(/\/login/);
});

// The backend accepts each authenticator code once, and a code for up to 90 s either side of now.
// So each CEO sign-in in a run (workers: 1) takes a neighbouring time step not used yet.
const usedCeoCodes = new Set<string>();

// The backend takes each code once, from two 30 s steps either side of now; used codes are remembered for 4 minutes.
async function ceoCode(page: Page) {
  for (;;) {
    const code = [0, 1, -1, 2, -2].map((step) => totp(CEO_KEY, Date.now() + step * 30_000)).find((c) => !usedCeoCodes.has(c));
    if (code) {
      usedCeoCodes.add(code);
      return code;
    }
    await page.waitForTimeout(5_000); // every code in the window is spent; the next 30 s step brings a new one
  }
}

async function signInAsCeo(page: Page) {
  await signIn(page, "ceo@dev.aiaetar.local");
  await page.locator("input[name=code]").fill(await ceoCode(page));
  await page.locator("button[type=submit]").click();
  await expect(page).toHaveURL("/");
}

test("an account whose permissions need 2FA must enrol first, then gets recovery codes", async ({ page, browser }) => {
  // The IT admin holds users.manage, which needs 2FA. The CEO resets it first, through this app, so the test reruns.
  const ceo = await (await browser.newContext()).newPage();
  await signInAsCeo(ceo);
  const reset = await ceo.evaluate(async () => {
    const list = await (await fetch("/api/backend/users?search=it@dev.aiaetar.local")).json();
    const id = list.data.items[0].id;
    return (await fetch(`/api/backend/users/${id}/2fa/reset`, { method: "POST" })).status;
  });
  expect(reset).toBe(200);
  await ceo.context().close();

  await signIn(page, "it@dev.aiaetar.local");
  await expect(page).toHaveURL("/two-factor");
  const key = (await page.locator("code").innerText()).replace(/\s/g, "");
  await page.locator("input[name=code]").fill(totp(key));
  await page.locator("button[type=submit]").click();
  await expect(page.locator("main ul li")).toHaveCount(10);
  await page.getByRole("button", { name: "تم، إلى لوحة التحكم" }).click();
  await expect(page).toHaveURL("/");
  await expect(page.getByRole("navigation").getByRole("link", { name: "المستخدمون والصلاحيات" })).toBeVisible();
});

test("the email-link pages work without a session", async ({ page }) => {
  await page.goto("/forgot-password");
  await page.locator("input[name=email]").fill("editor@dev.aiaetar.local");
  await page.locator("button[type=submit]").click();
  await expect(page.getByRole("status")).toContainText("رابط");

  await page.goto("/not-me");
  await expect(page.locator("p[role=alert]")).toBeVisible();
  await page.goto("/reset-password?user=00000000-0000-0000-0000-000000000000&token=bad");
  await page.locator("input[name=newPassword]").fill("Another-Strong-Pass-9");
  await page.locator("input[name=confirm]").fill("Another-Strong-Pass-9");
  await page.locator("button[type=submit]").click();
  await expect(page.locator("p[role=alert]")).toBeVisible();
});

test("an expired access token is refreshed quietly, even by requests arriving together", async ({ page, context }) => {
  test.skip(!process.env.SHORT_TOKENS, "needs the backend running with Jwt__AccessTokenMinutes=1");
  await signIn(page, "editor@dev.aiaetar.local");
  await expect(page).toHaveURL("/");
  const before = (await context.cookies()).find((c) => c.name === "aiaetar_rt")?.value;

  await page.waitForTimeout(35_000); // inside the 30 s refresh margin of a 1-minute token
  const statuses = await page.evaluate(() =>
    Promise.all(Array.from({ length: 5 }, () => fetch("/api/backend/auth/me").then((r) => r.status))));
  await page.reload();

  expect(statuses).toEqual([200, 200, 200, 200, 200]);
  await expect(page).toHaveURL("/");
  const after = (await context.cookies()).find((c) => c.name === "aiaetar_rt")?.value;
  expect(after).toBeTruthy();
  expect(after).not.toBe(before);
});

// The certificates officer's permissions need 2FA: the CEO resets it (so the suite reruns), then the officer enrols.
async function signInAsOfficer(page: Page, browser: Browser) {
  const ceo = await (await browser.newContext()).newPage();
  await signInAsCeo(ceo);
  await ceo.evaluate(async () => {
    const list = await (await fetch("/api/backend/users?search=certificates@dev.aiaetar.local")).json();
    await fetch(`/api/backend/users/${list.data.items[0].id}/2fa/reset`, { method: "POST" });
  });
  await ceo.context().close();

  await signIn(page, "certificates@dev.aiaetar.local");
  await expect(page).toHaveURL("/two-factor");
  const key = (await page.locator("code").innerText()).replace(/\s/g, "");
  await page.locator("input[name=code]").fill(totp(key));
  await page.locator("button[type=submit]").click();
  await page.getByRole("button", { name: "تم، إلى لوحة التحكم" }).click();
  await expect(page).toHaveURL("/");
}

test("the certificates officer bulk-issues from Excel and follows the issuing live", async ({ page, browser }) => {
  // The CEO marks a contract cohort paid, so its new trainees are ready.
  const ceo = await (await browser.newContext()).newPage();
  await signInAsCeo(ceo);
  const code = await ceoCode(ceo);
  const cohortId = await ceo.evaluate(async (twoFactorCode) => {
    const cohorts = await (await fetch("/api/backend/cohorts?type=Contract")).json();
    const id: string = cohorts.data.items[0].id;
    await fetch(`/api/backend/cohorts/${id}/contract-payment/confirm`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ paymentRef: "E2E-BULK", twoFactorCode }),
    }); // already paid on a rerun: that answer doesn't matter
    return id;
  }, code);
  await ceo.context().close();
  await signInAsOfficer(page, browser);

  await page.goto("/certificates/bulk");
  const template = await page.request.get("/api/backend/certificates/bulk-issues/template");
  expect(template.headers()["content-type"]).toContain("spreadsheetml");

  const header = ["Full name (English) / الاسم بالإنجليزية", "Full name (Arabic) / الاسم بالعربية", "ID type (NationalId or Passport) / نوع الهوية",
    "ID number / رقم الهوية", "Nationality (EG) / الجنسية", "Mobile / الموبايل", "Email / البريد الإلكتروني"];
  const nationalId = `301010101${String(Date.now()).slice(-5)}`; // new person every run
  await page.locator("select[name=cohortId]").selectOption(cohortId);
  for (const field of await page.locator("input[name^='Fields[']").all()) await field.fill("E2E");
  await page.locator("input[name=file]").setInputFiles({
    name: "trainees.xlsx",
    mimeType: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    buffer: xlsx([header,
      ["Bulk Trainee", "متدرب تجريبي", "NationalId", nationalId, "EG", "01005554433", `bulk${nationalId}@example.com`],
      ["Bad Id Trainee", "رقم غلط", "NationalId", "123", "EG", "01005554433", "bad@example.com"]]),
  });
  await page.getByRole("button", { name: "فحص الملف" }).click();

  const rows = page.locator("tbody tr");
  await expect(rows).toHaveCount(2);
  await expect(rows.nth(0)).toContainText("جاهز");
  await expect(rows.nth(1)).toContainText("فيه خطأ");

  await page.getByRole("checkbox").check();
  await page.getByRole("button", { name: /^إصدار 1/ }).click();
  await expect(page.getByText("1 شهادات راحت للاعتماد")).toBeVisible({ timeout: 15_000 }); // the issuing job wakes every 5 s
  await expect(rows.nth(0)).toContainText("راح للاعتماد");
});

test("the CEO finds a document waiting in the register, approves it with a 2FA code, and it gets its QR", async ({ page }) => {
  await signInAsCeo(page);
  await page.goto("/certificates");
  await expect(page.getByRole("heading", { name: "سجل الوثائق" })).toBeVisible();
  await page.getByRole("navigation", { name: "تصفية حسب الحالة" }).getByRole("link", { name: "بانتظار الاعتماد" }).click();
  await expect(page).toHaveURL(/status=PendingApproval/);
  await page.locator("tbody tr a").first().click();

  await page.getByRole("button", { name: "اعتماد وإتاحة" }).first().click();
  await page.locator("input[name=code]").fill(await ceoCode(page));
  await page.locator("form button[type=submit]").click();

  await expect(page.getByRole("heading", { name: "رابط التحقق" })).toBeVisible();
  await expect(page.locator("section", { hasText: "بيانات الوثيقة" })).toContainText("سارية");
  await expect(page.locator("code")).toContainText("/verify/");
  await page.getByRole("link", { name: "سجل الوثيقة" }).click();
  await expect(page.getByText("اتعتمدت واتاحت")).toBeVisible();
});

test("the officer issues a document and corrects another, and the CEO approves both from the queue", async ({ page, browser }) => {
  await signInAsOfficer(page, browser);

  // One qualification for a staff member, saved and sent for approval.
  await page.goto("/certificates");
  await page.getByRole("link", { name: "إصدار وثيقة" }).click();
  await page.waitForLoadState("networkidle"); // the form only works once React has hydrated it
  const staff: string = await page.evaluate(async () => (await (await fetch("/api/backend/people?role=Staff&pageSize=1")).json()).data.items[0].fullName);
  await page.getByRole("searchbox").fill(staff);
  await page.getByRole("button", { name: "بحث", exact: true }).click();
  await page.getByRole("button", { name: new RegExp(staff) }).first().click();
  await page.getByRole("combobox", { name: "نوع الوثيقة" }).selectOption("QLF");
  for (const field of await page.locator("input[name^='field.']").all()) await field.fill("Hotel Operations");
  await expect(page.getByRole("complementary", { name: "معاينة حيّة" })).toContainText("Hotel Operations");
  await page.getByRole("button", { name: "التالي: مراجعة السجل" }).click();
  await expect(page.getByText("السجل مستحق للإصدار")).toBeVisible();
  await page.getByRole("checkbox").check();
  await page.getByRole("button", { name: "التالي: الحفظ والإرسال" }).click();
  await page.getByRole("button", { name: "حفظ وإرسال للاعتماد" }).click();
  await expect(page).toHaveURL(/\/certificates\/[0-9a-f-]{36}$/);
  await expect(page.locator("section", { hasText: "بيانات الوثيقة" })).toContainText("بانتظار الاعتماد");

  // A same-number correction of a valid document, with its supporting document.
  const issued: string = await page.evaluate(async () => {
    const list = await (await fetch("/api/backend/certificates?status=Issued&pageSize=100")).json();
    return list.data.items.find((c: { hasPendingVersion: boolean }) => !c.hasPendingVersion).id;
  });
  await page.goto(`/certificates/${issued}`);
  await page.getByRole("link", { name: /^تصحيح/ }).click();
  await page.waitForLoadState("networkidle");
  await page.getByText("تصحيح الاسم").click();
  await page.locator("input[name=reason]").fill("Spelling of the family name");
  await page.locator("input[name=file]").setInputFiles({
    name: "id-copy.png",
    mimeType: "image/png",
    buffer: Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==", "base64"),
  });
  await page.getByRole("checkbox").check();
  await page.getByRole("button", { name: "إرسال التصحيح للاعتماد" }).click();
  await expect(page.getByText(/مستني الاعتماد/)).toBeVisible();

  // The CEO approves everything waiting in one go; anything flagged is left for one-by-one review.
  const ceo = await (await browser.newContext()).newPage();
  await signInAsCeo(ceo);
  await ceo.goto("/approvals");
  await ceo.waitForLoadState("networkidle");
  await expect(ceo.getByText(/^تصحيح v\d/).first()).toBeVisible();
  await ceo.getByRole("checkbox", { name: "اختيار الكل", exact: true }).check();
  await ceo.getByRole("button", { name: /اعتماد المختار/ }).click();
  await ceo.locator("input[name=code]").fill(await ceoCode(ceo));
  await ceo.getByRole("button", { name: /^اعتماد \d/ }).click();
  await expect(ceo.getByText(/^اتعتمد \d+/)).toBeVisible();

  // The home page counts what is waiting, and the transfers tab sends a receipt back with a reason.
  await ceo.goto("/");
  await expect(ceo.getByRole("link", { name: "افتح قائمة الاعتماد" }).first()).toBeVisible();
  await ceo.goto("/approvals?tab=pay");
  await ceo.waitForLoadState("networkidle");
  // The dev data seeds receipts, but earlier runs may have decided them all.
  const reject = ceo.getByRole("button", { name: "رفض بسبب" });
  if (await reject.count()) {
    await reject.first().click();
    await ceo.locator("input[name=reason]").fill("The transfer number is not on the statement");
    await ceo.getByRole("button", { name: "رفض بسبب" }).last().click();
    await expect(ceo.getByText(/^اترفض تحويل/)).toBeVisible();
  } else await expect(ceo.getByText("مفيش تحويلات مستنية التأكيد.")).toBeVisible();
  await ceo.context().close();
});

test("the CEO opens the people, programmes, users and audit registers, and a user's permission change saves and reverts", async ({ page }) => {
  await signInAsCeo(page);
  for (const [path, heading] of [["/individuals", "الأفراد"], ["/programs", "البرامج"], ["/audit", "سجل التدقيق"], ["/users", "المستخدمون والصلاحيات"]]) {
    await page.goto(path);
    await expect(page.getByRole("heading", { level: 1, name: heading })).toBeVisible();
  }

  // The editor's account: grant one permission outside the role, see it marked, then take it back.
  await page.getByRole("searchbox").fill("editor@dev.aiaetar.local");
  await page.getByRole("button", { name: "تصفية" }).click();
  await page.locator("table tbody a").first().click();
  const cell = page.getByRole("button", { name: "عرض المنشآت", exact: true });
  await expect(cell).toHaveAttribute("aria-pressed", "false");
  await cell.click();
  await page.getByRole("button", { name: "حفظ الصلاحيات" }).click();
  await expect(cell).toHaveAttribute("aria-pressed", "true");
  await expect(cell).toHaveClass(/off-role/);
  await cell.click();
  await page.getByRole("button", { name: "حفظ الصلاحيات" }).click();
  await expect(cell).toHaveClass(/^perm$/);
});
