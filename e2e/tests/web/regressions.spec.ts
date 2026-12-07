import { expect, test } from "@playwright/test";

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

test.fixme("the programs page shows the programs the system publishes, not a copy kept in the site", async ({ page, request }) => {
  // This one is red on purpose: the public page still renders the 81 hardcoded programs from the site's own data file
  // (56c594a was reverted in 78215d8 because the catalog had never been seeded). It goes green when the page reads
  // the published programs and the catalog exists.
  const published = await request.get("http://127.0.0.1:5200/api/v1/public/programs");
  expect(published.status()).toBe(200);
  const body = (await published.json()) as { data?: { title?: string; titleAr?: string }[] };
  const titles = (body.data ?? []).map((program) => program.titleAr ?? program.title ?? "").filter(Boolean);

  await page.goto("/programs");
  const cards = page.locator("article");
  await expect(cards).toHaveCount(titles.length);
  for (const title of titles) await expect(page.getByText(title, { exact: false }).first()).toBeVisible();
});
