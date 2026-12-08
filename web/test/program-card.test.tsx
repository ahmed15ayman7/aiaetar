import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

import { FeaturedCard } from "@/components/programs/featured-card";
import { ProgramCard, type CardLabels } from "@/components/programs/program-card";
import { buildCatalogue, cardsFor, siteCategories, type ApiProgram } from "@/lib/programs";
import ar from "@/messages/ar.json";
import en from "@/messages/en.json";

// The card as it is actually drawn, rendered to markup and read back as text. This is where the two absences the
// catalogue depends on are checked: a program without hours shows no duration of any kind, and no card shows a price.
//
// Next's own image and link components are swapped for the plain elements they become in the browser: everything
// else here is the real component with the real copy from the site's message files.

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

function api(over: Partial<ApiProgram> = {}): ApiProgram {
  return {
    code: "PRG-TST-001",
    title: "Hotel & Hospitality Management",
    description: "An English description.",
    category: "Diploma",
    hours: null,
    validityMonths: null,
    fee: 4500,
    siteCategory: "Diploma",
    delivery: "Onsite",
    level: null,
    imagePath: null,
    modules: [],
    openCohorts: [],
    ...over,
  };
}

// The words the page passes in, taken from the site's own message file rather than typed here.
function labelsFor(
  locale: "en" | "ar",
  card: { category: keyof typeof en.programs | string; delivery: string; level: string | null; hours: number | null }
): CardLabels {
  const messages = (locale === "ar" ? ar : en).programs as Record<string, string>;
  const bucket = card.category.charAt(0).toUpperCase() + card.category.slice(1);
  return {
    category: messages[`category${bucket}`],
    delivery: messages[card.delivery === "onsite" ? "modeOnsite" : card.delivery === "online" ? "modeOnline" : "modeBlended"],
    level: card.level ? messages[`level${card.level.charAt(0).toUpperCase()}${card.level.slice(1)}`] : null,
    hours: card.hours === null ? null : messages.hoursCount.replace("{hours}", String(card.hours)),
    apply: messages.applyNow,
    learnMore: messages.learnMore,
  };
}

function cardOf(row: ApiProgram, locale: "en" | "ar" = "en") {
  const catalogue = buildCatalogue([row], [row]);
  const card = catalogue[locale][0];
  return { card, labels: labelsFor(locale, card) };
}

function render(row: ApiProgram, locale: "en" | "ar" = "en"): string {
  const { card, labels } = cardOf(row, locale);
  return renderToStaticMarkup(<ProgramCard card={card} labels={labels} />);
}

// The words a visitor reads: tags, styles and attributes are not text, and a class name like text-[10px] is not a
// number the page shows.
function textOf(markup: string): string {
  return markup
    .replace(/<[^>]*>/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&#x27;|&#39;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/&[a-z]+;/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

const money = /(EGP|ج\.م|SAR|ريال|USD|€|\$|price|fee|cost|سعر|السعر|رسوم|تكلفة)/i;
const duration = /(hours?|weeks?|months?|ساعة|ساعات|أسبوع|أسابيع|شهر|أشهر)/i;

describe("a program card", () => {
  it("draws the duration it was given, in hours", () => {
    const html = render(api({ hours: 120, level: "Advanced" }));
    const text = textOf(html);

    expect(text).toContain("Hotel & Hospitality Management");
    expect(text).toContain("120 hours");
    expect(text).toContain("Advanced");
    expect(text).toContain("Applied Diplomas");
    expect(text).toContain("On-site");
    expect(text).not.toMatch(/weeks|أسابيع/i);
  });

  it("draws no duration at all when hours are not recorded", () => {
    const text = textOf(render(api({ hours: null })));

    expect(text).not.toMatch(duration);
    expect(text).not.toMatch(/\b0\b/);
    expect(text).not.toMatch(/[—–-]\s*(hours|weeks)/i);
    // The card is still a whole card: title, bucket and delivery are all there.
    expect(text).toContain("Hotel & Hospitality Management");
    expect(text).toContain("Applied Diplomas");
    expect(text).toContain("On-site");
  });

  it("renders no price, whatever the API's fee says", () => {
    for (const row of [api({ fee: 4500 }), api({ fee: 0 }), api({ fee: 12500.5, hours: 120 })]) {
      const html = render(row);
      expect(textOf(html)).not.toMatch(money);
      expect(html).not.toMatch(/fee|price/i);
      expect(html).not.toMatch(/\d+\s*(EGP|ج\.م|SAR|ريال|\$|€)/);
    }
  });

  it("speaks Arabic when the page is in Arabic, and still shows no price", () => {
    const text = textOf(render(api({ hours: 120, level: "Basic" }), "ar"));

    expect(text).toContain("120 ساعة");
    expect(text).toContain("الدبلومات التطبيقية");
    expect(text).toContain("حضوري");
    expect(text).toContain("تأسيسي");
    expect(text).not.toMatch(money);
    expect(text).not.toMatch(/أسابيع/);
  });

  it("shows the photograph it has, and the institute's own mark when it has none", () => {
    const withImage = render(api({ imagePath: "/images/hotel.png" }));
    const withoutImage = render(api({ imagePath: null }));

    expect(withImage).toContain('src="/images/hotel.png"');
    expect(withoutImage).not.toContain("<img");
    // The empty image area carries the bucket's mark, not a broken picture.
    expect(withoutImage).toContain("<svg");
  });

  it("draws every program in the catalogue, with or without hours", () => {
    const rows = Array.from({ length: 58 }, (_, i) =>
      api({
        code: `PRG-${String(i).padStart(3, "0")}`,
        title: `Programme ${i + 1}`,
        hours: i < 8 ? 120 : null,
        siteCategory: siteCategories[i % siteCategories.length],
        imagePath: i < 7 ? "/images/hotel.png" : null,
      })
    );
    const catalogue = buildCatalogue(rows, rows);
    const visible = cardsFor(catalogue, "en", "all");

    const html = renderToStaticMarkup(
      <>
        {visible.map((card) => (
          <ProgramCard key={card.code} card={card} labels={labelsFor("en", card)} />
        ))}
      </>
    );

    expect(visible).toHaveLength(58);
    expect(html.match(/<article/g)).toHaveLength(58);
    expect(html.match(/<img/g)).toHaveLength(7);
    expect(textOf(html).match(/hours/g)).toHaveLength(8);
  });

  it("the home page's four follow the same rule as the catalogue", () => {
    const withHours = cardOf(api({ code: "PRG-TST-010", hours: 120, fee: 9000 }), "en");
    const withoutHours = cardOf(api({ code: "PRG-TST-011", hours: null, fee: 9000 }), "en");
    const labels = (card: CardLabels) => ({
      category: card.category,
      delivery: card.delivery,
      level: card.level,
      hours: card.hours,
      link: en.programs.learnMore,
    });

    const shown = textOf(renderToStaticMarkup(<FeaturedCard card={withHours.card} labels={labels(withHours.labels)} />));
    const missing = textOf(renderToStaticMarkup(<FeaturedCard card={withoutHours.card} labels={labels(withoutHours.labels)} />));

    expect(shown).toContain("120 hours");
    expect(shown).not.toMatch(/weeks|أسابيع/i);
    expect(missing).not.toMatch(duration);
    expect(missing).not.toMatch(/\b0\b/);
    expect(missing).toContain("Hotel & Hospitality Management");
    expect(shown).not.toMatch(money);
    expect(missing).not.toMatch(money);
  });
});
