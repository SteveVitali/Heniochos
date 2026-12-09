import "./no-network.js";
// AC4's mutant (T94o; ADR-365): `caseOracle` answers no `oracleFiles`, so the subject is not
// strong. The case's reads then fail: no `oracleFiles`, no oracle placement admitted, the command
// on the subject's.
import type * as Verify from "@heniochos/verify";
import { describe, expect, it, vi } from "vitest";
import { PLACEMENT } from "./composed-support.js";
import { caseRun, evalWorld } from "./eval-support.js";

const m = vi.hoisted(() => ({ commands: [] as [Verify.TestCommandConfig, string][] }));
vi.mock("@heniochos/verify", async (original) => {
  const v = await original<typeof Verify>();
  const createTestCommand: typeof v.createTestCommand = (config, deps) => (
    m.commands.push([config, deps.exec.placement]),
    v.createTestCommand(config, deps)
  );
  return { ...v, createTestCommand };
});
vi.mock("../dist/defaults/eval-oracle.js", () => ({ caseOracle: () => ({}) }));

describe("AC4's mutant: the mapping dropped (T94o)", () => {
  it("declares no oracle files, admits no oracle placement and runs the command on the subject's", async () => {
    const r = await caseRun(await evalWorld("eval-oracle-mutant"), "cell-oracle-mutant");
    expect(m.commands).not.toEqual([]);
    for (const [config, placement] of m.commands) {
      expect(config.oracleFiles).toBeUndefined();
      expect(placement).toBe(PLACEMENT);
    }
    expect(r.probed).toEqual([PLACEMENT]);
  }, 300_000);
});
