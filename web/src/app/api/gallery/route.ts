import { sitePool } from "@/lib/db";

// One row of the site's own media table. The column names are the table's, quoted, because Prisma created them in
// camel case and they have not changed.
type MediaRow = {
  id: string;
  url: string;
  type: string;
  description: string | null;
  width: number | null;
  height: number | null;
  createdAt: Date;
};

/** Public endpoint – returns paginated gallery items */
export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const type = searchParams.get("type") ?? undefined;
  const cursor = searchParams.get("cursor") ?? undefined;
  // The same page size as before: 24 by default, never more than 100. A take that is not a number falls back to the
  // default instead of asking the database for NaN rows.
  const asked = Math.trunc(Number(searchParams.get("take") ?? "24"));
  const take = Number.isFinite(asked) ? Math.min(Math.max(asked, 1), 100) : 24;

  // Keyset paging, not offset: the cursor is the last row the caller saw, and the next page starts strictly after it
  // in the same order (newest first, id breaking a tie on the timestamp). The row comparison is the equivalent of the
  // ORM's cursor-and-skip, and it stays correct when new media is added between two pages.
  const { rows } = await sitePool.query<MediaRow>(
    `SELECT "id", "url", "type", "description", "width", "height", "createdAt"
       FROM "Media"
      WHERE ($1::text IS NULL OR "type" = $1)
        AND (
          $2::text IS NULL
          OR ("createdAt", "id") < (SELECT m."createdAt", m."id" FROM "Media" m WHERE m."id" = $2)
        )
      ORDER BY "createdAt" DESC, "id" DESC
      LIMIT $3`,
    [type ?? null, cursor ?? null, take + 1],
  );

  const hasMore = rows.length > take;
  const items = hasMore ? rows.slice(0, take) : rows;
  return Response.json({
    items,
    nextCursor: hasMore ? items[items.length - 1].id : null,
  });
}
