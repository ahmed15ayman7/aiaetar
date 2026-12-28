import { afterEach, expect, it, vi } from "vitest";

vi.mock("next/headers", () => ({ headers: async () => new Headers() }));

import { verifyDocument } from "@/lib/verify";

const answer = (status: number, body: unknown) =>
  vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response(JSON.stringify(body), { status })));

afterEach(() => vi.unstubAllGlobals());

// A system that did not answer must never read as "this document is not ours".
it("tells a document we do not hold from a system that did not answer", async () => {
  answer(404, { success: false });
  expect(await verifyDocument("ZZZZZZZZZZ")).toBe("NotFound");
  answer(429, { success: false });
  expect(await verifyDocument("ZZZZZZZZZZ")).toBe("Unavailable");
  answer(200, { success: true, data: { status: "Valid", number: "DOC-MAN-2026-00001" } });
  expect(await verifyDocument("ZZZZZZZZZZ")).toMatchObject({ status: "Valid" });
});
