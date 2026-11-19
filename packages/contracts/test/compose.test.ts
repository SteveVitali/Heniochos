// T12 AC3, AC4 and AC5 (REQ-DX-143, REQ-KRN-204, REQ-ARCH-213; SD-040, SD-192; ADR-064, ADR-065):
// slot-key constants follow T2's grammar and live in `./compose`, and the catalogue holds the
// kernel's decision and outcome-observer slots and `context/notice@1`; the component model is types
// and data only, importing nothing from `compose`; plan@1, RunSettings, PlanBinding and the
// plan.bound payload each have one source and a committed schema; a resolved plan holds every
// default applied, and its behaviour projection drops only the reported participant version.
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { describe, expect, expectTypeOf, it } from "vitest";
import {
  type Assembly,
  type ComponentDeclaration,
  type ResolvedPlan,
  SLOT_CATALOGUE,
  SLOT_KEYS,
  SLOT_KINDS,
  behaviorProjection,
} from "../src/compose/index.js";
import { partIds } from "../src/generated/registry.js";
import { check, seamTypeHomes, validateIdentifier } from "../src/index.js";
import type { PlanBinding } from "../src/run/index.js";
import { schemaSources } from "../src/schemas.js";
import {
  ComponentDeclarationSchema,
  PlanBindingSchema,
  PlanBoundSchema,
  ProfileBindingSchema,
  ResolvedPlanSchema,
  RunSettingsSchema,
  SlotContractSchema,
} from "../src/sources/compose.js";
import { PACKAGE_DIR } from "./support/node.js";
import { H, envelope, runRef, scope } from "./support/values.js";

const valid = (schema: object, value: unknown) =>
  check(schema, JSON.parse(JSON.stringify(value))).ok;
const report = (entry: string) =>
  JSON.parse(readFileSync(`${PACKAGE_DIR}api/${entry}.api.json`, "utf8")) as {
    exports: Record<string, { kind: string }>;
  };
const content = {
  origin: scope,
  erasureScope: "es-1",
  epoch: 0,
  digest: `hmac-sha256:${"a".repeat(64)}`,
  digestDomain: "keyed-content@1",
  byteLength: 12,
};
const identity = {
  kind: "@heniochos/context#compactSummarizeOldest" as const,
  version: "0.1.0",
  implDigest: H("1"),
};

/** A context component's declaration: two knobs, each with its default, effect and effect test. */
const declaration: ComponentDeclaration = {
  kind: identity.kind,
  version: identity.version,
  fills: [SLOT_KEYS.contextCompact],
  ordering: { position: "innermost" },
  knobs: [
    {
      name: "keepLast",
      schema: { type: "integer", minimum: 1 },
      default: 4,
      effect: [{ observable: "model-request" }],
      effectTest: "context.compact.keep-last",
    },
    {
      name: "trigger",
      schema: { enum: ["auto", "manual"] },
      default: "auto",
      effect: [{ observable: "event", kind: "context.compaction.started", fields: ["trigger"] }],
      effectTest: "context.compact.trigger",
    },
  ],
  needs: ["model", "sink"],
  emits: ["context.compaction.started"],
  placement: "in-process",
};
/** The resolution the plan records: every knob of the declaration, its default applied where nothing was set. */
const resolve = (d: ComponentDeclaration, set: Record<string, unknown>) =>
  Object.fromEntries(
    d.knobs.map((k) => [k.name, Object.hasOwn(set, k.name) ? set[k.name] : k.default]),
  );
const instance = (set: Record<string, unknown>) => ({
  id: "ci-1",
  identity,
  slot: SLOT_KEYS.contextCompact,
  ordinal: 0,
  knobs: resolve(declaration, set),
  configDigest: H("2"),
  placement: "in-process",
});
const plan = (set: Record<string, unknown> = {}, participantVersion = "1.2.3") => ({
  schema: "heniochos/plan@1",
  participantClass: "hosted",
  overlays: [],
  instances: [instance(set)],
  bindings: {
    model: {
      ref: { endpoint: "anthropic", model: "claude-haiku-5-5" },
      adapter: { kind: "@heniochos/model#anthropicMessages", version: "0.1.0", implDigest: H("3") },
    },
    authority: { policyDigest: H("4"), vocabulary: "heniochos/capability@2" },
    sandbox: { backend: "local", configDigest: H("5") },
    envelope,
    effects: { policyDigest: H("7") },
    secrets: ["API_TOKEN"],
  },
  hosted: {
    adapter: { kind: "@heniochos/hosting-claude#adapter", version: "0.1.0" },
    participantVersion,
    capabilityRecordDigest: H("8"),
    opaque: true,
  },
  identified: true,
  researchOnly: false,
});
const binding: PlanBinding = {
  planDigest: H("9"),
  definitionDigest: "sdk-built",
  identified: true,
  plan: content as PlanBinding["plan"],
  bindings: { priceTable: H("a"), capabilities: H("b") },
};

describe("slot keys and the catalogue (AC3; REQ-DX-143)", () => {
  it("every slot-key constant matches <part>/<name>@<major> by T2's validator, as a first-party key", () => {
    for (const key of Object.values(SLOT_KEYS)) {
      expect(validateIdentifier("slotKey", key, "first-party"), key).toEqual({
        ok: true,
        value: key,
      });
    }
    // U1's dotted spelling is not the grammar's, so the constants carry its kebab-case form.
    expect(validateIdentifier("slotKey", "kernel/decision.prepareRequest@1").ok).toBe(false);
  });

  it("the constants live in ./compose and nowhere else", () => {
    for (const name of ["SLOT_KEYS", "SLOT_CATALOGUE", "SLOT_KINDS"]) {
      expect(Object.keys(report("compose").exports), name).toContain(name);
      for (const other of ["index", "run", "model", "harness"]) {
        expect(Object.keys(report(other).exports), `${other} ${name}`).not.toContain(name);
      }
    }
  });

  it("the catalogue holds the kernel's decision and outcome-observer slots and context/notice@1, each a valid contract owned by the part its key names", () => {
    const keys = SLOT_CATALOGUE.map((s) => s.key);
    expect(new Set(keys).size).toBe(keys.length);
    expect([...keys].sort()).toEqual(Object.values(SLOT_KEYS).sort());
    const kernelDecisions = SLOT_CATALOGUE.filter(
      (s) => s.owner === "kernel" && s.kind === "decision",
    ).map((s) => s.key);
    expect(kernelDecisions).toEqual([
      "kernel/decision-prepare-request@1",
      "kernel/decision-finish-turn@1",
      "kernel/decision-retry@1",
    ]);
    expect(SLOT_CATALOGUE.find((s) => s.key === "kernel/observe-outcome@1")).toMatchObject({
      kind: "observer",
      owner: "kernel",
      removable: true,
      cardinality: { min: 0, max: "many" },
    });
    expect(SLOT_CATALOGUE.find((s) => s.key === "context/notice@1")).toMatchObject({
      kind: "provider",
      owner: "context",
      removable: true,
    });
    for (const s of SLOT_CATALOGUE) {
      expect(valid(SlotContractSchema, s), s.key).toBe(true);
      expect(s.key.startsWith(`${s.owner}/`), s.key).toBe(true);
      expect(partIds, s.key).toContain(s.owner);
      if (s.kind === "decision") {
        expect(s, s.key).toMatchObject({
          removable: false,
          default: "owner-default",
          cardinality: { min: 1, max: 1 },
        });
      }
    }
    expect(new Set(SLOT_CATALOGUE.map((s) => s.kind))).toEqual(new Set(SLOT_KINDS));
    expect(valid(SlotContractSchema, { ...SLOT_CATALOGUE[0], key: "kernel" })).toBe(false);
  });
});

describe("the component model is types only (AC4; REQ-KRN-204, REQ-ARCH-213)", () => {
  it("the declaration, slot, ordering and knob types are reported as types, and Assembly is homed in ./compose", () => {
    const exports = report("compose").exports;
    for (const name of [
      "ComponentDeclaration",
      "SlotContract",
      "SlotKey",
      "SlotKind",
      "Ordering",
      "KnobSpec",
      "ComponentInstance",
      "ComponentIdentity",
      "Assembly",
      "Component",
    ]) {
      expect([name, exports[name]?.kind]).toEqual([
        name,
        expect.stringMatching(/^(type|interface)$/),
      ]);
    }
    expect(seamTypeHomes.Assembly).toBe("./compose");
  });

  it("contracts/compose imports only its own modules, never the compose part", () => {
    const dir = `${PACKAGE_DIR}src/compose/`;
    for (const file of readdirSync(dir)) {
      const specifiers = [...readFileSync(dir + file, "utf8").matchAll(/from "([^"]+)"/g)].map(
        (m) => m[1],
      );
      for (const s of specifiers) {
        expect(s, `${file} ${s}`).toMatch(/^\.\.?\//);
      }
    }
  });

  it("a declaration validates; one with no slot, an inert knob or an unknown seam refuses", () => {
    expect(valid(ComponentDeclarationSchema, declaration)).toBe(true);
    expect(valid(ComponentDeclarationSchema, { ...declaration, fills: [] })).toBe(false);
    expect(
      valid(ComponentDeclarationSchema, {
        ...declaration,
        knobs: [{ ...declaration.knobs[0], effect: [] }],
      }),
    ).toBe(false);
    expect(valid(ComponentDeclarationSchema, { ...declaration, needs: ["ledger"] })).toBe(false);
    expect(valid(ComponentDeclarationSchema, { ...declaration, fills: ["context/compact"] })).toBe(
      false,
    );
  });
});

describe("plan@1, RunSettings, PlanBinding and the plan.bound payload (AC5; REQ-ARCH-213)", () => {
  it("each has one TypeBox source and a committed schema; PlanBinding is exported from ./run", () => {
    const sources = schemaSources as unknown as Record<string, { $id: string }>;
    const ids: Record<string, string> = {
      ResolvedPlan: "heniochos/plan@1",
      RunSettings: "heniochos/run-settings@1",
      PlanBinding: "heniochos/plan-binding@1",
      PlanBound: "heniochos/compose/plan-bound@1",
    };
    for (const [name, id] of Object.entries(ids)) {
      expect(sources[name]?.$id, name).toBe(id);
      expect(
        Object.values(sources).filter((s) => s.$id === id),
        name,
      ).toHaveLength(1);
      expect(
        existsSync(`${PACKAGE_DIR}schemas/${id.slice("heniochos/".length, -2)}.1.json`),
        name,
      ).toBe(true);
    }
    expect(Object.keys(report("run").exports)).toContain("PlanBinding");
    expect(Object.keys(report("compose").exports)).toEqual(
      expect.arrayContaining(["ResolvedPlan", "RunSettings", "PlanBound", "Assembly"]),
    );
    expectTypeOf<Assembly["planDigest"]>().toEqualTypeOf<`sha256:${string}`>();
  });

  it("a resolved-defaults fixture: the plan holds every declared knob, its default applied where nothing was set", () => {
    const p = plan({ keepLast: 8 });
    expect(valid(ResolvedPlanSchema, p)).toBe(true);
    expect(p.instances[0]?.knobs).toEqual({ keepLast: 8, trigger: "auto" });
    expect(Object.keys(p.instances[0]?.knobs ?? {})).toEqual(declaration.knobs.map((k) => k.name));
    expect(
      valid(ResolvedPlanSchema, { ...p, bindings: { ...p.bindings, envelope: undefined } }),
    ).toBe(false);
    expect(valid(ResolvedPlanSchema, { ...p, schema: "heniochos/plan@2" })).toBe(false);
  });

  it("the exact behaviour projection: a reported participant version never changes it, any behaviour value does", () => {
    const a = plan({}, "1.2.3") as unknown as ResolvedPlan;
    const b = plan({}, "unknown") as unknown as ResolvedPlan;
    expect(behaviorProjection(a)).toEqual(behaviorProjection(b));
    expect(behaviorProjection(a)).not.toHaveProperty("hosted.participantVersion");
    expect(behaviorProjection(a)).toEqual({
      ...a,
      hosted: { adapter: a.hosted?.adapter, capabilityRecordDigest: H("8"), opaque: true },
    });
    expect(behaviorProjection(plan({ keepLast: 8 }) as unknown as ResolvedPlan)).not.toEqual(
      behaviorProjection(a),
    );
    const native = {
      ...a,
      participantClass: "native",
      hosted: undefined,
    } as unknown as ResolvedPlan;
    expect(behaviorProjection(native)).toBe(native);
  });

  it("the profile binding follows I3: domain and capability binding bear on behaviour, debt status is no member", () => {
    const domain = {
      provider: "anthropic",
      requestedModel: "claude-haiku-5-5",
      immutableSnapshot: { unavailable: true },
      endpoint: "anthropic",
      route: H("1"),
      upstream: { unavailable: true },
      dialect: { id: "anthropic-messages", revision: "2023-06-01" },
      adapter: H("2"),
      capabilityEvidence: H("3"),
      effectiveDefaults: H("4"),
      requestConfig: H("5"),
      identityAssurance: "declared-route",
    };
    const profile = {
      id: "haiku-coding",
      version: "1.0.0",
      behaviorDigest: H("6"),
      domain,
      capabilityBinding: H("7"),
      compiledOverlay: H("8"),
      componentClosure: H("9"),
      rules: [{ id: "cache-system", content: H("a") }],
    };
    expect(valid(ProfileBindingSchema, profile)).toBe(true);
    const { capabilityBinding: _cb, ...metadataOnly } = profile;
    expect(valid(ProfileBindingSchema, metadataOnly)).toBe(false);
    expect(
      valid(ProfileBindingSchema, {
        ...profile,
        rules: [{ id: "cache-system", content: H("a"), debtRevision: H("b") }],
      }),
    ).toBe(false);
    expect(
      valid(ResolvedPlanSchema, { ...plan(), bindings: { ...plan().bindings, profile } }),
    ).toBe(true);
  });

  it("RunSettings, PlanBinding and the plan.bound payload validate; a plan binding without its digest or with a price table inside the plan refuses", () => {
    expect(
      valid(RunSettingsSchema, {
        envelope: { profile: "default@1" },
        authority: { policy: "policy:@heniochos/authority#deny-first@^0" },
        sandbox: { backend: "local", network: "none" },
      }),
    ).toBe(true);
    expect(
      valid(RunSettingsSchema, {
        envelope: { profile: "default@1" },
        sandbox: { backend: "local" },
      }),
    ).toBe(false);
    expect(valid(PlanBindingSchema, binding)).toBe(true);
    expect(valid(PlanBoundSchema, { run: runRef, binding })).toBe(true);
    const { planDigest: _d, ...undigested } = binding;
    expect(valid(PlanBindingSchema, undigested)).toBe(false);
    expect(
      valid(ResolvedPlanSchema, {
        ...plan(),
        bindings: { ...plan().bindings, priceTable: H("a") },
      }),
    ).toBe(false);
  });
});
