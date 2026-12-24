import { test, expect } from "@playwright/test";

test.beforeEach(async ({ page }) => {
  await page.route("**/api/v1/me", (r) => r.fulfill({ status: 401, json: {} }));
  await page.route("**/api/v1/shops", (r) => r.fulfill({ json: [] }));
});

test("the studio renders each garment and stays usable at phone widths", async ({
  page,
}, info) => {
  await page.setViewportSize({ width: 1340, height: 900 });
  await page.goto("/");
  await expect(page.locator("html")).toHaveClass(/lenis/);
  await page.mouse.move(230, 150);
  await page.mouse.wheel(0, 470);
  await expect
    .poll(() =>
      page
        .locator(".gold-thread path")
        .evaluate((el) => parseFloat(getComputedStyle(el).strokeDashoffset)),
    )
    .toBeLessThan(0.75);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect(page.locator("html")).not.toHaveClass(/lenis/);
  await page.locator(".design-panel a").click();
  const desk = page.locator(".design-desk");
  await expect(desk).toBeVisible();
  await desk.getByRole("button", { name: "2D", exact: true }).click();
  const select = desk.locator("select[name=garment]");
  const canvas = desk.locator("canvas");
  const clothes = await select.locator("option").allTextContents();
  const renders = new Set<string>();
  await page.evaluate(() => document.fonts.ready.then(() => true));
  await desk.screenshot({ path: info.outputPath("desktop.jpg") });
  for (const name of clothes) {
    await select.selectOption({ label: name });
    await expect(desk.locator("h3")).toHaveText(name);
    await expect
      .poll(() =>
        canvas.evaluate(
          (c: HTMLCanvasElement) =>
            c.getContext("2d")!.getImageData(300, 300, 1, 1).data[3],
        ),
      )
      .toBe(255);
    renders.add(await canvas.evaluate((c: HTMLCanvasElement) => c.toDataURL()));
  }
  expect(renders.size).toBe(clothes.length);
  await select.selectOption("Kurti");
  await page.setViewportSize({ width: 360, height: 800 });
  await desk.getByRole("button", { name: "V-neck" }).click();
  await desk.getByRole("button", { name: "Long", exact: true }).click();
  await expect(canvas).toBeInViewport();
  const launcher = await page.locator(".assist-launch").boundingBox();
  const nav = await page.locator("#studio > nav").boundingBox();
  expect(launcher!.x).toBeGreaterThanOrEqual(nav!.x + nav!.width);
  expect(launcher!.y).toBeGreaterThanOrEqual(nav!.y);
  await page.screenshot({ path: info.outputPath("mobile.jpg") });
  for (const lang of ["0", "1", "2"]) {
    await page.locator("header select").selectOption(lang);
    for (const width of [320, 390, 768, 1024]) {
      await page.setViewportSize({ width, height: 800 });
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth),
      ).toBeLessThanOrEqual(width);
    }
  }
});

test("3D draping, rotation, zoom and switching views preserve the design", async ({
  page,
}, info) => {
  test.setTimeout(90000);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.setViewportSize({ width: 1340, height: 900 });
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("/");
  await page.locator(".design-panel a").click();
  const stage = page.locator(".sketch-stage");
  const model = stage.locator("canvas[data-ready=true]");
  const button = (name: string) =>
    page.getByRole("button", { name, exact: true });
  await expect(model).toBeVisible({ timeout: 20000 });
  await button("Collared").click();
  await button("Front view").click();
  await expect(stage.getByText("0°", { exact: true })).toBeVisible();
  await stage.screenshot({ path: info.outputPath("front.png") });
  const pixels = () =>
    model.evaluate((el: HTMLCanvasElement) => el.toDataURL());
  const original = await pixels();
  await button("Rotate right").click();
  await expect.poll(pixels).not.toEqual(original);
  await model.press("ArrowLeft");
  await expect(stage.getByText("30°", { exact: true })).toBeVisible();
  await stage.screenshot({ path: info.outputPath("angled.png") });
  const box = (await model.boundingBox())!;
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width / 2 + 150, box.y + box.height / 2, {
    steps: 5,
  });
  await page.mouse.up();
  await expect(stage.getByText("30°", { exact: true })).toHaveCount(0);
  await button("Zoom preview").click();
  await expect(stage).toHaveAttribute("data-zoom", "true");
  await button("Zoom preview").click();
  await button("Auto rotate").click();
  await expect(button("Auto rotate")).toHaveAttribute("aria-pressed", "true");
  await button("Front view").click();
  await expect(button("Auto rotate")).toHaveAttribute("aria-pressed", "false");
  const select = page.locator("select[name=garment]");
  const renders = new Set<string>();
  for (const label of await select.locator("option").allTextContents()) {
    await select.selectOption({ label });
    await expect(model).toHaveAttribute("aria-label", new RegExp(label));
    await expect.poll(async () => !renders.has(await pixels())).toBe(true);
    renders.add(await pixels());
  }
  await select.selectOption("Kurti");
  await button("Long").click();
  await button("Stripes").click();
  await button("Colour #0b6969").click();
  await page.setViewportSize({ width: 375, height: 825 });
  await stage.screenshot({ path: info.outputPath("phone.png") });
  await button("2D").click();
  await expect(stage.locator("canvas[data-ready]")).toHaveCount(0);
  await expect(button("Long")).toHaveAttribute("aria-pressed", "true");
  await button("3D").click();
  await expect(model).toBeVisible();
  await expect(button("Stripes")).toHaveAttribute("aria-pressed", "true");
  expect(errors).toEqual([]);
});

test("the front illustration remains usable without WebGL", async ({
  page,
}) => {
  await page.addInitScript(() => {
    const get = HTMLCanvasElement.prototype.getContext;
    Object.defineProperty(HTMLCanvasElement.prototype, "getContext", {
      value: function (kind: string, ...args: unknown[]) {
        return kind.startsWith("webgl")
          ? null
          : Reflect.apply(get, this, [kind, ...args]);
      },
    });
  });
  await page.goto("/");
  await page.locator(".design-panel a").click();
  await expect(page.locator(".sketch-fallback")).toBeVisible({
    timeout: 15000,
  });
  await expect(page.locator(".sketch-stage canvas")).toBeVisible();
});

test("capture and retake stop the synthetic camera, and removal clears annotations", async ({
  page,
}) => {
  await page.addInitScript(() => {
    const sensor = document.createElement("canvas");
    sensor.width = 640;
    sensor.height = 480;
    const paint = sensor.getContext("2d")!;
    const streams: MediaStream[] = [];
    Object.defineProperty(navigator, "mediaDevices", {
      value: {
        getUserMedia: async () => {
          const stream = sensor.captureStream(5);
          streams.push(stream);
          paint.fillStyle = "#0b6969";
          paint.fillRect(0, 0, 640, 480);
          return stream;
        },
      },
    });
    Object.assign(window, {
      trackStates: () => streams.map((s) => s.getTracks()[0].readyState),
    });
  });
  const tracks = () =>
    page.evaluate(() =>
      (window as Window & { trackStates?: () => string[] }).trackStates!(),
    );
  await page.goto("/");
  await page.locator(".design-panel a").click();
  const button = (name: string) =>
    page.getByRole("button", { name, exact: true });
  expect(await tracks()).toEqual([]);
  await button("Camera").click();
  await button("Capture").click();
  await expect.poll(tracks).toEqual(["ended"]);
  await button("Retake").click();
  await button("Capture").click();
  await button("Use photo").click();
  await expect.poll(tracks).toEqual(["ended", "ended"]);
  const frame = page.locator(".design-desk .photo-frame");
  await frame.click();
  await expect(frame.locator(".photo-ring")).toHaveCount(1);
  await button("Undo").click();
  await expect(frame.locator(".photo-ring")).toHaveCount(0);
  await button("Remove").click();
  await expect(frame).toHaveCount(0);
  await button("Camera").click();
  await expect(button("Capture")).toBeEnabled();
  await page.keyboard.press("Escape");
  await expect.poll(tracks).toEqual(["ended", "ended", "ended"]);
});

test("denied camera permission leaves gallery and marking available", async ({
  page,
}) => {
  await page.addInitScript(() =>
    Object.defineProperty(navigator, "mediaDevices", {
      value: {
        getUserMedia: async () => {
          throw new DOMException("Denied", "NotAllowedError");
        },
      },
    }),
  );
  await page.goto("/");
  await page.locator(".design-panel a").click();
  const desk = page.locator(".design-desk");
  await desk.getByRole("button", { name: "Camera" }).click();
  await expect(page.getByRole("dialog")).toContainText("Camera unavailable");
  await page.keyboard.press("Escape");
  const buffer = await desk.locator("canvas").screenshot();
  await desk
    .locator("input[type=file]")
    .setInputFiles({ buffer, name: "style.png", mimeType: "image/png" });
  await desk.locator(".photo-frame").press("Enter");
  await expect(desk.locator(".photo-ring")).toHaveCount(1);
  await page.reload();
  await expect(desk.locator(".photo-frame")).toHaveCount(0);
});

test("recorded intro keeps its stitched ending when WebGL is unavailable", async ({
  page,
}, info) => {
  test.skip(!process.env.FILM_TEST);
  await page.addInitScript(() =>
    Object.defineProperty(window, "WebGL2RenderingContext", {
      value: undefined,
    }),
  );
  await page.goto("/");
  const play = page.getByRole("button", { name: "Replay Intro" });
  await play.click();
  const film = page.getByRole("dialog");
  await expect(film.locator("video")).toBeVisible({ timeout: 12000 });
  await film.locator("video").evaluate((el: HTMLVideoElement) => {
    el.currentTime = 14.4;
  });
  await expect(film.locator(".film-hem")).toHaveCSS("opacity", "1");
  await film.getByRole("button", { name: "Pause" }).click();
  await film.screenshot({ path: info.outputPath("recording.jpg") });
  await page.keyboard.press("Escape");
  await expect(play).toBeFocused();
});
