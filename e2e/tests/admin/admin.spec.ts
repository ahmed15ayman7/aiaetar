import fs from "node:fs";

import { expect as baseExpect, test, type Browser, type Page } from "@playwright/test";

// The suite's default window is 15 s. The officer/CEO round trip below widens its own; every other test here
// asserts inside the default.
const expect = baseExpect;

import { ceoCode, pickEligibleTrainee, signIn, signInAsCeo, signInAsOfficer } from "../../support/session";
import { totp } from "../../support/totp";
import { xlsx } from "../../support/xlsx";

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
  const recoveryCode = (await page.locator("main ul li").first().innerText()).trim();
  await page.getByRole("button", { name: "تم، إلى لوحة التحكم" }).click();
  await expect(page).toHaveURL("/");
  await expect(page.getByRole("navigation").getByRole("link", { name: "المستخدمون والصلاحيات" })).toBeVisible();

  // A lost phone: the person resets 2FA themselves with a recovery code and links the new phone at once.
  await page.goto("/passkeys");
  await page.getByRole("button", { name: "إعادة تعيين على موبايل جديد" }).click();
  await page.locator("input[name=code]").fill(recoveryCode);
  await page.getByRole("button", { name: "أعد التعيين" }).click();
  await expect(page).toHaveURL("/two-factor");
  const newKey = (await page.locator("code").innerText()).replace(/\s/g, "");
  expect(newKey).not.toBe(key);
  await page.locator("input[name=code]").fill(totp(newKey));
  await page.locator("button[type=submit]").click();
  await expect(page.locator("main ul li")).toHaveCount(10);
});

test("the email-link pages work without a session", async ({ page }) => {
  await page.goto("/forgot-password");
  await page.waitForLoadState("networkidle"); // the form only posts once React has hydrated it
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

test("the certificates officer bulk-issues from Excel and follows the issuing live", async ({ page, browser }) => {
  // The CEO marks a contract cohort paid, so its new trainees are ready.
  const ceo = await (await browser.newContext()).newPage();
  await signInAsCeo(ceo);
  const code = await ceoCode(ceo);
  // Other tests add contract cohorts and fill seats, so take one still open with a seat, and pay it if it isn't yet.
  const { cohortId, paid } = await ceo.evaluate(async (twoFactorCode) => {
    const cohorts = await (await fetch("/api/backend/cohorts?type=Contract&pageSize=50")).json();
    type Cohort = { id: string; status: string; capacity: number | null; enrolledCount: number; contractPaid: boolean };
    const open = (cohorts.data.items as Cohort[]).filter((c) => !["Completed", "Cancelled"].includes(c.status) && (c.capacity === null || c.enrolledCount < c.capacity));
    const cohort = open.find((c) => c.contractPaid) ?? open[0];
    if (cohort.contractPaid) return { cohortId: cohort.id, paid: true };
    const confirm = await fetch(`/api/backend/cohorts/${cohort.id}/contract-payment/confirm`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ paymentRef: "E2E-BULK", twoFactorCode }),
    });
    return { cohortId: cohort.id, paid: confirm.ok };
  }, code);
  expect(paid).toBe(true);
  await ceo.context().close();
  await signInAsOfficer(page, browser);

  await page.goto("/certificates/bulk");
  // The template is a real download from the screen, not a request the harness makes: the officer clicks the link.
  const [template] = await Promise.all([
    page.waitForEvent("download"),
    page.getByRole("link", { name: "تحميل القالب" }).click(),
  ]);
  expect(template.suggestedFilename()).toBe("bulk-issue-template.xlsx");
  const bytes = fs.readFileSync((await template.path())!);
  expect(bytes.subarray(0, 2).toString("latin1")).toBe("PK"); // an .xlsx is a zip container
  expect(bytes.byteLength).toBeGreaterThan(1000);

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
  await expect(rows.nth(1)).toContainText("غير صالح");

  await page.getByRole("checkbox").check();
  await page.getByRole("button", { name: /^إصدار 1/ }).click();
  await expect(page.getByText("1 شهادات راحت للاعتماد")).toBeVisible({ timeout: 15_000 }); // the issuing job wakes every 5 s
  await expect(rows.nth(0)).toContainText("نجح");
});

test("the CEO finds a document waiting in the register, approves it with a 2FA code, and it gets its QR", async ({ page }) => {
  await signInAsCeo(page);
  await page.goto("/certificates");
  await expect(page.getByRole("heading", { name: "سجل الوثائق" })).toBeVisible();
  await page.getByRole("navigation", { name: "تصفية حسب الحالة" }).getByRole("link", { name: "بانتظار الاعتماد" }).click();
  await expect(page).toHaveURL(/status=PendingApproval/);
  await page.locator("tbody tr a").first().click();

  await page.getByRole("button", { name: "اعتماد وإتاحة" }).first().click();
  await expect(page.getByRole("dialog", { name: "اعتماد وإتاحة" })).toBeVisible();
  await page.locator("input[name=code]").fill(await ceoCode(page));
  await page.locator("form button[type=submit]").click();

  await expect(page.getByRole("heading", { name: "رابط التحقق" })).toBeVisible();
  await expect(page.locator("section", { hasText: "بيانات الوثيقة" })).toContainText("سارية");
  // The verify card holds three <code> blocks: the verify code, the serial and the full verify URL. Assert the URL
  // block itself, and that its last segment is the code shown beside it, rather than "some code on the page".
  const verifyCard = page.locator("section").filter({ has: page.getByRole("heading", { name: "رابط التحقق" }) });
  const verifyUrl = verifyCard.locator("code").filter({ hasText: /^https?:\/\// });
  const verifyCode = verifyCard.locator("code").filter({ hasText: /^[0-9A-Z]{10}$/ });
  await expect(verifyUrl).toHaveCount(1);
  await expect(verifyCode).toHaveCount(1);
  await expect(verifyUrl).toHaveText(new RegExp(`^https?://\\S+/verify/${await verifyCode.innerText()}$`));
  await page.getByRole("link", { name: "سجل الوثيقة" }).click();
  await expect(page.getByText("اتعتمدت واتاحت")).toBeVisible();
});

test("the officer issues a document and corrects another, and the CEO approves both from the queue", async ({ page, browser }) => {
  // This one drives the whole officer-then-CEO round trip, and on a slow box each notice lands after the suite's
  // 15 s default (the traces had the POST answer 200 with the notice already in the final DOM). Every assertion
  // in this test waits longer, and the test gets its own budget so the window cannot be cut off by the suite cap.
  test.setTimeout(300_000);
  const expect = baseExpect.configure({ timeout: 60_000 });

  await signInAsOfficer(page, browser);

  // One qualification for a staff member, saved and sent for approval.
  await page.goto("/certificates");
  await page.getByRole("link", { name: "إصدار وثيقة" }).click();
  await page.waitForLoadState("networkidle"); // the form only works once React has hydrated it
  await pickEligibleTrainee(page);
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
  await expect(ceo.getByRole("status").filter({ hasText: /^اتعتمد \d+/ })).toBeVisible();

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
    await expect(ceo.getByRole("status").filter({ hasText: /^اترفض تحويل/ })).toBeVisible();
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
  await page.goto(`/users?q=${encodeURIComponent("editor@dev.aiaetar.local")}`);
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
