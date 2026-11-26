import "./no-network.js";
// T80 AC1–AC7 at the fixture layer: every case T80 hands T81's instructions kit holds by name (deliverable 8).
import { describe, expect, it } from "vitest";
import { PROCESS_API, TRUST_CASES } from "./trust-cases.js";

describe("the instructions kit's T80 cases", () => {
  it("names each case once", () => {
    expect(new Set(TRUST_CASES.map((c) => c.id)).size).toBe(TRUST_CASES.length);
  });
  for (const c of TRUST_CASES) {
    it(c.id, async () => {
      const checks = await c.run(undefined as never);
      expect(checks.length).toBeGreaterThan(0);
      for (const r of checks) {
        expect(r.holds, `${c.id}: ${r.name}`).toBe(true);
      }
    });
  }

  it("finds a process API by its import or a bare call, never a member call on an injected seam", () => {
    for (const text of [
      'import { spawn } from "node:child_process";',
      'const { Worker } = await import("node:worker_threads");',
      'spawn("sh", ["-c", "x"]);',
      "const out = exec(command);",
    ]) {
      expect(PROCESS_API.test(text), text).toBe(true);
    }
    expect(PROCESS_API.test("const result = await handle.exec(command, request);")).toBe(false);
  });
});
