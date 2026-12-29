import { afterEach, expect, it, vi } from "vitest";

vi.mock("next/headers", () => ({ headers: async () => new Headers({ "x-forwarded-for": "203.0.113.7" }) }));

import { GET } from "@/app/api/verify-document/[code]/route";
import { facing, fileLang } from "@/components/verify/flipbook";

afterEach(() => vi.unstubAllGlobals());

it("opens the file of the interface's language, or the only one there is", () => {
  expect(fileLang("ar", ["ar", "en"])).toBe("ar");
  expect(fileLang("en", ["ar", "en"])).toBe("en");
  expect(fileLang("en", ["ar"])).toBe("ar");
});

it("shows the cover alone, then two pages at a time, and every page once", () => {
  expect([0, 1, 2].map((turned) => facing(turned, true, 5))).toEqual([[1], [2, 3], [4, 5]]);
  expect([0, 1, 2].map((turned) => facing(turned, true, 4))).toEqual([[1], [2, 3], [4]]);
  expect([0, 1, 2].map((turned) => facing(turned, false, 3))).toEqual([[1], [2], [3]]);
});

it("relays the file in the asked language as the visitor, and keeps a refusal apart from a failure", async () => {
  const open = async (status: number, code = "2JC202A0XE") => {
    const fetched = vi.fn().mockResolvedValue(new Response("%PDF", { status }));
    vi.stubGlobal("fetch", fetched);
    return { response: await GET(new Request("http://site/x?lang=ar"), { params: Promise.resolve({ code }) }), fetched };
  };
  const { response, fetched } = await open(200);
  expect(response.headers.get("content-type")).toBe("application/pdf");
  expect(fetched.mock.calls[0][0]).toMatch(/\/public\/documents\/2JC202A0XE\/file\?lang=ar$/);
  expect(fetched.mock.calls[0][1].headers).toMatchObject({ "x-client-ip": "203.0.113.7" });
  expect((await open(404)).response.status).toBe(404);
  expect((await open(429)).response.status).toBe(502);
  expect((await open(200, "../secret")).fetched).not.toHaveBeenCalled();
});
