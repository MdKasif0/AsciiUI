// pnpm test:visual (scripts/test-visual.ts) builds the site, serves out/ and runs these tests. Locally in your installed
// Chrome; on pull requests in Playwright's Linux image (.github/workflows/visual.yml). Baselines are per platform
// (tests/__screenshots__/darwin, /linux): fonts render differently on each.
import { defineConfig } from "@playwright/test";

const PORT = 4321;

export default defineConfig({
  testDir: "tests",
  snapshotPathTemplate: "tests/__screenshots__/{platform}/{testFileName}/{arg}{ext}",
  fullyParallel: true,
  workers: process.env.CI ? 2 : undefined,
  forbidOnly: !!process.env.CI,
  reporter: [["html", { open: "never" }], [process.env.CI ? "github" : "list"]],
  expect: {
    timeout: 15_000,
    // At most 0.1% of pixels may differ; CSS animations stop and the caret hides before each capture.
    toHaveScreenshot: { maxDiffPixelRatio: 0.001, animations: "disabled", caret: "hide", scale: "css" },
  },
  use: {
    baseURL: `http://localhost:${PORT}`,
    viewport: { width: 1200, height: 900 },
    deviceScaleFactor: 1,
    // Reduced motion: every stage draws its piece's poster frame (posterT) once and stops; components stand still.
    reducedMotion: "reduce",
    colorScheme: "dark",
    locale: "en-US",
    timezoneId: "UTC",
    channel: process.env.CI ? undefined : "chrome",
  },
  webServer: {
    command: "node scripts/preview.ts",
    env: { PORT: String(PORT) },
    url: `http://localhost:${PORT}/`,
    reuseExistingServer: !process.env.CI,
  },
});
