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
