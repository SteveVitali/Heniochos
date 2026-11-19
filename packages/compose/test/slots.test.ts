// T22 AC1 and AC4 (REQ-KRN-202, REQ-KRN-220; ADR-109): components of the five slot kinds resolve by
// package-scoped, versioned keys; a bare, unknown or other-major key is refused; an observer that
// would alter control flow or block is rejected; and a definition, overlay or component that names a
// run seam as a slot filler, or would remove, wrap or reorder one, is rejected with a typed issue.
import type { Issue } from "@heniochos/contracts";
import {
  RUN_SEAM_NAMES,
  SLOT_CATALOGUE,
  SLOT_KEYS,
  SLOT_KINDS,
} from "@heniochos/contracts/compose";
import { describe, expect, it } from "vitest";
import { type CodePlan, type PlanComponent, toPlan } from "../src/index.js";
import {
  ASSEMBLE,
  FIVE_KINDS,
  PROGRESS,
  REQUIRED,
  TOOLS,
  declare,
  plan,
  use,
} from "./fixtures/plans.fixture.js";

const issues = (p: CodePlan): readonly Issue[] => ((r) => (r.ok ? [] : r.error))(toPlan(p));
const codes = (p: CodePlan) => issues(p).map((i) => i.code);
const one = (code: string, path: readonly (string | number)[], p: CodePlan) =>
  expect(issues(p)).toContainEqual(expect.objectContaining({ code, path }));

describe("slots (AC1; REQ-KRN-202)", () => {
  it("resolves a plan with components in all five slot kinds, each in its catalogue slot", () => {
    const r = toPlan(plan(FIVE_KINDS));
    expect(r.ok).toBe(true);
    if (!r.ok) {
      return;
    }
    const kinds = new Set(
      r.value.plan.instances.map((i) => SLOT_CATALOGUE.find((s) => s.key === i.slot)?.kind),
    );
    expect([...kinds].sort()).toEqual([...SLOT_KINDS].sort());
    expect(
      r.value.plan.instances.every((i) =>
        FIVE_KINDS.some(
          (u) => u.declaration.kind === i.identity.kind && u.declaration.fills.includes(i.slot),
        ),
      ),
    ).toBe(true);
  });

  it("refuses a bare-string, unscoped or unversioned slot key, in the declaration or the use", () => {
    for (const bare of ["compact", "context/compact", "compact@1", "Context/Compact@1"]) {
      one(
        "slot_key_bare",
        ["components", 2, "declaration", "fills", 0],
        plan([...REQUIRED, use(declare("@acme/x#y", bare))]),
      );
      one(
        "slot_key_bare",
        ["components", 2, "slot"],
        plan([
          ...REQUIRED,
          use(declare("@acme/x#y", SLOT_KEYS.toolsProvider), {
            slot: bare as PlanComponent["slot"] & string,
          }),
        ]),
      );
    }
  });

  it("refuses an unknown slot and a component built for another major of a slot's contract", () => {
    one(
      "slot_unknown",
      ["components", 2, "declaration", "fills", 0],
      plan([...REQUIRED, use(declare("@acme/x#y", "acme/widgets@1"))]),
    );
    one(
      "slot_major_mismatch",
      ["components", 2, "declaration", "fills", 0],
      plan([...REQUIRED, use(declare("@acme/x#y", "context/compact@2"))]),
    );
  });

  it("needs the slot named when a declaration fills several, and one it declares", () => {
    const two = declare("@acme/x#y", SLOT_KEYS.toolsProvider, {
      fills: [SLOT_KEYS.toolsProvider, SLOT_KEYS.instructionsSource],
    });
    one("slot_ambiguous", ["components", 2, "slot"], plan([...REQUIRED, use(two)]));
    one(
      "slot_not_declared",
      ["components", 2, "slot"],
      plan([...REQUIRED, use(two, { slot: SLOT_KEYS.verifyValidator })]),
    );
    expect(toPlan(plan([...REQUIRED, use(two, { slot: SLOT_KEYS.instructionsSource })])).ok).toBe(
      true,
    );
  });

  it("holds each slot to its cardinality, and a native plan fills each slot with neither a filler nor a default", () => {
    one(
      "slot_cardinality",
      ["components", 2, "slot"],
      plan([...REQUIRED, use(ASSEMBLE, { name: "second" })]),
    );
    expect(codes(plan([use(ASSEMBLE)]))).toEqual(["slot_unfilled"]);
    // A hosted participant's harness is foreign: the native catalogue's minimums do not apply.
    expect(
      toPlan(
        plan([], {
          hosted: {
            adapter: { kind: "@heniochos/hosting-claude#adapter", version: "0.1.0" },
            participantVersion: "1.0.0",
            capabilityRecordDigest: `sha256:${"8".repeat(64)}`,
            opaque: true,
          },
        }),
      ).ok,
    ).toBe(true);
  });

  it("rejects an observer that would alter control flow: a run seam it takes, or another kind of slot it fills", () => {
    one(
      "observer_alters_control_flow",
      ["components", 2, "declaration", "needs"],
      plan([...REQUIRED, use({ ...PROGRESS, needs: ["decide"] })]),
    );
    one(
      "observer_alters_control_flow",
      ["components", 2, "declaration", "needs"],
      plan([...REQUIRED, use({ ...PROGRESS, needs: ["sink"] })]),
    );
    one(
      "observer_alters_control_flow",
      ["components", 2, "declaration", "fills", 1],
      plan([
        ...REQUIRED,
        use(
          { ...PROGRESS, fills: [SLOT_KEYS.observeOutcome, SLOT_KEYS.modelRequest] },
          { slot: SLOT_KEYS.observeOutcome },
        ),
      ]),
    );
  });

  it("rejects an observer that would block the run by sitting on a call path", () => {
    for (const ordering of [
      { position: "outermost" as const },
      { wraps: [TOOLS.kind] },
      { wrappedBy: [TOOLS.kind] },
    ]) {
      one(
        "observer_blocks",
        ["components", 3, "declaration", "ordering"],
        plan([...REQUIRED, use(TOOLS), use({ ...PROGRESS, ordering })]),
      );
    }
    // An observer may still require a component's presence.
    expect(
      toPlan(
        plan([...REQUIRED, use(TOOLS), use({ ...PROGRESS, ordering: { requires: [TOOLS.kind] } })]),
      ).ok,
    ).toBe(true);
  });
});

describe("run seams are bound, not slots (AC4; REQ-KRN-220)", () => {
  const seams = [...RUN_SEAM_NAMES, "envelope"];

  it("rejects a definition naming each run seam as a slot filler: by slot key, component kind or instance name", () => {
    for (const seam of seams) {
      one(
        "run_seam_slotted",
        ["components", 2, "declaration", "fills", 0],
        plan([...REQUIRED, use(declare("@acme/x#y", `kernel/${seam}@1`))]),
      );
      one(
        "run_seam_slotted",
        ["components", 2, "slot"],
        plan([
          ...REQUIRED,
          use(
            declare("@acme/x#y", SLOT_KEYS.toolsProvider, {
              fills: [
                SLOT_KEYS.toolsProvider,
                `run/${seam}@1` as PlanComponent["declaration"]["fills"][number],
              ],
            }),
            { slot: `run/${seam}@1` as PlanComponent["slot"] & string },
          ),
        ]),
      );
      one(
        "run_seam_slotted",
        ["components", 2, "name"],
        plan([...REQUIRED, use(TOOLS, { name: seam })]),
      );
    }
    for (const kind of [
      "@acme/ledger#EventSink",
      "@acme/authority#decisionPoint",
      "@acme/budget#BudgetMeter",
      "@acme/effects#effectGate",
      "@acme/sandbox#ExecHandle",
      "@acme/model#ModelClient",
      "@acme/run#executionEnvelope",
    ] as const) {
      one(
        "run_seam_slotted",
        ["components", 2, "declaration", "kind"],
        plan([...REQUIRED, use(declare(kind, SLOT_KEYS.toolsProvider))]),
      );
    }
  });

  it("rejects an overlay that removes, wraps or reorders a run seam", () => {
    for (const seam of [
      "sink",
      "decision-point",
      "budget-meter",
      "effect-gate",
      "exec-handle",
      "model-client",
      "execution-envelope",
    ]) {
      one(
        "run_seam_removed",
        ["overlays", 0, "exclude", 0],
        plan(FIVE_KINDS, { overlays: [{ exclude: [seam] }] }),
      );
    }
    const wrapper = (ordering: object) => ({
      overlays: [
        { components: [use(declare("@acme/x#wrap", SLOT_KEYS.modelRequest, { ordering }))] },
      ],
    });
    one(
      "run_seam_wrapped",
      ["overlays", 0, "components", 0, "declaration", "ordering", "wraps", 0],
      plan(FIVE_KINDS, wrapper({ wraps: ["@heniochos/model#ModelClient"] })),
    );
    one(
      "run_seam_reordered",
      ["overlays", 0, "components", 0, "declaration", "ordering", "wrappedBy", 0],
      plan(FIVE_KINDS, wrapper({ wrappedBy: ["@heniochos/authority#DecisionPoint"] })),
    );
    one(
      "run_seam_reordered",
      ["overlays", 0, "components", 0, "declaration", "ordering", "requires", 0],
      plan(FIVE_KINDS, wrapper({ requires: ["@heniochos/ledger#EventSink"] })),
    );
  });

  it("keeps the run seams' records in the plan's bindings, where no component reaches them", () => {
    const r = toPlan(plan(FIVE_KINDS));
    if (!r.ok) {
      throw new Error("the fixture plan compiles");
    }
    expect(Object.keys(r.value.plan.bindings).sort()).toEqual([
      "authority",
      "effects",
      "envelope",
      "model",
      "sandbox",
      "secrets",
    ]);
    expect(r.value.plan.instances.some((i) => SLOT_CATALOGUE.every((s) => s.key !== i.slot))).toBe(
      false,
    );
  });
});
