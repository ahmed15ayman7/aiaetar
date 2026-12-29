import { loadImage } from "@napi-rs/canvas";
import { expect, it } from "vitest";

import { coverImage } from "@/lib/cover-image";

it("draws a PDF's first page as a link-preview picture", async () => {
  const pdf = "%PDF-1.4\n1 0 obj<</Type/Catalog/Pages 2 0 R>>endobj\n2 0 obj<</Type/Pages/Kids[3 0 R]/Count 1>>endobj\n3 0 obj<</Type/Page/Parent 2 0 R/MediaBox[0 0 595 842]>>endobj\ntrailer<</Root 1 0 R>>\n%%EOF\n";
  const image = await loadImage(await coverImage(new TextEncoder().encode(pdf)));
  expect([image.width, image.height]).toEqual([1200, 630]);
  await expect(coverImage(new TextEncoder().encode("not a pdf"))).rejects.toThrow();
});
