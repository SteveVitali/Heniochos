import "./no-network.js";
// Worker ruling 2 for T94g, point 2 (ADR-309): the calls the kernel rejects itself reach the plane.
// `ToolPlane.rejected` is handed each truncated call's `truncated_arguments` and each malformed call's
// `unparseable` before its outcome reaches the history, so a composition can record it. The
// mode-filtered `unknown_tool` case is `wiring.test.ts`'s. Without the member, a run is as before.
// Each case was red at T94g's base (ac6d098), where the member did not exist.
import type { CallOutcome } from "@heniochos/contracts/harness";
import { describe, expect, it } from "vitest";
import type { ToolPlane } from "../src/index.js";
import { type Turn, kinds, plane, rig, runKernel } from "./support.js";

type Handed = Parameters<NonNullable<ToolPlane["rejected"]>>;
/** Runs `turns` over the stand-in plane, with `rejected` bound or not, logging each hand-over and each projection's history. */
async function run(turns: readonly Turn[], bound: boolean) {
  const log: string[] = [];
  const handed: Handed[] = [];
  const base = plane();
  const tools: ToolPlane = bound
    ? {
        ...base,
        rejected: (call, outcome) => {
          handed.push([call, outcome]);
          log.push(`rejected:${(outcome as { rejection?: string }).rejection ?? "?"}`);
        },
      }
    : base;
  const r = await rig(turns, {
    tools,
    project: (v) => {
      log.push(`project:${v.history.flatMap((s) => s.outcomes).length}`);
      return { system: [], messages: [] } as never;
    },
  });
  const { exit } = await runKernel(r);
  return { r, exit, log, handed, base };
}
const rejected = (rejection: string): CallOutcome =>
  ({ kind: "rejected", rejection, errors: [] }) as unknown as CallOutcome;

describe("the calls the kernel rejects itself reach the plane (ADR-309)", () => {
  it("hands a truncated call's truncated_arguments to the plane, with no directive, before the next request", async () => {
    const { exit, log, handed, base } = await run(
      [{ calls: ["write"], stop: "max_tokens" }, { text: "fine" }],
      true,
    );
    expect(exit).toMatchObject({ kind: "ended", outcome: { kind: "completed" } });
    expect(log).toEqual(["project:0", "rejected:truncated_arguments", "project:1"]);
    const [[call, outcome] = []] = handed;
    expect(outcome).toEqual(rejected("truncated_arguments"));
    expect(call).toMatchObject({ tool: "write", proposed: { call: "c1-0", name: "write" } });
    expect(call?.at).toMatchObject({ turn: 1, step: 1 });
    expect(call?.directive).toBeUndefined();
    expect(base.proposedEffects).toEqual([]);
  });

  it("hands a malformed call's unparseable to the plane, never proposed, before the next request", async () => {
    const { exit, log, handed, base } = await run(
      [{ calls: ["read"], malformed: true }, { text: "done" }],
      true,
    );
    expect(exit).toMatchObject({ kind: "ended", outcome: { kind: "completed" } });
    expect(log).toEqual(["project:0", "rejected:unparseable", "project:1"]);
    const [[call, outcome] = []] = handed;
    expect(outcome).toEqual(rejected("unparseable"));
    expect(call).toMatchObject({ tool: "read", directive: { kind: "dispatch" } });
    expect(base.proposedEffects).toEqual([]);
  });

  it("changes nothing without the member: the same records and exits", async () => {
    for (const turns of [
      [{ calls: ["write"], stop: "max_tokens" }, { text: "fine" }],
      [{ calls: ["read"], malformed: true }, { text: "done" }],
    ] as Turn[][]) {
      const absent = await run(turns, false);
      const bound = await run(turns, true);
      expect(absent.exit).toEqual(bound.exit);
      expect(kinds(absent.r)).toEqual(kinds(bound.r));
      expect(absent.log.filter((l) => l.startsWith("project:"))).toEqual(
        bound.log.filter((l) => l.startsWith("project:")),
      );
    }
  });
});
