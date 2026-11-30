// T94e (D-T69-5's settle clause; ADR-304): `effects.effect.settled` revision 2. The gate's settle
// writes revision 2, with the call's spill bindings inline, only through `settleWithSpill` with
// bindings; every other settle stays at revision 1. Each reader reads both revisions alike.
import { readFileSync } from "node:fs";
import {
  type ContentRef,
  type JsonSchema,
  type RunRef,
  digest,
  normalizeSchema,
  validator,
} from "@heniochos/contracts";
import type { HandleBinding } from "@heniochos/contracts/harness";
import type { EffectGate, EffectOutcome } from "@heniochos/contracts/run";
import {
  EFFECT_EVENT_SCHEMAS,
  EFFECT_SETTLE_REVISION,
  type EffectTable,
  foldEvent,
  settleWithSpill,
  stateOf,
} from "@heniochos/effects";
import { describe, expect, it } from "vitest";
import { cref, gateRig, proposal, spec } from "./fixtures/gate.fixture.js";

const SETTLED = "effects.effect.settled";
const schemaOf = (id: string) =>
  JSON.parse(
    readFileSync(
      new URL(
        `../../contracts/schemas/${id.slice("heniochos/".length, id.lastIndexOf("@"))}.${id.slice(id.lastIndexOf("@") + 1)}.json`,
        import.meta.url,
      ),
      "utf8",
    ),
  ) as JsonSchema;
const check = (id: string) =>
  ((n) => (n.ok ? validator(n.value) : () => ({ ok: false })))(normalizeSchema(schemaOf(id)));
const ok = (tool = "acme-send"): EffectOutcome =>
  ({ kind: "ok", tool, result: { content: cref("7"), label: cref("8") } }) as EffectOutcome;
const value = <T>(r: { ok: boolean; value?: T; error?: { code: string } }): T => {
  if (!r.ok) {
    throw new Error(`refused: ${r.error?.code}`);
  }
  return r.value as T;
};
/** An `out` handle bound to a stored blob, as `context`'s `bindHandles` builds one. */
const binding = (run: RunRef, ordinal: number, content: ContentRef = cref("c")): HandleBinding =>
  ({
    id: { kind: "out", ordinal },
    lineage: "lineage-1",
    origin: run,
    introduced: { event: { run, seq: 1, hash: `sha256:${"1".repeat(64)}` }, item: 1 },
    at: { epoch: 0 },
    content,
  }) as unknown as HandleBinding;
/** One irreversible call begun, dispatched and settled on a fresh rig, with `spill` when given. */
async function settled(spill?: (run: RunRef) => readonly HandleBinding[]) {
  const r = await gateRig();
  const gate = r.gate();
  const t = value(await gate.begin(proposal(spec()), r.context, { immediate: true }));
  const p = value(await gate.dispatch(t));
  const s = spill
    ? await settleWithSpill(gate, p.effect, ok(), spill(r.writer.run as RunRef))
    : await gate.settle(p.effect, ok());
  value(s);
  const [e] = await r.events([SETTLED]);
  return { r, event: e as NonNullable<typeof e> };
}

describe("effects.effect.settled revision 2 (D-T69-5; ADR-304)", () => {
  it("names its committed revision-2 schema by id and digest, beside the revision-1 table", () => {
    const committed = schemaOf(EFFECT_SETTLE_REVISION.id);
    expect([
      (committed as { $id: string }).$id,
      (digest(committed) as { value: string }).value,
    ]).toEqual([EFFECT_SETTLE_REVISION.id, EFFECT_SETTLE_REVISION.digest]);
    expect(EFFECT_EVENT_SCHEMAS[SETTLED].id).toBe("heniochos/effect-settled@1");
  });

  it("writes revision 2 with the bindings inline for a call given bindings, valid against its schema", async () => {
    const { event } = await settled((run) => [binding(run, 1), binding(run, 2, cref("d"))]);
    const body = JSON.parse(JSON.stringify(event.payload)) as { spill?: unknown[] };
    expect(event.schema).toEqual(EFFECT_SETTLE_REVISION);
    expect(body.spill?.length).toBe(2);
    expect(check(EFFECT_SETTLE_REVISION.id)(body).ok).toBe(true);
    expect(check(EFFECT_EVENT_SCHEMAS[SETTLED].id)(body).ok).toBe(false);
  });

  it("writes revision 1 for a call given none, through the gate or with an empty list", async () => {
    for (const spill of [undefined, () => []]) {
      const { event } = await settled(spill);
      expect(event.schema).toEqual(EFFECT_EVENT_SCHEMAS[SETTLED]);
      const body = JSON.parse(JSON.stringify(event.payload)) as Record<string, unknown>;
      expect(Object.hasOwn(body, "spill")).toBe(false);
      expect(check(EFFECT_EVENT_SCHEMAS[SETTLED].id)(body).ok).toBe(true);
    }
  });

  it("is read by the fold alike under both revisions", async () => {
    const two = await settled((run) => [binding(run, 1)]);
    const one = await settled();
    for (const { r } of [two, one]) {
      const table: EffectTable = new Map();
      for (const e of await r.events()) {
        foldEvent(table, e as never);
      }
      const rec = table.get(1);
      expect([rec?.settled?.outcome.kind, rec && stateOf(rec, false)]).toEqual(["ok", "settled"]);
    }
  });

  it("refuses a gate effects did not build, and settles once: a second settle with bindings is refused", async () => {
    const r = await gateRig();
    const gate = r.gate();
    const t = value(await gate.begin(proposal(spec()), r.context, { immediate: true }));
    const p = value(await gate.dispatch(t));
    const run = r.writer.run as RunRef;
    const foreign = { ...gate } as EffectGate;
    const refused = await settleWithSpill(foreign, p.effect, ok(), [binding(run, 1)]);
    expect(refused.ok ? "ok" : refused.error.code).toBe("gate_unknown");
    value(await settleWithSpill(gate, p.effect, ok(), [binding(run, 1)]));
    const again = await settleWithSpill(gate, p.effect, ok(), [binding(run, 2)]);
    expect(again.ok ? "ok" : again.error.code).toBe("effect_settled");
    expect((await r.events([SETTLED])).length).toBe(1);
  });
});
