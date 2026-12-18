import { test, expect } from "@playwright/test";

test.use({ reducedMotion: "reduce" });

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
  await page.getByRole("button",{name:"English"}).click();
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
  await page.getByRole("button",{name:"English"}).click();
  await page.getByRole("button", { name: "Cutting" }).click();
  await page.getByText("Optimize and save").click();
  await expect(page.locator(".fabric-total h2")).toHaveText(
    "Fabric needed · 2.4 m",
  );
  await expect(page.locator("#layout1")).toBeHidden();
  await page.getByText("Compare cutting diagrams").click();
  await expect(page.locator("#layout1")).toBeVisible();
});
