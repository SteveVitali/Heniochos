// AC1, AC6 (REQ-RUN-106, REQ-RUN-211, REQ-RUN-213; SD-055; ADR-103): the registry loads T5's
// generated kind table as it is, admits exactly the kinds whose fields are all stated, refuses the
// rest at load with a typed reason, holds authority decisions, approvals and effect outcomes to
// durable audit retention, and keeps the C0 taxonomy.
import { type KindSpec, canonicalize, kindTable, unwrap } from "@heniochos/contracts";
import { AUTHORITY_EVENT_KINDS } from "@heniochos/contracts/authority";
import { describe, expect, it } from "vitest";
import { loadKindRegistry, taxonomyOf } from "../src/index.js";
import { EXTENSIONS, extension } from "./fixtures/drafts.fixture.js";

const FIELDS = [
  "owner",
  "durability",
  "versions",
  "retention",
  "contentSlots",
  "maxBodyBytes",
  "tier",
  "intent",
] as const;
const stated = (k: KindSpec) => FIELDS.every((f) => k[f] !== "unknown");
const first = (k: KindSpec, over: Partial<KindSpec>) =>
  loadKindRegistry({ table: [{ ...k, ...over } as KindSpec] }).refused()[0]?.refusal;
const registry = loadKindRegistry();
const anyStated = registry.loaded()[0]?.spec as KindSpec;

describe("loading the generated kind table (AC1)", () => {
  it("loads each entry as it is: a loaded kind's spec is the table's own entry, byte for byte", () => {
    for (const k of registry.loaded()) {
      const entry = kindTable.find((e) => e.kind === k.kind);
      expect(k.spec).toBe(entry);
      expect(unwrap(canonicalize(k.spec))).toBe(unwrap(canonicalize(entry)));
    }
    expect(registry.loaded().length + registry.refused().length).toBe(kindTable.length);
  });

  it("admits exactly the kinds whose fields are all stated and in the C0 taxonomy; every other entry is refused with a reason", () => {
    const loadable = kindTable.filter(
      (k) => stated(k) && k.tier === "C0" && taxonomyOf(k.kind)?.c0 !== false,
    );
    expect(
      registry
        .loaded()
        .map((k) => k.kind)
        .sort(),
    ).toEqual(loadable.map((k) => k.kind).sort());
    expect(loadable.length).toBeGreaterThan(0);
    for (const r of registry.refused()) {
      expect(r.refusal.code, r.kind).toMatch(
        /^(field_unstated|owner_unresolved|outside_c0_taxonomy|tier_above_registry)$/,
      );
    }
  });

  it("refuses a kind missing its owner, versions, durability, retention, content slots, body cap, tier or intent", () => {
    for (const field of FIELDS) {
      const r = first(anyStated, { [field]: field === "owner" ? "" : "unknown" });
      expect([r?.code, r?.path], field).toEqual([
        "field_unstated",
        ["kinds", anyStated.kind, field],
      ]);
    }
  });

  it("refuses malformed stated fields", () => {
    expect(first(anyStated, { versions: [2, 1] })?.code).toBe("kind_spec_invalid");
    expect(first(anyStated, { contentSlots: ["a", "a"] })?.code).toBe("kind_spec_invalid");
    expect(first(anyStated, { maxBodyBytes: 1 })?.code).toBe("kind_spec_invalid");
    expect(first(anyStated, { retention: "none" })?.code).toBe("retention_invalid");
    expect(first(anyStated, { owner: "accounting" })?.code).toBe("owner_unresolved");
    expect(
      loadKindRegistry({ table: [anyStated, anyStated] })
        .refused()
        .map((r) => r.refusal.code),
    ).toEqual(["kind_duplicate"]);
  });

  it("loads structural positions only on REQ-SEC-223's six kinds, each a distinct, well-formed pointer with no content-slot segment (T56a AC2; ADR-207)", () => {
    for (const k of registry.loaded()) {
      expect(k.structuralPositions, k.kind).toEqual(k.spec.structuralPositions ?? []);
      if (k.structuralPositions.length > 0) {
        expect(AUTHORITY_EVENT_KINDS, k.kind).toContain(k.kind);
      }
    }
    const g = kindTable.find((k) => k.kind === "authority.grants.bound") as KindSpec;
    const P = "/admissionOutcomes/*/request/scope/paths";
    for (const kind of AUTHORITY_EVENT_KINDS) {
      expect(first(g, { kind, structuralPositions: [P] }), kind).toBeUndefined();
    }
    const refused = (k: KindSpec, over: Partial<KindSpec>) =>
      ((r) => [r?.code, r?.path?.slice(2)])(first(k, over));
    for (const bad of [
      "admissionOutcomes/*/request/scope/paths",
      "",
      "/admissionOutcomes//paths",
      "/a/~2",
      "/a/paths/",
    ]) {
      expect(refused(g, { structuralPositions: [P, bad] }), bad).toEqual([
        "kind_spec_invalid",
        ["structuralPositions", 1],
      ]);
    }
    expect(refused(g, { structuralPositions: "/paths" as never })).toEqual([
      "kind_spec_invalid",
      ["structuralPositions"],
    ]);
    expect(refused(g, { structuralPositions: [P, P] })).toEqual([
      "kind_spec_invalid",
      ["structuralPositions", 1],
    ]);
    expect(refused(g, { contentSlots: ["scope"], structuralPositions: [P] })).toEqual([
      "kind_spec_invalid",
      ["structuralPositions", 0],
    ]);
    for (const kind of ["ledger.run.created", "authority.issuance.pending", "authority.grants"]) {
      expect(
        refused(g, { kind, prefix: kind.split(".")[0] as string, structuralPositions: [P] }),
        kind,
      ).toEqual(["kind_spec_invalid", ["structuralPositions"]]);
    }
    const ext = loadKindRegistry({
      table: [],
      extensions: [extension("_acme.plan.noted", { structuralPositions: ["/paths"] })],
    });
    expect(ext.refused().map((r) => [r.kind, r.refusal.code, r.refusal.path])).toEqual([
      [
        "_acme.plan.noted",
        "kind_spec_invalid",
        ["kinds", "_acme.plan.noted", "structuralPositions"],
      ],
    ]);
  });

  it("resolves an owner to the part a producer must be: a part id, or the part before the slash", () => {
    const stub = (kind: string, owner: string) =>
      ({ ...anyStated, kind, prefix: kind.split(".")[0], owner }) as KindSpec;
    const r = loadKindRegistry({
      table: [
        stub("approval.presence.verified", "authority/presence"),
        stub("budget.guard.tripped", "accounting/guard"),
      ],
    });
    expect(r.get("approval.presence.verified")?.ownerPart).toBe("authority");
    expect(r.refused().map((x) => [x.kind, x.refusal.code])).toEqual([
      ["budget.guard.tripped", "owner_unresolved"],
    ]);
  });

  it("holds authority decisions, approvals and effect outcomes to durable audit retention (REQ-RUN-106)", () => {
    for (const kind of [
      "authority.decision.recorded",
      "authority.approval.requested",
      "approval.presence.consumed",
      "effects.effect.settled",
      "effects.effect.resolved",
    ]) {
      const base = {
        ...anyStated,
        kind,
        prefix: kind.split(".")[0],
        owner: kind.split(".")[0] === "approval" ? "authority/presence" : kind.split(".")[0],
      } as KindSpec;
      for (const over of [
        { retention: "eval" },
        { retention: "debug" },
        { retention: "replay" },
        { durability: "ephemeral", retention: "audit" },
      ] as const) {
        expect(first(base, over)?.code, `${kind} ${JSON.stringify(over)}`).toBe(
          "audit_retention_required",
        );
      }
      expect(
        loadKindRegistry({ table: [{ ...base, retention: "audit", durability: "durable" }] }).get(
          kind,
        )?.retention,
        kind,
      ).toBe("audit");
    }
    expect(
      loadKindRegistry({
        table: [
          {
            ...anyStated,
            kind: "effects.effect.intended",
            prefix: "effects",
            owner: "effects",
            retention: "eval",
          } as KindSpec,
        ],
      }).get("effects.effect.intended")?.retention,
    ).toBe("eval");
  });
});

describe("the C0 taxonomy (AC6, REQ-RUN-213)", () => {
  it("admits R1's families 1-7, 9, 11, 14's score kinds, 15's redaction and erasure, 16, kernel.* and compose.plan.bound", () => {
    for (const kind of [
      "ledger.run.created",
      "ledger.turn.opened",
      "ledger.step.closed",
      "ledger.input.received",
      "scheduler.signal.received",
      "model.call.requested",
      "effects.effect.intended",
      "authority.decision.recorded",
      "budget.usage.consumed",
      "context.compaction.recorded",
      "sandbox.exec.completed",
      "egress.request.decided",
      "evals.score.recorded",
      "ledger.redaction.applied",
      "ledger.erasure.applied",
      "model.call.delta",
      "kernel.strategy.bound",
      "compose.plan.bound",
    ]) {
      expect(taxonomyOf(kind)?.c0, kind).toBe(true);
    }
  });

  it("starts families 8, 10, 12 and 13 and the other composition, measurement and maintenance kinds at C1, and keeps supply-chain decisions out", () => {
    for (const kind of [
      "scheduler.timer.set",
      "scheduler.wait.created",
      "ledger.artifact.stored",
      "sandbox.snapshot.taken",
      "subagents.child.spawned",
      "workflows.node.started",
      "hosting.event.reported",
      "compose.swap.applied",
      "experiments.trial.started",
      "evals.case.bound",
      "ledger.retention.applied",
      "ledger.projection.rebuilt",
      "supply_chain.admission.decided",
    ]) {
      expect(taxonomyOf(kind)?.c0, kind).toBe(false);
    }
    expect(taxonomyOf("_acme.plan.noted")).toBeNull();
    expect(taxonomyOf("ledger.store.created")).toBeNull();
  });

  it("admits a scoring run's evals.verifier.started at C0 by its exact name, and no other measurement kind beside the score kinds (T91 ruling 2)", () => {
    expect(taxonomyOf("evals.verifier.started")?.c0).toBe(true);
    expect(registry.loaded().map((k) => k.kind)).toContain("evals.verifier.started");
    for (const kind of [
      "evals.verifier.completed",
      "evals.verifier.started.extra",
      "xevals.verifier.started",
      "evals.case.imported",
      "evals.suite.sealed",
    ]) {
      expect(taxonomyOf(kind)?.c0, kind).not.toBe(true);
    }
    const sibling = kindTable.find((k) => k.kind === "evals.verifier.started") as KindSpec;
    expect(first(sibling, { kind: "evals.verifier.completed" })?.code).toBe("outside_c0_taxonomy");
  });

  it("refuses a C1 family kind at a C0 load and a C1 kind above the registry's tier; a C1 registry loads the C1 kind", () => {
    const c1 = {
      ...anyStated,
      kind: "subagents.child.spawned",
      prefix: "subagents",
      owner: "subagents",
    } as KindSpec;
    expect(first(c1, {})?.code).toBe("outside_c0_taxonomy");
    expect(first(c1, { tier: "C1" })?.code).toBe("tier_above_registry");
    expect(
      loadKindRegistry({ table: [{ ...c1, tier: "C1" }], tier: "C1" }).get(
        "subagents.child.spawned",
      )?.tier,
    ).toBe("C1");
    const refused = registry.admit("subagents.child.spawned");
    expect(refused.ok || refused.error.code).toBe("kind_unloaded");
  });
});

describe("an adopter's own `_` kinds (AC6, REQ-RUN-215)", () => {
  it("registers npm-scope and reverse-DNS owners, each owned by its _<owner>", () => {
    const r = loadKindRegistry({ extensions: EXTENSIONS });
    expect(r.get("_acme.plan.noted")?.ownerPart).toBe("_acme");
    expect(r.get("_com.example.plan.noted")?.ownerPart).toBe("_com.example");
  });

  it("refuses a malformed `_` kind, a first-party spelling and an owner other than the spelling's", () => {
    const r = loadKindRegistry({
      table: [],
      extensions: [
        extension("_acme.noted"),
        extension("model.call.extra"),
        extension("_acme.plan.noted", { owner: "_other" }),
        extension("_acme.plan.made", { retention: "unknown" }),
      ],
    });
    expect(r.refused().map((x) => [x.kind, x.refusal.code])).toEqual([
      ["_acme.noted", "extension_kind_malformed"],
      ["model.call.extra", "extension_kind_malformed"],
      ["_acme.plan.noted", "owner_mismatch"],
      ["_acme.plan.made", "field_unstated"],
    ]);
    for (const kind of [
      "_acme.noted",
      "_Acme.plan.noted",
      "_.plan.noted",
      "_acme.plan.unregistered",
    ]) {
      expect(r.admit(kind).ok, kind).toBe(false);
    }
    expect(((x) => !x.ok && x.error.code)(r.admit("_acme.plan.made"))).toBe("kind_unloaded");
  });
});
