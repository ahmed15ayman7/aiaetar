import { fileURLToPath } from "node:url";

import { defineConfig } from "vitest/config";

// The helper tests run in plain node: no browser, no Next runtime, no request.
export default defineConfig({
  resolve: {
    alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) },
  },
  test: {
    environment: "node",
    include: ["test/**/*.test.ts"],
  },
});
