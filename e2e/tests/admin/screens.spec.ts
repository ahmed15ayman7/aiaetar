import { expect, test, type BrowserContext, type Page } from "@playwright/test";

import { EMPTY_ACCOUNT, INVITED_ACCOUNT, PASSWORD, signIn, signInAsCeo } from "../../support/session";

// Every screen of the dashboard, opened once in each language. A page that throws, 404s, or answers in the wrong
// language is a bug a staff member would hit and nothing else in the gate would catch: compile, lint and the unit
// tests never render a page, and the regression tests only touch the nine screens a client complained about.
const ADMIN = process.env.ADMIN_URL ?? "http://127.0.0.1:3001";
const LOCALE_COOKIE = "aiaetar_locale";

// The heading each screen shows, which is the sidebar's own label for it.
const SCREENS: { path: string; ar: string; en: string }[] = [
  { path: "/individuals", ar: "الأفراد", en: "Individuals" },
  { path: "/facilities", ar: "المنشآت", en: "Facilities" },
  { path: "/programs", ar: "البرامج", en: "Programmes" },
  { path: "/registrations", ar: "طلبات الدبلومات", en: "Program registrations" },
  { path: "/certificates", ar: "الشهادات", en: "Certificates" },
  { path: "/documents", ar: "الوثائق", en: "Documents" },
  { path: "/badges", ar: "البادجات", en: "Badges" },
  { path: "/approvals", ar: "مستني اعتمادك", en: "Awaiting your approval" },
  { path: "/quality", ar: "بلاغات التحقق", en: "Verification reports" },
  { path: "/departments/quality", ar: "التأهيل والجودة", en: "Qualification & Quality" },
  { path: "/departments/training", ar: "التدريب والتطوير", en: "Training & Development" },
  { path: "/assessments", ar: "تقييمات المنشآت", en: "Facility assessments" },
  { path: "/findings", ar: "المخالفات", en: "Findings" },
  { path: "/journal", ar: "المجلة", en: "Journal" },
  { path: "/reports", ar: "التقارير", en: "Reports" },
  { path: "/payments", ar: "المدفوعات", en: "Payments" },
  { path: "/expenses", ar: "المصروفات", en: "Expenses" },
  { path: "/library", ar: "المكتبة", en: "Library" },
  { path: "/audit", ar: "سجل التدقيق", en: "Audit log" },
  { path: "/users", ar: "المستخدمون والصلاحيات", en: "Users & permissions" },
  { path: "/settings", ar: "الإعدادات", en: "Settings" },
  { path: "/recycle-bin", ar: "سلة المحذوفات", en: "Recycle bin" },
];

async function withLocale(context: BrowserContext, locale: "ar" | "en") {
  await context.addCookies([{ name: LOCALE_COOKIE, value: locale, url: ADMIN }]);
}

async function openEveryScreen(page: Page, locale: "ar" | "en") {
  // The home screen greets the signed-in person instead of naming itself, so it is the one screen without a label.
  const home = await page.goto("/");
  expect(home?.status(), "/ answered").toBe(200);
  await expect(page.getByRole("heading", { level: 1 }), `/ in ${locale}`).toBeVisible();

  for (const screen of SCREENS) {
    const response = await page.goto(screen.path);
    // notFound() and a thrown page both leave the 200 path; a heading in the wrong language is the same class of bug.
    expect(response?.status(), `${screen.path} answered ${response?.status()}`).toBe(200);
    await expect(page.getByRole("heading", { level: 1, name: screen[locale] }), `${screen.path} in ${locale}`).toBeVisible();
  }
}

test("every section opens in Arabic, under its Arabic name", async ({ page, context }) => {
  await signInAsCeo(page);
  // Signing in writes the account's own language into the cookie, so the choice is made after it.
  await withLocale(context, "ar");
  await openEveryScreen(page, "ar");
});

test("every section opens in English, under its English name", async ({ page, context }) => {
  await signInAsCeo(page);
  await withLocale(context, "en");
  await openEveryScreen(page, "en");
});

test("the registers show the seeded rows, not an empty state", async ({ page }) => {
  // MockDataSeeder holds one row in every state the screens separate. An empty register is not a passing screen.
  await signInAsCeo(page);

  await page.goto("/documents");
  await expect(page.getByText("DOC-PAR-2026-00001")).toBeVisible();

  await page.goto("/expenses");
  const overdue = page.getByRole("row", { name: /EXP-2026-00117/ });
  await expect(overdue).toBeVisible();
  await expect(overdue).toContainText("متأخر");
  await expect(page.getByRole("row", { name: /EXP-2026-00116/ })).toContainText("مسدد");

  await page.goto("/journal");
  // The card prints the title on the cover and again in its caption.
  await expect(page.getByText("Issue 1 — Training that outlives the course").first()).toBeVisible();

  await page.goto("/journal/articles");
  await expect(page.getByText("Why the quality file starts with the trainer")).toBeVisible();
  await expect(page.getByText("The cost of a course run twice")).toBeVisible();
});

test("an account still waiting on its invitation offers a resend, not a password", async ({ page }) => {
  await signInAsCeo(page);
  await page.goto(`/users?q=${encodeURIComponent(INVITED_ACCOUNT)}`);

  const row = page.getByRole("row", { name: new RegExp(INVITED_ACCOUNT.replace(".", "\\.")) });
  await expect(row).toBeVisible();
  await expect(row.getByRole("button", { name: "ابعت الدعوة تاني" })).toBeVisible();
});

test("an account that holds nothing gets an empty sidebar and no register", async ({ page }) => {
  // The seeded empty account has no role: nothing to draw in the sidebar, and every page that asks for a permission
  // it does not hold must refuse it rather than render.
  await signIn(page, EMPTY_ACCOUNT);
  await page.waitForURL((url) => url.pathname === "/", { timeout: 20_000 });

  const sidebar = page.getByRole("navigation", { name: "الأقسام" });
  await expect(sidebar.getByRole("link")).toHaveCount(1);
  await expect(sidebar.getByRole("link")).toHaveAccessibleName("الرئيسية");

  for (const path of ["/certificates", "/documents", "/expenses", "/users"]) {
    const response = await page.goto(path);
    expect(response?.status(), `${path} was not refused`).toBe(404);
  }
});
