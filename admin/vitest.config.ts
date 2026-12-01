import path from "node:path";
import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "src"),
      // "server-only" refuses to load outside Next's server bundle; unit tests import server code directly.
      "server-only": path.resolve(__dirname, "test/empty.ts"),
    },
  },
  test: { include: ["test/**/*.test.ts"], environment: "node" },
});
