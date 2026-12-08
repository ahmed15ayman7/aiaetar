import { fileURLToPath } from "node:url";

import { defineConfig } from "vitest/config";

// The helper tests run in plain node: no browser, no Next runtime, no request.
export default defineConfig({
  // The card is a .tsx component and the tests render it to markup in node, so JSX is compiled the way Next compiles it.
  esbuild: { jsx: "automatic" },
  resolve: {
    alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) },
  },
  test: {
    environment: "node",
    include: ["test/**/*.test.ts", "test/**/*.test.tsx"],
  },
});
