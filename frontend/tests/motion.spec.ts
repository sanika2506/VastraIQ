import { test, expect } from "@playwright/test";

test("runway and transitions can be paused and resumed, search still moves focus", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.route("**/api/v1/me", (r) => r.fulfill({ status: 401, json: {} }));
  await page.route("**/api/v1/shops", (r) => r.fulfill({ json: [] }));
  await page.goto("/");
  await expect(page.locator("html")).toHaveClass(/lenis/);
  await expect(page.locator(".runway canvas")).toBeVisible();
  await page.getByRole("button", { name: "Pause motion" }).click();
  await expect(page.locator("html")).not.toHaveClass(/lenis/);
  await expect(page.locator(".runway")).toHaveCount(0);
  await page.getByRole("button", { name: "Resume motion" }).click();
  await expect(page.locator("html")).toHaveClass(/lenis/);
  await page.locator(".hero-actions button").first().click();
  await expect(page.locator(".silk-cut span")).toHaveText("Find a tailor");
  await expect(page.locator("#shop-search")).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.locator("#tailor-results")).toBeFocused();
  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect(page.locator(".runway")).toBeHidden();
  await expect(page.locator(".silk-cut")).toBeHidden();
});

test("signed-in panels animate without losing a draft, shortcuts respect fields and motion preferences", async ({
  page,
}, info) => {
  test.setTimeout(60000);
  await page.route("**/api/v1/me", (r) =>
    r.fulfill({ json: { email: "studio@example.com", role: "customer" } }),
  );
  for (const resource of ["shops", "designs", "measurements", "orders"]) {
    await page.route("**/api/v1/" + resource, (r) => r.fulfill({ json: [] }));
  }
  await page.setViewportSize({ width: 1320, height: 900 });
  await page.goto("/");
  await expect(page.getByText("Sign out")).toBeVisible({ timeout: 20000 });
  await expect(page.locator("html")).toHaveClass(/lenis/);
  const selected = page.locator("#studio nav [aria-current=page]");
  const desk = page.locator(".design-desk");
  const move = () =>
    page
      .locator(".studio-view:visible")
      .evaluate((el) => el.getAnimations().length);
  await page.keyboard.press("Alt+2");
  await expect(selected).toHaveText("Designs");
  await expect.poll(move).toBeGreaterThan(0);
  await expect.poll(move).toBe(0);
  await expect(desk).toHaveCSS("backdrop-filter", /blur/);
  await page.evaluate(() => document.fonts.ready.then(() => true));
  await page.screenshot({ path: info.outputPath("studio.jpg") });
  await desk.locator("[name=notes]").fill("Match the cuff");
  await page.keyboard.press("Alt+3");
  await expect(selected).toHaveText("Designs");
  await page.getByRole("button", { name: "Measurements", exact: true }).click();
  await expect(selected).toHaveText("Measurements");
  await page.keyboard.press("Alt+2");
  await expect(desk.locator("[name=notes]")).toHaveValue("Match the cuff");
  await page.keyboard.press("Alt+3");
  await expect(page.locator(".measure-guide")).toHaveJSProperty("open", true);
  await page.keyboard.press("Alt+1");
  await expect(page.locator("#shop-search")).toBeFocused();
  await page.mouse.move(30, 500);
  await page.mouse.wheel(0, 3000);
  await expect(page.locator(".footer-signature")).toBeInViewport({
    ratio: 0.95,
  });
  await expect
    .poll(() =>
      page
        .locator(".sky-night")
        .evaluate((el) => parseFloat(getComputedStyle(el).opacity)),
    )
    .toBeGreaterThan(0.5);
  await page
    .locator(".site-footer")
    .screenshot({ path: info.outputPath("footer.jpg") });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect(page.locator("html")).not.toHaveClass(/lenis/);
  await page.getByRole("button", { name: "Designs", exact: true }).click();
  await expect(selected).toHaveText("Designs");
  expect(await move()).toBe(0);
  await page.setViewportSize({ width: 360, height: 780 });
  await page.screenshot({ path: info.outputPath("phone.jpg") });
});
