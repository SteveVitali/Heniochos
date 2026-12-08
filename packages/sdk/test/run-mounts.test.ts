import "./no-network.js";
// T94n.5 deliverable 3 at the unit layer (REQ-DX-110 as a part; ADR-352): the run's mount table keeps each
// script-holding skill's mount, by its tree digest, with its outcome, materialised or refused with its
// code; and recovery's predicate gives a `workspace.materialize` intent a step only when its stored `root`
// is the workspace's, so a skill mount's in doubt has none and the table refuses it (AC5).
import type { ContentRef, Digest, RunRef } from "@heniochos/contracts";
import type { EffectIntendedBody } from "@heniochos/contracts/run";
import { MATERIALIZE_TOOL } from "@heniochos/sandbox";
import { describe, expect, it } from "vitest";
import { createMountTable } from "../src/defaults/mount-table.js";
import {
  type MaterializeInputs,
  copiesWorkspace,
  materializeStep,
} from "../src/defaults/run-parts.js";

const H = (c: string) => `sha256:${c.repeat(64)}` as Digest;
const RUN = { scope: {}, run: "0190a1b2-c3d4-7e5f-8a9b-0c1d2e3f4a95" } as unknown as RunRef;
const WORKSPACE = "/fixture/workspace";
const MOUNT = `/fixture/home/.heniochos/temp/skills/${"a".repeat(32)}/${"b".repeat(64)}`;
const INTENT = {
  tool: { id: MATERIALIZE_TOOL, version: "1" },
  args: { digest: H("c") } as unknown as ContentRef,
  delivery: { argsDigest: H("d"), class: "idempotent" },
  timeoutMs: 60_000,
} as unknown as EffectIntendedBody;
/** The rebuild `composed-run.ts` applies to a recorded `workspace.materialize` intent. */
const stepFor = (inputs: MaterializeInputs, args: unknown) =>
  copiesWorkspace(inputs, args) ? materializeStep(inputs, 1, INTENT) : undefined;

describe("the run's mount table (T94n.5 AC3)", () => {
  it("keeps a materialised and a refused mount, each by its tree digest", () => {
    const table = createMountTable();
    table.record({ mount: `${MOUNT}`, tree: H("b"), outcome: { state: "materialized" } });
    table.record({
      mount: `${MOUNT}-2`,
      tree: H("e"),
      outcome: { state: "refused", code: "workspace_partial" },
    });
    expect([table.get(H("b")), table.get(H("e")), table.get(H("f"))]).toEqual([
      { mount: MOUNT, tree: H("b"), outcome: { state: "materialized" } },
      {
        mount: `${MOUNT}-2`,
        tree: H("e"),
        outcome: { state: "refused", code: "workspace_partial" },
      },
      undefined,
    ]);
  });
});

describe("recovery's check of a materialisation in doubt (T94n.5 AC5)", () => {
  it("gives a skill mount's intent no step, and the workspace's own intent the workspace's step", () => {
    const inputs = {
      run: RUN,
      workspace: { manifest: {}, root: WORKSPACE },
    } as unknown as MaterializeInputs;
    expect(stepFor(inputs, { root: MOUNT, mode: "copy" })).toBeUndefined();
    expect(stepFor(inputs, undefined)).toBeUndefined();
    const own = stepFor(inputs, { root: WORKSPACE, mode: "copy" });
    expect(own?.presented).toMatchObject({
      effect: { run: RUN, ordinal: 1 },
      origin: "kernel",
      requirements: [{ kind: "fs.write", scope: { mode: "modify" } }],
    });
    // A run with no workspace has no step for either.
    expect(stepFor({ run: RUN } as unknown as MaterializeInputs, { root: WORKSPACE })).toBe(
      undefined,
    );
  });
});
