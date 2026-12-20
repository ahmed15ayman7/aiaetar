import { expect, test } from "@playwright/test";

import { signIn } from "../../support/session";

// The assistant's knowledge base: the education manager holds assistant.manage, adds a question in both languages,
// publishes it, and finds it again by searching. The question carries a stamp so reruns never collide.
test("a question is added to the assistant's bank, published and found by search", async ({ page }) => {
  const stamp = Date.now();
  const question = `سؤال تجريبي ${stamp}؟`;

  await signIn(page, "education@dev.aiaetar.local");
  await page.waitForURL((url) => !url.pathname.startsWith("/login"));
  await page.goto("/assistant");
  await expect(page.getByRole("heading", { name: "بنك الأسئلة" })).toBeVisible();

  await page.getByRole("button", { name: "سؤال جديد" }).click();
  const dialog = page.getByRole("dialog");
  await dialog.getByLabel("السؤال بالعربي").fill(question);
  await dialog.getByLabel("السؤال بالإنجليزي").fill(`Test question ${stamp}?`);
  await dialog.getByLabel("الإجابة بالعربي").fill("إجابة تجريبية.");
  await dialog.getByLabel("الإجابة بالإنجليزي").fill("A test answer.");
  await dialog.getByLabel("الحالة").selectOption("Published");
  await dialog.getByRole("button", { name: "سؤال جديد" }).click();
  await expect(dialog).toBeHidden();

  await page.goto(`/assistant?q=${stamp}`);
  const row = page.locator("tbody tr", { hasText: question });
  await expect(row).toBeVisible();
  await expect(row).toContainText("منشور");
  await page.screenshot({ path: "/downloads/e2e-assistant-bank.png", fullPage: true });
});
