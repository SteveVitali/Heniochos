import "./no-network.js";
// T94d AC2 (deliverable 2; D-T68-5's and D-T65-5's output-check clauses; ADR-302): the kernel's
// `OutputCheck` on the composed run is `tools`' `createOutputCheck`, with no adapter, over the plan's
// schema store (`ComposedRunSeams.output.schemas`), the run's content writer and the resolved
// envelope's `validation.maxRepairAttempts`. The test definition is the reference agent's plan with one
// envelope value, `validation.finalOutput`, naming a fixture schema.
import { type JsonObject, digest } from "@heniochos/contracts";
import { type PublishedDefinition, referenceCodingDefinition } from "@heniochos/sdk";
import { describe, expect, it } from "vitest";
import { type Composed, MODEL, composed, install, runScripted } from "./composed-support.js";

const ANSWER: JsonObject = {
  type: "object",
  properties: { answer: { type: "integer" } },
  required: ["answer"],
  additionalProperties: false,
};
const REF = { id: "heniochos/t94d/answer@1", digest: (digest(ANSWER) as { value: string }).value };
/** The reference agent's plan with one envelope value: a declared final output, repaired at most `repairs` times. */
function finalOutput(repairs: number): PublishedDefinition {
  const d = referenceCodingDefinition({ model: MODEL });
  return {
    ...d,
    plan: {
      ...d.plan,
      bindings: {
        ...d.plan.bindings,
        envelope: {
          profile: "default@1",
          set: { validation: { finalOutput: REF, maxRepairAttempts: repairs } },
        },
      },
    },
  } as PublishedDefinition;
}
const schemas = { schemas: (ref: { id: string }) => (ref.id === REF.id ? ANSWER : undefined) };
/** A world of its own for each case: the worlds and their sidecar end with their test. */
async function world(label: string): Promise<Composed> {
  const k = await composed(label);
  install(
    k.w,
    finalOutput(1).plan.components.map((c) => c.declaration.kind),
  );
  return k;
}
const text = (t: string) => [{ text: t }];
/** The completed run's output, read back from the store. */
async function output(k: Composed, exit: { outcome?: Record<string, unknown> } | undefined) {
  const ref = (exit?.outcome as { result?: unknown } | undefined)?.result;
  const store = k.c.store();
  const c = store.ok && ref ? await store.value.ledger.reader.content(ref as never) : undefined;
  return c && "bytes" in c
    ? (JSON.parse(new TextDecoder().decode(c.bytes as Uint8Array)) as unknown)
    : c;
}

describe("the composed run's final-output check (AC2)", () => {
  it("types a declared final output by the bound check", async () => {
    const k = await world("output-typed");
    const r = await runScripted(k, 81, [text('{"answer": 42}')], {
      definition: finalOutput(1),
      seams: { output: schemas },
    });
    expect(r.exit?.outcome).toMatchObject({ kind: "completed" });
    expect(await output(k, r.exit)).toEqual({ answer: 42 });
  });

  it("repairs a repairable output within the bound, and at a bound of 0 leaves it invalid", async () => {
    const k = await world("output-repair");
    const repaired = await runScripted(k, 82, [text('{"answer": 42,}')], {
      definition: finalOutput(1),
      seams: { output: schemas },
    });
    expect(repaired.exit?.outcome).toMatchObject({ kind: "completed" });
    expect(await output(k, repaired.exit)).toEqual({ answer: 42 });
    const unrepaired = await runScripted(k, 83, [text('{"answer": 42,}')], {
      definition: finalOutput(0),
      seams: { output: schemas },
    });
    expect(unrepaired.exit?.outcome).not.toMatchObject({ kind: "completed" });
  });

  it("never accepts an output cut at max_tokens, and refuses a run declaring one with no output check", async () => {
    const k = await world("output-cut");
    const cut = await runScripted(k, 84, [{ blocks: text('{"answer": 42}'), stop: "max_tokens" }], {
      definition: finalOutput(1),
      seams: { output: schemas },
    });
    expect(cut.exit?.outcome).not.toMatchObject({ kind: "completed" });
    const unbound = await runScripted(k, 85, [text('{"answer": 42}')], {
      definition: finalOutput(1),
    });
    expect(unbound.exit?.outcome).toMatchObject({
      kind: "refused",
      reason: "unsupported_requirement",
    });
  });
});
