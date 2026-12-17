import { expect, type Browser, type Page } from "@playwright/test";

import { totp } from "./totp";

// The seeded accounts (MockDataSeeder). Every one of them has the same development password.
export const PASSWORD = "Aiaetar-Dev-2026";
export const CEO_KEY = "JBSWY3DPEHPK3PXPJBSWY3DPEHPK3PXP";

export const CEO = "ceo@dev.aiaetar.local";
export const EDITOR = "editor@dev.aiaetar.local";
export const CERTIFICATES_OFFICER = "certificates@dev.aiaetar.local";
// Seeded edge states: an account nobody has accepted the invitation of yet, and one that holds no role at all.
export const INVITED_ACCOUNT = "invitee@dev.aiaetar.local";
export const EMPTY_ACCOUNT = "empty@dev.aiaetar.local";

// The sign-in form is server-rendered and only posts once React has hydrated it: without this wait a slow machine
// submits the form natively (a GET with the fields in the query string) and nothing reaches the API.
export async function signIn(page: Page, email: string) {
  await page.goto("/login");
  await page.waitForLoadState("networkidle");
  await page.locator("input[name=email]").fill(email);
  await page.locator("input[name=password]").fill(PASSWORD);
  await page.locator("button[type=submit]").click();
}

// The backend accepts each authenticator code once, and remembers the spent ones for four minutes. Codes are picked
// from the steps either side of now, skipping any this run has already used; when every code in that window is spent
// it waits for the next 30 s step. The set lives on globalThis because Playwright loads each spec file separately.
const usedCeoCodes: Set<string> = ((globalThis as { usedCeoCodes?: Set<string> }).usedCeoCodes ??= new Set<string>());

export async function ceoCode(page: Page) {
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
  for (let attempt = 0; attempt < 4; attempt++) {
    await signIn(page, CEO);
    await page.locator("input[name=code]").fill(await ceoCode(page));
    await page.locator("button[type=submit]").click();

    const landed = await page
      .waitForURL((url) => url.pathname === "/", { timeout: 8_000 })
      .then(() => true)
      .catch(() => false);
    if (landed) return;
    await page.waitForTimeout(5_000);
  }
  throw new Error("the CEO could not sign in: every authenticator code in the window was refused");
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
  await pickEligibleTrainee(page);
  await page.getByRole("combobox", { name: "نوع الوثيقة" }).selectOption("QLF");
  for (const field of await page.locator("input[name^='field.']").all()) await field.fill("Hotel Operations");
  await page.getByRole("button", { name: "التالي: مراجعة السجل" }).click();
  await expect(page.getByText("السجل مستحق للإصدار")).toBeVisible();
  await page.getByRole("checkbox").check();
  await page.getByRole("button", { name: "التالي: الحفظ والإرسال" }).click();
  await page.getByRole("button", { name: "حفظ وإرسال للاعتماد" }).click();
  await expect(page).toHaveURL(/\/certificates\/[0-9a-f-]{36}$/);
}

// A qualification can only be issued to someone whose enrollment is paid and finished: the screen refuses anyone else,
// so the test picks a person the seed actually made eligible instead of the first name in a list.
export async function eligibleTrainee(page: Page, typeCode = "QLF") {
  const person: { fullName: string } = await page.evaluate(async (typeCode: string) => {
    for (const role of ["Trainee", "Staff"]) {
      const people = await (await fetch(`/api/backend/people?role=${role}&pageSize=50`)).json();
      for (const p of people?.data?.items ?? []) {
        // The screen finds the person through the same search box a person uses, so the name has to be findable there.
        const found = await (await fetch(`/api/backend/people?search=${encodeURIComponent(p.fullName)}&pageSize=8`)).json();
        if (!(found?.data?.items ?? []).some((x: { id: string }) => x.id === p.id)) continue;
        const list = await (await fetch(`/api/backend/enrollments?personId=${p.id}&pageSize=50`)).json();
        const eligible = (list?.data?.items ?? []).some(
          (e: { paymentStatus: string; status: string }) => e.paymentStatus === "Confirmed" && e.status === "Completed",
        );
        if (!eligible) continue;
        // Someone who already holds a certificate of this template is not issued a second one: the API refuses a
        // second certificate for the same enrollment and template with 409 Certificates.AlreadyExists whatever the
        // existing one's status, and the seed plus the tests before this one would otherwise collide on one person.
        // The register's templateCode is the template's own code, TypeCode plus "-" plus its number ("QLF-004"),
        // not the type code the screen picks, so match on the prefix.
        const held = await (await fetch(`/api/backend/certificates?personId=${p.id}&pageSize=50`)).json();
        const holdsTemplate = (held?.data?.items ?? []).some(
          (c: { templateCode?: string; typeCode?: string }) =>
            (c.templateCode ?? c.typeCode ?? "").split("-")[0] === typeCode,
        );
        if (!holdsTemplate) return p;
      }
    }
    throw new Error(`the seed has no person with a completed, paid enrollment and no live ${typeCode}`);
  }, typeCode);
  return person;
}

// The same person, picked on the issue screen: the search box only exists once that screen is open.
export async function pickEligibleTrainee(page: Page, typeCode = "QLF") {
  const person = await eligibleTrainee(page, typeCode);
  await page.getByRole("searchbox").fill(person.fullName);
  await page.getByRole("button", { name: "بحث", exact: true }).click();
  await page.getByRole("button", { name: new RegExp(person.fullName) }).first().click();
  return person;
}
