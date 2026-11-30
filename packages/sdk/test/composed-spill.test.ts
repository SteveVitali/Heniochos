import "./no-network.js";
// T94e's spill revision on the composed run (D-T69-5's settle clause; ADR-304): an output over a
// built-in's budget is stored once and bound to the run's next `out` handle, its ordinal folded from the
// ledger over `HANDLE_TABLE`, and the binding commits in its settle's group as
// `effects.effect.settled` revision 2. Fake credentials only; every root is temporary.
import type { EventEnvelope } from "@heniochos/contracts";
import { HANDLE_TABLE, type HandleTable } from "@heniochos/context";
import { referenceCodingDefinition } from "@heniochos/sdk";
import { describe, expect, it } from "vitest";
import { BIG, MODEL, composed, install, ofKind, runScripted } from "./composed-support.js";

const kinds = referenceCodingDefinition({ model: MODEL }).plan.components.map(
  (c) => c.declaration.kind,
);
const big = (n: number) => async () => ({
  kind: "completed",
  completion: {
    environment: { placement: "p", exposures: [], names: [], credentialNames: [] },
    exit: { kind: "code", code: 0 },
    ms: 1,
  },
  stdout: new Blob([String(n).repeat(40_000)]).stream(),
  stderr: new Blob([]).stream(),
});
/** The handles `events` bind, as the handle table folds them. */
const folded = (events: readonly EventEnvelope[]) => {
  let table: HandleTable | undefined;
  for (const e of events) {
    table = HANDLE_TABLE.apply(e, table) ?? table;
  }
  return Object.keys(table?.bound ?? {});
};

describe("the spill revision on the composed run (AC6)", () => {
  it("binds two spills of one run to out:1 then out:2, each in its own settle's group at revision 2, which the handle table folds; a settle without its binding fails the fold", async () => {
    const k = await composed("spills");
    install(k.w, kinds);
    let n = 0;
    const r = await runScripted(
      k,
      60,
      [
        [{ tool: "shell", id: "toolu_1", input: { argv: [BIG] } }],
        [{ tool: "shell", id: "toolu_2", input: { argv: [BIG] } }],
      ],
      { backend: { programs: { [BIG]: () => big((n += 1))() } } },
    );
    expect(r.exit?.outcome).toMatchObject({ kind: "completed" });
    const events = r.events ?? [];
    const spilled = ofKind(events, "effects.effect.settled").filter(
      (e) => "spill" in (e.payload as object),
    );
    expect(spilled.map((e) => (e.schema as { id: string }).id)).toEqual([
      "heniochos/effect-settled@2",
      "heniochos/effect-settled@2",
    ]);
    const ids = spilled.map((e) =>
      (e.payload as { spill: { id: { kind: string; ordinal: number } }[] }).spill.map(
        (b) => `${b.id.kind}:${b.id.ordinal}`,
      ),
    );
    expect(ids).toEqual([["out:1"], ["out:2"]]);
    // Each binding is in its own settle's commit group, after that call's intent.
    for (const e of spilled) {
      const intent = ofKind(events, "effects.effect.intended").find(
        (x) => x.scope?.effect === e.scope?.effect,
      );
      expect(intent && intent.seq < e.seq).toBe(true);
    }
    expect(folded(events)).toEqual(["out:1", "out:2"]);
    // Every other settle of the run stays at revision 1.
    const plain = ofKind(events, "effects.effect.settled").filter(
      (e) => !("spill" in (e.payload as object)),
    );
    expect(
      plain.every((e) => (e.schema as { id: string }).id === "heniochos/effect-settled@1"),
    ).toBe(true);
    // The mutant: the same settles without their bindings bind no handle.
    const unbound = events.map((e) =>
      e.kind === "effects.effect.settled" && "spill" in (e.payload as object)
        ? ({
            ...e,
            payload: { ...(e.payload as object), spill: undefined },
          } as unknown as EventEnvelope)
        : e,
    );
    expect(folded(unbound)).toEqual([]);
  });
});
