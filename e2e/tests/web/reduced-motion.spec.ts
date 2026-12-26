import { expect, test, type Page } from "@playwright/test";

// Visitors who ask for reduced motion used to get blank pages: the server sent opacity:0 and hydration kept it.

const PAGES = [
  "/",
  "/about",
  "/certifications",
  "/contact",
  "/gallery",
  "/magazine",
  "/magazine/issues",
  "/programs",
  "/resources",
  "/trainers",
  "/verify",
];

// Scrolls through the whole page, then names the headings and animated elements that are still see-through.
const hiddenContent = (page: Page) =>
  page.evaluate(async () => {
    for (let top = 0; top < document.body.scrollHeight; top += innerHeight / 2) {
      window.scrollTo({ top, behavior: "instant" });
      // Two frames: the first callback runs before this position is painted, so nothing here would count as in view yet.
      await new Promise((painted) => requestAnimationFrame(() => requestAnimationFrame(painted)));
    }
    const hidden: string[] = [];
    for (const element of document.querySelectorAll('h1, h2, h3, [style*="opacity"]')) {
      let opacity = 1;
      for (let node: Element | null = element; node; node = node.parentElement) opacity *= Number(getComputedStyle(node).opacity);
      if (opacity < 1) hidden.push(`${element.tagName} ${element.textContent?.trim().slice(0, 40)}`);
    }
    return hidden;
  });

// Every distinct transform the heading's animated wrapper goes through while the page loads.
async function headingTransforms(page: Page): Promise<string[]> {
  await page.addInitScript(() => {
    const seen = new Set<string>();
    Object.assign(window, { seenTransforms: seen });
    const sample = () => {
      const wrapper = document.querySelector("h1")?.closest("[style]");
      if (wrapper) seen.add(getComputedStyle(wrapper).transform);
      requestAnimationFrame(sample);
    };
    sample();
  });
  await page.goto("/about");
  await expect.poll(() => hiddenContent(page)).toEqual([]);
  return page.evaluate(() => [...(window as unknown as { seenTransforms: Set<string> }).seenTransforms]);
}

test.describe("with reduced motion", () => {
  test.use({ contextOptions: { reducedMotion: "reduce" } });

  for (const path of PAGES) {
    test(`${path} shows all of its content`, async ({ page }) => {
      await page.goto(path);
      await expect(page.locator("h1").first()).toBeVisible();
      await expect.poll(() => hiddenContent(page)).toEqual([]);
    });
  }

  test("the heading goes straight to its place", async ({ page }) => {
    // Where the server put it, then where it belongs; nothing in between.
    expect((await headingTransforms(page)).length).toBeLessThanOrEqual(2);
  });

  test("the hero's logo stays still and the mobile menu does not slide in", async ({ page }) => {
    await page.goto("/");
    await page.waitForLoadState("networkidle"); // the menu button only answers once React has hydrated it
    await expect(page.locator(".animate-float")).toHaveCSS("animation-name", "none");

    await page.setViewportSize({ width: 390, height: 844 });
    await page.getByRole("button", { name: "Open menu" }).click();
    const menu = page.locator('[data-slot="sheet-content"]');
    await expect(menu).toBeVisible();
    await expect(menu).toHaveCSS("transition-property", "opacity, color, background-color, border-color, box-shadow");
  });
});

test("without the preference the heading still slides in", async ({ page }) => {
  expect((await headingTransforms(page)).length).toBeGreaterThan(2);
});
