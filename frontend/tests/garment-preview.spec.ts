import { expect, test, type BrowserContext } from "@playwright/test";

async function register(context: BrowserContext, role: "customer" | "tailor") {
  const response = await context.request.post("/api/v1/register", {
    headers: { "X-Silai": "1" },
    data: {
      email: `preview-${crypto.randomUUID()}@example.com`,
      password: crypto.randomUUID(),
      role,
    },
  });
  expect(response.ok()).toBe(true);
}

test("a saved garment preview appears in the tailor's order", async ({
  page,
  browser,
  baseURL,
}) => {
  test.skip(!process.env.LIVE_TEST);
  test.setTimeout(60000);
  const tailor = await browser.newContext({ baseURL });
  try {
    await register(tailor, "tailor");
    const shop = `Preview shop ${crypto.randomUUID().slice(0, 8)}`;
    const listing = await tailor.request.post("/api/v1/shops", {
      headers: { "X-Silai": "1" },
      data: { name: shop, city: "Pune", service: "Kurti", paise: 90000 },
    });
    expect(listing.ok()).toBe(true);
    const shopId = await listing.json();

    await register(page.context(), "customer");
    await page.goto("/");
    await page.getByRole("button", { name: "English" }).click();
    await page.getByRole("button", { name: "Designs", exact: true }).click();
    const live = page.locator("fieldset canvas");
    await expect
      .poll(() =>
        live.evaluate(
          (canvas: HTMLCanvasElement) =>
            canvas.getContext("2d")?.getImageData(112, 106, 1, 1).data[3],
        ),
      )
      .toBe(255);
    const original = await live.evaluate((canvas: HTMLCanvasElement) =>
      canvas.toDataURL(),
    );
    await page.getByLabel("Neckline").selectOption("v");
    await page
      .locator("fieldset")
      .getByRole("combobox", { name: /Sleeve/ })
      .selectOption("long");
    await page.getByLabel("Pattern").selectOption("dots");
    await expect
      .poll(() =>
        live.evaluate((canvas: HTMLCanvasElement) => canvas.toDataURL()),
      )
      .not.toBe(original);
    const drawing = await live.evaluate((canvas: HTMLCanvasElement) =>
      canvas.toDataURL(),
    );
    await page.locator("[name=notes]").fill("Preview test garment");
    await page.getByRole("button", { name: "Save", exact: true }).click();
    const saved = page
      .locator("article")
      .filter({ hasText: "Preview test garment" });
    await expect(
      saved.getByRole("img", { name: "Garment preview" }),
    ).toBeVisible();
    await page.reload();
    await page.getByRole("button", { name: "Designs", exact: true }).click();
    await expect
      .poll(() =>
        saved
          .locator("canvas")
          .evaluate((canvas: HTMLCanvasElement) => canvas.toDataURL()),
      )
      .toBe(drawing);

    await page.getByRole("button", { name: "Orders", exact: true }).click();
    await page.locator("select[name=shop]").selectOption(shopId);
    await page
      .locator("select[name=design]")
      .selectOption({ label: "Kurti · Preview test garment" });
    await page
      .locator("input[name=day]")
      .fill(new Date(Date.now() + 2 * 86400000).toISOString().slice(0, 10));
    await page.getByRole("button", { name: "Confirm quote request" }).click();
    await expect(page.getByText("Saved", { exact: true })).toBeVisible();

    const tailorPage = await tailor.newPage();
    await tailorPage.goto("/");
    await tailorPage.getByRole("button", { name: "English" }).click();
    await tailorPage
      .getByRole("button", { name: "Business", exact: true })
      .click();
    const order = tailorPage
      .locator("article")
      .filter({ hasText: "Preview test garment" });
    await expect(
      order.getByRole("img", { name: "Garment preview" }),
    ).toBeVisible();
    await expect
      .poll(() =>
        order
          .locator("canvas")
          .evaluate((canvas: HTMLCanvasElement) => canvas.toDataURL()),
      )
      .toBe(drawing);
  } finally {
    await tailor.close();
  }
});
