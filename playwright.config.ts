import { defineConfig, devices } from "@playwright/test";

// End-to-end tests run against the production build (`npm run build` first),
// served by `vite preview`, so they test what ships: the prerendered HTML,
// hydration, and the lazily loaded 3D stage.
// PW_CHANNEL=chrome uses the locally installed Google Chrome (real GPU)
// instead of Playwright's bundled Chromium (software WebGL via SwiftShader).
const channel = process.env.PW_CHANNEL;

export default defineConfig({
  testDir: "tests/e2e",
  outputDir: "test-results",
  timeout: 60_000,
  expect: { timeout: 15_000 },
  fullyParallel: false,
  workers: 2,
  reporter: [["list"], ["html", { open: "never", outputFolder: "playwright-report" }]],
  use: {
    baseURL: "http://localhost:4173",
    trace: "retain-on-failure",
    // Bundled headless Chromium gets WebGL through SwiftShader, so the stage runs.
    launchOptions: channel ? {} : { args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] },
  },
  projects: [
    { name: "chromium", use: { ...devices["Desktop Chrome"], ...(channel ? { channel } : {}) } },
    { name: "webkit", use: { ...devices["Desktop Safari"] }, testMatch: /smoke\.spec\.ts/ },
  ],
  webServer: {
    command: "npx vite preview --port 4173 --strictPort",
    url: "http://localhost:4173",
    reuseExistingServer: true,
    timeout: 30_000,
  },
});
