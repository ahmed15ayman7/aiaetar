import { describe, expect, it } from "vitest";

import { cleanHtml } from "@/lib/server/sanitize";

describe("article body cleaning", () => {
  it("keeps the styles the editor writes and drops any other", () => {
    const out = cleanHtml(`<p style="text-align:center;position:fixed"><span style="color:rgb(200, 0, 0);font-size:24px;font-family:Tahoma">t</span></p>`);
    expect(out).toContain("text-align:center");
    expect(out).toContain("font-size:24px");
    expect(out).toContain("font-family:Tahoma");
    expect(out).toContain("color:rgb(200, 0, 0)");
    expect(out).not.toContain("position");
  });

  it.each([
    `<span style="background-color:url(https://evil.example/x)">t</span>`,
    `<span style="color:expression(alert(1))">t</span>`,
    `<span style="background:url(javascript:alert(1))">t</span>`,
  ])("drops a style that fetches or runs something: %s", (html) => {
    const out = cleanHtml(html);
    expect(out).not.toMatch(/url\(|expression|javascript/);
    expect(out).toContain("t");
  });
});
