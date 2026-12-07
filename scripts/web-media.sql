-- The site's own media table, as Prisma created it (pg_dump --schema-only of aiaetar_e2e_web), applied as SQL
-- because the web app no longer carries Prisma. Column names keep their camel case and quotes.
DROP TABLE IF EXISTS public."Media";

CREATE TABLE public."Media" (
    id text NOT NULL,
    url text NOT NULL,
    "publicId" text NOT NULL,
    type text DEFAULT 'image'::text NOT NULL,
    description text,
    width integer,
    height integer,
    format text,
    "createdAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    "updatedAt" timestamp(3) without time zone NOT NULL
);
ALTER TABLE ONLY public."Media" ADD CONSTRAINT "Media_pkey" PRIMARY KEY (id);
CREATE INDEX "Media_createdAt_idx" ON public."Media" USING btree ("createdAt");
CREATE UNIQUE INDEX "Media_publicId_key" ON public."Media" USING btree ("publicId");
CREATE INDEX "Media_type_idx" ON public."Media" USING btree (type);

-- Three rows for the gallery. The first two share a createdAt on purpose: the endpoint pages newest first with the id
-- breaking a tie, and a tie nobody can see is a tie nobody has tested.
INSERT INTO public."Media" (id, url, "publicId", type, description, width, height, format, "createdAt", "updatedAt") VALUES
  ('cm-e2e-media-1', '/media/e2e-one.jpg', 'e2e-media-one', 'image', 'First seeded photo', 1600, 900, 'jpg', '2026-01-01 00:00:00', '2026-01-01 00:00:00'),
  ('cm-e2e-media-2', '/media/e2e-two.jpg', 'e2e-media-two', 'image', 'Second seeded photo', 1200, 800, 'jpg', '2026-01-01 00:00:00', '2026-01-01 00:00:00'),
  ('cm-e2e-media-3', '/media/e2e-three.jpg', 'e2e-media-three', 'image', 'Third seeded photo', 800, 600, 'jpg', '2026-01-02 00:00:00', '2026-01-02 00:00:00');
