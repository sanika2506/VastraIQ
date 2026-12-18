// Render deterministic contact sheets directly from the production renderer.
import { chromium } from "@playwright/test";
import ts from "typescript";
import { readFileSync, mkdirSync } from "node:fs";
import path from "node:path";
const base = "http://localhost:3074";
const times = process.argv.slice(2).map(Number);
const browser = await chromium.launch({
  channel: process.platform === "win32" ? "msedge" : undefined,
  args: ["--enable-unsafe-swiftshader"],
});
try {
  const page = await browser.newPage({ viewport: { width: 960, height: 540 } });
  page.on("console", (m) => console.log(m.text().slice(0, 1300)));
  page.on("pageerror", (e) => console.log(e.message));
  await page.route(base + "/**", async (r) => {
    const file = new URL(r.request().url()).pathname;
    if (file === "/")
      return r.fulfill({
        contentType: "text/html",
        body: `<style>@font-face{font-family:"Playfair Display";font-weight:600;src:url('/node_modules/@fontsource/playfair-display/files/playfair-display-latin-600-normal.woff2')}body{margin:0;background:#fffaf5}</style>
 <script type="importmap">{"imports":{"three":"/node_modules/three/build/three.module.js","three/addons/":"/node_modules/three/examples/jsm/"}}</script>
 <canvas style="width:100%;height:100%"></canvas>`,
      });
    if (file.startsWith("/intro/")) {
      const source = readFileSync("src/app/" + file + ".ts", "utf8");
      return r.fulfill({
        contentType: "text/javascript",
        body: ts.transpileModule(source, {
          compilerOptions: {
            target: ts.ScriptTarget.ES2022,
            module: ts.ModuleKind.ESNext,
          },
        }).outputText,
      });
    }
    if (file.startsWith("/node_modules/") || file.startsWith("/atelier/"))
      return r.fulfill({
        path: path.resolve(
          (file.startsWith("/atelier/") ? "public" : ".") + file,
        ),
      });
    return r.abort();
  });
  await page.goto(base);
  await page.evaluate(async () => {
    const { makeWorld } = await import("/intro/world");
    const { wordmark } = await import("/intro/brand");
    await document.fonts.load("600 90px 'Playfair Display'");
    const stage = makeWorld(
      document.querySelector("canvas"),
      wordmark(1536),
      new AbortController().signal,
      () => console.error("render error"),
    );
    await stage.ready;
    stage.resize();
    window.stage = stage;
  });
  mkdirSync("test-results/proofs", { recursive: true });
  for (const s of times) {
    await page.evaluate((t) => window.stage.render(t), s);
    await page.screenshot({
      path: "test-results/proofs/" + s + ".jpg",
      quality: 91,
    });
  }
  await page.evaluate(() => window.stage.release());
} finally {
  await browser.close();
}
