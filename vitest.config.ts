import { defineConfig } from "vitest/config"
import react from "@vitejs/plugin-react"
import path from "node:path"

export default defineConfig({
  plugins: [react()],
  test: {
    environment: "jsdom",
    globals: true,
    setupFiles: ["./vitest.setup.ts"],
    css: false,
    // Playwright specs sont lancées via `pnpm test:e2e`, pas vitest.
    // verify/ = specs verify-kit v2 (Playwright local, harness hors repo).
    exclude: ["**/node_modules/**", "**/dist/**", "tests/e2e/**", "verify/**"],
  },
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
})
