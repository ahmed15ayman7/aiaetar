import { expect, test } from "@playwright/test";

import { signIn } from "../../support/session";

// Asking a facility's manual. Reading a manual takes the paid model, so its state and answers are given here; the backend
// tests cover the reading itself.
test("an answer from the manual shows its page with the passage marked", async ({ page }) => {
  const manual = { id: "m1", fileId: "f1", fileName: "دليل.pdf", status: "Reading", pageCount: 0, pagesRead: 0, unreadablePages: [], createdAt: "2026-12-01T00:00:00Z" };
  await signIn(page, "education@dev.aiaetar.local");
  await page.waitForURL((url) => !url.pathname.startsWith("/login"));
  const id = await page.evaluate(async () => (await (await fetch("/api/backend/facilities")).json()).data.items[0].id);

  const ok = (data: unknown) => ({ json: { success: true, statusCode: 200, data } });
  await page.route("**/manual", (route) =>
    route.fulfill(ok(route.request().method() === "POST" ? { incoming: manual } : { current: { ...manual, status: "Ready", pageCount: 60, unreadablePages: [7] } })));
  await page.route("**/manual/pages/41", (route) => route.fulfill(ok({ number: 41, text: "الإخلاء\nيشغل جهاز الإنذار وتبلغ غرفة\nالأمن فورا." })));
  await page.route("**/manual/chat", (route) => {
    const last = route.request().postDataJSON().messages.at(-1).content as string;
    return route.fulfill(ok(last.includes("حريق") ? { reply: "شغّل الإنذار.", sources: [{ page: 41, quote: "وتبلغ غرفة\nالأمن" }] } : { reply: "الدليل ماذكرش ده.", sources: [] }));
  });

  await page.goto(`/facilities/${id}`);
  await page.getByLabel("ارفع الدليل التشغيلي").setInputFiles({ name: "دليل.pdf", mimeType: "application/pdf", buffer: Buffer.from("%PDF-1.4") });
  await expect(page.getByRole("progressbar")).toBeVisible();
  await expect(page.getByText("جاهز للأسئلة")).toBeVisible();
  await expect(page.getByText("صفحة ماتقرتش")).toContainText("7");

  const box = page.getByRole("textbox", { name: "اكتب سؤالك عن الدليل" });
  await box.fill("أعمل إيه لو حصل حريق؟");
  await box.press("Enter");
  await expect(page.locator("mark")).toHaveText("وتبلغ غرفة\nالأمن");
  await expect(page.getByRole("button", { name: "صفحة 41" })).toBeVisible();

  await box.fill("سعر الدولار كام؟");
  await box.press("Enter");
  await expect(page.getByText("مفيش صفحة في الدليل بتأكد الرد ده.")).toBeVisible();
});
