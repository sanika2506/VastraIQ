import { test, expect } from "@playwright/test";
test("preference survives reload and switching retains input", async ({
  page,
}) => {
  await page.goto("/");
  await page.getByRole("button", { name: "English" }).click();
  await page.getByText("Create account").click();
  const email = page.locator("input[type=email]");
  await email.fill("sample@example.com");
  await page.locator(".shade select").first().selectOption("1");
  await expect(email).toHaveValue("sample@example.com");
  await expect(page.locator(".shade h2")).toHaveText("खाता बनाएं");
  await page.locator(".shade select").first().selectOption("2");
  await page.reload();
  await expect(page.locator("header button")).toHaveText("लॉग इन");
  await expect(page.locator("html")).toHaveAttribute("lang", "mr-IN");
  expect(
    await page.evaluate(() => document.body.scrollWidth),
  ).toBeLessThanOrEqual(390);
});

test("private profile persists", async ({ page }) => {
  test.skip(!process.env.LIVE_TEST);
  await page.goto("/");
  await page.getByRole("button", { name: "English" }).click();
  await page.getByText("Create account").click();
  await page.locator("[name=email]").fill(Date.now() + "@example.com");
  await page.locator("[name=password]").fill(crypto.randomUUID());
  await page
    .locator(".shade")
    .getByRole("button", { name: "Create account" })
    .click();
  await page.getByText("Sign out").waitFor();
  await page.getByRole("button", { name: "Measurements" }).click();
  await page.getByLabel("Private profile name").fill("Demo");
  await page.getByLabel("Chest").fill("93");
  await page.getByRole("button", { name: "Save" }).click();
  await expect(page.getByText(/Chest 93.00 cm/)).toBeVisible();
  await page.reload();
  await page.getByText("Sign out").waitFor();
  await page.getByRole("button", { name: "Measurements" }).click();
  await expect(page.getByText(/Chest 93.00 cm/)).toBeVisible();
});
test("pilot inference allows manual override", async ({ page }) => {
  test.skip(!process.env.PILOT_TEST);
  test.setTimeout(90000);
  await page.goto("/");
  await page.getByRole("button", { name: "English" }).click();
  await page.getByText("Create account").click();
  await page.locator("[name=email]").fill(Date.now() + "@example.com");
  await page.locator("[name=password]").fill(crypto.randomUUID());
  await page
    .locator(".shade")
    .getByRole("button", { name: "Create account" })
    .click();
  await page.getByText("Sign out").waitFor();
  await page.getByRole("button", { name: "Designs" }).click();
  await page.getByText(/Identify fabric/).click();
  await page
    .locator("input[type=file]")
    .setInputFiles("../ml/datasets/pilot/Denim-test-0.jpg");
  await page.getByText("Upload and check").click();
  await expect(page.getByText(/Denim \/ Wool/)).toBeVisible({ timeout: 20000 });
  await page.locator("[name=notes]").fill("Manually chosen cotton");
  await page.getByRole("button", { name: "Save" }).click();
  await expect(page.getByText("Manually chosen cotton")).toBeVisible();
});

test("voice input fallback and trilingual garment parsing", async ({
  page,
}) => {
  await page.addInitScript(() => {
    for (const key of ["SpeechRecognition", "webkitSpeechRecognition"])
      Object.defineProperty(window, key, { value: undefined });
  });
  await page.goto("/");
  await page.getByRole("button", { name: "English" }).click();
  await page.getByRole("button", { name: "Designs" }).click();
  await page.getByRole("button", { name: "Speak now" }).click();
  await expect(page.getByText(/Speech unavailable/)).toBeVisible();
  for (const [description, garment] of [
    ["navy shirt 1200", "Shirt"],
    ["मुझे एक ब्लाउज चाहिए", "Blouse"],
    ["लाल कुर्ती पंधराशे रुपये", "Kurti"],
  ]) {
    await page.locator("[name=notes]").fill(description);
    await expect(page.locator("[name=garment]")).toHaveValue(garment);
  }
  await page.getByRole("button", { name: "Find a tailor" }).click();
  await expect(page.getByLabel(/Budget/)).toHaveValue("1500");
});
