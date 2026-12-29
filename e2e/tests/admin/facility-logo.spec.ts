import { expect, test } from "@playwright/test";

import { signIn } from "../../support/session";

// A 1x1 PNG.
const PNG = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==", "base64");

test("a facility's logo and its holding's are uploaded from its page and shown after a reload", async ({ page }) => {
  await signIn(page, "education@dev.aiaetar.local");
  await page.waitForURL((url) => !url.pathname.startsWith("/login"));
  const id = await page.evaluate(async () => {
    const call = async (path: string, init?: RequestInit) => (await (await fetch(`/api/backend/${path}`, init)).json()).data;
    const send = (method: string, body: unknown) => ({ method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    const holding = await call("holdings", send("POST", { name: `Logo Holding ${Date.now()}` }));
    const facility = await call("facilities", send("POST", { name: `Logo Facility ${Date.now()}`, holdingId: holding.id }));
    return facility.id as string;
  });

  await page.goto(`/facilities/${id}`);
  for (const name of [/^لوجو Logo Facility/, /^لوجو Logo Holding/]) {
    await page.getByLabel(name).setInputFiles({ name: "logo.png", mimeType: "image/png", buffer: PNG });
    await expect(page.getByRole("img", { name })).toBeVisible();
  }

  await page.reload();
  for (const name of [/^لوجو Logo Facility/, /^لوجو Logo Holding/])
    expect(await page.getByRole("img", { name }).evaluate((img: HTMLImageElement) => img.decode().then(() => img.naturalWidth))).toBe(1);
});
