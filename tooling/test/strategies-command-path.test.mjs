// T90a deliverable 6 (ADR-288; the operator's addendum 17, "Restore K1's `any` (Recommended)"), over
// the built packages: `verify-retry` around `tool-loop`, selected by data, declares K1's `tools: any`.
// Built through the exported `commandWorld` (`kernel-run.mjs`) over `createKernelFromAssembly`, with
// verify's real completion gate, testkit's sandbox fake as the run's `ExecHandle` and its probe fake
// behind the admission seam. Under a `full` probe the command runs through the permit's handle and the
// run completes `submitted`; under a `none` probe the first exec call ends the run
// `refused/enforcement_unavailable` and no command runs. The kernel has no strategies edge, and the
// strategies no kernel edge, so the parts first meet here.
import { describe, expect, it } from "vitest";
import { COMMAND, commandWorld } from "./kernel-run.mjs";

const TERMINAL = /^ledger\.run\.(completed|failed|cancelled|budget_exhausted|refused)$/u;
const kindsOf = async (w, r) => (await w.events(r.run)).map((e) => e.kind);

describe("the C0 strategies' command path (T90a AC6; ADR-288)", () => {
  it("Run A: under a full probe, `verify-retry` around `tool-loop` runs its command through the permit's handle and completes submitted", async () => {
    const w = await commandWorld();
    expect(w.binding).toMatchObject({ id: "@heniochos/strategies#VerifyRetry", version: "0.1.0" });
    const r = await w.run(41);
    expect(r.exit).toMatchObject({
      kind: "ended",
      outcome: {
        kind: "completed",
        reason: "submitted",
        verification: { required: true, status: "passed" },
      },
    });
    // The one command reached the sandbox fake under the permit's own Authorization.
    expect(w.seen.map((s) => s.command)).toEqual([COMMAND]);
    expect(w.permits).toHaveLength(1);
    expect(w.permits[0].exec).toBeDefined();
    expect(w.seen[0].request.authorization).toEqual(w.permits[0].authorization);
    expect(w.probe.probed).toHaveLength(1);
    const kinds = await kindsOf(w, r);
    expect(kinds.filter((k) => TERMINAL.test(k))).toEqual(["ledger.run.completed"]);
    expect(kinds).toContain("verify.task.verdict");
  });

  it("Run B: under a probe at none, the first exec call ends the run refused/enforcement_unavailable, with no command run", async () => {
    const w = await commandWorld({ probe: "none" });
    const r = await w.run(42);
    expect(r.exit).toMatchObject({
      kind: "ended",
      outcome: {
        kind: "refused",
        by: "sandbox",
        reason: "enforcement_unavailable",
        cause: "infrastructure",
      },
      refusal: { code: "enforcement_unavailable" },
    });
    expect([w.seen, w.permits, w.model.requests.length]).toEqual([[], [], 1]);
    const kinds = await kindsOf(w, r);
    expect(kinds).toContain("ledger.run.started");
    expect(kinds.slice(-2)).toEqual(["ledger.turn.closed", "ledger.run.refused"]);
  });
});
