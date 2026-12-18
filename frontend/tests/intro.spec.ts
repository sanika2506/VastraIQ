import { test, expect } from "@playwright/test";

test.use({
  viewport: { width: 360, height: 800 },
  reducedMotion: "no-preference",
});
test.beforeEach(async ({ page }) => {
  await page.route("**/api/v1/me", (r) => r.fulfill({ status: 401, json: {} }));
  await page.route("**/api/v1/shops", (r) => r.fulfill({ json: [] }));
});

test("the first visit weave stays in the hero and never blocks search", async ({
  page,
}) => {
  const models: string[] = [];
  page.on("request", (r) => {
    if (r.url().endsWith(".glb")) models.push(r.url());
  });
  await page.goto("/");
  const intro = page.locator(".atelier canvas");
  await expect(intro).toBeVisible();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(page.getByText("Skip intro")).toHaveCount(0);
  await page.locator(".hero-actions button").first().click();
  await expect(page.locator("#shop-search")).toBeFocused();
  await page.keyboard.type("Pune");
  await expect(page.locator("#shop-search")).toHaveValue("Pune");
  await expect(intro).toBeHidden({ timeout: 2000 });
  expect(await page.evaluate(() => localStorage.getItem("silai.intro"))).toBe(
    "1",
  );
  await page.reload();
  await page.locator(".hero-actions .light").click();
  await expect(page.locator(".shade select").last()).toHaveValue("tailor");
  await expect(intro).toBeHidden();
  expect(models).toEqual([]);
});

test("reduced motion and blocked storage show the finished portrait", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  await page.locator(".hero-actions button").first().click();
  await expect(page.locator(".atelier canvas")).toBeHidden();
  await page.addInitScript(() =>
    Object.defineProperty(window, "localStorage", {
      get() {
        throw Error("disabled");
      },
    }),
  );
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.reload();
  await page.locator(".hero-actions button").first().click();
  await expect(page.locator("#shop-search")).toBeFocused();
  await expect(page.locator(".atelier canvas")).toBeHidden();
});

test("all three languages fit 360px and search works while the server wakes", async ({
  page,
}) => {
  let release!: () => void;
  const ready = new Promise<void>((resolve) => {
    release = resolve;
  });
  await page.route("**/api/v1/shops", async (r) => {
    await ready;
    await r.fulfill({ json: [] });
  });
  await page.goto("/");
  const locales = [
    [
      "Find a tailor near you.",
      "Find a tailor",
      "Become a tailor",
      "Loading tailors",
      "Try Pune or Kurti",
    ],
    [
      "आस-पास के दर्जी खोजें।",
      "दर्जी खोजें",
      "दर्जी के तौर पर जुड़ें",
      "दर्जियों की सूची",
      "पुणे या कुर्ती खोजें",
    ],
    [
      "जवळचे शिंपी शोधा.",
      "शिंपी शोधा",
      "शिंपी म्हणून सामील व्हा",
      "शिंप्यांची यादी",
      "पुणे किंवा कुर्ती शोधा",
    ],
  ];
  try {
    for (const [
      i,
      [heading, primary, secondary, status, placeholder],
    ] of locales.entries()) {
      await page.locator("header select").selectOption(String(i));
      await expect(page.locator("h1")).toHaveText(heading);
      await expect(page.locator(".hero-actions button")).toHaveText([
        primary,
        secondary,
      ]);
      await expect(page.locator(".startup")).toContainText(status);
      await expect(page.locator("#shop-search")).toHaveAttribute(
        "placeholder",
        placeholder,
      );
      await page.evaluate(() => document.fonts.ready.then(() => true));
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth),
      ).toBeLessThanOrEqual(360);
      await page.locator(".hero-actions button").first().click();
      await expect(page.locator("#shop-search")).toBeFocused();
      await page.locator("#shop-search").fill("Pune");
    }
  } finally {
    release();
  }
  await expect(page.locator(".startup")).toHaveCount(0);
  await expect(page.locator("#shop-search")).toHaveValue("Pune");
});

test("a returning visitor sees a localized wake page and recovers automatically", async ({
  page,
  context,
}) => {
  await page.goto("/");
  await page.locator("header select").selectOption("2");
  await expect(page.locator("html")).toHaveAttribute("lang", "mr-IN");
  await page.evaluate(async () => {
    await navigator.serviceWorker.register("/wake.js");
    await navigator.serviceWorker.ready;
  });
  await page.reload();
  await expect(page.locator(".hero")).toBeVisible();
  await context.setOffline(true);
  try {
    await page.reload({ waitUntil: "domcontentloaded" });
    await expect(page.locator("main [role=status]")).toContainText(
      "स्टुडिओ उघडत आहे",
    );
  } finally {
    await context.setOffline(false);
  }
  await expect(page.locator("h1")).toHaveText("जवळचे शिंपी शोधा.", {
    timeout: 15000,
  });
  await expect(page.locator("#shop-search")).toBeEnabled();
});

test("replay is opt-in, repeatable, localized and preserves search", async ({
  page,
}) => {
  const filmRequests: string[] = [];
  page.on("request", (request) => {
    if (request.url().includes("/atelier/")) filmRequests.push(request.url());
  });
  await page.goto("/");
  await expect(page.locator(".atelier canvas")).toBeHidden({ timeout: 4000 });
  await page.locator("#shop-search").fill("Pune");
  expect(filmRequests).toEqual([]);
  const replay = page.getByRole("button", {
    name: "Replay Intro",
    exact: true,
  });
  await replay.click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.locator(".silai-film")).toHaveCount(0);
  await expect(replay).toBeFocused();
  for (const [value, button, skip] of [
    ["1", "परिचय फिर देखें", "इंट्रो छोड़ें"],
    ["2", "प्रस्तावना पुन्हा पाहा", "प्रस्तावना वगळा"],
  ]) {
    await page.locator("header select").selectOption(value);
    const play = page.getByRole("button", { name: button });
    await play.click();
    await page.getByRole("button", { name: skip }).click();
    await expect(play).toBeFocused();
    await expect(page.locator("#shop-search")).toHaveValue("Pune");
  }
  await page.reload();
  await expect(
    page.getByRole("button", { name: "प्रस्तावना पुन्हा पाहा" }),
  ).toBeVisible();
  await expect(page.locator(".silai-film")).toHaveCount(0);
  await expect(page.locator(".atelier canvas")).toBeHidden();
  expect(await page.evaluate(() => localStorage.getItem("silai.intro"))).toBe(
    "1",
  );
});

test("replay remains accessible when signed in and missing media never traps the visitor", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.route("**/api/v1/me", (r) =>
    r.fulfill({ json: { email: "demo@example.com", role: "tailor" } }),
  );
  await page.addInitScript(() =>
    Object.defineProperty(window, "WebGL2RenderingContext", {
      value: undefined,
    }),
  );
  await page.route("**/atelier/film.mp4", (r) => r.abort());
  await page.goto("/");
  await page.getByText("Sign out").waitFor();
  const button = page.getByRole("button", { name: "Replay Intro" });
  await button.click();
  await expect(page.getByRole("dialog")).toContainText("couldn’t load");
  await page.getByRole("button", { name: "Close" }).click();
  await expect(button).toBeFocused();
  await expect(page.locator("#shop-search")).toBeEnabled();
});

test("full WebGL replay plays all five chapters, pauses and releases its renderer", async ({
  page,
}) => {
  test.skip(!process.env.FILM_TEST);
  test.setTimeout(60000);
  await page.setViewportSize({ width: 960, height: 540 });
  const models = new Set<string>();
  page.on("response", (r) => {
    if (r.ok() && r.url().endsWith(".glb")) models.add(r.url());
  });
  await page.goto("/");
  const button = page.getByRole("button", { name: "Replay Intro" });
  await button.click();
  const caption = page.locator(".silai-film figcaption span");
  await expect(caption).toHaveText("A single thread", { timeout: 16000 });
  await page.getByRole("button", { name: "Pause" }).click();
  const progress = () =>
    page
      .locator(".silai-film")
      .evaluate((el) => getComputedStyle(el).getPropertyValue("--progress"));
  const now = await progress();
  await page.waitForTimeout(400);
  expect(await progress()).toBe(now);
  await page.getByRole("button", { name: "Resume" }).click();
  for (const chapter of [
    "The weave",
    "The atelier",
    "The master tailor",
    "The final stitch",
  ]) {
    await expect(caption).toHaveText(chapter, { timeout: 12000 });
  }
  expect(models.size).toBe(3);
  await expect(page.locator(".silai-film")).toHaveCount(0, { timeout: 10000 });
  await expect(button).toBeFocused();
  await button.click();
  await expect(caption).toHaveText("A single thread", { timeout: 10000 });
  await page.getByRole("button", { name: "Skip intro" }).click();
  await expect(page.locator(".silai-film canvas")).toHaveCount(0);
});
