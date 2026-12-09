import "./no-network.js";
// T94o's AC4 (ADR-365): the eval path maps a case's protected tests to its test command's
// `oracleFiles`, so each eval subject is strong (ADR-359). Over the eval world's fixture backend,
// whose placements list the cases' tests; `@heniochos/verify`'s `createTestCommand` is wrapped to
// keep each config and its placement.
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import type * as Verify from "@heniochos/verify";
import { describe, expect, it, vi } from "vitest";
import { PLACEMENT } from "./composed-support.js";
import { CASES, caseRun, evalWorld } from "./eval-support.js";
import { ORACLE } from "./strong-support.js";

const m = vi.hoisted(() => ({ commands: [] as [Verify.TestCommandConfig, string][] }));
vi.mock("@heniochos/verify", async (original) => {
  const v = await original<typeof Verify>();
  const createTestCommand: typeof v.createTestCommand = (config, deps) => (
    m.commands.push([config, deps.exec.placement]),
    v.createTestCommand(config, deps)
  );
  return { ...v, createTestCommand };
});
const sha = (b: Uint8Array | undefined) =>
  `sha256:${createHash("sha256")
    .update(b ?? "")
    .digest("hex")}`;

describe("the eval path's oracle mapping (T94o AC4)", () => {
  it("declares the case's tests by their bytes' digests and runs the command on the oracle's placement", async () => {
    const e = await evalWorld("eval-oracle");
    const r = await caseRun(e, "cell-oracle");
    // Each entry's digest is over the bytes the materialiser wrote, read back from the subject's
    // workspace.
    const entries = Object.keys(CASES[0]?.tests.files ?? {}).map((path) => ({
      path,
      digest: sha(readFileSync(`${r.root}/${path}`)),
    }));
    expect(m.commands).not.toEqual([]);
    for (const [config, placement] of m.commands) {
      expect(config.oracleFiles).toEqual({ root: r.root, entries });
      expect(placement).toBe(ORACLE);
    }
    // The oracle placement's listing, which the protection check reads, holds each entry intact.
    for (const { path, digest } of entries) {
      expect(sha(e.b.files.get(ORACLE)?.get(path))).toBe(digest);
    }
    expect(r.probed).toEqual([PLACEMENT, ORACLE]);
    expect(r.end).toEqual({ required: true, status: "passed" });
  }, 300_000);
});
