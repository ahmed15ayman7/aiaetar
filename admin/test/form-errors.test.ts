import { describe, expect, it } from "vitest";

import { firstError } from "@/lib/form-errors";

describe("firstError", () => {
  it("prefers the API's own reasons, then its message", () => {
    expect(firstError({ success: false, statusCode: 400, errors: { name: ["Too long"] }, message: "Nope" }, "Failed")).toBe("Too long");
    expect(firstError({ success: false, statusCode: 400, message: "Nope" }, "Failed")).toBe("Nope");
  });

  it("names the status when the answer carried no reason, so a proxy's refusal can be told apart", () => {
    expect(firstError({ success: false, statusCode: 403 }, "Failed")).toBe("Failed (403)");
    expect(firstError({ success: false, statusCode: 0 }, "Failed")).toBe("Failed");
  });
});
