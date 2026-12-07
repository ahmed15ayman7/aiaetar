import { afterEach, describe, expect, it, vi } from "vitest";

// The pool is the only thing that touches the database; the route's own logic - the page size, the keyset cursor and
// the shape it answers with - is what these tests hold still.
const query = vi.fn();
vi.mock("@/lib/db", () => ({ sitePool: { query: (...args: unknown[]) => query(...args) } }));

import { GET } from "@/app/api/gallery/route";

type Row = { id: string; url: string; type: string; description: string | null; width: number | null; height: number | null; createdAt: Date };

function row(id: string): Row {
  return { id, url: `https://cdn.example/${id}.jpg`, type: "image", description: null, width: 1200, height: 800, createdAt: new Date("2026-01-01T00:00:00Z") };
}

function call(url: string) {
  return GET(new Request(`https://aiaetar.com${url}`));
}

afterEach(() => {
  query.mockReset();
});

describe("the gallery's public list", () => {
  it("asks for one row more than it shows, so it can tell whether there is another page", async () => {
    query.mockResolvedValue({ rows: [row("a"), row("b")] });

    await call("/api/gallery");

    expect(query).toHaveBeenCalledTimes(1);
    const [sql, params] = query.mock.calls[0] as [string, unknown[]];
    expect(sql).toContain('FROM "Media"');
    expect(sql).toContain('ORDER BY "createdAt" DESC, "id" DESC');
    expect(params).toEqual([null, null, 25]);
  });

  it("returns the page and the last id as the next cursor, and nothing more", async () => {
    query.mockResolvedValue({ rows: [row("a"), row("b"), row("c")] });

    const response = await call("/api/gallery?take=2");
    const body = (await response.json()) as { items: Row[]; nextCursor: string | null };

    expect(body.items.map((x) => x.id)).toEqual(["a", "b"]);
    expect(body.nextCursor).toBe("b");
    expect((query.mock.calls[0] as [string, unknown[]])[1]).toEqual([null, null, 3]);
  });

  it("says there is no next page when the last page came back short", async () => {
    query.mockResolvedValue({ rows: [row("a")] });

    const body = (await (await call("/api/gallery?take=24")).json()) as { items: Row[]; nextCursor: string | null };

    expect(body.items).toHaveLength(1);
    expect(body.nextCursor).toBeNull();
  });

  it("passes the type filter and the cursor straight through", async () => {
    query.mockResolvedValue({ rows: [] });

    await call("/api/gallery?type=video&cursor=abc123&take=12");

    expect((query.mock.calls[0] as [string, unknown[]])[1]).toEqual(["video", "abc123", 13]);
  });

  it("keeps the page size between 1 and 100, and falls back to 24 when it is not a number", async () => {
    query.mockResolvedValue({ rows: [] });

    await call("/api/gallery?take=5000");
    await call("/api/gallery?take=0");
    await call("/api/gallery?take=nonsense");

    expect((query.mock.calls[0] as [string, unknown[]])[1][2]).toBe(101);
    expect((query.mock.calls[1] as [string, unknown[]])[1][2]).toBe(2);
    expect((query.mock.calls[2] as [string, unknown[]])[1][2]).toBe(25);
  });
});
