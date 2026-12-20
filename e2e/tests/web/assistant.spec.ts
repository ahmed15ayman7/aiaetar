import { expect, test } from "@playwright/test";

// The site's assistant window, end to end through /api/assistant to the system. The local stack has no OpenAI key, so
// the system answers "unavailable" (503) and the window must say so, never hang or go blank, and still let the visitor
// hand the conversation to the team: it goes through the contact form's route with the transcript inside the message.
test("the assistant window says plainly when it cannot answer and hands the conversation to the team", async ({ page }) => {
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

  await chat.getByRole("button", { name: "Talk to a person" }).click();
  await chat.getByLabel("Name").fill("E2E Visitor");
  await chat.getByLabel("Email").fill(`handoff-${Date.now()}@example.com`);
  await chat.getByLabel("Phone").fill("01000000000");
  await chat.getByLabel("Anything to add? (optional)").fill("Please call me");
  await page.screenshot({ path: "/downloads/e2e-assistant-handoff.png" });
  const handed = page.waitForResponse((r) => r.url().endsWith("/api/contact") && r.request().method() === "POST");
  await chat.getByRole("button", { name: "Send to the team" }).click();
  const response = await handed;
  expect(response.status()).toBe(201);
  expect(response.request().postDataJSON().message).toBe("Please call me\n\n— Assistant conversation —\nVisitor: How can I pay?");
  await expect(chat.getByRole("status").filter({ hasText: "reached the team" })).toBeVisible();
});
