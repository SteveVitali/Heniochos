// T22 AC2, AC3 and AC10 (REQ-KRN-203, REQ-POS-500, REQ-POS-512; ADR-109, ADR-110): declared ordering
// sorts chains and creation order topologically, with document order breaking ties only; a cycle, a
// missing `requires` target and a duplicate instance name are refused with typed issues and paths
// (the fixture layer of HOST-01h's refusal branches); overlays replace built-ins by name before their
// exclusions apply; and the resolved plan is a named, ordered stack whose loop has a bound other
// than a recursion count.
import { readFileSync } from "node:fs";
import type { Issue } from "@heniochos/contracts";
import { SLOT_KEYS } from "@heniochos/contracts/compose";
import { describe, expect, it } from "vitest";
import { type CodePlan, COMPOSE_ISSUE_CODES, type PlanResolution, toPlan } from "../src/index.js";
import {
  ASSEMBLE,
  CACHE,
  COMPACT,
  ENVELOPE,
  FIVE_KINDS,
  OUTPUT,
  REPAIR,
  REQUIRED,
  STRICT,
  TOOLS,
  VALIDATE,
  declare,
  plan,
  use,
} from "./fixtures/plans.fixture.js";

const compiled = (p: CodePlan): PlanResolution => {
  const r = toPlan(p);
  if (!r.ok) {
    throw new Error(`expected the plan to compile: ${r.error.map((i) => i.code).join(", ")}`);
  }
  return r.value;
};
const issues = (p: CodePlan): readonly Issue[] => ((r) => (r.ok ? [] : r.error))(toPlan(p));
const kindsIn = (r: PlanResolution, slot: string) =>
  r.plan.instances.filter((i) => i.slot === slot).map((i) => i.identity.kind);
const A = declare("@acme/req#a", SLOT_KEYS.modelRequest);
const B = declare("@acme/req#b", SLOT_KEYS.modelRequest);

describe("declared ordering (AC2; REQ-KRN-203, REQ-POS-500)", () => {
  it("sorts a chain by position, wraps and wrappedBy, whatever the document order", () => {
    for (const order of [
      [STRICT, VALIDATE, REPAIR],
      [REPAIR, STRICT, VALIDATE],
      [VALIDATE, REPAIR, STRICT],
    ]) {
      const r = compiled(plan([...REQUIRED, use(TOOLS), ...order.map((d) => use(d))]));
      expect(kindsIn(r, SLOT_KEYS.toolsArgs)).toEqual([REPAIR.kind, VALIDATE.kind, STRICT.kind]);
    }
    expect(
      kindsIn(compiled(plan([...REQUIRED, use(A), use(CACHE), use(B)])), SLOT_KEYS.modelRequest),
    ).toEqual([CACHE.kind, A.kind, B.kind]);
  });

  it("uses document order only to break ties", () => {
    expect(kindsIn(compiled(plan([...REQUIRED, use(A), use(B)])), SLOT_KEYS.modelRequest)).toEqual([
      A.kind,
      B.kind,
    ]);
    expect(kindsIn(compiled(plan([...REQUIRED, use(B), use(A)])), SLOT_KEYS.modelRequest)).toEqual([
      B.kind,
      A.kind,
    ]);
    const innerA = { ...A, ordering: { wrappedBy: [B.kind] } };
    expect(
      kindsIn(compiled(plan([...REQUIRED, use(innerA), use(B)])), SLOT_KEYS.modelRequest),
    ).toEqual([B.kind, innerA.kind]);
  });

  it("sorts creation order by requires across slots, with plan order breaking ties", () => {
    const cache = {
      ...CACHE,
      ordering: { position: "outermost" as const, requires: [OUTPUT.kind] },
    };
    const r = compiled(plan([...REQUIRED, use(cache), use(TOOLS)]));
    const at = (kind: string) => r.plan.instances.findIndex((i) => i.identity.kind === kind);
    const made = (kind: string) => r.creation.indexOf(r.plan.instances[at(kind)]?.id as string);
    expect(at(cache.kind)).toBeLessThan(at(OUTPUT.kind));
    expect(made(OUTPUT.kind)).toBeLessThan(made(cache.kind));
    expect(r.creation).toHaveLength(r.plan.instances.length);
  });
});

describe("refusals with typed issues and paths (AC2, AC10; HOST-01h's branches at the fixture layer)", () => {
  it("refuses a wraps cycle, naming each member's ordering", () => {
    const a = { ...A, ordering: { wraps: [B.kind] } };
    const b = { ...B, ordering: { wraps: [A.kind] } };
    expect(issues(plan([...REQUIRED, use(a), use(b)]))).toEqual([
      expect.objectContaining({
        code: "ordering_cycle",
        path: ["components", 2, "declaration", "ordering"],
      }),
      expect.objectContaining({
        code: "ordering_cycle",
        path: ["components", 3, "declaration", "ordering"],
      }),
    ]);
  });

  it("refuses a position that conflicts with a wraps constraint, and a requires cycle", () => {
    const inner = { ...A, ordering: { position: "innermost" as const, wraps: [B.kind] } };
    expect(issues(plan([...REQUIRED, use(inner), use(B)])).map((i) => i.code)).toEqual([
      "ordering_cycle",
      "ordering_cycle",
    ]);
    const a = { ...A, ordering: { requires: [B.kind] } };
    const b = { ...B, ordering: { requires: [A.kind] } };
    expect(issues(plan([...REQUIRED, use(a), use(b)]))).toContainEqual(
      expect.objectContaining({
        code: "ordering_cycle",
        path: ["components", 2, "declaration", "ordering", "requires"],
      }),
    );
  });

  it("refuses a missing requires target at its path", () => {
    expect(issues(plan([...REQUIRED, use(VALIDATE)]))).toEqual([
      expect.objectContaining({
        code: "requires_missing",
        path: ["components", 2, "declaration", "ordering", "requires", 0],
      }),
    ]);
  });

  it("refuses a duplicate instance name, by kind or by name, and takes two distinct names of one kind", () => {
    expect(issues(plan([...REQUIRED, use(TOOLS), use(TOOLS)]))).toEqual([
      expect.objectContaining({
        code: "duplicate_instance",
        path: ["components", 3, "declaration", "kind"],
      }),
    ]);
    expect(
      issues(plan([...REQUIRED, use(TOOLS, { name: "t" }), use(TOOLS, { name: "t" })])),
    ).toEqual([
      expect.objectContaining({ code: "duplicate_instance", path: ["components", 3, "name"] }),
    ]);
    expect(
      issues(plan(REQUIRED, { overlays: [{ components: [use(TOOLS), use(TOOLS)] }] })),
    ).toEqual([
      expect.objectContaining({
        code: "duplicate_instance",
        path: ["overlays", 0, "components", 1, "declaration", "kind"],
      }),
    ]);
    const r = compiled(
      plan([
        ...REQUIRED,
        use(TOOLS, { name: "local" }),
        use(TOOLS, { name: "remote", config: {} }),
      ]),
    );
    const ids = r.plan.instances.filter((i) => i.identity.kind === TOOLS.kind).map((i) => i.id);
    expect(new Set(ids).size).toBe(2);
  });
});

describe("user components replace built-ins by name before exclusions apply (AC2; REQ-POS-512, ADR-110)", () => {
  const OTHER = declare("@acme/context#keepRecent", SLOT_KEYS.contextCompact);
  const EXTRA = declare("@acme/req#extra", SLOT_KEYS.modelRequest);
  const builtIns = [...REQUIRED, use(A), use(B), use(COMPACT)];

  it("puts a replacement in the built-in's place, in the same slot", () => {
    const r = compiled(
      plan(builtIns, { overlays: [{ components: [use({ ...EXTRA }, { name: A.kind })] }] }),
    );
    expect(kindsIn(r, SLOT_KEYS.modelRequest)).toEqual([EXTRA.kind, B.kind]);
    const replaced = compiled(
      plan(builtIns, { overlays: [{ components: [use(OTHER, { name: COMPACT.kind })] }] }),
    );
    expect(kindsIn(replaced, SLOT_KEYS.contextCompact)).toEqual([OTHER.kind]);
    expect(
      issues(plan(builtIns, { overlays: [{ components: [use(OTHER, { name: A.kind })] }] })),
    ).toEqual([
      expect.objectContaining({
        code: "replace_slot_mismatch",
        path: ["overlays", 0, "components", 0, "slot"],
      }),
    ]);
  });

  it("applies an overlay's exclusions after its components, so an exclusion also removes a replacement", () => {
    expect(
      kindsIn(
        compiled(
          plan(builtIns, { overlays: [{ components: [use(EXTRA)], exclude: [EXTRA.kind] }] }),
        ),
        SLOT_KEYS.modelRequest,
      ),
    ).toEqual([A.kind, B.kind]);
    expect(
      kindsIn(
        compiled(
          plan(builtIns, {
            overlays: [
              { components: [use(COMPACT, { config: { keepLast: 9 } })], exclude: [COMPACT.kind] },
            ],
          }),
        ),
        SLOT_KEYS.contextCompact,
      ),
    ).toEqual([]);
    expect(
      kindsIn(
        compiled(plan(builtIns, { overlays: [{ exclude: [A.kind] }, { components: [use(A)] }] })),
        SLOT_KEYS.modelRequest,
      ),
    ).toEqual([B.kind, A.kind]);
  });

  it("refuses an exclusion of a name the plan lacks, or of a non-removable slot's component", () => {
    expect(issues(plan(builtIns, { overlays: [{ exclude: ["@acme/req#absent"] }] }))).toEqual([
      expect.objectContaining({ code: "exclude_unknown", path: ["overlays", 0, "exclude", 0] }),
    ]);
    expect(issues(plan(builtIns, { overlays: [{ exclude: [ASSEMBLE.kind] }] }))).toEqual([
      expect.objectContaining({
        code: "exclude_non_removable",
        path: ["overlays", 0, "exclude", 0],
      }),
    ]);
  });
});

describe("the named, ordered stack and its loop bound (AC3; REQ-POS-512, property evidence, not live-verified)", () => {
  it("lists every instance by kind and id, in slot order with each chain sorted", () => {
    const r = compiled(plan([...FIVE_KINDS, use(STRICT), use(VALIDATE), use(REPAIR)]));
    expect(
      r.plan.instances.every((i) => i.identity.kind.includes("#") && i.id.startsWith("sha256:")),
    ).toBe(true);
    expect(kindsIn(r, SLOT_KEYS.toolsArgs)).toEqual([REPAIR.kind, VALIDATE.kind, STRICT.kind]);
    const slots = r.plan.instances.map((i) => i.slot);
    expect(slots).toEqual(
      [...slots].sort(
        (a, b) =>
          Object.values(SLOT_KEYS).indexOf(a as never) -
          Object.values(SLOT_KEYS).indexOf(b as never),
      ),
    );
  });

  it("refuses a native plan whose only enforced loop bound is a recursion count", () => {
    const budget = Object.fromEntries(
      Object.keys(ENVELOPE.budget).map((k) => [
        k,
        k === "recursion_depth" ? 10000 : "not-enforced",
      ]),
    ) as typeof ENVELOPE.budget;
    const bindings = { ...plan([]).bindings, envelope: { ...ENVELOPE, budget } };
    expect(issues(plan(FIVE_KINDS, { bindings }))).toEqual([
      expect.objectContaining({
        code: "recursion_only_bound",
        path: ["bindings", "envelope", "budget"],
      }),
    ]);
    expect(
      Object.entries(compiled(plan(FIVE_KINDS)).plan.bindings.envelope.budget).filter(
        ([k, v]) => k !== "recursion_depth" && v !== "not-enforced",
      ).length,
    ).toBeGreaterThan(0);
  });

  it("the API report shows the named stack's surface and the recursion refusal", () => {
    const report = JSON.parse(
      readFileSync(new URL("../api/index.api.json", import.meta.url), "utf8"),
    ) as { exports: Record<string, { kind: string; signature?: string }> };
    for (const name of [
      "toPlan",
      "resolvePlan",
      "PlanComponent",
      "PlanOverlay",
      "COMPOSE_ISSUE_CODES",
    ]) {
      expect(Object.keys(report.exports), name).toContain(name);
    }
    expect(JSON.stringify(report.exports.PlanOverlay)).toContain("exclude");
    expect(JSON.stringify(report.exports.PlanComponent)).toContain("name");
    expect(COMPOSE_ISSUE_CODES).toContain("recursion_only_bound");
  });
});
