import { expect, test } from "@playwright/test";

import { ceoCode, signInAsCeo, signInAsOfficer } from "../../support/session";

const WEB = process.env.WEB_URL ?? "http://127.0.0.1:3000";
const PDF = Buffer.from("%PDF-1.4\n1 0 obj<</Type/Catalog/Pages 2 0 R>>endobj\n2 0 obj<</Type/Pages/Kids[3 0 R]/Count 1>>endobj\n3 0 obj<</Type/Page/Parent 2 0 R/MediaBox[0 0 300 420]>>endobj\ntrailer<</Root 1 0 R>>\n%%EOF");
const IAF = "https://www.iafcertsearch.org/certified-entity/sample";

// Another body's certificate: the QR comes with the draft for the issuer to print, and the page behind it names that
// issuer, never the institute, and opens the certificate's own IAF page.
test("a certificate from another body is registered, and its page names the issuer and links to IAF", async ({ page, browser }) => {
  await signInAsOfficer(page, browser);
  await page.goto("/documents/new");
  await page.waitForLoadState("networkidle");
  await page.getByRole("button", { name: /شهادة من جهة خارجية/ }).click();
  const next = page.locator("form button[type=submit]");
  await next.click();
  await page.locator("select[name=facilityId]").selectOption({ index: 1 });
  await next.click();
  await page.locator("input[name=title]").fill("ISO 9001:2015 Quality Management Systems");
  await next.click();
  await expect(page.locator("form").getByText("اكتب الجهة المصدرة ورقم الشهادة")).toBeVisible();
  const until = new Date(Date.now() + 40 * 86_400_000).toISOString().slice(0, 10);
  for (const [name, value] of Object.entries({ externalIssuer: "Sample Certification", externalNumber: "SMP-9001", externalIssuedOn: "2026-02-16", externalValidUntil: until, externalUrl: "https://example.com/x", summary: "Real estate" }))
    await page.locator(`input[name=${name}]`).fill(value);
  await next.click();
  await expect(page.locator("form").getByText("حط لينك الشهادة من موقع iafcertsearch.org")).toBeVisible();
  await page.locator("input[name=externalUrl]").fill("");
  await next.click();
  await next.click();
  await page.waitForURL(/\/documents\/[0-9a-f-]{36}$/);

  // The IAF link is known later, and still goes on the draft.
  await page.getByRole("button", { name: "تعديل" }).click();
  await expect(page.locator("input[name=externalValidUntil]")).toHaveValue(until);
  await page.locator("input[name=externalUrl]").fill(IAF);
  await page.locator("dialog button[type=submit]").click();
  await expect(page.getByRole("link", { name: IAF })).toBeVisible();
  await page.getByLabel("الملف بالإنجليزي (PDF)").setInputFiles({ name: "iso.pdf", mimeType: "application/pdf", buffer: PDF });
  await expect(page.getByRole("link", { name: "افتح الملف" })).toHaveCount(1);
  const link = (await page.locator("a", { hasText: "/verify/document/" }).textContent())!.trim();
  const id = page.url().split("/").pop()!;
  const sent = page.waitForResponse((r) => r.url().endsWith("/submit"));
  await page.getByRole("button", { name: /للاعتماد/ }).click();
  expect((await sent).ok()).toBe(true);

  const ceo = await (await browser.newContext()).newPage();
  await signInAsCeo(ceo);
  expect(await ceo.evaluate(async ([document, twoFactorCode]) =>
    (await fetch(`/api/backend/documents/${document}/approve`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ twoFactorCode }) })).status,
  [id, await ceoCode(ceo)] as const)).toBe(200);

  const visitor = await (await browser.newContext()).newPage();
  await visitor.goto(WEB + new URL(link).pathname);
  await expect(visitor.getByText("هذه الشهادة مسجلة لدى المعهد وسارية")).toBeVisible();
  await expect(visitor.getByText("وصادرة عن المعهد")).toHaveCount(0);
  await expect(visitor.getByText("Sample Certification", { exact: true })).toBeVisible();
  await expect(visitor.getByText("SMP-9001")).toBeVisible();
  await expect(visitor.getByRole("link", { name: /IAF CertSearch/ })).toHaveAttribute("href", IAF);
});
