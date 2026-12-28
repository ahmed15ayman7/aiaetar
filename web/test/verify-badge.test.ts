import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, expect, it, vi } from "vitest";

vi.mock("next/headers", () => ({ headers: async () => new Headers({ "x-forwarded-for": "203.0.113.7" }) }));

import VerifyBadgePage from "@/app/(app)/verify/badge/[code]/page";

const open = async (status: number, body: unknown, code = "ABCDEFGH12") => {
  const fetched = vi.fn().mockResolvedValue(new Response(JSON.stringify(body), { status }));
  vi.stubGlobal("fetch", fetched);
  return { html: renderToStaticMarkup(await VerifyBadgePage({ params: Promise.resolve({ code }) })), fetched };
};
const badge = (status: string) => ({
  success: true,
  data: {
    status, facilityName: "Red Sea Hotel", field: "Quality Management", scope: "Hotel operations", number: "BDG-QMS-2026-00001",
    issuedAt: "2026-01-10T12:00:00Z", expiresAt: "2027-01-10T12:00:00Z",
    disclaimer: "A qualification badge issued by AIAETAR. It is not an ISO certificate issued by an accredited certification body.",
  },
});

afterEach(() => vi.unstubAllGlobals());

it("shows a valid badge with everything the scope asks for, and asks as the visitor", async () => {
  const { html, fetched } = await open(200, badge("Valid"));
  for (const text of ["badge is valid", "Red Sea Hotel", "Quality Management", "Hotel operations", "10 January 2027", "Qualified by the American Institute", "not an ISO certificate", "وليس شهادة ISO"])
    expect(html).toContain(text);
  expect(html).not.toMatch(/ISO Certified|ISO Approved|Certified by ISO|ISO 9001 certificate/i);
  expect(fetched.mock.calls[0][0]).toMatch(/\/api\/v1\/public\/badges\/ABCDEFGH12$/);
  expect(fetched.mock.calls[0][1].headers).toMatchObject({ "x-client-ip": "203.0.113.7" });
});

it.each([["Withdrawn", "was withdrawn"], ["Suspended", "is suspended"], ["Expired", "has expired"]])("a %s badge says so and claims nothing", async (status, text) => {
  const { html } = await open(200, badge(status));
  expect(html).toContain(text);
  expect(html).not.toContain("badge is valid");
  expect(html).not.toContain("Qualified by");
});

// A system that did not answer must never read as "this badge is not ours".
it("only a 404 reads as not found", async () => {
  expect((await open(404, { success: false })).html).toContain("Badge not found");
  for (const status of [400, 428, 429, 500, 503]) {
    const { html } = await open(status, { success: false });
    expect(html).toContain("Verification is unavailable");
    expect(html).not.toContain("not found");
  }
  expect((await open(200, { success: true, data: null })).html).toContain("Verification is unavailable");
});

it("a malformed code is not found without asking the system", async () => {
  const { html, fetched } = await open(200, badge("Valid"), "%FF");
  expect(html).toContain("Badge not found");
  expect(fetched).not.toHaveBeenCalled();
});
