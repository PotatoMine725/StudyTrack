import { defineConfig } from "@playwright/test";
import { getLocalSupabase } from "./tests/support/local-supabase";

const local = getLocalSupabase();
const baseURL = "http://127.0.0.1:3219";

export default defineConfig({
  testDir: "./tests/e2e",
  workers: 1,
  reporter: "list",
  use: {
    baseURL,
    channel: process.env.STUDYTRACK_E2E_CHANNEL,
    trace: "off",
    screenshot: "off",
    video: "off",
  },
  webServer: {
    command: "npm run build && npm run start -- --hostname 127.0.0.1 --port 3219",
    url: baseURL,
    timeout: 90_000,
    env: {
      NEXT_PUBLIC_SUPABASE_URL: local.url,
      NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: local.publishableKey,
      NEXT_TELEMETRY_DISABLED: "1",
    },
  },
});
