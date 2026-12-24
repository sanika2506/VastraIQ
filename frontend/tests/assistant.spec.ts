import { test, expect, type Page } from "@playwright/test";
const shops = [
  {
    id: "one",
    owner: "t",
    name: "Silk House",
    city: "Mumbai",
    service: "Blouse",
    paise: 70000,
  },
  {
    id: "two",
    owner: "t",
    name: "Golden Hem",
    city: "Pune",
    service: "Kurti",
    paise: 125000,
    reviews: [{ rating: 5, review: "Perfect fit" }],
  },
];
async function fixture(page: Page, role = "guest") {
  const designs = [{ id: "old", garment: "Blouse", notes: "Previously saved" }];
  const attempts: Record<string, string>[] = [];
  const account = { id: "t", email: "a@example.com", role: "tailor" };
  await page.route("**/api/v1/**", (r) => {
    const path = new URL(r.request().url()).pathname.split("v1/")[1];
    if (path === "me")
      return role === "guest"
        ? r.fulfill({ status: 401, json: {} })
        : r.fulfill({ json: account });
    if (path === "login")
      return r.fulfill({ json: { ...account, id: "c", role: "customer" } });
    if (path === "shops") return r.fulfill({ json: shops });
    if (path.endsWith("availability"))
      return r.fulfill({ json: attempts.length ? [13] : [11, 13] });
    if (path === "designs") {
      if (r.request().method() === "GET") return r.fulfill({ json: designs });
      designs.push({ ...r.request().postDataJSON(), id: "fresh" });
      return r.fulfill({ json: "fresh" });
    }
    if (path === "orders" && r.request().method() === "POST") {
      attempts.push(r.request().postDataJSON());
      return r.fulfill({
        status: attempts.length === 1 ? 409 : 200,
        json: "ok",
      });
    }
    if (role === "tailor" && path === "orders")
      return r.fulfill({
        json: [
          {
            id: "pending1",
            shop: "two",
            name: "Golden Hem",
            slot: 1800000000,
            state: "QUOTE_REQUESTED",
            history: [],
            design: designs[0],
          },
        ],
      });
    if (path === "entries")
      return r.fulfill({
        json: [
          {
            id: "e",
            kind: "inventory",
            label: "Silk",
            shop: "two",
            amount: 800,
            stamp: 1800000000,
          },
        ],
      });
    return r.fulfill({ json: [] });
  });
  await page.goto("/");
  return attempts;
}
async function ask(page: Page, q: string) {
  const input = page.locator(".compose input");
  await input.fill(q);
  await input.press("Enter");
}
test("shop comparisons and a guest quote survive login and a slot conflict", async ({
  page,
}) => {
  const attempts = await fixture(page);
  await page
    .locator(".shop-directory")
    .getByText("Compare", { exact: true })
    .first()
    .click();
  await page
    .locator(".shop-directory")
    .getByText("Compare", { exact: true })
    .click();
  await expect(page.locator(".compare")).toContainText("Perfect fit");
  await page.locator("#shop-search").fill("kurti Pune ₹1,500");
  await expect(page.locator(".shop-directory article")).toHaveCount(1);
  await page.locator(".shop-directory .quote-action").click();
  await page.locator("[name=notes]").fill("Blue cotton kurti");
  await page.getByText("Save & continue").click();
  await page.locator("[name=email]").fill("a@example.com");
  await page.locator("[name=password]").fill("test-password");
  await page.locator(".shade").getByRole("button", { name: "Sign in" }).click();
  await expect(page.locator("[name=notes]")).toHaveValue("Blue cotton kurti");
  await page.getByText("Save & continue").click();
  await expect(page.locator("#bookingShop")).toHaveValue("two");
  await expect(page.locator("[name=design]")).toHaveValue("fresh");
  await page
    .locator("#bookingDay")
    .fill(new Date(Date.now() + 172800000).toISOString().slice(0, 10));
  await expect(page.locator("#bookingHour")).toHaveValue("11");
  const confirm = page.getByText("Confirm quote request");
  await confirm.click();
  await expect(page.getByText(/just taken/)).toBeVisible();
  await expect(page.locator("#bookingHour option[value='11']")).toHaveCount(0);
  await page.locator("#bookingHour").selectOption("13");
  await confirm.click();
  await expect(page.getByText("Saved", { exact: true })).toBeVisible();
  expect(attempts[1]).toMatchObject({
    shop: "two",
    design: "fresh",
    profile: "",
  });
  await page.getByText("Sign out").click();
  await expect(page.locator("[name=notes]")).toHaveValue("");
});
test("assistant refines multilingual filters and opens a matching design", async ({
  page,
}) => {
  await fixture(page);
  for (const lang of ["0", "1", "2"]) {
    await page.locator("header select").selectOption(lang);
    await page.locator(".assist-launch").click();
    await page.locator(".chat-top button").first().click();
    await ask(page, "पुणे कुर्ती ₹१,०००");
    await expect(page.locator(".match-card")).toHaveCount(0);
    await ask(page, "₹१,५००");
    await expect(page.locator(".match-card")).toContainText("Golden Hem");
    for (const width of [320, 390, 768, 1440]) {
      await page.setViewportSize({ width, height: 790 });
      expect(
        await page
          .locator(".chat-shell")
          .evaluate((el) => el.scrollWidth <= el.clientWidth),
      ).toBe(true);
    }
    await page.keyboard.press("Escape");
  }
  await page.locator(".assist-launch").click();
  await page.locator(".match-card button").click();
  await expect(page.locator(".quote-banner")).toContainText("Golden Hem");
  await expect(page.locator("[name=garment]")).toHaveValue("Kurti");
});
test("tailor can inspect stock and open a pending order", async ({ page }) => {
  await fixture(page, "tailor");
  await page.getByText("Sign out").waitFor();
  await page.locator(".assist-launch").click();
  await ask(page, "Fabric stock");
  await expect(page.locator("dialog")).toContainText("Silk · 800 mm");
  await ask(page, "What needs my attention today?");
  await expect(page.locator("dialog")).not.toContainText("Previously saved");
  await page.locator(".ticket").click();
  await expect(page.locator("#order-pending1")).toBeFocused();
  await expect(page.locator(".next-step")).toContainText("Your turn");
});

test("empty work queue and private answers stay scoped to the signed-in account", async ({
  page,
}) => {
  await fixture(page, "tailor");
  await page.getByText("Sign out").waitFor();
  await page.route("**/api/v1/orders", (r) => r.fulfill({ json: [] }));
  await page.locator(".assist-launch").click();
  await ask(page, "Pending quotes");
  await expect(page.locator("dialog")).toContainText(
    "Nothing to show here yet",
  );
  await ask(page, "साठा");
  await expect(page.locator("dialog")).toContainText("Silk · 800 mm");
  await page.keyboard.press("Escape");
  await page.getByText("Sign out").click();
  await page.locator("header").getByText("Sign in").waitFor();
  await page.locator(".assist-launch").click();
  await expect(page.locator("dialog")).not.toContainText("800 mm");
  await ask(page, "My orders");
  await expect(page.locator("dialog")).toContainText("Sign in to track");
});
