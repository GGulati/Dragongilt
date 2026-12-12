import { defineConfig } from "@playwright/test";
export default defineConfig({
  testDir: "tests",
  testMatch: "**/*.e2e.ts",
  workers: 1,
  timeout: 60000,
  webServer: {
    command: "node scripts/serve.mjs",
    port: 4179,
    reuseExistingServer: false,
  },
  use: {
    baseURL: "http://127.0.0.1:4179",
    hasTouch: true,
    launchOptions: {
      executablePath: process.env.CHROMIUM_PATH,
      args: ["--enable-unsafe-swiftshader"],
    },
  },
});
