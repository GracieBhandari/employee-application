// Settings for Vitest, the tool that runs our unit and API tests.
import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: {
    // Lets tests use "@/lib/..." imports, just like the app does.
    alias: { "@": import.meta.dirname },
  },
  test: {
    environment: "node",
    include: ["tests/unit/**/*.test.ts", "tests/api/**/*.test.ts"],
    // A fake secret for the access pass, used only by tests.
    env: { ACCESS_TOKEN_SECRET: "test-secret-that-is-at-least-32-characters-long" },
  },
});
