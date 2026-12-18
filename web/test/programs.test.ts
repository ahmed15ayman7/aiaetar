import { describe, expect, it } from "vitest";

import { buildCatalogue, cardsFor, featuredCards, siteCategories, unoptimisedImage, type ApiProgram } from "@/lib/programs";

// The catalogue the page draws, apart from the page: what the API's rows become as cards, and what the filter does to
// them. The important cases are the ones the old hardcoded list could not have: hours nobody recorded, a level nobody
// set, no photograph, and a fee that must never reach a card.

function api(over: Partial<ApiProgram> = {}): ApiProgram {
  return {
    code: "PRG-TST-001",
    title: "A programme",
    description: "An English description.",
    category: "Diploma",
    hours: null,
    validityMonths: null,
    fee: 0,
    siteCategory: "Diploma",
    delivery: "Onsite",
    level: null,
    imagePath: null,
    modules: [],
    openCohorts: [],
    ...over,
  };
}

describe("the public catalogue", () => {
  it("keeps hours it was not given as nothing at all", () => {
    const catalogue = buildCatalogue([api({ hours: null }), api({ code: "PRG-TST-002", hours: 120 })], []);

    expect(catalogue.en.map((card) => card.hours)).toEqual([null, 120]);
    expect(catalogue.en[0]).not.toHaveProperty("duration");
    expect(catalogue.en[0]).not.toHaveProperty("weeks");
  });

  it("carries no fee, so no card can draw a price", () => {
    const card = buildCatalogue([api({ fee: 4500 })], []).en[0];

    expect(Object.keys(card)).not.toContain("fee");
    expect(JSON.stringify(card)).not.toMatch(/fee|price|currency/i);
  });

  it("maps the catalogue's buckets, delivery and level to the site's vocabulary", () => {
    const catalogue = buildCatalogue(
      [
        api({ code: "A", siteCategory: "Elearning", delivery: "Online", level: "Basic" }),
        api({ code: "B", siteCategory: "Engineering", delivery: "Blended", level: "Advanced" }),
        api({ code: "C", siteCategory: "Leadership", delivery: "Onsite", level: null }),
      ],
      []
    );

    // Sorted into the page's bucket order, which is where the card's own colours come from.
    expect(catalogue.en.map((c) => [c.category, c.delivery, c.level])).toEqual([
      ["elearning", "online", "basic"],
      ["leadership", "onsite", null],
      ["engineering", "blended", "advanced"],
    ]);
  });

  it("gives each language its own words and keeps the rest shared", () => {
    const english = api({ code: "PRG-TST-001", title: "Hotel Management", hours: 120, imagePath: "/images/hotel.png" });
    const arabic = api({ code: "PRG-TST-001", title: "إدارة الفنادق", description: "وصف عربي.", hours: 120 });

    const catalogue = buildCatalogue([english], [arabic]);

    expect(catalogue.en[0].title).toBe("Hotel Management");
    expect(catalogue.ar[0].title).toBe("إدارة الفنادق");
    expect(catalogue.ar[0].description).toBe("وصف عربي.");
    expect(catalogue.ar[0].hours).toBe(120);
    expect(catalogue.ar[0].image).toBe("/images/hotel.png");
  });

  it("falls back to the English words when a program has no Arabic row", () => {
    const catalogue = buildCatalogue([api({ title: "Only English" })], []);

    expect(catalogue.ar[0].title).toBe("Only English");
  });

  it("shows every program when no filter is on, and one bucket when it is", () => {
    const rows = Array.from({ length: 58 }, (_, i) =>
      api({ code: `PRG-${String(i).padStart(3, "0")}`, siteCategory: siteCategories[i % siteCategories.length] })
    );
    const catalogue = buildCatalogue(rows, rows);

    expect(cardsFor(catalogue, "en", "all")).toHaveLength(58);
    for (const bucket of siteCategories) {
      const shown = cardsFor(catalogue, "en", bucket);
      expect(shown.every((card) => card.category === bucket)).toBe(true);
    }
    const total = siteCategories.reduce((sum, bucket) => sum + cardsFor(catalogue, "en", bucket).length, 0);
    expect(total).toBe(58);
  });

  it("orders the cards by bucket, then by code", () => {
    const catalogue = buildCatalogue(
      [
        api({ code: "PRG-CRS-001", siteCategory: "Short" }),
        api({ code: "PRG-DIP-002", siteCategory: "Diploma" }),
        api({ code: "PRG-DIP-001", siteCategory: "Diploma" }),
        api({ code: "PRG-ENG-001", siteCategory: "Engineering" }),
      ],
      []
    );

    expect(catalogue.en.map((card) => card.code)).toEqual([
      "PRG-DIP-001",
      "PRG-DIP-002",
      "PRG-CRS-001",
      "PRG-ENG-001",
    ]);
  });

  it("gives the home page the head of the same catalogue", () => {
    const rows = Array.from({ length: 58 }, (_, i) =>
      api({ code: `PRG-${String(i).padStart(3, "0")}`, hours: i < 8 ? 120 : null })
    );
    const catalogue = buildCatalogue(rows, rows);

    const featured = featuredCards(catalogue, "en");

    expect(featured).toHaveLength(4);
    expect(featured.map((card) => card.code)).toEqual(cardsFor(catalogue, "en", "all").slice(0, 4).map((c) => c.code));
    expect(featuredCards({ en: [], ar: [] }, "en")).toEqual([]);
  });
});

describe("programme pictures", () => {
  it("are optimised only from the hosts next.config lists, or from the site itself", () => {
    expect(unoptimisedImage("https://images.unsplash.com/photo-1")).toBe(false);
    expect(unoptimisedImage("/images/course.jpg")).toBe(false);
    expect(unoptimisedImage("https://api.aiaetar.com/api/v1/public/programs/images/0193")).toBe(true);
    expect(unoptimisedImage("https://images.unsplash.com.evil.example/x")).toBe(true);
  });
});
