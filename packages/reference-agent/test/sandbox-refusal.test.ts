import "./no-network.js";
// T95c AC3 (REQ-DX-328's "no unenforced fallback"; ADR-373): an unenforceable sandbox is refused,
// never run around. Over T95a.1's composed world with T95b's options, a `partial` probe (the network
// unenforced) and a `none` probe, each in its own world, make the run's admission refuse
// `enforcement_unavailable`: authority's `checkEnforceability` finds each dimension the probe does
// not enforce, and the kernel ends the run `sandbox.probe_none`. Each case sets `check` and scripts
// the turn's answer, so an admitted run would reach the validator's `CHECK`, and the fixture exec
// sees no command. The reference agent adds no check of its own, so it adds no fallback either.
// - **The control.** A `full` probe's run reaches `CHECK`, so the count reads a command that ran.
// - **The mutant** (made in authority's and the sandbox's built output, and reverted): every refusal
//   of the degraded probe skipped, so `CHECK` runs and the count is not zero.
// Each start goes through the world's `start()`, and each launch through its `run` binding, which
// gives it the task's test command (T95a.1's three facts).
import { describe, expect, it } from "vitest";
import { answer, composedWorld, recordsOf, sessionOf, until } from "./composed-world.js";

type Run = Parameters<typeof recordsOf>[1];
const ENDS = ["completed", "failed", "cancelled", "refused"].map((o) => `ledger.run.${o}`);

/** A coding run over a world whose probe is `level`: its records, and each command the exec ran. */
async function runAt(level: "full" | "partial" | "none") {
  const commands: unknown[] = [];
  const o = { check: true, commands, ...(level === "full" ? {} : { level }) };
  const e = await composedWorld(`probe-${level}`, [answer("done")], o).start();
  const started = await sessionOf(e).runs.start({
    operationId: `op-${level}`,
    definition: { tag: "coding" },
  } as never);
  if (started.kind !== "result" || started.value.class !== "success") {
    throw new Error(JSON.stringify(started));
  }
  const { run } = started.value.receipt.result as { readonly run: Run };
  await until(async () => (await recordsOf(e, run)).some((r) => ENDS.includes(r.kind)));
  return { records: await recordsOf(e, run), commands };
}

describe("an unenforceable sandbox over the composed world (AC3)", () => {
  it.each(["partial", "none"] as const)(
    "refuses a %s probe enforcement_unavailable at admission, and the exec sees no command",
    async (level) => {
      const { records, commands } = await runAt(level);
      expect(records.at(-1)).toMatchObject({
        kind: "ledger.run.refused",
        payload: {
          kind: "refused",
          by: "sandbox",
          reason: "enforcement_unavailable",
          cause: "infrastructure",
        },
      });
      expect(records.filter((r) => r.kind === "sandbox.probe.recorded")).toEqual([]);
      expect(commands).toEqual([]);
    },
  );

  it("counts the command a full probe's admitted run reaches: the validator's CHECK", async () => {
    const { records, commands } = await runAt("full");
    expect(records.at(-1)?.kind).toBe("ledger.run.completed");
    expect(commands.length).toBeGreaterThan(0);
  });
});
