import { describe, expect, it } from "vitest";

import { sameOrigin } from "@/lib/server/forward";
import { accessTokenStale, sessionCookies } from "@/lib/server/session";
import { sidebar, visibleSections } from "@/lib/navigation";

const jwt = (exp: number) => `x.${Buffer.from(JSON.stringify({ exp })).toString("base64url")}.y`;
const now = () => Math.floor(Date.now() / 1000);

describe("access token freshness", () => {
  it("is fresh well before expiry", () => expect(accessTokenStale(jwt(now() + 600))).toBe(false));
  it("is stale within the refresh margin", () => expect(accessTokenStale(jwt(now() + 10))).toBe(true));
  it("is stale when missing or unreadable", () => {
    expect(accessTokenStale(undefined)).toBe(true);
    expect(accessTokenStale("not-a-jwt")).toBe(true);
  });
});

describe("session cookies", () => {
  it("keep each token until its own expiry", () => {
    const cookies = sessionCookies({
      accessToken: "a", accessTokenExpiresAt: "2026-12-01T10:15:00Z",
      refreshToken: "r", refreshTokenExpiresAt: "2026-12-01T18:00:00Z",
    });
    expect(cookies.map((c) => [c.name, c.expires.toISOString()])).toEqual([
      ["aiaetar_at", "2026-12-01T10:15:00.000Z"],
      ["aiaetar_rt", "2026-12-01T18:00:00.000Z"],
    ]);
  });
});

describe("same-origin check for unsafe requests", () => {
  const request = (origin?: string) => new Request("https://app.aiaetar.com/api/backend/x", { method: "POST", headers: origin ? { origin } : {} });
  it("accepts the app's own pages", () => expect(sameOrigin(request("https://app.aiaetar.com"))).toBe(true));
  it("refuses another site", () => expect(sameOrigin(request("https://evil.example"))).toBe(false));
  it("accepts requests without an Origin header (same-origin GET navigations, server calls)", () => expect(sameOrigin(request())).toBe(true));
});

describe("sections", () => {
  // Each expectation is the page's own gate, not a guess: reports/page.tsx refuses without reports.view,
  // payments/page.tsx without people.view, expenses/page.tsx without payments.confirm, library/page.tsx without
  // quality.view, settings/page.tsx without settings.manage. A section listed for a permission its page refuses
  // is a link to a 404.
  it("show only what a permission allows", () => {
    expect(visibleSections(["certificates.view"]).map((s) => s.id)).toEqual(["certificates"]);
    expect(visibleSections(["payments.confirm"]).map((s) => s.id)).toEqual(["approvals", "expenses"]);
    expect(visibleSections(["reports.view"]).map((s) => s.id)).toEqual(["reports"]);
    expect(visibleSections(["people.view"]).map((s) => s.id)).toEqual(["departmentTraining", "individuals", "payments"]);
    expect(visibleSections(["settings.manage"]).map((s) => s.id)).toEqual(["settings"]);
    expect(visibleSections([])).toEqual([]);
  });

  it("nest under their department only for whoever can open its page", () => {
    const rows = (permissions: string[]) => sidebar(permissions).map((s) => [s.id, ...s.children.map((c) => c.id)]);
    expect(rows(["quality.view", "badges.view"])).toEqual([["departmentQuality", "assessments", "findings", "badges", "quality", "library"]]);
    expect(rows(["badges.view", "certificates.view"])).toEqual([["badges"], ["certificates"]]);
  });
});
