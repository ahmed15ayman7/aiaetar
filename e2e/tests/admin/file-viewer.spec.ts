import { expect, test } from "@playwright/test";

import { signIn } from "../../support/session";

// Every PDF opens over the page, edge to edge, as a book whose pages turn.
test("a report opens as a book over the page, turns, zooms and closes", async ({ page }) => {
  await signIn(page, "education@dev.aiaetar.local");
  await page.waitForURL((url) => !url.pathname.startsWith("/login"));
  const id = await page.evaluate(async () => {
    const list = (await (await fetch("/api/backend/assessments?pageSize=50")).json()).data.items as { id: string; status: string }[];
    return list.find((a) => a.status === "Approved")!.id;
  });
  await page.goto(`/assessments/${id}`);
  await page.waitForLoadState("networkidle");
  await page.getByRole("link", { name: "معاينة التقرير PDF" }).click();

  const viewer = page.getByRole("dialog", { name: /FAR-.*\.pdf/ });
  await expect(viewer.getByRole("img", { name: "صفحة 1", exact: true })).toBeVisible();
  const box = (await viewer.boundingBox())!;
  const screen = await page.evaluate(() => ({ width: innerWidth, height: innerHeight }));
  expect([box.width, box.height]).toEqual([screen.width, screen.height]);

  // An Arabic book goes on from its left side.
  await expect(viewer.getByText(/^1 \/ \d+$/)).toBeVisible();
  await page.keyboard.press("ArrowLeft");
  await expect(viewer.getByText(/^2–3 \/ \d+$/)).toBeVisible();
  await viewer.getByRole("button", { name: "الصفحة اللي قبلها" }).click();
  await expect(viewer.getByText(/^1 \/ \d+$/)).toBeVisible();

  const before = (await viewer.getByRole("img", { name: "صفحة 1", exact: true }).boundingBox())!.width;
  await viewer.getByRole("button", { name: "تكبير" }).click();
  await expect.poll(async () => (await viewer.getByRole("img", { name: "صفحة 1", exact: true }).boundingBox())!.width).toBeGreaterThan(before * 1.8);

  const [download] = await Promise.all([page.waitForEvent("download"), viewer.getByRole("link", { name: "نزّل الملف" }).click()]);
  expect(download.suggestedFilename()).toMatch(/^FAR-.*\.pdf$/);
  await viewer.getByRole("button", { name: "قفل المعاينة" }).click();
  await expect(viewer).toHaveCount(0);
  expect(page.url()).toContain(`/assessments/${id}`);
});
