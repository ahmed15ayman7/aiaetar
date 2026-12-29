import { expect, test, type APIRequestContext } from "@playwright/test";

import { signInAsCeo } from "../../support/session";

// The public site's regressions. Each one is a bug a visitor hit, written to fail on the code before its fix.
// The stack is local only; nothing here may point at a production host.

test("the footer's subscribe box only says it worked after the system recorded the request", async ({ page }) => {
  // Before f28d469 the footer answered "✓ Subscribe" without sending anything anywhere.
  await page.goto("/");
  await page.waitForLoadState("networkidle"); // the footer's form only posts once React has hydrated it
  const stamp = Date.now();
  const email = `e2e-${stamp}@example.com`;

  const calls: string[] = [];
  page.on("request", (request) => {
    if (request.url().includes("/api/newsletter")) calls.push(request.postData() ?? "");
  });

  // The site answers in English by default and the language is the visitor's choice, so the box is found by its shape.
  await page.locator('footer input[type="email"]').fill(email);
  const answered = page.waitForResponse((response) => response.url().includes("/api/newsletter") && response.request().method() === "POST");
  await page.locator('footer form button[type="submit"]').click();
  expect((await answered).status()).toBe(200);

  expect(calls).toHaveLength(1);
  expect(calls[0]).toContain(email);
  await expect(page.locator("footer [role=status]")).toContainText(/confirm|تأكيد/i);
});

test("a refused subscribe is not shown as a success", async ({ page }) => {
  await page.goto("/");
  await page.waitForLoadState("networkidle");
  let sent = 0;
  page.on("request", (request) => {
    if (request.url().includes("/api/newsletter")) sent += 1;
  });

  // The form's own rule refuses this before anything is sent, and the visitor is told why.
  await page.locator('footer input[type="email"]').fill("not-an-address");
  await page.locator('footer form button[type="submit"]').click();

  await expect(page.locator("footer [role=alert]")).toBeVisible();
  await expect(page.locator("footer [role=status]")).toHaveCount(0);
  expect(sent).toBe(0);
});

test("a malformed verification code is not found, not a server error", async ({ request }) => {
  // Before db41c25 / 0d3a26d /verify/%FF answered 500: the URL segment reached the API undecoded.
  for (const code of ["%FF", "%FF%FE"]) {
    const response = await request.get(`/verify/${code}`, { maxRedirects: 0 });
    expect(response.status(), `GET /verify/${code}`).toBe(404);
  }
  // A well-formed code nobody holds is a page that says so, not an error.
  const unknown = await request.get("/verify/not-a-real-code", { maxRedirects: 0 });
  expect(unknown.status()).toBeLessThan(500);
});

test("the public forms count each visitor separately, not the site's own server", async ({ request }) => {
  // Before db41c25 the site's server called the API from its own address, so every visitor shared one bucket: one
  // visitor's limit locked out everyone. The API's contact policy is 5 per 10 minutes per client address.
  const message = (n: number) => ({
    name: "E2E Visitor",
    email: `e2e-visitor-${n}@example.com`,
    phone: "01005554433",
    message: `rate limit check ${n} at ${Date.now()}`,
    website: "",
  });
  const post = (address: string, n: number) =>
    request.post("/api/contact", { headers: { "x-forwarded-for": address }, data: message(n) });

  // Fresh addresses every run: the API's window is ten minutes, so a rerun must not inherit the last one's bucket.
  const stamp = String((Date.now() % 200) + 10);
  const firstVisitor = `198.51.100.${stamp}`;
  const secondVisitor = `198.51.101.${stamp}`;

  const first: number[] = [];
  for (let i = 0; i < 6; i += 1) first.push((await post(firstVisitor, i)).status());

  expect(first.slice(0, 5), `first visitor: ${first.join(",")}`).toEqual([201, 201, 201, 201, 201]);
  expect(first[5], `first visitor: ${first.join(",")}`).toBe(429);

  // A second visitor arrives from another address and is not affected by the first visitor's limit.
  const other = await post(secondVisitor, 99);
  expect(other.status()).toBe(201);
});

// The published catalogue, as the site's own page reads it.
type ApiProgram = { code: string; title: string; hours: number | null; fee: number };

const API = process.env.API_URL ?? "http://127.0.0.1:5200";
const ADMIN = process.env.ADMIN_URL ?? "http://127.0.0.1:3001";

async function publishedPrograms(request: APIRequestContext): Promise<ApiProgram[]> {
  const published = await request.get(`${API}/api/v1/public/programs`, { headers: { "Accept-Language": "en" } });
  expect(published.status()).toBe(200);
  const body = (await published.json()) as { data?: ApiProgram[] };
  return body.data ?? [];
}

test("the programs page shows the programs the system publishes, not a copy kept in the site", async ({ page, request }) => {
  // It used to render 81 programs from the site's own data file, whatever the system held. The page now draws the
  // catalogue the API publishes, so this proves the two cannot drift: the count, and every title.
  const programs = await publishedPrograms(request);
  expect(programs.length, "the seeded catalogue publishes programs").toBeGreaterThan(0);

  await page.goto("/programs");
  await expect(page.locator("article")).toHaveCount(programs.length);
  for (const program of programs) await expect(page.getByText(program.title, { exact: false }).first()).toBeVisible();

  // Hours are recorded for some programs and not for others. A card shows the duration it was given; a card with no
  // hours shows no duration at all - never a zero, never a dash standing in for a figure.
  const withHours = programs.find((program) => typeof program.hours === "number" && program.hours > 0);
  const withoutHours = programs.find((program) => program.hours === null);
  expect(withHours, "the catalogue has a program with hours").toBeTruthy();
  expect(withoutHours, "the catalogue has a program without hours").toBeTruthy();

  const card = (title: string) => page.locator("article").filter({ hasText: title });
  await expect(card(withHours!.title)).toContainText(`${withHours!.hours} hours`);
  const bare = card(withoutHours!.title);
  await expect(bare).toBeVisible();
  const bareText = await bare.innerText();
  expect(bareText).not.toMatch(/\d+\s*(hours?|ساعة)/i);
  expect(bareText).not.toMatch(/(^|\s)0(\s|$)/);
  expect(bareText).not.toMatch(/\d+\s*[-–—]\s*$/m);

  // No price anywhere: the catalogue's fee never reaches the site.
  const pageText = await page.locator("body").innerText();
  expect(pageText).not.toMatch(/EGP|ج\.م|جنيه|\$|€|£/);
  for (const program of programs.filter((program) => program.fee > 0))
    expect(pageText, `${program.code}'s fee is not rendered`).not.toContain(program.fee.toLocaleString("en-US"));
});

test("an empty catalogue says so in words instead of looking like an empty site", async ({ page, browser, request }) => {
  // The programs page reads the catalogue on every request, so this empties it for real: every program is set back to
  // Draft through the admin the institute uses, and put back exactly as it was when the test ends. (The home page
  // keeps a fifteen-minute copy of the catalogue by design, so the hero's own rule - no stat rather than a zero - is
  // proved by web/test/hero.test.tsx rather than from a live page that would still be serving its cached render.)
  const admin = await (await browser.newContext({ baseURL: ADMIN })).newPage();
  await signInAsCeo(admin);
  const programs = await admin.evaluate(async () => {
    const list = await (await fetch("/api/backend/programs?pageSize=100")).json();
    const rows = [];
    for (const item of list.data.items) {
      const details = (await (await fetch(`/api/backend/programs/${item.id}`)).json()).data;
      rows.push({
        id: item.id as string,
        status: details.status as string,
        body: {
          code: details.code, title: details.title, titleAr: details.titleAr, description: details.description,
          descriptionAr: details.descriptionAr, category: details.category, hours: details.hours,
          validityMonths: details.validityMonths, fee: details.fee, delivery: details.delivery, level: details.level,
          siteCategory: details.siteCategory, imagePath: details.imagePath,
        },
      });
    }
    return rows;
  });
  expect(programs.length, "the register holds programs to empty").toBeGreaterThan(0);

  const setStatus = (rows: typeof programs, statuses: string[]) =>
    admin.evaluate(async ({ rows, statuses }: { rows: typeof programs; statuses: string[] }) => {
      const answers: number[] = [];
      for (let i = 0; i < rows.length; i++) {
        const response = await fetch(`/api/backend/programs/${rows[i].id}`, {
          method: "PUT",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ ...rows[i].body, status: statuses[i] }),
        });
        answers.push(response.status);
      }
      return answers;
    }, { rows, statuses });

  try {
    const emptied = await setStatus(programs, programs.map(() => "Draft"));
    expect(emptied.every((status) => status === 200), `every program was set back to draft: ${emptied.join(",")}`).toBe(true);
    expect((await publishedPrograms(request)).length, "nothing is published now").toBe(0);

    await page.goto("/programs");
    await expect(page.getByText(/No programs are published yet|لا توجد برامج منشورة بعد/)).toBeVisible();
    await expect(page.locator("article")).toHaveCount(0);
    // Not the "unavailable" screen either: the catalogue answered, it is simply empty.
    await expect(page.getByText(/catalogue is unavailable|تعذر تحميل/)).toHaveCount(0);
  } finally {
    const restored = await setStatus(programs, programs.map((program) => program.status));
    expect(restored.every((status) => status === 200), `every program was put back: ${restored.join(",")}`).toBe(true);
    await admin.context().close();
  }

  // And the page is the catalogue again, not a page that stayed empty.
  await page.goto("/programs");
  await expect(page.locator("article")).toHaveCount((await publishedPrograms(request)).length);
});

test("a missing address answers 404 with the site's own page, header included, in the visitor's language", async ({ page }) => {
  for (const path of ["/no/such/page", "/magazine/issues/not-a-period"]) {
    expect((await page.goto(path))!.status(), path).toBe(404);
    await expect(page.getByRole("heading", { level: 1, name: "This page doesn't exist" })).toBeVisible();
    await expect(page.getByRole("banner")).toHaveCount(1);
  }
  await page.getByRole("button", { name: "AR", exact: true }).first().click();
  await expect(page.getByRole("heading", { level: 1, name: "هذه الصفحة غير موجودة" })).toBeVisible();
  await page.getByRole("link", { name: "العودة إلى الرئيسية" }).click();
  await expect(page).toHaveURL(/\/$/);
});
