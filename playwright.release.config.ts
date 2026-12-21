import { defineConfig } from "@playwright/test";

// Run npm run build first. Use an isolated origin and the actual dist files.
const baseURL = "http://127.0.0.1:5194";
export default defineConfig({
  projects: [
    { name: "boot", testDir: "./release" },
    {
      name: "game",
      testDir: "./e2e",
      testMatch: /(?:loading|graphics|adventure|book|narration)\.spec\.ts$/,
      grepInvert: /@workshop/,
    },
  ],
  workers: 2,
  use: { baseURL, channel: "msedge" },
  webServer: {
    command: "npm run preview -- --host 127.0.0.1 --port 5194 --strictPort",
    url: baseURL,
    reuseExistingServer: false,
  },
});
