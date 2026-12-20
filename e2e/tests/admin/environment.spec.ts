import { expect, test } from "@playwright/test";

import { signIn, signInAsCeo } from "../../support/session";

// The live/test switch beside the language picker: what is added in test lives in the test database only, until it is
// activated in live data.
test("a facility added in test stays out of live data until it is activated there", async ({ page }) => {
  await signInAsCeo(page);

  await page.getByRole("button", { name: "التبديل لبيئة الاختبار" }).click();
  await expect(page.getByRole("status").filter({ hasText: "بيئة الاختبار" })).toBeVisible();

  const name = `Test-only academy ${Date.now()}`;
  // Through the page, the way the facility form sends it: the BFF adds the session and the environment.
  const { status, id } = await page.evaluate(async (facility: string) => {
    const response = await fetch("/api/backend/facilities", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ name: facility, nameAr: "أكاديمية للتجربة" }),
    });
    return { status: response.status, id: (await response.json()).data?.id as string };
  }, name);
  expect(status).toBe(201);

  await page.goto(`/facilities/${id}`);
  await expect(page.getByText(name).first()).toBeVisible();

  // Not in live data yet.
  await page.getByRole("button", { name: "الرجوع للبيانات الحقيقية" }).click();
  await expect(page.getByRole("status").filter({ hasText: "بيئة الاختبار" })).toHaveCount(0);
  await page.goto(`/facilities/${id}`);
  await expect(page.getByText(name)).toHaveCount(0);

  // Back in test, activate it: now live data has it too.
  await page.getByRole("button", { name: "التبديل لبيئة الاختبار" }).click();
  await expect(page.getByRole("status").filter({ hasText: "بيئة الاختبار" })).toBeVisible();
  await page.goto(`/facilities/${id}`);
  await page.getByRole("button", { name: "فعّل في البيانات الحقيقية" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "أيوه، فعّل" }).click();
  await expect(page.getByText("اتفعّل في البيانات الحقيقية.")).toBeVisible();

  await page.getByRole("button", { name: "الرجوع للبيانات الحقيقية" }).click();
  await expect(page.getByRole("status").filter({ hasText: "بيئة الاختبار" })).toHaveCount(0);
  await page.goto(`/facilities/${id}`);
  await expect(page.getByText(name).first()).toBeVisible();
  await expect(page.getByRole("button", { name: "فعّل في البيانات الحقيقية" })).toHaveCount(0);
});

test("an article written in test goes live with its issue when it is activated", async ({ page }) => {
  // The chief editor can publish without a 2FA code, which leaves the CEO's authenticator codes to the tests that need them.
  await signIn(page, "chief-editor@dev.aiaetar.local");
  await page.getByRole("button", { name: "التبديل لبيئة الاختبار" }).click();
  await expect(page.getByRole("status").filter({ hasText: "بيئة الاختبار" })).toBeVisible();

  // A fresh number and month each run, so the run doesn't depend on what the databases already hold.
  const stamp = Date.now();
  const number = 1000 + (stamp % 100000);
  const title = `Hotels after the season ${stamp}`;
  const ids = await page.evaluate(async ({ number, title, stamp }) => {
    const post = async (path: string, body: object) => {
      const response = await fetch(`/api/backend/${path}`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(body),
      });
      return (await response.json()).data?.id as string;
    };
    const issue = await post("magazine/issues", { number, year: 2030 + (stamp % 70), month: 1 + (Math.floor(stamp / 70) % 12), title: `Issue ${number}` });
    const article = await post("magazine/articles", {
      issueId: issue,
      slug: `hotels-${stamp}`,
      title,
      author: "Mona Adel",
      bodyHtml: "<p>Occupancy after the summer.</p>",
    });
    return { issue, article };
  }, { number, title, stamp });

  await page.goto(`/journal/articles/${ids.article}`);
  await page.getByRole("button", { name: "فعّل في البيانات الحقيقية" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "أيوه، فعّل" }).click();
  await expect(page.getByText("اتفعّل في البيانات الحقيقية.")).toBeVisible();

  await page.getByRole("button", { name: "الرجوع للبيانات الحقيقية" }).click();
  await expect(page.getByRole("status").filter({ hasText: "بيئة الاختبار" })).toHaveCount(0);
  await page.goto(`/journal/articles/${ids.article}`);
  await expect(page.getByText(title).first()).toBeVisible();
  await page.goto(`/journal/issues/${ids.issue}`);
  await expect(page.getByText(`Issue ${number}`).first()).toBeVisible();
});
