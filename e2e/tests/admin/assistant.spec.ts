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

// A question the assistant could not answer becomes a draft in one click and leaves the list once saved. The list is
// filled only by the public assistant (an OpenAI call the local stack cannot make), so this uses whatever row the dev
// seed or an earlier visitor left, and says so when there is none.
test("an unanswered question is turned into a draft and leaves the list", async ({ page }) => {
  await signIn(page, "education@dev.aiaetar.local");
  await page.waitForURL((url) => !url.pathname.startsWith("/login"));
  await page.goto("/assistant");

  const section = page.locator("section", { has: page.getByRole("heading", { name: "أسئلة ماعرفش يرد عليها" }) });
  test.skip((await section.count()) === 0, "no unanswered questions on this stack");
  // A question with no spaces (the dev seed has one at the 300-character cap) must wrap, not push the page sideways.
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  expect(await section.locator("tbody bdi").evaluateAll((all) => all.every((b) => b.getBoundingClientRect().width <= b.closest("td")!.getBoundingClientRect().width + 1))).toBe(true);
  const first = section.locator("tbody tr").first();
  const question = (await first.locator("bdi").innerText()).trim();

  await first.getByRole("button", { name: "إجراءات الصف" }).click();
  await page.getByRole("menuitem", { name: "اكتب له إجابة" }).click();
  const dialog = page.getByRole("dialog");
  await expect(dialog.getByLabel("السؤال بالعربي")).toHaveValue(question);
  await dialog.getByLabel("الإجابة بالعربي").fill("إجابة من سؤال ماكانش ليه رد.");
  await page.screenshot({ path: "/downloads/e2e-assistant-unanswered.png", fullPage: true });
  await dialog.getByRole("button", { name: "سؤال جديد" }).click();
  await expect(dialog).toBeHidden();

  await expect(section.locator("bdi", { hasText: question })).toHaveCount(0, { timeout: 10_000 });
  await page.goto(`/assistant?q=${encodeURIComponent(question.slice(0, 40))}&status=Draft`);
  await expect(page.locator("tbody tr", { hasText: question.slice(0, 40) }).first()).toBeVisible();
});

// The dashboard's own assistant: every signed-in staff member has it. The local stack has no OpenAI key, so the
// system answers "unavailable" and the window must say so rather than hang.
test("the dashboard assistant asks the system and says plainly when it cannot answer", async ({ page }) => {
  await signIn(page, "education@dev.aiaetar.local");
  await page.waitForURL((url) => !url.pathname.startsWith("/login"));
  await page.goto("/assistant");

  await page.getByRole("button", { name: "افتح مساعد لوحة التحكم" }).click();
  const chat = page.getByRole("dialog", { name: "مساعد لوحة التحكم" });
  await chat.getByRole("textbox").fill("إزاي أنشر سؤال؟");
  const answered = page.waitForResponse((r) => r.url().includes("/api/backend/assistant/chat") && r.request().method() === "POST");
  await chat.getByRole("button", { name: "ابعت" }).click();
  expect((await answered).status()).toBe(503);
  await expect(chat.getByRole("alert")).toContainText("مش متاح");
  await page.screenshot({ path: "/downloads/e2e-admin-assistant.png" });
});
