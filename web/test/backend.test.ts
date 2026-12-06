import { afterEach, describe, expect, it, vi } from "vitest";

// The helper imports next/headers for callerHeaders; these tests never call that, and the mock keeps the module
// importable outside a request.
vi.mock("next/headers", () => ({ headers: async () => new Headers() }));

import { backend } from "@/lib/backend";

// One canned answer from the system, exactly as it comes over the wire: the envelope, whatever the status.
function answer(status: number, body: unknown) {
  vi.stubGlobal(
    "fetch",
    vi.fn().mockResolvedValue(
      new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } }),
    ),
  );
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("reading the system's answer", () => {
  // The bug this file exists for: the public contact endpoint stores the message and answers success with no data,
  // and the helper used to read that as a failure - so every visitor was told their message had not been sent.
  it("is a success when the envelope says success and carries no data", async () => {
    answer(200, { success: true, message: "Contact.Sent", data: null });

    const result = await backend.post<null>("/api/v1/public/contact", { name: "Mona" });

    expect(result.ok).toBe(true);
    expect(result.ok && result.data).toBeNull();
  });

  it("is a success when the envelope says success and carries data", async () => {
    answer(200, { success: true, data: { totalItems: 2 } });

    const result = await backend.get<{ totalItems: number }>("/api/v1/public/magazine");

    expect(result.ok).toBe(true);
    expect(result.ok && result.data).toEqual({ totalItems: 2 });
  });

  it("is a failure when the envelope says success:false, even on a 200", async () => {
    answer(200, { success: false, errorCode: "Contact.Refused", message: "Refused" });

    const result = await backend.post<null>("/api/v1/public/contact", {});

    expect(result.ok).toBe(false);
    expect(!result.ok && result.code).toBe("Contact.Refused");
    expect(!result.ok && result.message).toBe("Refused");
  });

  it("is a failure on a non-2xx status, with the status and the system's own words", async () => {
    answer(422, { success: false, errorCode: "Validation", message: "Check the fields and try again" });

    const result = await backend.post<null>("/api/v1/public/contact", {});

    expect(result.ok).toBe(false);
    expect(!result.ok && result.status).toBe(422);
    expect(!result.ok && result.message).toBe("Check the fields and try again");
  });

  it("is a failure when the answer is not the envelope at all", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(new Response("<html>502</html>", { status: 200, headers: { "content-type": "text/html" } })),
    );

    const result = await backend.get<unknown>("/api/v1/public/magazine");

    expect(result.ok).toBe(false);
  });

  it("is a failure when the system cannot be reached", async () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("ECONNREFUSED")));

    const result = await backend.get<unknown>("/api/v1/public/magazine");

    expect(result.ok).toBe(false);
    expect(!result.ok && result.code).toBe("Unreachable");
  });
});
