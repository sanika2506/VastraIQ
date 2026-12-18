import { expect, test } from "@playwright/test";

test("shop search, map pins, nearby distance and directions work together", async ({
  page,
  context,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await context.grantPermissions(["geolocation"]);
  await context.setGeolocation({ latitude: 18.52, longitude: 73.85 });
  await page.route("https://tile.openstreetmap.org/**", (route) =>
    route.abort(),
  );
  await page.route("**/api/v1/me", (route) =>
    route.fulfill({ status: 401, json: {} }),
  );
  await page.route("**/api/v1/shops", (route) =>
    route.fulfill({
      json: [
        {
          id: "market-studio",
          name: "Market Studio",
          city: "Pune",
          service: "Kurti",
          paise: 85000,
          latitude: 18.52,
          longitude: 73.85,
          address: "15 Market Road",
        },
        {
          id: "legacy-studio",
          name: "Legacy Studio",
          city: "Pune",
          service: "Blouse",
          paise: 70000,
        },
      ],
    }),
  );
  await page.goto("/");
  await page.getByRole("button", { name: "English" }).click();
  await expect(page.getByText("Map pin unavailable")).toBeVisible();
  await page.getByRole("button", { name: "Map view" }).click();
  const map = page.getByRole("region", { name: "Tailor shop map" });
  await expect(map).toBeVisible();
  await expect(
    map.getByRole("button", { name: "Market Studio" }),
  ).toBeVisible();
  await expect(map.getByRole("button", { name: "Legacy Studio" })).toHaveCount(
    0,
  );
  await page.getByRole("button", { name: "Search this area" }).click();
  await expect(
    page.getByRole("heading", { name: "Legacy Studio" }),
  ).toHaveCount(0);
  await page.getByRole("button", { name: "Show all results" }).click();
  await expect(
    page.getByRole("heading", { name: "Legacy Studio" }),
  ).toBeVisible();
  await page.getByLabel("Shop, address, city or garment").fill("Market Road");
  await expect(
    page.getByRole("heading", { name: "Legacy Studio" }),
  ).toHaveCount(0);
  await page.getByRole("button", { name: "Near me" }).click();
  await expect(page.getByText("Pune · 0.0 km")).toBeVisible();
  await page.getByLabel("Directions mode").selectOption("walking");
  await expect(page.getByRole("link", { name: "Directions" })).toHaveAttribute(
    "href",
    "https://www.google.com/maps/dir/?api=1&destination=18.52%2C73.85&travelmode=walking",
  );
});
