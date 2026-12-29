import path from "node:path";

import { expect, test } from "@playwright/test";

import { ceoCode, signInAsCeo, signInAsOfficer } from "../../support/session";

const WEB = process.env.WEB_URL ?? "http://127.0.0.1:3000";
const PDF = Buffer.from("%PDF-1.4\n1 0 obj<</Type/Catalog/Pages 2 0 R>>endobj\n2 0 obj<</Type/Pages/Kids[]/Count 0>>endobj\ntrailer<</Root 1 0 R>>\n%%EOF");

// A manual's QR is printed inside the manual, so it is taken from the draft, before the PDF exists, and has to open the
// public page once that manual is approved.
test("a manual's QR comes with its draft and opens the public page after approval", async ({ page, browser }) => {
  await signInAsOfficer(page, browser);
  await page.goto("/documents/new");
  await page.waitForLoadState("networkidle");
  await page.getByRole("button", { name: /دليل تشغيل/ }).click();
  const next = page.locator("form button[type=submit]");
  await next.click();
  await page.locator("select[name=facilityId]").selectOption({ index: 1 });
  await next.click();
  await page.locator("input[name=title]").fill("SOP manual AIAETAR-TST-001");
  await page.locator("input[name=titleAr]").fill("دليل الإجراءات");
  // This book was printed first, so it brings the code that is already in its QR.
  const printed = Array.from({ length: 10 }, () => "0123456789ABCDEFGHJKMNPQRSTVWXYZ"[Math.floor(Math.random() * 32)]).join("");
  await page.locator("input[name=verifyCode]").fill(printed);
  await next.click(); // no PDF yet: the step lets a manual through
  await next.click();
  await page.waitForURL(/\/documents\/[0-9a-f-]{36}$/);

  // The picture that goes into the book says the same address the page prints.
  const link = (await page.locator("a", { hasText: "/verify/document/" }).textContent())!.trim();
  expect(link.endsWith(`/verify/document/${printed}`)).toBe(true);
  const [download] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: /QR/ }).click()]);
  const png = (await (await import("node:fs/promises")).readFile((await download.path())!)).toString("base64");
  await page.addScriptTag({ path: path.join(path.dirname(require.resolve("jsqr")), "jsQR.js") });
  const decoded = await page.evaluate(async (data) => {
    const image = new Image();
    image.src = `data:image/png;base64,${data}`;
    await image.decode();
    const canvas = Object.assign(document.createElement("canvas"), { width: 480, height: 480 });
    const context = canvas.getContext("2d")!;
    context.drawImage(image, 0, 0, 480, 480);
    const pixels = context.getImageData(0, 0, 480, 480);
    return (window as unknown as { jsQR: (d: Uint8ClampedArray, w: number, h: number) => { data: string } | null }).jsQR(pixels.data, 480, 480)?.data;
  }, png);
  expect(decoded).toBe(link);

  const visitor = await (await browser.newContext()).newPage();
  const publicPage = WEB + new URL(link).pathname;
  await visitor.goto(publicPage);
  await expect(visitor.getByText("لا توجد وثيقة معتمدة بهذا الرمز")).toBeVisible();

  // One file in each language, each opening from its own row.
  const open = page.getByRole("link", { name: "افتح الملف" });
  await page.getByLabel("الملف بالعربي (PDF)").setInputFiles({ name: "manual-ar.pdf", mimeType: "application/pdf", buffer: PDF });
  await expect(open).toHaveCount(1);
  await page.getByLabel("الملف بالإنجليزي (PDF)").setInputFiles({ name: "manual-en.pdf", mimeType: "application/pdf", buffer: PDF });
  await expect(open).toHaveCount(2);
  const record = page.url();
  const sent = page.waitForResponse((r) => r.url().endsWith("/submit"));
  await page.getByRole("button", { name: /للاعتماد/ }).click();
  expect((await sent).ok()).toBe(true);

  const ceo = await (await browser.newContext()).newPage();
  await signInAsCeo(ceo);
  const approved = await ceo.evaluate(async ([id, twoFactorCode]) =>
    (await fetch(`/api/backend/documents/${id}/approve`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ twoFactorCode }) })).status,
  [record.split("/").pop()!, await ceoCode(ceo)] as const);
  expect(approved).toBe(200);

  await visitor.reload();
  await expect(visitor.getByText("هذه الوثيقة أصيلة وصادرة عن المعهد")).toBeVisible();
  await expect(visitor.getByText("SOP manual AIAETAR-TST-001")).toBeVisible();
  await expect(visitor.getByText(/DOC-MAN-/)).toBeVisible();
});
