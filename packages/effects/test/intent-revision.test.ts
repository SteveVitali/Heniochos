// T94n.7a AC2 (D-T68-5; D-T94n.2a-1; ADR-358): `effects.effect.intended` revision 2. The gate writes
// it, with the call's stored preview and the provider's tool-call id in `surface`, only through
// `beginWithPreview` on a gate it built; every other intent stays at revision 1. Each reader reads
// both revisions alike.
import { readFileSync } from "node:fs";
import {
  type JsonSchema,
  type RunRef,
  digest,
  normalizeSchema,
  validator,
} from "@heniochos/contracts";
import type { EffectGate } from "@heniochos/contracts/run";
import {
  EFFECT_EVENT_SCHEMAS,
  EFFECT_INTENT_REVISION,
  type EffectTable,
  beginWithPreview,
  foldEvent,
  stateOf,
} from "@heniochos/effects";
import { inspect } from "@heniochos/effects/replay";
import { checkJoinKeys } from "@heniochos/ledger";
import { describe, expect, it } from "vitest";
import { PRODUCERS, cref, gateRig, proposal, spec } from "./fixtures/gate.fixture.js";
import { actions, memoryWorld, revalidator } from "./fixtures/recovery.fixture.js";

const INTENDED = "effects.effect.intended";
const DECIDED = "authority.decision.recorded";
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
const value = <T>(r: { ok: boolean; value?: T; error?: { code: string; reason?: string } }): T => {
  if (!r.ok) {
    throw new Error(`refused: ${r.error?.code} (${r.error?.reason})`);
  }
  return r.value as T;
};
const plain = (v: unknown) => JSON.parse(JSON.stringify(v)) as Record<string, unknown>;
/** One call begun at revision 2 with `id`, then one through `gate.begin`, on a fresh rig under `verdict`. */
async function begun(id: string, verdict: "permit" | "deny" | "ask" = "permit") {
  const r = await gateRig({ verdict });
  const gate = r.gate();
  value(await beginWithPreview(gate, proposal(spec()), r.context, id));
  value(await gate.begin(proposal(spec(), cref("b")), r.context));
  const [two, one] = await r.events([INTENDED]);
  return { r, two: two as NonNullable<typeof two>, one: one as NonNullable<typeof one> };
}

describe("effects.effect.intended revision 2 (D-T68-5; D-T94n.2a-1; ADR-358)", () => {
  it("names its committed revision-2 schema by id and digest, beside the revision-1 table", () => {
    const committed = schemaOf(EFFECT_INTENT_REVISION.id);
    expect([
      (committed as { $id: string }).$id,
      (digest(committed) as { value: string }).value,
    ]).toEqual([EFFECT_INTENT_REVISION.id, EFFECT_INTENT_REVISION.digest]);
    expect(EFFECT_EVENT_SCHEMAS[INTENDED].id).toBe("heniochos/effect-intended@1");
  });

  it("commits revision 2 with the preview and the call's id in surface, in its decision's group; gate.begin still commits revision 1", async () => {
    const { r, two, one } = await begun("toolu_1");
    const body = plain(two.payload);
    expect(two.schema).toEqual(EFFECT_INTENT_REVISION);
    expect(body).toMatchObject({
      correlationId: "e1",
      preview: plain(cref("f")),
      surface: { toolCallId: "toolu_1" },
    });
    expect(check(EFFECT_INTENT_REVISION.id)(body).ok).toBe(true);
    expect(check(EFFECT_EVENT_SCHEMAS[INTENDED].id)(body).ok).toBe(false);
    expect(checkJoinKeys(body, two.scope)).toEqual([]);
    expect((await r.groups()).slice(0, 2)).toEqual([
      [INTENDED, DECIDED],
      [INTENDED, DECIDED],
    ]);
    const first = plain(one.payload);
    expect([one.schema, Object.hasOwn(first, "preview"), Object.hasOwn(first, "surface")]).toEqual([
      EFFECT_EVENT_SCHEMAS[INTENDED],
      false,
      false,
    ]);
    expect(check(EFFECT_EVENT_SCHEMAS[INTENDED].id)(first).ok).toBe(true);
  });

  it("settles a deny in the intent's group", async () => {
    const { r, two } = await begun("toolu_1", "deny");
    expect(two.schema).toEqual(EFFECT_INTENT_REVISION);
    expect((await r.groups())[0]).toEqual([INTENDED, DECIDED, "effects.effect.settled"]);
  });

  it("leaves out an id equal to the intent's own slot, so the group commits with the preview and no surface", async () => {
    const { two } = await begun("e1");
    const body = plain(two.payload);
    expect([two.schema, body.preview, Object.hasOwn(body, "surface")]).toEqual([
      EFFECT_INTENT_REVISION,
      plain(cref("f")),
      false,
    ]);
    // Kept, the id would be the store's refusal: a provider identifier reused as the body's join key.
    const kept = checkJoinKeys({ ...body, surface: { toolCallId: "e1" } }, two.scope);
    expect(kept.map((x) => x.code)).toEqual(["provider_id_as_join_key"]);
  });

  it("is read by the fold, inspect and recovery alike under both revisions", async () => {
    const { r } = await begun("toolu_1", "ask");
    const table: EffectTable = new Map();
    for (const e of await r.events()) {
      foldEvent(table, e as never);
    }
    const run = r.writer.run as RunRef;
    expect(
      [1, 2].map((n) => {
        const rec = table.get(n);
        return [rec?.intent?.tool.id, rec && stateOf(rec, false)];
      }),
    ).toEqual([
      ["acme-send", "pending_approval"],
      ["acme-send", "pending_approval"],
    ]);
    const view = value(
      await inspect(
        {
          reader: r.ledger.reader,
          verify: () => r.ledger.verify({ kind: "run", ref: run } as never),
        },
        run,
      ),
    );
    expect(view.effects.map((v) => [v.effect.ordinal, v.state, v.outcome.kind])).toEqual([
      [1, "pending_approval", "unknown"],
      [2, "pending_approval", "unknown"],
    ]);
    const leased = await r.acquire(2, [...PRODUCERS, { part: "sandbox" }]);
    const gate = r.gate({}, { lease: leased.lease, revalidator: revalidator() }, leased.writer);
    const report = value(
      await gate.recover({
        takeover: leased.resumed,
        placements: ["placement-1"] as never,
        context: r.context,
        actions: actions(memoryWorld(), () => "X"),
      }),
    );
    expect(report.effects.map((x) => [x.effect, x.action, x.state])).toEqual([
      [1, "leave_pending", "pending_approval"],
      [2, "leave_pending", "pending_approval"],
    ]);
  });

  it("refuses a gate effects did not build, appending nothing", async () => {
    const r = await gateRig();
    const foreign = { ...r.gate() } as EffectGate;
    const refused = await beginWithPreview(foreign, proposal(spec()), r.context, "toolu_1");
    expect(refused.ok ? "ok" : refused.error.code).toBe("gate_unknown");
    expect(await r.events([INTENDED])).toEqual([]);
  });
});
