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
    const another = await tailor.request.post("/api/v1/shops", {
      headers: { "X-Silai": "1" },
      data: {
        name: shop + " East",
        city: "Pune",
        service: "Kurti",
        paise: 85000,
      },
    });
    expect(another.ok()).toBe(true);
    const otherId = await another.json();

    await register(page.context(), "customer");
    await page.goto("/");
    await page.getByRole("button", { name: "Designs", exact: true }).click();
    await page.getByRole("button", { name: "2D", exact: true }).click();
    const live = page.locator("fieldset canvas");
    await expect
      .poll(() =>
        live.evaluate(
          (canvas: HTMLCanvasElement) =>
            canvas.getContext("2d")?.getImageData(300, 300, 1, 1).data[3],
        ),
      )
      .toBe(255);
    const original = await live.evaluate((canvas: HTMLCanvasElement) =>
      canvas.toDataURL(),
    );
    for (const name of ["V-neck", "Long", "Dots"]) {
      const choice = page.getByRole("button", { name, exact: true });
      await choice.click();
      await expect(choice).toHaveAttribute("aria-pressed", "true");
    }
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
    const booking = page.locator(".booking");
    const buffer = await booking.locator("canvas").screenshot();
    await booking
      .locator("input[type=file]")
      .setInputFiles({ buffer, name: "design.png", mimeType: "image/png" });
    await booking.locator(".photo-frame").click();
    const share = booking.getByRole("checkbox", { name: /Share this photo/ });
    await expect(share).not.toBeChecked();
    await share.check();
    await booking.locator("select[name=shop]").selectOption(otherId);
    await expect(share).not.toBeChecked();
    await booking.locator("select[name=shop]").selectOption(shopId);
    await expect(share).not.toBeChecked();
    await share.check();
    await booking
      .locator(".photo-editor textarea")
      .fill("Match the marked neckline");
    await expect(share).not.toBeChecked();
    await share.check();
    await page.getByRole("button", { name: "Confirm quote request" }).click();
    await expect(page.getByText("Saved", { exact: true })).toBeVisible();

    const tailorPage = await tailor.newPage();
    await tailorPage.goto("/");
    await tailorPage
      .getByRole("button", { name: "Business", exact: true })
      .click();
    const order = tailorPage
      .locator("article")
      .filter({ hasText: "Preview test garment" });
    await expect(
      order.getByRole("img", { name: "Garment preview" }),
    ).toBeVisible();
    await order.getByRole("button", { name: "View reference photo" }).click();
    await expect(order.locator(".photo-ring")).toHaveCount(1);
    await expect(order).toContainText("Match the marked neckline");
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
