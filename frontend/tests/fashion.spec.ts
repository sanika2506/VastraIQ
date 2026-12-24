import { expect, test } from "@playwright/test";

test.beforeEach(async ({ page }) => {
  await page.route("**/api/v1/me", (r) => r.fulfill({ status: 401, json: {} }));
  await page.route("**/api/v1/shops", (r) =>
    r.fulfill({
      json: [
        {
          name: "Aabha Studio (Demo)",
          id: "first",
          city: "Pune",
          demo: 1,
          service: "Kurti",
          paise: 85000,
          latitude: 18.519,
          longitude: 73.856,
        },
        {
          name: "Neel Atelier (Demo)",
          id: "second",
          city: "Mumbai",
          demo: 1,
          service: "Blouse",
          paise: 95000,
          latitude: 18.922,
          longitude: 72.834,
        },
      ],
    }),
  );
  await page.route("https://tile.openstreetmap.org/**", (r) => r.abort());
  await page.goto("/");
});

test("fashion panels and footer open the matching studio tools", async ({
  page,
}) => {
  await page.getByRole("link", { name: "Start designing" }).click();
  await expect(page.locator("[name=notes]")).toBeVisible();
  const footer = page.getByRole("contentinfo");
  await footer.getByRole("link", { name: "Measuring guide" }).click();
  await expect(page.locator(".measure-guide svg:visible")).toHaveCount(9);
  await footer.getByRole("link", { name: "Pune" }).click();
  await expect(page.locator("#shop-search")).toHaveValue("Pune");
  await expect(page.locator(".shop-directory h3")).toHaveText([
    "Aabha Studio (Demo)",
  ]);
  await page.locator(".map-panel").click();
  await expect(page.locator(".shop-pin")).toHaveCount(2);
  await footer.getByRole("link", { name: "Mumbai" }).click();
  await expect(page.locator(".shop-directory h3")).toHaveText([
    "Neel Atelier (Demo)",
  ]);
  await footer.getByRole("button", { name: "List your shop" }).click();
  await expect(page.locator(".shade select").last()).toHaveValue("tailor");
  await page.locator(".shade .close").click();
  await footer.getByRole("link", { name: "Back to top" }).click();
  await expect(page.locator("header")).toBeInViewport();
});

test("the fashion grid and footer fit desktop, tablet and mobile in every language", async ({
  page,
}) => {
  for (const [index, language] of ["English", "हिन्दी", "मराठी"].entries()) {
    await page
      .locator("footer")
      .getByRole("button", { name: language })
      .click();
    await expect(page.locator("header select")).toHaveValue(String(index));
    await page.evaluate(() => document.fonts.ready.then(() => true));
    for (const width of [1440, 1024, 768, 600, 414, 360, 320]) {
      await page.setViewportSize({ width, height: 860 });
      const errors = await page.evaluate(() => {
        const issues = Array.from(
          document.querySelectorAll<HTMLElement>(
            ".hero-copy,.design-panel,.map-panel,header,.site-footer",
          ),
        )
          .filter(
            (e) =>
              e.scrollWidth > e.clientWidth + 1 ||
              e.scrollHeight > e.clientHeight + 1,
          )
          .map((e) => e.className);
        if (document.documentElement.scrollWidth > innerWidth)
          issues.push("viewport");
        return issues;
      });
      expect(errors, language + " " + width).toEqual([]);
    }
  }
});
