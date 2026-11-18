// Tooling tests only; spikes/ and the parts' own suites are outside this run (REQ-SCOPE-106).
import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    root: "tooling",
    include: ["test/**/*.test.mjs"],
    testTimeout: 120_000,
    hookTimeout: 120_000,
  },
});
