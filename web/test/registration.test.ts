import { afterEach, describe, expect, it, vi } from "vitest";

import { getRegistrationPage } from "@/lib/registration";
import { answerError, type RegistrationQuestion } from "@/lib/registration-rules";

vi.mock("next/headers", () => ({ headers: async () => new Headers() }));

const question = (over: Partial<RegistrationQuestion>): RegistrationQuestion => ({ id: "q", label: "Q", type: "Text", required: false, options: [], ...over });

describe("registration page", () => {
  afterEach(() => vi.unstubAllGlobals());

  // A QR code is printed with this address: a system that is down must not read as "this page does not exist".
  it("is missing only when the system says so", async () => {
    const answer = (status: number, body: object) => vi.stubGlobal("fetch", vi.fn(async () => Response.json(body, { status })));
    answer(404, { success: false, errorCode: "RegistrationPages.NotFound" });
    expect(await getRegistrationPage("a")).toBe("missing");
    answer(503, {});
    expect(await getRegistrationPage("b")).toBe("unavailable");
    answer(404, {});
    expect(await getRegistrationPage("c")).toBe("unavailable");
  });

  it("checks an answer by its question", () => {
    expect(answerError(question({ required: true }), " ")).toEqual({ key: "required" });
    expect(answerError(question({}), "")).toBeNull();
    expect(answerError(question({}), "x".repeat(301))).toMatchObject({ key: "maxLength" });
    expect(answerError(question({ type: "LongText" }), "x".repeat(1500))).toBeNull();
  });
});
