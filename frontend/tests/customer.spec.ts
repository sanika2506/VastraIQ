import { test, expect } from "@playwright/test";

test.use({ reducedMotion: "reduce" });

test("shop discovery, guide and form errors follow language changes", async ({
  page,
}) => {
  await page.route("**/api/v1/shops", (r) =>
    r.fulfill({
      json: [
        {
          name: "Aabha Studio (Demo)",
          id: "sample",
          demo: 1,
          city: "Pune",
          service: "Kurti",
          paise: 85000,
        },
      ],
    }),
  );
  await page.goto("/");
  await page.locator(".hero button").first().click();
  await expect(page.locator("#shop-search")).toBeFocused();
  await expect(page.locator(".sample-work")).toContainText("teal kurti");
  await expect(page.locator(".shop-reviews")).toContainText("Sample review");
  for (const [lang, placeholder, guide, required] of [
    ["1", "यहाँ लिखें", "माप कैसे लें", "यह जानकारी भरें।"],
    ["2", "इथे लिहा", "माप कसे घ्यावे", "ही माहिती भरा."],
  ]) {
    await page.locator("header select").selectOption(lang);
    await page.locator("#find-tab").click();
    await page.locator("#shop-search").fill("पुणे");
    await expect(page.locator(".shop-directory article")).toHaveCount(1);
    await page.locator("nav button").nth(2).click();
    await expect(page.locator(".measure-guide summary")).toHaveText(guide);
    await page.locator(".measure-guide summary").click();
    await expect(page.locator(".measure-guide svg:visible")).toHaveCount(9);
    await page.locator(".measure-guide summary").click();
    await page.locator("nav button").nth(1).click();
    await expect(page.locator("[name=notes]")).toHaveAttribute(
      "placeholder",
      new RegExp(placeholder),
    );
    await page.locator("header button:not(.motion-switch)").click();
    await page
      .locator(".shade form")
      .evaluate((form: HTMLFormElement) => form.reportValidity());
    expect(
      await page
        .locator("[name=email]")
        .evaluate((el: HTMLInputElement) => el.validationMessage),
    ).toBe(required);
    await page.locator(".shade .close").click();
  }
});

test("a rate-limited image keeps the editable brief and order updates exclude private data", async ({
  page,
}) => {
  await page.route("**/api/v1/**", (r) => {
    const path = new URL(r.request().url()).pathname.split("/api/v1/")[1];
    if (path === "me")
      return r.fulfill({
        json: { role: "customer", email: "sample@example.com" },
      });
    if (path === "ai/design") return r.fulfill({ status: 429, json: {} });
    if (path === "orders")
      return r.fulfill({
        json: [
          {
            id: "demo12345678",
            shop: "shop",
            name: "Studio",
            state: "COMPLETED",
            slot: 1800000000,
            design: { garment: "Kurti", notes: "private note" },
            history: [],
          },
        ],
      });
    return r.fulfill({ json: [] });
  });
  await page.goto("/");
  await page.getByText("Sign out").waitFor();
  await page.getByRole("button", { name: "Designs" }).click();
  const field = page.locator("[name=notes]");
  await field.fill("red kurti");
  await page.getByText("Gemini concept image · Beta").click();
  await page.getByText("Send, generate and save").click();
  await expect(page.locator("main").getByRole("alert")).toContainText(
    "request limit",
  );
  await expect(field).toHaveValue("red kurti");
  await page.getByRole("button", { name: "Orders" }).click();
  const url = new URL(
    (await page.locator(".order-share").getAttribute("href"))!,
  );
  expect(url.host).toBe("wa.me");
  expect(url.searchParams.get("text")).toContain("Completed");
  expect(url.searchParams.get("text")).not.toMatch(/private note|example.com/);
  await expect(page.locator("[name=rating]")).toBeVisible();
});

test("fabric needed leads the cutting result and the diagrams start collapsed", async ({
  page,
}) => {
  await page.route("**/api/v1/**", (r) => {
    if (r.request().url().endsWith("/me"))
      return r.fulfill({
        json: { role: "tailor", email: "example@example.com" },
      });
    if (r.request().method() === "POST") {
      const plan = {
        method: "FFD",
        length: 2400,
        rects: [{ x: 0, y: 0, w: 200, h: 100 }],
      };
      return r.fulfill({
        json: {
          id: "layout",
          fabric: { width: 1400, length: 3000 },
          best: plan,
          baseline: plan,
          remaining: 600,
        },
      });
    }
    return r.fulfill({ json: [] });
  });
  await page.goto("/");
  await page.getByRole("button", { name: "Cutting" }).click();
  await page.getByText("Optimize and save").click();
  await expect(page.locator(".fabric-total h2")).toHaveText(
    "Fabric needed · 2.4 m",
  );
  await expect(page.locator("#layout1")).toBeHidden();
  await page.getByText("Compare cutting diagrams").click();
  await expect(page.locator("#layout1")).toBeVisible();
});
