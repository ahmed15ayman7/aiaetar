import { describe, expect, it } from "vitest";

import { limits, registrationMessage } from "@/lib/ims-registration";

describe("registrationMessage", () => {
  it("names the diploma first and leaves out what was not filled", () => {
    const text = registrationMessage({ country: " Egypt ", jobTitle: "QA officer", employer: "  ", notes: "" });
    expect(text.split("\n")).toEqual([
      "تسجيل في الدبلومة المهنية في نظم الإدارة المتكاملة (IMS)",
      "الدولة: Egypt",
      "الوظيفة: QA officer",
    ]);
  });

  it("stays under the API's 4000 characters when every field is full", () => {
    const full = Object.fromEntries(Object.entries(limits).map(([field, max]) => [field, "x".repeat(max)]));
    expect(registrationMessage(full).length).toBeLessThan(4000);
  });
});
