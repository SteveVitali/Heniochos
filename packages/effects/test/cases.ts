// The effects kit's T28 cases (deliverable 5) that need no store, for T73's kit to run and run by this
// slice's kit: the registry rule for modes, the delivery table and the failure classes. They import only
// public entry points, so a kit can take them over as they are (S1). The cases over a ledger store are
// in ledger-cases.ts.
import { EFFECT_CLASSES } from "@heniochos/contracts/run";
import { TOOL_ERROR_CLASSES } from "@heniochos/contracts/harness";
import {
  DELIVERY,
  FAILURE_CLASSES,
  checkEffectSpec,
  classifyFailure,
  derivePlan,
  effectDelivery,
  keyForwarding,
} from "@heniochos/effects";
import type { Scenario } from "@heniochos/testkit";
import { ARGS, RUN, UNDO, code, same, spec } from "./fixtures/specs.fixture.js";

/** T28's store-free cases (REQ-RUN-311, -312, REQ-POS-803). */
export const EFFECTS_CASES: readonly Scenario[] = [
  {
    id: "refuses-none-for-an-idempotent-tool",
    run: async () => {
      const keyed = spec({ class: "compensable", idempotency: "key", compensation: UNDO });
      const keyless = spec({ class: "compensable", idempotency: "none", compensation: UNDO });
      return [
        {
          name: "idempotent with none is refused idempotency_mode_required",
          holds:
            code(checkEffectSpec(spec({ idempotency: "none" }))) === "idempotency_mode_required",
        },
        {
          name: "idempotent with natural, precondition and key is each accepted",
          holds: (["natural", "precondition", "key"] as const).every(
            (m) => checkEffectSpec(spec({ idempotency: m })).ok,
          ),
        },
        {
          name: "a compensable tool forwarding the key is accepted",
          holds: checkEffectSpec(keyed).ok,
        },
        {
          name: "a key-mode tool must forward the key; any other may",
          holds:
            keyForwarding(keyed) === "required" &&
            keyForwarding(spec({ idempotency: "natural" })) === "optional" &&
            keyForwarding(keyless) === "optional",
        },
        {
          name: "its recovery plan is the one it gets without the key",
          holds:
            same(derivePlan(keyed), derivePlan(keyless)) &&
            derivePlan(keyed).onDoubt === "compensate",
        },
        {
          name: "no intent records idempotent with none",
          holds:
            code(
              effectDelivery({
                runId: RUN,
                effect: 1,
                argsDigest: ARGS("a"),
                spec: spec({ idempotency: "none" }),
              }),
            ) === "idempotency_mode_required",
        },
        {
          name: "an unregistered class, mode or boundary is refused",
          holds:
            [
              spec({ class: "risky" as never }),
              spec({ idempotency: "maybe" as never }),
              spec({ boundary: "moon" as never }),
            ]
              .map((s) => code(checkEffectSpec(s)))
              .join() === "effect_class_unknown,idempotency_mode_unknown,effect_boundary_unknown" &&
            code(checkEffectSpec(null as never)) === "effect_spec_invalid",
        },
      ];
    },
  },
  {
    id: "declares-delivery-per-class",
    run: async () => [
      {
        name: "pure is recomputed and changes nothing",
        holds: same(DELIVERY.pure, {
          dispatch: "recompute",
          worldChange: "none",
          observation: "once",
        }),
      },
      {
        name: "observe runs at least once and is seen once",
        holds: same(DELIVERY.observe, {
          dispatch: "at-least-once",
          worldChange: "none",
          observation: "once",
        }),
      },
      {
        name: "idempotent is dispatched at least once with at most one change",
        holds: same(DELIVERY.idempotent, {
          dispatch: "at-least-once",
          worldChange: "at-most-once",
          observation: "once",
        }),
      },
      {
        name: "compensable and irreversible are dispatched at most once",
        holds: (["compensable", "irreversible"] as const).every((c) =>
          same(DELIVERY[c], {
            dispatch: "at-most-once",
            worldChange: "at-most-once",
            observation: "once",
          }),
        ),
      },
      {
        name: "every class has an entry, and every plan's delivery is its class's",
        holds: EFFECT_CLASSES.every(
          (c) =>
            DELIVERY[c] !== undefined &&
            derivePlan(spec({ class: c, idempotency: c === "idempotent" ? "natural" : "none" }))
              .delivery === DELIVERY[c].dispatch,
        ),
      },
    ],
  },
  {
    id: "classifies-every-failure",
    run: async () => {
      const failures = [
        ...TOOL_ERROR_CLASSES.flatMap((errorClass) => [
          { kind: "tool_error", errorClass },
          { kind: "tool_error", errorClass, retryAfterMs: 1000 },
        ]),
        { kind: "timeout" },
        { kind: "cut_off" },
      ] as const;
      return [
        {
          name: "each failure is exactly one of the three classes",
          holds: failures.every((f) => FAILURE_CLASSES.includes(classifyFailure(f as never))),
        },
        {
          name: "refusals and invalid results are fatal, even with a retry-after",
          holds: (
            ["output_invalid", "precondition_failed", "sandbox_refused", "resource_limit"] as const
          ).every(
            (e) =>
              classifyFailure({ kind: "tool_error", errorClass: e, retryAfterMs: 5 }) === "fatal",
          ),
        },
        {
          name: "an unavailable provider waits; a stated retry-after makes a transient error wait",
          holds:
            classifyFailure({ kind: "tool_error", errorClass: "provider_unavailable" }) ===
              "retryable-after-delay" &&
            classifyFailure({
              kind: "tool_error",
              errorClass: "remote_protocol_error",
              retryAfterMs: 5,
            }) === "retryable-after-delay",
        },
        {
          name: "a timeout and a cut-off attempt are transient; an unregistered error class is fatal",
          holds:
            classifyFailure({ kind: "timeout" }) === "transient" &&
            classifyFailure({ kind: "cut_off" }) === "transient" &&
            classifyFailure({ kind: "tool_error", errorClass: "odd" as never }) === "fatal",
        },
      ];
    },
  },
];
