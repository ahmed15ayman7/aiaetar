import { createCanvas, DOMMatrix, ImageData, Path2D, type Canvas } from "@napi-rs/canvas";

// The size chat apps and social sites show whole, large and uncropped.
const WIDTH = 1200;
const HEIGHT = 630;

// PDF.js looks for the native canvas beside its own files, which a bundled server does not have: it is handed over here.
class CanvasFactory {
  create(width: number, height: number) {
    const canvas = createCanvas(width, height);
    return { canvas, context: canvas.getContext("2d") };
  }
  reset(target: { canvas: Canvas }, width: number, height: number) {
    target.canvas.width = width;
    target.canvas.height = height;
  }
  getNoAlphaContext(canvas: Canvas) {
    return canvas.getContext("2d", { alpha: false });
  }
  destroy(target: { canvas: Canvas | null; context: unknown }) {
    target.canvas = target.context = null;
  }
}

// A PDF's first page as a link-preview picture: the cover on the institute's navy, a gold line under it.
export async function coverImage(data: Uint8Array): Promise<Buffer> {
  Object.assign(globalThis, { DOMMatrix, ImageData, Path2D });
  // PDF.js draws on the server without a worker process once this module is loaded.
  // @ts-expect-error -- published without types; imported for its effect.
  await import("pdfjs-dist/legacy/build/pdf.worker.mjs");
  const { getDocument } = await import("pdfjs-dist/legacy/build/pdf.mjs");
  const task = getDocument({ data, verbosity: 0, CanvasFactory });
  try {
    const page = await (await task.promise).getPage(1);
    const natural = page.getViewport({ scale: 1 });
    // Drawn at twice its size, then reduced: the small print of a cover stays clean.
    const fit = Math.min((WIDTH - 80) / natural.width, (HEIGHT - 50) / natural.height);
    const viewport = page.getViewport({ scale: fit * 2 });
    const cover = createCanvas(Math.ceil(viewport.width), Math.ceil(viewport.height));
    await page.render({ canvas: cover as unknown as HTMLCanvasElement, viewport }).promise;
    return await onNavy(cover).encode("jpeg", 88);
  } finally {
    await task.destroy();
  }
}

function onNavy(cover: Canvas) {
  const canvas = createCanvas(WIDTH, HEIGHT);
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#071a36";
  ctx.fillRect(0, 0, WIDTH, HEIGHT);
  ctx.fillStyle = "#c4854a";
  ctx.fillRect(0, HEIGHT - 8, WIDTH, 8);
  const width = cover.width / 2;
  const height = cover.height / 2;
  ctx.drawImage(cover, (WIDTH - width) / 2, (HEIGHT - 8 - height) / 2, width, height);
  return canvas;
}
