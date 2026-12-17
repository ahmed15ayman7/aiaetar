import path from "node:path";

import { expect, test } from "@playwright/test";

import { signInAsOfficer } from "../../support/session";

// The certificate's QR is drawn by hand (admin/src/components/qr-code.tsx), so this reads it back the way a phone
// would: take the SVG as the browser rendered it, rasterise it, decode it, and compare it with the verification link
// printed beside it. A drawing that is wrong in geometry still looks like a QR code; only a decode says it scans.
test("the certificate's QR decodes to that certificate's verification link", async ({ page, browser }) => {
  await signInAsOfficer(page, browser);

  const issued: string = await page.evaluate(async () => {
    const list = await (await fetch("/api/backend/certificates?status=Issued&pageSize=100")).json();
    return list.data.items[0].id;
  });
  await page.goto(`/certificates/${issued}`);

  const verifyLink = page.locator("code", { hasText: "/verify/" }).first();
  await expect(verifyLink).toBeVisible();
  const verifyUrl = (await verifyLink.textContent())?.trim() ?? "";
  expect(verifyUrl).toMatch(/\/verify\/[A-Z0-9-]+$/);

  await page.addScriptTag({ path: path.join(path.dirname(require.resolve("jsqr")), "jsQR.js") });

  const decoded = await page.evaluate(async () => {
    const svg = document.querySelector("figure svg.qr");
    if (!svg) return null;
    const markup = new XMLSerializer().serializeToString(svg);
    const url = "data:image/svg+xml;base64," + btoa(unescape(encodeURIComponent(markup)));
    const image = new Image();
    await new Promise((resolve, reject) => {
      image.onload = resolve;
      image.onerror = reject;
      image.src = url;
    });
    // Drawn at 480px: large enough that every module is several pixels wide, which is what a phone camera sees.
    const size = 480;
    const canvas = document.createElement("canvas");
    canvas.width = size;
    canvas.height = size;
    const context = canvas.getContext("2d");
    if (!context) return null;
    context.fillStyle = "#ffffff";
    context.fillRect(0, 0, size, size);
    context.drawImage(image, 0, 0, size, size);
    const pixels = context.getImageData(0, 0, size, size);
    const result = (
      window as unknown as { jsQR: (d: Uint8ClampedArray, w: number, h: number) => { data: string } | null }
    ).jsQR(pixels.data, pixels.width, pixels.height);
    return result ? result.data : null;
  });

  expect(decoded, "the QR did not decode at all").not.toBeNull();
  expect(decoded).toBe(verifyUrl);
});
