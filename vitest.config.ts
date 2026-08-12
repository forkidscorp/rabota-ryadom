import { defineConfig } from "vitest/config";
import path from "node:path";

export default defineConfig({
  resolve: { alias: { "@": path.resolve(__dirname, "src") } },
  test: {
    environment: "node",
    globals: true,
    fileParallelism: false,
    exclude: ["e2e/**", "e2e-pages/**", "node_modules/**", ".next/**"],
    setupFiles: ["./tests/setup.ts"],
    env: {
      APP_BASE_URL: "http://localhost:3000",
      APP_ENCRYPTION_KEY: "test-encryption-key",
      SESSION_SECRET: "test-session-secret",
      PAMPADU_POSTBACK_SECRET: "postback-test-secret",
    },
  },
});
