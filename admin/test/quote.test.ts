import { expect, it } from "vitest";

import { splitQuote } from "@/lib/quote";

it("splits a page around the quoted passage, and leaves it whole without one", () => {
  expect(splitQuote("قبل غرفة\nالأمن بعد", "غرفة\nالأمن")).toEqual(["قبل ", "غرفة\nالأمن", " بعد"]);
  expect(splitQuote("نص", "مش موجود")).toEqual(["نص", "", ""]);
  expect(splitQuote("نص", null)).toEqual(["نص", "", ""]);
});
