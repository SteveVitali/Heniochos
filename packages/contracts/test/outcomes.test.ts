// AC2 and AC3 (REQ-ARCH-117, REQ-ARCH-122; SD-028; ADR-035): one outcome vocabulary for in-loop
// validators and offline scorers, with not-scorable (missing data) apart from failure; and the
// closed run-outcome set, never a generic error.
import { describe, expect, expectTypeOf, it } from "vitest";
import {
  ContractViolation,
  type JsonSchema,
  OUTCOME_KINDS,
  type OutcomeRecord,
  RUN_OUTCOMES,
  type RunOutcome,
  check,
  isRunOutcome,
  tallyOutcomes,
  validator,
  valueEntries,
} from "../src/index.js";
import { OutcomeRecordSchema, RunOutcomeSchema } from "../src/sources/outcomes.js";
import { H, immutableRef, prng, recordRef } from "./support/values.js";

const reason = {
  code: "evidence_missing",
  schema: { id: "heniochos/not-scorable-reason@1", digest: H("e") },
};
const branches = OutcomeRecordSchema.anyOf.map((b) => validator(b as unknown as JsonSchema));
const record = validator(OutcomeRecordSchema as unknown as JsonSchema);

/** A validator's in-loop result and a scorer's offline result: both are produced as `OutcomeRecord`. */
const validatorResult = (passed: boolean): OutcomeRecord => ({
  kind: "scored",
  target: immutableRef as never,
  scale: immutableRef as never,
  raw: passed,
  evidence: [recordRef as never],
});
const scorerResult = (): OutcomeRecord => ({
  kind: "not-scorable",
  target: immutableRef as never,
  cause: "instrument",
  reason: reason as never,
});

function randomRecord(rand: () => number): OutcomeRecord {
  const kind = OUTCOME_KINDS[Math.floor(rand() * 3)];
  if (kind === "scored") {
    return {
      kind,
      target: immutableRef as never,
      scale: immutableRef as never,
      raw: rand() < 0.5 ? rand() < 0.5 : Math.round(rand() * 100) / 100,
      evidence: rand() < 0.5 ? [] : [recordRef as never],
    };
  }
  if (kind === "not-scorable") {
    return {
      kind,
      target: immutableRef as never,
      cause: (["task", "policy", "instrument", "infrastructure", "unknown"] as const)[
        Math.floor(rand() * 5)
      ] as "task",
      reason: reason as never,
    };
  }
  return {
    kind: "errored",
    target: immutableRef as never,
    cause: (["instrument", "infrastructure", "unknown"] as const)[
      Math.floor(rand() * 3)
    ] as "instrument",
    reason: reason as never,
  };
}

describe("one outcome vocabulary for validators and scorers (REQ-ARCH-117)", () => {
  it("a validator outcome and a scorer outcome are one type, validated by one schema", () => {
    expectTypeOf(validatorResult).returns.toEqualTypeOf<OutcomeRecord>();
    expectTypeOf(scorerResult).returns.toEqualTypeOf<OutcomeRecord>();
    expect(
      [validatorResult(false), validatorResult(true), scorerResult()].map((o) => record(o).ok),
    ).toEqual([true, true, true]);
    expect(
      OutcomeRecordSchema.anyOf.map((b) => (b.properties.kind as { const: string }).const),
    ).toEqual([...OUTCOME_KINDS]);
    expect((OutcomeRecordSchema as { $id?: string }).$id).toBe("heniochos/outcome@1");
  });

  it("not-scorable and failure are distinct values that no fold merges (seeded property, 400 records)", () => {
    const rand = prng(0x117);
    const all: OutcomeRecord[] = [];
    for (let i = 0; i < 400; i++) {
      const o = randomRecord(rand);
      all.push(o);
      // Exactly one branch accepts each record, so no value is both not-scorable and a scored or errored result.
      expect(branches.filter((b) => b(o).ok).length).toBe(1);
      // No branch takes another's members: a not-scorable record cannot carry a score, nor a scored one a reason.
      if (o.kind === "not-scorable") {
        expect(record({ ...o, raw: 0 }).ok).toBe(false);
      }
      if (o.kind === "scored") {
        expect(record({ ...o, reason }).ok).toBe(false);
      }
      if (o.kind !== "errored") {
        expect(record({ ...o, kind: o.kind === "scored" ? "not-scorable" : "scored" }).ok).toBe(
          false,
        );
      }
    }
    const t = tallyOutcomes(all);
    expect(t).toEqual({
      scored: all.filter((o) => o.kind === "scored").length,
      notScorable: all.filter((o) => o.kind === "not-scorable").length,
      errored: all.filter((o) => o.kind === "errored").length,
    });
    // The fold is a homomorphism over concatenation and blind to order; a not-scorable record moves only its own count.
    const cut = Math.floor(rand() * all.length);
    const [a, b] = [tallyOutcomes(all.slice(0, cut)), tallyOutcomes(all.slice(cut))];
    expect({
      scored: a.scored + b.scored,
      notScorable: a.notScorable + b.notScorable,
      errored: a.errored + b.errored,
    }).toEqual(t);
    expect(tallyOutcomes([...all].reverse())).toEqual(t);
    expect(tallyOutcomes([...all, scorerResult()])).toEqual({
      ...t,
      notScorable: t.notScorable + 1,
    });
    expect(tallyOutcomes([])).toEqual({ scored: 0, notScorable: 0, errored: 0 });
    expect(() =>
      tallyOutcomes([{ ...scorerResult(), kind: "failed" } as unknown as OutcomeRecord]),
    ).toThrow(ContractViolation);
  });
});

describe("typed run outcomes (REQ-ARCH-122)", () => {
  it("are exactly the closed set REQ-ARCH-122 lists, the registry's run.terminal@1 domain", () => {
    expect([...RUN_OUTCOMES]).toEqual([
      "completed",
      "failed",
      "cancelled",
      "budget_exhausted",
      "refused",
    ]);
    expect(RunOutcomeSchema.anyOf.map((b) => b.const)).toEqual([...RUN_OUTCOMES]);
    expect(
      valueEntries
        .filter((v) => v.domain === "run.terminal@1")
        .map((v) => v.value)
        .sort(),
    ).toEqual([...RUN_OUTCOMES].sort());
    expect(RUN_OUTCOMES.every(isRunOutcome)).toBe(true);
    expect(["error", "failure", "Completed", "", null, new Error("x")].some(isRunOutcome)).toBe(
      false,
    );
  });

  it("an unknown member is refused by check, and a generic error does not type-check as a run outcome", () => {
    for (const o of RUN_OUTCOMES) {
      expect(check(RunOutcomeSchema, o).ok).toBe(true);
    }
    for (const o of ["error", "unknown", "budget-exhausted", "_custom"]) {
      const r = check(RunOutcomeSchema, o);
      expect(r.ok ? null : r.error.kind, o).toBe("invalid");
    }
    // @ts-expect-error: "error" is not a run outcome
    const generic: RunOutcome = "error";
    // @ts-expect-error: an Error is not a run outcome
    const thrown: RunOutcome = new Error("failed");
    expect([generic, thrown]).toHaveLength(2);
    expectTypeOf<RunOutcome>().toEqualTypeOf<
      "completed" | "failed" | "cancelled" | "budget_exhausted" | "refused"
    >();
  });
});
