import { describe, expect, it } from "vitest";

import { sameOrigin } from "@/lib/server/forward";
import { accessTokenStale, sessionCookies } from "@/lib/server/session";
import { visibleSections } from "@/lib/navigation";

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
  it("show only what a permission allows", () => {
    expect(visibleSections(["certificates.view"]).map((s) => s.id)).toEqual(["certificates"]);
    expect(visibleSections(["payments.confirm"]).map((s) => s.id)).toEqual(["approvals"]);
    expect(visibleSections([])).toEqual([]);
  });
});
