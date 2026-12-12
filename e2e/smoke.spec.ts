import { expect, test, type Page } from "@playwright/test";

function collectProblems(page: Page): string[] {
  const problems: string[] = [];
  page.on("console", (message) => {
    if (message.type() === "error") problems.push(`console: ${message.text()}`);
  });
  page.on("pageerror", (error) => problems.push(`pageerror: ${error.message}`));
  return problems;
}

async function openApp(page: Page) {
  await page.goto("/", { waitUntil: "domcontentloaded" });
  await expect(page.locator(".spotlight__name")).toBeVisible({ timeout: 30_000 });
  await expect(page.locator(".lib-card").first()).toBeVisible();
}

test("loads live library data with zero console errors and zero horizontal overflow", async ({ page }) => {
  const problems = collectProblems(page);
  await openApp(page);

  await expect(page.locator(".lib-card")).not.toHaveCount(0);
  const spotlightName = (await page.locator(".spotlight__name").innerText()).trim();
  expect(spotlightName.length).toBeGreaterThan(1);

  const sessions = await page.locator(".session-row").count();
  expect(sessions).toBeGreaterThan(0);

  const metrics = await page.evaluate(() => ({
    docScroll: document.documentElement.scrollWidth,
    docClient: document.documentElement.clientWidth,
    bodyScroll: document.body.scrollWidth,
  }));
  expect(metrics.docScroll).toBeLessThanOrEqual(metrics.docClient + 1);
  expect(metrics.bodyScroll).toBeLessThanOrEqual(metrics.docClient + 1);

  const updated = await page.locator(".topbar .stamp-chip").first().innerText();
  expect(updated).not.toContain("—");

  await page.waitForTimeout(500);
  expect(problems).toEqual([]);
});

test("API route returns real LCSD data in both languages", async ({ page }) => {
  const zh = await page.request.get("/api/libraries?lang=zh-HK");
  expect(zh.status()).toBe(200);
  expect(zh.headers()["cache-control"]).toContain("s-maxage=180");
  const zhJson = await zh.json();
  expect(zhJson.libraries.length).toBeGreaterThan(10);
  expect(zhJson.updatedAt).toBeTruthy();
  const sample = zhJson.libraries[0];
  expect(sample.code).toBeTruthy();
  expect(sample.districtKey).toBeTruthy();
  expect(sample.sessions.length).toBeGreaterThan(0);
  expect(typeof sample.sessions[0].groups[0].available).toBe("number");
  expect(sample.lastUpdate ?? sample.updatedAt).toBeTruthy();

  const en = await page.request.get("/api/libraries?lang=en-US");
  expect(en.status()).toBe(200);
  const enJson = await en.json();
  expect(enJson.libraries.length).toBe(zhJson.libraries.length);
  const enSample = enJson.libraries.find((library: { code: string }) => library.code === sample.code);
  expect(enSample.name).not.toBe(sample.name);
  expect(enSample.districtKey).toBe(sample.districtKey);
});

test("search, district pills and quick filters narrow the card list", async ({ page }) => {
  const problems = collectProblems(page);
  await openApp(page);
  const total = await page.locator(".lib-card").count();

  const search = page.getByRole("searchbox", { name: "搜尋圖書館" });
  await search.fill("沙田");
  await expect(page.locator(".lib-card").first()).toContainText("沙田");
  const searched = await page.locator(".lib-card").count();
  expect(searched).toBeLessThan(total);
  for (let index = 0; index < searched; index += 1) {
    await expect(page.locator(".lib-card").nth(index)).toContainText("沙田");
  }

  await page.getByLabel("清除搜尋").click();
  await expect.poll(async () => page.locator(".lib-card").count()).toBe(total);

  await page.locator(".pill", { hasText: "中西區" }).click();
  await expect(page.locator(".lib-card").first()).toContainText("中西區");
  const districtCount = await page.locator(".lib-card").count();
  expect(districtCount).toBeLessThan(total);

  await page.locator(".pill", { hasText: "全部 18 區" }).click();
  await expect.poll(async () => page.locator(".lib-card").count()).toBe(total);

  await page.getByRole("button", { name: "即刻有空位" }).click();
  const seated = await page.locator(".lib-card").count();
  expect(seated).toBeGreaterThan(0);
  expect(seated).toBeLessThanOrEqual(total);
  await page.getByRole("button", { name: "即刻有空位" }).click();

  await page.waitForTimeout(400);
  expect(problems).toEqual([]);
});

test("session selector, favourites and language switch work", async ({ page }) => {
  const problems = collectProblems(page);
  await openApp(page);

  const slots = page.locator(".slot");
  expect(await slots.count()).toBeGreaterThan(1);
  await slots.nth(1).click();
  await expect(slots.nth(1)).toHaveAttribute("aria-pressed", "true");

  const spotlightBefore = await page.locator(".spotlight__name").innerText();
  const star = page.locator(".lib-card .fav").first();
  await expect(star).toHaveAttribute("aria-pressed", "false");
  await star.click();
  await expect(star).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByTestId("fav-count")).toContainText("1");
  expect(await page.locator(".spotlight__name").innerText()).toBe(spotlightBefore);

  await page.reload({ waitUntil: "domcontentloaded" });
  await expect(page.getByTestId("fav-count")).toContainText("1");
  await expect(page.locator(".lib-card .fav").first()).toHaveAttribute("aria-pressed", "true");

  await page.getByRole("button", { name: "EN", exact: true }).click();
  await expect(page.getByRole("button", { name: "EN", exact: true })).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByRole("button", { name: "Open now" })).toBeVisible();
  await expect(page.locator(".lib-card").first()).toBeVisible();
  await expect(page.getByRole("button", { name: "中文", exact: true })).toBeVisible();

  await page.waitForTimeout(400);
  expect(problems).toEqual([]);
});

test("study timer runs a 15 minute session and stamps the library card", async ({ page }) => {
  const problems = collectProblems(page);
  await page.clock.install();
  await openApp(page);

  const dock = page.locator(".clock-dock");
  await dock.locator(".clock__bar").click();
  await expect(dock.locator(".flip-set")).toBeVisible();

  await dock.locator(".preset", { hasText: "15" }).first().click();
  await expect(dock.locator(".clock__mini")).toContainText("15:00");

  await dock.locator(".knob").first().click();
  await page.clock.fastForward(15 * 60 * 1000 + 3_000);

  const stamp = page.locator(".lib-card .stamp").first();
  await expect(stamp).toBeVisible({ timeout: 15_000 });
  await expect(stamp).toHaveAttribute("aria-label", /CHECKED/);

  await page.waitForTimeout(400);
  expect(problems.filter((problem) => !problem.includes("AudioContext"))).toEqual([]);
});

test("fixed study timer never covers the end of the page", async ({ page }) => {
  await openApp(page);
  const dock = page.locator(".clock-dock");
  await dock.locator(".clock__bar").click();
  await expect(dock.locator(".flip-set")).toBeVisible();

  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
  await page.waitForTimeout(350);
  const gap = await page.evaluate(() => {
    const foot = document.querySelector(".foot");
    const clock = document.querySelector(".clock-dock");
    if (!foot || !clock) return Number.NEGATIVE_INFINITY;
    return foot.getBoundingClientRect().bottom - clock.getBoundingClientRect().top;
  });
  expect(gap).toBeLessThanOrEqual(0);

  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(overflow).toBeLessThanOrEqual(1);
});
