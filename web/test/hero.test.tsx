import { NextIntlClientProvider } from "next-intl";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

import { Hero } from "@/components/home/hero";
import ar from "@/messages/ar.json";
import en from "@/messages/en.json";

// The hero's stat strip, rendered the way the page renders it. One number in it is the catalogue's own, and this is
// the test that keeps it from drifting back into hardcoded copy - and keeps it from advertising a zero when the
// catalogue has nothing published.

vi.mock("next/image", () => ({
  // eslint-disable-next-line @next/next/no-img-element -- this is the plain element next/image renders, for a node test
  default: ({ src, alt }: { src: string; alt: string }) => <img src={src} alt={alt} />,
}));

vi.mock("next/link", () => ({
  default: ({ href, children, ...rest }: { href: string; children: React.ReactNode }) => (
    <a href={href} {...rest}>
      {children}
    </a>
  ),
}));

function renderHero(programCount: number | null, locale: "en" | "ar" = "en"): string {
  return renderToStaticMarkup(
    <NextIntlClientProvider locale={locale} messages={locale === "ar" ? ar : en} timeZone="Africa/Cairo">
      <Hero programCount={programCount} />
    </NextIntlClientProvider>
  );
}

function textOf(markup: string): string {
  return markup
    .replace(/<[^>]*>/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&[a-z]+;/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

describe("the hero's stats", () => {
  const count = (text: string, label: string) => (text.match(new RegExp(label, "g")) ?? []).length;

  it("prints the catalogue's own count, not a number typed into the page", () => {
    const text = textOf(renderHero(58));

    expect(text).toContain("58");
    expect(text).not.toContain("15+");
  });

  it("leaves the stat out rather than advertise nothing", () => {
    const withCount = textOf(renderHero(58));
    const without = textOf(renderHero(null));

    // "Programs" also appears in the hero's call to action, so the stat is the difference between the two renders.
    expect(count(withCount, "Programs")).toBe(count(without, "Programs") + 1);
    expect(without).not.toContain("58");
    expect(without).not.toMatch(/\b0\b/);
    // The other three stats are still there.
    expect(without).toContain("Graduates");
    expect(without).toContain("Countries Served");
  });

  it("says the same thing in Arabic", () => {
    const withCount = textOf(renderHero(58, "ar"));
    const without = textOf(renderHero(0, "ar"));

    expect(withCount).toContain("58");
    expect(count(withCount, "برنامج")).toBe(count(without, "برنامج") + 1);
    expect(without).not.toContain("58");
    expect(without).not.toMatch(/\b0\b/);
  });
});
