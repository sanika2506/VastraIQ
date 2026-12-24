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
  const modes = page.getByRole("group", { name: "Directions mode" });
  await expect(modes.getByRole("radio", { name: "Driving" })).toBeChecked();
  await modes.getByText("Public transit").click();
  await expect(page.getByRole("link", { name: "Directions" })).toHaveAttribute(
    "href",
    /travelmode=transit/,
  );
  await page.keyboard.press("ArrowRight");
  await expect(modes.getByRole("radio", { name: "Cycling" })).toBeChecked();
  await modes.getByText("Walking").click();
  await expect(page.getByRole("link", { name: "Directions" })).toHaveAttribute(
    "href",
    "https://www.google.com/maps/dir/?api=1&destination=18.52%2C73.85&travelmode=walking",
  );
  await context.setGeolocation({ latitude: 18.51, longitude: 73.84 });
  await page.route("https://routing.openstreetmap.de/**", (request) =>
    request.fulfill({
      json: {
        code: "Ok",
        routes: [
          {
            distance: 2100,
            duration: 1450,
            geometry: {
              coordinates: [
                [73.84, 18.51],
                [73.85, 18.52],
              ],
            },
          },
        ],
      },
    }),
  );
  await map.getByRole("button", { name: "Market Studio" }).click();
  const routing = page.waitForRequest("https://routing.openstreetmap.de/**");
  await page.getByRole("button", { name: "Route from my location" }).click();
  expect((await routing).url()).toContain(
    "/routed-foot/route/v1/driving/73.84000,18.51000;73.85000,18.52000",
  );
  await expect(page.locator(".shop-route-summary")).toHaveText(
    "2.1 km · About 25 min",
  );
  await expect(map.locator(".shop-route-line")).toBeVisible();
  await page.getByRole("button", { name: "Clear my location" }).click();
  await expect(map.locator(".shop-route-line")).toHaveCount(0);
  await expect(page.locator(".shop-route-summary")).toHaveCount(0);
});
