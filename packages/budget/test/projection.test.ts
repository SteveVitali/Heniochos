// T36 AC7 (REQ-OBS-327): the one public accounting projection carries every field the row lists; an
// unresolved value is typed unknown or missing, never zero; and the scopes are sets of disjoint original
// charge identities, the exclusive one inside the inclusive one (an exact expected view, and a seeded
// property test).
import {
  type RecordRef,
  type RunRef,
  type UInt,
  type Value,
  knownValue,
  missingValue,
  unknownValue,
} from "@heniochos/contracts";
import type { CostRecord, UsageRecord } from "@heniochos/contracts/model";
import type { FundingState, InFlightBound } from "@heniochos/contracts/run";
import { accountingProjection, createMemoryJournal } from "@heniochos/budget";
import { seededRandom } from "@heniochos/testkit";
import { describe, expect, it } from "vitest";
import {
  ACCOUNT,
  ACCOUNTING,
  H,
  OWNER,
  SCOPE,
  meterOver,
  op,
  reservation,
} from "./fixtures/meter.fixture.js";

const ref = { stream: { kind: "run", ref: OWNER }, seq: 1, hash: H("b") } as RecordRef;
const k = (n: string): Value<UInt> => knownValue("reported", n, [ref]);
const runOf = (n: number): RunRef =>
  n === 0 ? OWNER : ({ scope: SCOPE, run: `0190a1b2-c3d4-7e5f-8a9b-0c1d2e3f4a4${n}` } as RunRef);
const usage = (
  run: RunRef,
  charge: string,
  input: Value<UInt>,
  output: Value<UInt>,
  purpose = "main",
): UsageRecord =>
  ({
    schema: { id: "heniochos/usage@1", digest: H("a") },
    observationId: ref,
    channel: "provider",
    source: { observer: "model-1", participantClass: "native" },
    scope: { kind: "call", id: `call-${charge}`, epoch: k("1") },
    accumulation: "final",
    coverage: {
      complete: input.state === "known",
      missing: input.state === "known" ? [] : ["input"],
    },
    input: {
      total: input,
      uncached: input,
      cacheRead: k("0"),
      cacheWrite: k("0"),
      writesByTTL: [],
    },
    output: { total: output, reasoning: k("0"), text: output, other: k("0") },
    modalities: [],
    iterations: [],
    modifiers: { schema: { id: "heniochos/case@1", digest: H("c") }, digest: H("d") },
    attribution: {
      kind: "attempt",
      originalCharge: { scope: SCOPE, id: charge },
      attempt: { run, call: 1, attempt: 1 },
      purpose,
    },
    posting: "same-charge-only",
  }) as unknown as UsageRecord;
const served = {
  service: "served",
  servedFrom: { charge: { scope: SCOPE, id: "charge-src" }, event: ref },
} as unknown as CostRecord;

async function account(): Promise<{ funding: FundingState; exposure: InFlightBound }> {
  const m = meterOver(createMemoryJournal({ stream: ACCOUNTING }));
  await m.open(op(0));
  await m.reserve(reservation("res-1", { input_tokens: "100" }, 0), op(1));
  await m.reserve(reservation("res-2", { input_tokens: "50" }, 1), op(2));
  await m.hold(
    {
      account: ACCOUNT,
      reservation: "res-2" as never,
      cause: "lost-receipt",
      evidence: [ref],
      expectedRevision: 2,
    },
    op(3),
  );
  return {
    funding: (await m.view(ACCOUNT)) as FundingState,
    exposure: (await m.exposure(ACCOUNT)) as InFlightBound,
  };
}

describe("the public accounting projection (AC7)", () => {
  it("returns every REQ-OBS-327 field, with unknown typed unknown and the scopes disjoint", async () => {
    const a = await account();
    const lines = [
      { record: usage(OWNER, "c-1", k("100"), k("10")) },
      { record: usage(OWNER, "c-1", k("100"), k("10")) }, // a corroborating second observation of c-1
      {
        record: usage(OWNER, "c-2", unknownValue("suspect_zero", [ref]), k("5"), "compaction"),
        cost: served,
      },
      { record: usage(runOf(1), "c-3", k("7"), k("1")) },
    ];
    const p = accountingProjection({ ...a, run: OWNER, descendants: [runOf(1)], usage: lines });
    expect(p.ok).toBe(true);
    if (!p.ok) {
      return;
    }
    const v = p.value;
    expect(Object.keys(v).sort()).toEqual([
      "account",
      "balances",
      "exclusive",
      "inclusive",
      "reservations",
      "revision",
      "state",
    ]);
    expect(Object.keys(v.exclusive).sort()).toEqual([
      "charges",
      "known",
      "purposes",
      "runs",
      "totals",
      "unattributed",
      "unresolved",
    ]);
    expect(v.reservations).toMatchObject({
      reserved: { input_tokens: "150" },
      closure: { ledger_events: "12" },
      bound: { input_tokens: "150", ledger_events: "12" },
    });
    expect(v.reservations.held.map((h) => [h.reservation, h.cause])).toEqual([
      ["res-2", "outcome-unknown"],
    ]);
    expect(v.state).toBe("held");
    expect(v.balances.available.input_tokens).toBe("850");
    expect(
      v.exclusive.charges.map((c) => [
        c.charge.id,
        c.served?.id,
        c.purpose,
        c.basis["input.total"],
        c.coverage.complete,
      ]),
    ).toEqual([
      ["c-1", undefined, "main", "reported", true],
      ["c-2", "charge-src", "compaction", "unknown", false],
    ]);
    expect(v.exclusive.known).toEqual({
      model_calls: "2",
      input_tokens: "100",
      output_tokens: "15",
      total_tokens: "110",
    });
    expect(v.exclusive.unresolved).toEqual({
      model_calls: 0,
      input_tokens: 1,
      output_tokens: 0,
      total_tokens: 1,
    });
    expect([
      v.exclusive.totals.input_tokens.state,
      v.exclusive.totals.total_tokens.state,
      v.exclusive.totals.output_tokens,
    ]).toEqual(["unknown", "unknown", expect.objectContaining({ state: "known", value: "15" })]);
    expect(Object.keys(v.exclusive.purposes).sort()).toEqual(["compaction", "main"]);
    expect(v.inclusive.charges.map((c) => c.charge.id)).toEqual(["c-1", "c-2", "c-3"]);
    expect(v.inclusive.known.input_tokens).toBe("107");
  });

  it("refuses an untagged observation, and counts an aggregate one as unattributed evidence", async () => {
    const a = await account();
    const tagged = usage(OWNER, "c-9", k("1"), k("1"));
    const untagged = {
      ...tagged,
      attribution: { ...tagged.attribution, purpose: undefined },
    } as unknown as UsageRecord;
    expect(accountingProjection({ ...a, run: OWNER, usage: [{ record: untagged }] })).toMatchObject(
      { ok: false, error: { code: "purpose_missing" } },
    );
    const aggregate = {
      ...usage(OWNER, "c-8", k("1"), k("1")),
      attribution: { kind: "aggregate", reconciliation: "unmatched", coverageGroup: { id: "g-1" } },
    } as unknown as UsageRecord;
    const p = accountingProjection({ ...a, run: OWNER, usage: [{ record: aggregate }] });
    expect(
      p.ok &&
        p.value.exclusive.unattributed === 1 &&
        p.value.exclusive.charges.length === 0 &&
        p.value.exclusive.totals.input_tokens.state === "known",
    ).toBe(true);
  });

  it("property: each scope holds each identity once, the exclusive inside the inclusive, and its known subtotal exact while unknown is never zero", async () => {
    const a = await account();
    const random = seededRandom(327);
    const pick = (n: number) => Math.floor(random.next() * n);
    for (let trial = 0; trial < 150; trial += 1) {
      const charges = Array.from({ length: 1 + pick(10) }, () => {
        const id = pick(8); // charge `id` is minted by run `id % 4`; run 3 is outside both scopes
        const r = pick(5);
        const input =
          r === 0
            ? unknownValue("aborted", [ref])
            : r === 1
              ? missingValue("not_reported", [ref])
              : k(String(pick(1_000_000) * 1_000_000_007));
        return { id, input };
      });
      const lines = charges.map(({ id, input }) => ({
        record: usage(runOf(id % 4), `c-${id}`, input, k("1")),
      }));
      const p = accountingProjection({
        ...a,
        run: OWNER,
        descendants: [runOf(1), runOf(2)],
        usage: lines,
      });
      expect(p.ok).toBe(true);
      if (!p.ok) {
        continue;
      }
      for (const [scope, runs] of [
        [p.value.exclusive, [0]],
        [p.value.inclusive, [0, 1, 2]],
      ] as const) {
        const ids = scope.charges.map((c) => c.charge.id);
        expect(new Set(ids).size).toBe(ids.length);
        const first = new Map<number, Value<UInt>>();
        for (const c of charges) {
          if ((runs as readonly number[]).includes(c.id % 4) && !first.has(c.id)) {
            first.set(c.id, c.input);
          }
        }
        expect(ids.sort()).toEqual([...first.keys()].map((id) => `c-${id}`).sort());
        const known = [...first.values()].reduce(
          (n, v) => (v.state === "known" ? n + BigInt(v.value) : n),
          0n,
        );
        const unresolved = [...first.values()].filter((v) => v.state !== "known").length;
        expect(scope.known.input_tokens).toBe(known.toString());
        expect(scope.unresolved.input_tokens).toBe(unresolved);
        const total = scope.totals.input_tokens;
        expect(
          unresolved > 0
            ? total.state !== "known"
            : total.state === "known" && total.value === known.toString(),
        ).toBe(true);
      }
      const inclusive = new Set(p.value.inclusive.charges.map((c) => c.charge.id));
      expect(p.value.exclusive.charges.every((c) => inclusive.has(c.charge.id))).toBe(true);
    }
  });
});
