import { test, expect } from "@playwright/test";
test.use({ reducedMotion: "no-preference" });
test("intro can be skipped with the keyboard, and is remembered on reload", async ({
  page,
}) => {
  await page.goto("/");
  const skip = page.getByRole("button", { name: "Skip intro" });
  await expect(skip).toBeVisible();
  await skip.focus();
  await page.keyboard.press("Escape");
  await expect(page.locator(".silai-film canvas")).toHaveCount(0);
  await page.getByRole("button", { name: "English" }).click();
  await page.reload();
  await expect(skip).toBeHidden();
  await expect(page.locator("header")).not.toHaveAttribute("inert", "");
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page.locator("[name=email]")).toBeVisible();
});
test("reduced motion bypasses the film and all model requests", async ({
  page,
}) => {
  const files: string[] = [];
  page.on("request", (req) => {
    if (req.url().includes(".glb")) files.push(req.url());
  });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  await expect(page.locator(".silai-film")).toBeHidden();
  await page.getByRole("button", { name: "English" }).click();
  expect(files).toEqual([]);
});
test("phone cut plays without loading the models", async ({ page }) => {
  const files: string[] = [];
  page.on("request", (r) => {
    if (r.url().includes(".glb")) files.push(r.url());
  });
  await page.goto("/");
  await expect(page.locator(".silai-film[data-ready]")).toBeVisible();
  await expect(page.getByRole("button", { name: "English" })).toBeVisible({
    timeout: 10000,
  });
  expect(files).toEqual([]);
});
test("unavailable models never strand the visitor", async ({ page }) => {
  await page.setViewportSize({ width: 1000, height: 680 });
  await page.route("**/atelier/*.glb", (r) => r.abort());
  await page.goto("/");
  await expect(page.getByRole("button", { name: "English" })).toBeVisible({
    timeout: 12000,
  });
  await expect(page.locator("html")).not.toHaveAttribute("data-film", "play");
});
test("all five chapters run and release the renderer", async ({ page }) => {
  test.skip(!process.env.FILM_TEST);
  test.setTimeout(40000);
  await page.setViewportSize({ width: 960, height: 540 });
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => {
    if (m.type() === "error" && m.text().includes("WebGL"))
      errors.push(m.text());
  });
  const models = new Set<string>();
  page.on("response", (r) => {
    if (r.ok() && r.url().endsWith(".glb")) models.add(r.url());
  });
  await page.goto("/");
  for (const chapter of [
    "A single thread",
    "The weave",
    "The atelier",
    "The master tailor",
    "The final stitch",
  ]) {
    await expect(page.locator(".silai-film figcaption span")).toHaveText(
      chapter,
      { timeout: 8200 },
    );
  }
  await expect(page.locator(".silai-film")).toHaveCount(0, { timeout: 9000 });
  expect(errors).toEqual([]);
  expect(models.size).toEqual(3);
  await expect(page.locator(".hero h1")).toHaveCSS("opacity", "1");
  await page.getByRole("button", { name: "English" }).click();
});
