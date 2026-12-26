import { expect, test } from "vitest";

import { whatsappNumber } from "@/lib/format";

test.each([
  ["+20 128 443 6662", "201284436662"],
  ["01284436662", "201284436662"],
  ["00966 50 123 4567", "966501234567"],
  ["٠١٢٨٤٤٣٦٦٦٢", "201284436662"],
  ["call me", null],
])("%s becomes %s for wa.me", (typed, number) => expect(whatsappNumber(typed)).toBe(number));
