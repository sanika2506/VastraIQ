import { defineConfig } from "@playwright/test";
const port = Number(process.env.TEST_PORT || 3000);
const baseURL = "http://127.0.0.1:" + port;
export default defineConfig({
  webServer: {
    command: "npm run start -- --port " + port,
    url: baseURL,
    reuseExistingServer: true,
  },
  use: {
    baseURL,
    channel: process.platform === "win32" ? "msedge" : undefined,
    viewport: { width: 390, height: 844 },
  },
});
