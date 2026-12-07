import { expect, type Browser, type Page } from "@playwright/test";

import { totp } from "./totp";

// The seeded accounts (MockDataSeeder). Every one of them has the same development password.
export const PASSWORD = "Aiaetar-Dev-2026";
export const CEO_KEY = "JBSWY3DPEHPK3PXPJBSWY3DPEHPK3PXP";

export const CEO = "ceo@dev.aiaetar.local";
export const EDITOR = "editor@dev.aiaetar.local";
export const CERTIFICATES_OFFICER = "certificates@dev.aiaetar.local";

// The sign-in form is server-rendered and only posts once React has hydrated it: without this wait a slow machine
// submits the form natively (a GET with the fields in the query string) and nothing reaches the API.
export async function signIn(page: Page, email: string) {
  await page.goto("/login");
  await page.waitForLoadState("networkidle");
  await page.locator("input[name=email]").fill(email);
  await page.locator("input[name=password]").fill(PASSWORD);
  await page.locator("button[type=submit]").click();
}

// The backend accepts each authenticator code once, and a code for up to 90 s either side of now.
// So each CEO sign-in in a run (workers: 1) takes a neighbouring time step not used yet. The set lives on
// globalThis because Playwright loads each spec file separately: a module-level set would forget every code the
// previous file spent, and the backend would refuse the repeat.
const usedCeoCodes: Set<string> = ((globalThis as { usedCeoCodes?: Set<string> }).usedCeoCodes ??= new Set<string>());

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

export async function signInAsCeo(page: Page) {
  await signIn(page, CEO);
  await page.locator("input[name=code]").fill(await ceoCode(page));
  await page.locator("button[type=submit]").click();
  await expect(page).toHaveURL("/");
}

// The certificates officer's permissions need 2FA: the CEO resets it (so the suite reruns), then the officer enrols.
export async function signInAsOfficer(page: Page, browser: Browser) {
  const ceo = await (await browser.newContext()).newPage();
  await signInAsCeo(ceo);
  await ceo.evaluate(async () => {
    const list = await (await fetch("/api/backend/users?search=certificates@dev.aiaetar.local")).json();
    await fetch(`/api/backend/users/${list.data.items[0].id}/2fa/reset`, { method: "POST" });
  });
  await ceo.context().close();

  await signIn(page, CERTIFICATES_OFFICER);
  await expect(page).toHaveURL("/two-factor");
  const key = (await page.locator("code").innerText()).replace(/\s/g, "");
  await page.locator("input[name=code]").fill(totp(key));
  await page.locator("button[type=submit]").click();
  await page.getByRole("button", { name: "تم، إلى لوحة التحكم" }).click();
  await expect(page).toHaveURL("/");
}

// Issues one qualification for a staff member and sends it for approval, through the screen a person uses.
// Returns nothing: the caller asserts what it needs (the record page, or the approver's notification).
export async function submitDocumentForApproval(page: Page) {
  await page.goto("/certificates");
  await page.getByRole("link", { name: "إصدار وثيقة" }).click();
  await page.waitForLoadState("networkidle"); // the form only works once React has hydrated it
  const staff: string = await page.evaluate(async () => (await (await fetch("/api/backend/people?role=Staff&pageSize=1")).json()).data.items[0].fullName);
  await page.getByRole("searchbox").fill(staff);
  await page.getByRole("button", { name: "بحث" }).click();
  await page.getByRole("button", { name: new RegExp(staff) }).first().click();
  await page.getByRole("combobox", { name: "نوع الوثيقة" }).selectOption("QLF");
  for (const field of await page.locator("input[name^='field.']").all()) await field.fill("Hotel Operations");
  await page.getByRole("button", { name: "التالي: مراجعة السجل" }).click();
  await expect(page.getByText("السجل مستحق للإصدار")).toBeVisible();
  await page.getByRole("checkbox").check();
  await page.getByRole("button", { name: "التالي: الحفظ والإرسال" }).click();
  await page.getByRole("button", { name: "حفظ وإرسال للاعتماد" }).click();
  await expect(page).toHaveURL(/\/certificates\/[0-9a-f-]{36}$/);
}
