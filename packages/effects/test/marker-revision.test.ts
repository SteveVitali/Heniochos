// T94d worker ruling 5 (ADR-303): `effects.effect.dispatched` revision 2. The gate's markers are
// written at revision 2, whose precondition admits a create's `absent` pre-image beside a digest, as
// `tools` models a mutation's pre-image; a stored revision-1 marker keeps its meaning, and the fold
// reads both revisions alike.
import { readFileSync } from "node:fs";
import { type JsonSchema, digest, normalizeSchema, validator } from "@heniochos/contracts";
import {
  EFFECT_EVENT_SCHEMAS,
  EFFECT_MARKER_REVISION,
  type EffectTable,
  foldEvent,
  markerDraft,
} from "@heniochos/effects";
import { describe, expect, it } from "vitest";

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
const POST = `sha256:${"b".repeat(64)}` as const;
const PRE = `sha256:${"a".repeat(64)}` as const;
const create = (schema: { id: string }) => {
  const d = markerDraft(1, {
    attempt: 1,
    fence: 1,
    deadline: "2026-11-30T00:00:00.000Z",
    precondition: { pre: "absent" as never, post: POST },
  });
  return { ...d, schema } as typeof d;
};

describe("effects.effect.dispatched revision 2 (T94d worker ruling 5)", () => {
  it("names its committed revision-2 schema by id and digest, beside the revision-1 table", () => {
    const committed = schemaOf(EFFECT_MARKER_REVISION.id);
    expect([
      (committed as { $id: string }).$id,
      (digest(committed) as { value: string }).value,
    ]).toEqual([EFFECT_MARKER_REVISION.id, EFFECT_MARKER_REVISION.digest]);
    expect(EFFECT_EVENT_SCHEMAS["effects.effect.dispatched"].id).toBe(
      "heniochos/effect-dispatched@1",
    );
  });

  it("writes every marker at revision 2, a create's absent pre-image valid against it", () => {
    const d = create(EFFECT_MARKER_REVISION);
    expect(markerDraft(1, { attempt: 1, fence: 1, deadline: "x" }).schema).toEqual(
      EFFECT_MARKER_REVISION,
    );
    expect(check(EFFECT_MARKER_REVISION.id)(JSON.parse(JSON.stringify(d.payload))).ok).toBe(true);
  });

  it("fails the schema case with a mutant that writes revision 1 for a create", () => {
    const d = create(EFFECT_EVENT_SCHEMAS["effects.effect.dispatched"]);
    expect(check(d.schema.id)(JSON.parse(JSON.stringify(d.payload))).ok).toBe(false);
  });

  it("keeps a revision-1 marker's meaning: a digest pair reads the same under both revisions, and the fold reads both alike", () => {
    const pair = { pre: PRE, post: POST };
    const body = {
      correlationId: "e1.a1",
      attempt: 1,
      fence: 1,
      round: 0,
      deadline: "2026-11-30T00:00:00.000Z",
      precondition: pair,
    };
    expect([
      check(EFFECT_EVENT_SCHEMAS["effects.effect.dispatched"].id)(body).ok,
      check(EFFECT_MARKER_REVISION.id)(body).ok,
    ]).toEqual([true, true]);
    const table: EffectTable = new Map();
    const intent = {
      kind: "effects.effect.intended",
      scope: { effect: 1 },
      payload: { correlationId: "e1", tool: { id: "write", version: "0.1.0" } },
    };
    for (const e of [
      intent,
      {
        kind: "effects.effect.dispatched",
        schema: EFFECT_EVENT_SCHEMAS["effects.effect.dispatched"],
        scope: { effect: 1 },
        payload: body,
      },
      {
        ...create(EFFECT_MARKER_REVISION),
        scope: { effect: 1 },
        payload: {
          ...(create(EFFECT_MARKER_REVISION).payload as object),
          attempt: 2,
          correlationId: "e1.a2",
        },
      },
    ]) {
      foldEvent(table, e as never);
    }
    expect(table.get(1)?.markers.map((m) => m.precondition)).toEqual([
      pair,
      { pre: "absent", post: POST },
    ]);
  });
});
