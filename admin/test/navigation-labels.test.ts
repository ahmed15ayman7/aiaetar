import { describe, expect, it } from "vitest";

import { sections } from "@/lib/navigation";

import ar from "../messages/ar.json";
import en from "../messages/en.json";

// Every section the dashboard can show needs a name and a description in both languages. The bug this file exists
// for: adding the trainers section to the navigation made the home page's section grid print the raw key
// "home.about.trainers" in the English interface, because the section had a name and no description. The sweep here
// is over the navigation itself, so the next section cannot be added without both sentences.
describe("navigation labels", () => {
  it.each([
    ["en", en],
    ["ar", ar],
  ])("every section has a name and a description in %s", (locale, messages) => {
    const nav = messages.nav as Record<string, string>;
    const about = (messages.home as { about: Record<string, string> }).about;

    for (const { id } of sections) {
      expect(nav[id], `${locale}: nav.${id} is missing`).toBeTruthy();
      expect(about[id], `${locale}: home.about.${id} is missing`).toBeTruthy();
      // A sentence, not a key: the raw key is what the dashboard printed when the sentence was missing.
      expect(about[id], `${locale}: home.about.${id} still reads as a key`).not.toMatch(/^(home|nav)\./);
    }
  });

  it("the two dictionaries describe the same sections", () => {
    const aboutEn = Object.keys((en.home as { about: Record<string, string> }).about).sort();
    const aboutAr = Object.keys((ar.home as { about: Record<string, string> }).about).sort();
    expect(aboutAr).toEqual(aboutEn);
  });
});
