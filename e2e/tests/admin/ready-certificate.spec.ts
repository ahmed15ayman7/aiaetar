import { expect, test } from "@playwright/test";

import { ceoCode, signInAsCeo, signInAsOfficer } from "../../support/session";

const WEB = process.env.WEB_URL ?? "http://127.0.0.1:3000";
// A certificate designed outside the system: its code comes with the draft, the two files go on after it, and the QR
// opens the certificate itself, with both files, once it is approved.
test("a ready certificate is uploaded in two languages and its QR opens it after approval", async ({ page, browser }) => {
  const design = await browser.newPage();
  const pdf = async (text: string) => ({ name: `${text}.pdf`, mimeType: "application/pdf", buffer: (await design.setContent(`<h1>${text}</h1>`), await design.pdf()) });
  await signInAsOfficer(page, browser);
  await page.goto("/certificates/new");
  await page.waitForLoadState("networkidle");
  await page.getByRole("combobox", { name: "نوع الوثيقة" }).selectOption("FQA");
  for (const field of await page.locator("input[name^='field.']").all()) await field.fill("نظم إدارة الطاقة");
  await page.getByRole("combobox", { name: "المنشأة" }).selectOption({ index: 1 });

  const next = page.getByRole("button", { name: "التالي: مراجعة السجل" });
  const code = page.locator("input[name=verifyCode]");
  await code.fill("ILOU");
  await next.click();
  await expect(code).toHaveAttribute("aria-invalid", "true");
  const printed = Array.from({ length: 10 }, () => "0123456789ABCDEFGHJKMNPQRSTVWXYZ"[Math.floor(Math.random() * 32)]).join("");
  await code.fill(printed);
  await page.getByLabel("الملف بالعربي (PDF)").setInputFiles(await pdf("ar"));
  await expect(page.getByText("اتحمّل: ar.pdf")).toBeVisible();
  if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/form.png`, fullPage: true });
  await next.click();
  await page.getByRole("checkbox").check();
  await page.getByRole("button", { name: "التالي: الحفظ والإرسال" }).click();
  await page.getByRole("button", { name: "حفظ كمسودة" }).click();
  await expect(page).toHaveURL(/\/certificates\/[0-9a-f-]{36}$/);

  const visitor = await (await browser.newContext()).newPage();
  await visitor.goto(`${WEB}/verify/${printed}`);
  await expect(visitor.getByText("هذه الشهادة أصيلة وصادرة عن المعهد")).toHaveCount(0);

  const open = page.getByRole("link", { name: "افتح الملف" });
  await expect(open).toHaveCount(1);
  await page.getByLabel("الملف بالإنجليزي (PDF)").setInputFiles(await pdf("en"));
  await expect(open).toHaveCount(2);
  if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/draft.png`, fullPage: true });
  const sent = page.waitForResponse((r) => r.url().endsWith("/submit"));
  await page.getByRole("button", { name: /للاعتماد/ }).click();
  expect((await sent).ok()).toBe(true);

  const ceo = await (await browser.newContext()).newPage();
  await signInAsCeo(ceo);
  await ceo.goto(new URL(page.url()).pathname);
  await expect(ceo.getByRole("link", { name: "افتح الملف" })).toHaveCount(2); // what is being approved can be read first
  const approved = await ceo.evaluate(async ([id, twoFactorCode]) =>
    (await fetch(`/api/backend/certificates/${id}/approve`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ twoFactorCode }) })).status,
  [page.url().split("/").pop()!, await ceoCode(ceo)] as const);
  expect(approved).toBe(200);

  await expect(async () => {
    await visitor.reload();
    await expect(visitor.getByRole("link", { name: /English PDF/ })).toBeVisible({ timeout: 1_000 });
  }).toPass({ timeout: 90_000 });
  await expect(visitor.getByText("هذه الشهادة أصيلة وصادرة عن المعهد")).toBeVisible();
  await expect(visitor.getByRole("link", { name: /Arabic PDF/ })).toBeVisible();
  if (process.env.SHOTS) await visitor.screenshot({ path: `${process.env.SHOTS}/verify.png`, fullPage: true });
  // The certificate itself is shown, in the site's language.
  const asked: string[] = [];
  visitor.on("request", (r) => { if (r.url().includes("/api/verify-pdf/")) asked.push(new URL(r.url()).search); });
  for (const lang of ["en", "ar"] as const) {
    await visitor.evaluate((locale) => localStorage.setItem("aiaetar-locale", JSON.stringify({ state: { locale }, version: 0 })), lang);
    asked.length = 0;
    await visitor.reload();
    await expect(visitor.getByRole("img", { name: lang === "ar" ? "صفحة 1" : "Page 1" })).toBeVisible();
    expect(new Set(asked)).toEqual(new Set([`?lang=${lang}`]));
  }

  const [arabic, english] = await visitor.evaluate(async (c) => Promise.all(["", "?lang=en"].map(async (q) => (await fetch(`/api/verify-pdf/${c}${q}`)).text())), printed);
  expect(arabic.startsWith("%PDF")).toBe(true);
  expect(english.startsWith("%PDF")).toBe(true);
  expect(english).not.toBe(arabic);

  await page.goto(`${new URL(page.url()).pathname}/correct`);
  await expect(page.locator("#f-sourceFileArId")).toBeVisible();
  await expect(page.locator("#f-sourceFileId")).toBeVisible();
});
