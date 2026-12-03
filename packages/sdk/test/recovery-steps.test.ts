import "./no-network.js";
// T94n worker ruling 1, point 3 (ADR-335; D-T48-3): the action table's step for a materialisation in doubt,
// driven at its binding without a composed resume. A composed run stopped inside its start's copy is never
// resumed at C0 (ADR-319 decision 9; `composed-materialize-resume.test.ts`), so the step is shown here: it is
// presented as the hook proposed it, over the intent's stored arguments, and re-executed through
// `rematerialize` over the hook's own inputs, from an empty staging directory, into a temporary root. The
// copy is host-side (`sandbox`'s attempt), so the handle stands in for the placement's session and admission.
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import type { ContentRef, Digest, RunRef } from "@heniochos/contracts";
import type { DispatchPermit, EffectIntendedBody } from "@heniochos/contracts/run";
import { MATERIALIZE_TOOL, loadWorkspaceManifest } from "@heniochos/sandbox";
import { afterEach, describe, expect, it } from "vitest";
import { type MaterializeInputs, materializeStep } from "../src/defaults/run-parts.js";

const H = (c: string) => `sha256:${c.repeat(64)}` as Digest;
const RUN = { scope: { deployment: "d", tenant: "t", store: "s", storeEpoch: 0 }, run: "r-1" };
const SESSION = { backend: "macos", provider: "fixture", run: RUN, placement: "exec-1" };
const SEED = "seeded by the copy\n";
const roots: string[] = [];
afterEach(() => roots.splice(0).forEach((r) => rmSync(r, { recursive: true, force: true })));

describe("the materialise step at its binding (worker ruling 1 for T94n, point 3)", () => {
  it("presents the intent's stored arguments and re-executes the copy through rematerialize over the hook's inputs", async () => {
    const tmp = mkdtempSync(join(tmpdir(), "t94n-step-"));
    roots.push(tmp);
    const manifest = loadWorkspaceManifest({
      schema: "heniochos/workspace-manifest@1",
      entries: { "seed.txt": { kind: "file", content: { text: SEED } } },
    });
    if (!manifest.ok) {
      throw new Error(JSON.stringify(manifest.error));
    }
    const facts: { kind: string; body: { key?: string } }[] = [];
    const inputs: MaterializeInputs = {
      run: RUN as unknown as RunRef,
      workspace: { manifest: manifest.value, root: join(tmp, "workspace") },
      handle: async () =>
        ({ open: async () => SESSION, admission: { placement: SESSION.placement } }) as never,
      gate: () => ({}) as never,
      record: () =>
        (async (fact: (typeof facts)[number]) => (facts.push(fact), { hash: H("f") })) as never,
      reader: {} as never,
      context: () => ({}) as never,
      capture: async () => ({ digest: H("c") }) as unknown as ContentRef,
    };
    const intent = {
      tool: { id: MATERIALIZE_TOOL, version: "1" },
      args: { digest: H("a") },
      delivery: { argsDigest: H("a"), class: "idempotent" },
    } as unknown as EffectIntendedBody;
    const step = materializeStep(inputs, 3, intent);
    expect(step?.presented).toMatchObject({
      effect: { ordinal: 3 },
      args: intent.args,
      argsDigest: H("a"),
      requirements: [{ kind: "fs.write" }],
    });
    const stop = new AbortController().signal;
    const outcome = await step?.execute({
      effect: 3,
      attempt: 2,
      signal: stop,
      kill: stop,
    } as unknown as DispatchPermit);
    expect(outcome).toMatchObject({ kind: "ok", tool: MATERIALIZE_TOOL });
    expect(readFileSync(join(tmp, "workspace", "seed.txt"), "utf8")).toBe(SEED);
    expect(facts.map((f) => f.kind)).toEqual(["materialized"]);
    expect(
      materializeStep({ ...inputs, workspace: undefined } as never, 3, intent),
    ).toBeUndefined();
  });
});
