import { expect, test } from "@playwright/test";

// The site's assistant window, end to end through /api/assistant to the system. The local stack has no OpenAI key, so
// the system answers "unavailable" (503) and the window must say so and keep the contact link, never hang or go blank.
test("the assistant window asks the system and says plainly when it cannot answer", async ({ page }) => {
  await page.goto("/");
  await page.waitForLoadState("networkidle");

  await page.getByRole("button", { name: "Open the assistant" }).click();
  const chat = page.getByRole("dialog", { name: "Institute assistant" });
  await expect(chat).toBeVisible();

  const answered = page.waitForResponse((r) => r.url().includes("/api/assistant") && r.request().method() === "POST");
  await chat.getByRole("button", { name: "How can I pay?" }).click();
  expect((await answered).status()).toBe(503);

  await expect(chat.getByText("How can I pay?")).toBeVisible();
  await expect(chat.getByRole("alert")).toContainText("isn't available");
  await expect(chat.getByRole("link", { name: "Contact the institute" })).toHaveAttribute("href", "/contact");
  await page.screenshot({ path: "/downloads/e2e-assistant-window.png" });
});
