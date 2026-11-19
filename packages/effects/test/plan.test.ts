// T28 AC2 and AC5: the recovery plan over the whole input grid (5 classes × 4 modes × 7 probes × 9
// compensations × 4 boundaries = 5 040 specs) is total, valid against the committed schema,
// deterministic and pure; the idempotency mode never moves an at-most-once plan; the merge with a
// higher current class is never less cautious than either input, field by field.
import { readFileSync } from "node:fs";
import { type JsonSchema, canonicalize, normalizeSchema, validator } from "@heniochos/contracts";
import {
  DELIVERY_MODES,
  DOUBT_ACTIONS,
  EFFECT_BOUNDARIES,
  EFFECT_CLASSES,
  type EffectSpec,
  IDEMPOTENCY_MODES,
  type RecoveryPlan,
  UNKNOWN_POLICIES,
} from "@heniochos/contracts/run";
import {
  DEFAULT_PLAN_POLICY,
  checkEffectSpec,
  classRank,
  derivePlan,
  effectiveClass,
  mergePlans,
  planPolicy,
  resumePlan,
} from "@heniochos/effects";
import {
  CLASS_READING_VECTORS,
  EFFECT_CLASS_VECTORS,
  EFFECT_SPEC_VECTORS,
} from "@heniochos/testkit";
import { describe, expect, it } from "vitest";

const SCHEMA = JSON.parse(
  readFileSync(new URL("../../contracts/schemas/recovery-plan.1.json", import.meta.url), "utf8"),
) as JsonSchema;
const valid = ((n) => (n.ok ? validator(n.value) : () => ({ ok: false })))(normalizeSchema(SCHEMA));
const PROBES = [
  undefined,
  ...(["key", "handle", "args"] as const).flatMap((by) =>
    (["read-your-writes", "eventual"] as const).map((consistency) => ({
      tool: "acme-probe",
      by,
      consistency,
    })),
  ),
];
const COMPENSATIONS = [
  undefined,
  ...(["preimage", "result", "key", "snapshot"] as const).flatMap((from) =>
    [true, false].map((absenceSafe) => ({ tool: "acme-undo", from, absenceSafe })),
  ),
];
const GRID: EffectSpec[] = EFFECT_CLASSES.flatMap((c) =>
  IDEMPOTENCY_MODES.flatMap((idempotency) =>
    PROBES.flatMap((probe) =>
      COMPENSATIONS.flatMap((compensation) =>
        EFFECT_BOUNDARIES.map(
          (boundary) =>
            ({
              class: c,
              idempotency,
              boundary,
              ...(probe ? { probe } : {}),
              ...(compensation ? { compensation } : {}),
            }) as EffectSpec,
        ),
      ),
    ),
  ),
);
const text = (v: unknown) => (canonicalize(v) as { value: string }).value;
const rank = <T extends string>(order: readonly T[], v: T) => order.indexOf(v);
/** `m` is at least as cautious as `p` in every field. */
const noLessCautious = (m: RecoveryPlan, p: RecoveryPlan) =>
  rank(DELIVERY_MODES, m.delivery) >= rank(DELIVERY_MODES, p.delivery) &&
  rank(DOUBT_ACTIONS, m.onDoubt) >= rank(DOUBT_ACTIONS, p.onDoubt) &&
  rank(UNKNOWN_POLICIES, m.onUnknown) >= rank(UNKNOWN_POLICIES, p.onUnknown) &&
  m.maxAttempts <= p.maxAttempts;

describe("derivePlan over the input grid (AC5)", () => {
  it("is total, schema-valid, deterministic and pure on every spec", () => {
    expect(GRID.length).toBe(5 * 4 * 7 * 9 * 4);
    const strict = planPolicy({ onUnknown: { external: "fail", host: "ask" }, maxAttempts: 5 });
    expect(strict.ok).toBe(true);
    for (const policy of [DEFAULT_PLAN_POLICY, strict.ok ? strict.value : DEFAULT_PLAN_POLICY]) {
      for (const s of GRID) {
        const frozen = Object.freeze(structuredClone(s));
        const p = derivePlan(frozen, policy);
        expect(valid(JSON.parse(JSON.stringify(p))).ok, JSON.stringify(s)).toBe(true);
        expect(text(derivePlan(structuredClone(s), policy))).toBe(text(p));
        expect(text(frozen)).toBe(text(s));
        expect(p.fallback !== undefined).toBe(p.onDoubt === "probe");
        expect([p.onUnknown, p.maxAttempts]).toEqual([
          policy.onUnknown[s.boundary],
          policy.maxAttempts,
        ]);
      }
    }
  }, 60_000);

  it("follows R3 §4.2's first applicable action for each class", () => {
    for (const s of GRID) {
      const p = derivePlan(s);
      const c = effectiveClass(s);
      const compensable =
        c === "compensable" &&
        s.compensation?.absenceSafe === true &&
        s.compensation.from !== "result";
      const expected =
        {
          pure: "recompute",
          observe: "reexecute",
          idempotent: {
            natural: "reexecute",
            key: "reexecute_keyed",
            precondition: "reexecute_precondition",
          }[s.idempotency as "key"],
        }[c as "pure"] ?? (s.probe ? "probe" : compensable ? "compensate" : "surface");
      expect(p.onDoubt, JSON.stringify(s)).toBe(expected);
      if (p.onDoubt === "probe") {
        expect(p.fallback).toBe(compensable ? "compensate" : "surface");
      }
    }
  });

  it("never lets the idempotency mode move a compensable or irreversible plan, nor relies on the key there (AC2)", () => {
    for (const s of GRID.filter((x) => x.class === "compensable" || x.class === "irreversible")) {
      expect(text(derivePlan(s)), JSON.stringify(s)).toBe(
        text(derivePlan({ ...s, idempotency: "none" })),
      );
      expect(derivePlan(s).onDoubt).not.toMatch(/^reexecute/u);
    }
    // idempotent with `none` (which the registry refuses) is planned as irreversible: never re-executed.
    for (const s of GRID.filter((x) => x.class === "idempotent" && x.idempotency === "none")) {
      expect(derivePlan(s).delivery).toBe("at-most-once");
    }
  });

  it("refuses a bad plan policy by field", () => {
    expect(
      [
        planPolicy({ maxAttempts: 0 }),
        planPolicy({ onUnknown: { external: "never" as never } }),
        planPolicy({ onUnknown: { moon: "fail" } as never }),
      ].map((r) => (r.ok ? "ok" : r.error.code)),
    ).toEqual(["max_attempts_invalid", "unknown_policy_invalid", "effect_boundary_unknown"]);
  });
});

describe("resumePlan and mergePlans (AC5)", () => {
  // A reduced grid keeps every class and mode, probe presence, and no, an absence-safe or a result compensation: 240 specs, 57 600 pairs.
  const REDUCED = GRID.filter(
    (s) =>
      (s.probe === undefined ||
        (s.probe.by === "key" && s.probe.consistency === "read-your-writes")) &&
      [undefined, "preimage", "result"].includes(s.compensation?.from) &&
      (s.compensation?.absenceSafe ?? true) &&
      ["none", "external"].includes(s.boundary),
  );
  it("is never less cautious than either input when the current class rose, and keeps the recorded plan otherwise", () => {
    let rose = 0;
    const policies = [
      DEFAULT_PLAN_POLICY,
      ((r) => (r.ok ? r.value : DEFAULT_PLAN_POLICY))(
        planPolicy({ onUnknown: { external: "fail" }, maxAttempts: 2 }),
      ),
    ];
    for (const a of REDUCED) {
      const recorded = { class: a.class, plan: derivePlan(a, policies[0]) };
      for (const b of REDUCED) {
        const current = derivePlan(b, policies[1]);
        const m = resumePlan(recorded, b, policies[1]);
        if (classRank(effectiveClass(b)) > classRank(a.class)) {
          rose += 1;
          expect(
            noLessCautious(m, recorded.plan) && noLessCautious(m, current),
            `${JSON.stringify(a)} -> ${JSON.stringify(b)}`,
          ).toBe(true);
          expect(text(m)).toBe(text(mergePlans(current, recorded.plan)));
        } else {
          expect(m).toBe(recorded.plan);
        }
      }
    }
    expect(rose).toBeGreaterThan(0);
  }, 60_000);

  it("re-executes nothing for a tool the registry no longer has", () => {
    for (const a of REDUCED) {
      const p = resumePlan({ class: a.class, plan: derivePlan(a) }, undefined);
      expect([p.delivery, p.onDoubt, p.fallback]).toEqual(["at-most-once", "surface", undefined]);
    }
  });
});

describe("one caution order with the tools part (ADR-201; testkit's shared effect-class vectors)", () => {
  it("clamps a classifier's answer to the declared class by classRank, reads an unregistered class as irreversible, and rules on specs as the tool registry does", () => {
    expect(EFFECT_CLASS_VECTORS.length).toBeGreaterThan(8);
    for (const v of EFFECT_CLASS_VECTORS) {
      const lowered =
        (EFFECT_CLASSES as readonly string[]).includes(v.returned) &&
        classRank(v.returned) <= classRank(v.declared);
      expect(lowered ? v.returned : v.declared, `${v.declared} ⊇ ${v.returned}`).toBe(v.effective);
    }
    for (const v of CLASS_READING_VECTORS) {
      expect(
        effectiveClass({ class: v.value as EffectSpec["class"], idempotency: "natural" }),
        v.value,
      ).toBe(v.reads);
    }
    for (const v of EFFECT_SPEC_VECTORS) {
      const r = checkEffectSpec(v.spec as EffectSpec);
      expect(r.ok ? "ok" : r.error.code, JSON.stringify(v.spec)).toBe(v.verdict);
    }
  });
});
