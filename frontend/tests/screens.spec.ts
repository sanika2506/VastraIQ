import { test, expect } from "@playwright/test";
test("public home in each locale", async ({ page }) => {
  test.skip(!process.env.SCREENSHOTS);
  await page.setViewportSize({ width: 1366, height: 900 });
  await page.goto("/");
  await page.getByRole("button", { name: "English" }).click();
  for (const [index, lang] of ["en", "hi", "mr"].entries()) {
    await page.locator("header select").selectOption(String(index));
    await expect(page.locator("html")).toHaveAttribute("lang", lang + "-IN");
    await page.evaluate(() => document.fonts.ready.then(() => true));
    await page.screenshot({ path: "../docs/screens/" + lang + ".png" });
  }
});
