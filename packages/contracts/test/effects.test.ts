// AC5, AC5a (REQ-ARCH-209, REQ-DX-153; SD-032; ADR-051): the effect classes and modes, `EffectSpec`
// with probes, compensation from key or snapshot and `absenceSafe`, `awaiting_input`, stop
// evidence that never comes from a deadline and carries the holder generation and key release
// proof, and the pure idempotency-key derivation under golden vectors computed outside Node.
import { readFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import { describe, expect, expectTypeOf, it } from "vitest";
import { canonicalize, check, valueEntries } from "../src/index.js";
import {
  EFFECT_CLASSES,
  type EffectSpec,
  type StopEvidence,
  idempotencyKey,
} from "../src/run/index.js";
import { EffectIntendedBodySchema, EffectIntendedBodyV2Schema } from "../src/sources/effects.js";
import {
  EffectSpecSchema,
  EffectStateSchema,
  IdempotencyModeSchema,
  StopEvidenceSchema,
  StopResultSchema,
} from "../src/sources/run.js";
import { PACKAGE_DIR, fixture, runNode } from "./support/node.js";
import { H, immutableRef, prng, recordRef, scope } from "./support/values.js";

const result = (schema: object, value: unknown) => check(schema, JSON.parse(JSON.stringify(value)));
const valid = (schema: object, value: unknown) => result(schema, value).ok;
const issues = (schema: object, value: unknown) => {
  const r = result(schema, value);
  return r.ok || r.error.kind !== "invalid"
    ? []
    : r.error.issues.map((i) => `${i.code} ${i.path.join("/")}`);
};

const reason = { code: "recovery/descendant_unknown", schema: immutableRef.schema };
const evidence = {
  subject: { placement: "placement-1", holder: "holder-1", generation: 3 },
  mechanism: "process-tree",
  observedAt: "2026-11-12T18:30:00Z",
  proof: [recordRef],
  coveredDescendants: ["holder-1a"],
  keyHolders: ["key-holder-1"],
  keyReleaseProof: [recordRef],
  residual: [],
  externalEffects: [
    { effect: { run: recordRef.stream.ref, ordinal: 2 }, state: "unknown", proof: [] },
  ],
};

describe("effect classes, modes and EffectSpec (REQ-ARCH-209, REQ-DX-153)", () => {
  it("the five classes are the registered heniochos/effect-class@1 values, in caution order", () => {
    expect(EFFECT_CLASSES).toEqual(
      valueEntries.filter((v) => v.domain === "effect.class@1").map((v) => v.value),
    );
    expect(EFFECT_CLASSES).toEqual([
      "pure",
      "observe",
      "idempotent",
      "compensable",
      "irreversible",
    ]);
  });

  it("fixtures cover every class, the three idempotent modes, a probe, and compensation from key and from snapshot with absenceSafe", () => {
    const specs: EffectSpec[] = [
      { class: "pure", idempotency: "none", boundary: "none" },
      { class: "observe", idempotency: "none", boundary: "external" },
      { class: "idempotent", idempotency: "natural", boundary: "external" },
      { class: "idempotent", idempotency: "key", boundary: "external" },
      { class: "idempotent", idempotency: "precondition", boundary: "workspace" },
      {
        class: "compensable",
        idempotency: "none",
        boundary: "external",
        compensation: { tool: "undo_create" as never, from: "key", absenceSafe: true },
      },
      {
        class: "compensable",
        idempotency: "none",
        boundary: "workspace",
        compensation: { tool: "restore" as never, from: "snapshot", absenceSafe: false },
      },
      {
        class: "irreversible",
        idempotency: "none",
        boundary: "external",
        probe: { tool: "lookup_payment" as never, by: "key", consistency: "read-your-writes" },
      },
    ];
    for (const s of specs) {
      expect(valid(EffectSpecSchema, s), JSON.stringify(s)).toBe(true);
    }
    expect(new Set(specs.map((s) => s.class))).toEqual(new Set(EFFECT_CLASSES));
    expect(specs.filter((s) => s.class === "idempotent").map((s) => s.idempotency)).toEqual([
      "natural",
      "key",
      "precondition",
    ]);
    expect(specs.flatMap((s) => (s.compensation ? [s.compensation.from] : []))).toEqual([
      "key",
      "snapshot",
    ]);
  });

  it("refuses a sixth class, an unknown mode or compensation source, and a compensation without absenceSafe", () => {
    const base = { class: "compensable", idempotency: "none", boundary: "external" };
    expect(valid(EffectSpecSchema, { ...base, class: "sandboxed-exec" })).toBe(false);
    expect(valid(IdempotencyModeSchema, "maybe")).toBe(false);
    expect(
      valid(EffectSpecSchema, {
        ...base,
        compensation: { tool: "undo", from: "memory", absenceSafe: true },
      }),
    ).toBe(false);
    expect(valid(EffectSpecSchema, { ...base, compensation: { tool: "undo", from: "key" } })).toBe(
      false,
    );
    expect(
      valid(EffectSpecSchema, { ...base, probe: { tool: "p", by: "key", consistency: "strong" } }),
    ).toBe(false);
  });

  it("awaiting_input is a state of its own; a generic displayed unknown is not a state", () => {
    expect(valid(EffectStateSchema, "awaiting_input")).toBe(true);
    for (const s of ["in_doubt", "settled_unknown", "resolved", "unresolved", "abandoned"]) {
      expect(valid(EffectStateSchema, s), s).toBe(true);
    }
    for (const s of ["unknown", "timed_out", "awaiting_decision"]) {
      expect(valid(EffectStateSchema, s), s).toBe(false);
    }
  });
});

describe("stop evidence (REQ-ARCH-209)", () => {
  it("a stop is never derived from a deadline: no timeout, deadline, abort, expiry or disconnect mechanism validates", () => {
    expect(valid(StopEvidenceSchema, evidence)).toBe(true);
    for (const mechanism of [
      "deadline",
      "timeout",
      "lease-expiry",
      "cooperative-abort",
      "disconnect",
      "not-found",
      "kill-requested",
    ]) {
      expect(issues(StopEvidenceSchema, { ...evidence, mechanism }), mechanism).toContain(
        "anyOf mechanism",
      );
    }
    // @ts-expect-error a deadline is never a stop mechanism
    const deadline: StopEvidence["mechanism"] = "deadline";
    expect(deadline).toBe("deadline");
    expect(valid(StopEvidenceSchema, { ...evidence, proof: [] })).toBe(false);
  });

  it("AC5a: the observed holder generation and the key release proof are required, and a release needs its proof", () => {
    const { generation: _g, ...subject } = evidence.subject;
    expect(issues(StopEvidenceSchema, { ...evidence, subject })).toContain("required subject");
    const { keyReleaseProof: _p, ...withoutProof } = evidence;
    expect(issues(StopEvidenceSchema, withoutProof)).toContain("required ");
    expect(issues(StopEvidenceSchema, { ...evidence, keyReleaseProof: [] })).toContain(
      "minItems keyReleaseProof",
    );
    expect(valid(StopEvidenceSchema, { ...evidence, keyHolders: [], keyReleaseProof: [] })).toBe(
      true,
    );
    expectTypeOf<StopEvidence["subject"]["generation"]>().toEqualTypeOf<number>();
    expectTypeOf<StopEvidence>().toHaveProperty("keyReleaseProof");
  });

  it("a confirmed stop leaves no residual holder; missing descendants make it held, with a reason", () => {
    const residual = [{ holder: "holder-2", reason }];
    expect(valid(StopResultSchema, { kind: "confirmed", evidence })).toBe(true);
    expect(
      valid(StopResultSchema, { kind: "confirmed", evidence: { ...evidence, residual } }),
    ).toBe(false);
    expect(
      valid(StopResultSchema, {
        kind: "held",
        evidence: { ...evidence, residual },
        reasons: [reason],
      }),
    ).toBe(true);
    expect(
      valid(StopResultSchema, { kind: "held", evidence: { ...evidence, residual }, reasons: [] }),
    ).toBe(false);
    expect(valid(StopResultSchema, { kind: "unsupported", reason })).toBe(true);
    expect(valid(StopResultSchema, { kind: "deadline-reached" })).toBe(false);
    // A stop never states that an external effect settled without that effect's own proof.
    const settled = {
      effect: { run: recordRef.stream.ref, ordinal: 2 },
      state: "settled",
      proof: [],
    };
    expect(valid(StopEvidenceSchema, { ...evidence, externalEffects: [settled] })).toBe(false);
    expect(
      valid(StopEvidenceSchema, {
        ...evidence,
        externalEffects: [{ ...settled, proof: [recordRef] }],
      }),
    ).toBe(true);
  }, 30_000);
});

describe("idempotencyKey (REQ-DX-153; R3 §4.4)", () => {
  const { vectors } = JSON.parse(readFileSync(fixture("idempotency-vectors.json"), "utf8")) as {
    vectors: {
      runId: string;
      effect: number;
      canonical: string;
      key: string;
    }[];
  };

  it("reproduces the golden vectors computed outside Node", () => {
    expect(vectors.length).toBeGreaterThan(0);
    for (const v of vectors) {
      expect(canonicalize({ runId: v.runId, effect: v.effect })).toEqual({
        ok: true,
        value: v.canonical,
      });
      expect(idempotencyKey(v.runId, v.effect)).toEqual({ ok: true, value: v.key });
    }
  });

  it("is stable for one effect and distinct across effects and runs; the attempt and fence are not inputs", () => {
    expectTypeOf(idempotencyKey).parameters.toEqualTypeOf<[runId: string, effect: number]>();
    const rand = prng(9);
    const seen = new Map<string, string>();
    for (let i = 0; i < 300; i++) {
      const runId = `run-${Math.floor(rand() * 40)}`;
      const effect = 1 + Math.floor(rand() * 40);
      const a = idempotencyKey(runId, effect);
      expect(a).toEqual(idempotencyKey(runId, effect));
      if (!a.ok) {
        throw new Error("unexpected refusal");
      }
      const prior = seen.get(a.value);
      expect(prior === undefined || prior === `${runId}#${effect}`).toBe(true);
      seen.set(a.value, `${runId}#${effect}`);
    }
  });

  it("refuses a malformed run id or effect ordinal with a typed refusal", () => {
    for (const effect of [0, -1, 1.5, 2 ** 53, Number.NaN]) {
      expect(idempotencyKey("run-1", effect)).toMatchObject({
        ok: false,
        error: { kind: "refused", code: "effect_ordinal_invalid" },
      });
    }
    for (const runId of ["", "a/b", "a b", "x".repeat(129), 7 as never]) {
      expect(idempotencyKey(runId, 1)).toMatchObject({
        ok: false,
        error: { kind: "refused", code: "run_id_invalid" },
      });
    }
  });

  it("is pure: the built subpath derives keys under ambient denial, touching nothing", () => {
    const RUN = pathToFileURL(`${PACKAGE_DIR}dist/run/index.js`).href;
    const r = runNode(
      `const R = await import(${JSON.stringify(RUN)});
       const out = [R.idempotencyKey("run-1", 1), R.idempotencyKey("run-1", 0)].map((x) => x.ok);
       console.log(JSON.stringify({ out, ...globalThis.__ambient.restore() }));`,
      { preload: fixture("deny-ambient.mjs") },
    );
    expect(r.status, r.stderr).toBe(0);
    expect(JSON.parse(r.stdout)).toEqual({
      out: [true, false],
      touched: [],
      added: [],
      listeners: [],
    });
  });
});

describe("effect-intended@2: the call's preview and its tool-call id (T94n.7a AC1; REQ-RUN-200, REQ-SEC-223)", () => {
  const ref = (c: string) => ({
    origin: scope,
    erasureScope: "erasure-1",
    epoch: 0,
    digest: `hmac-sha256:${c.repeat(64)}`,
    digestDomain: "keyed-content@1",
    byteLength: 12,
  });
  const body = {
    correlationId: "e2",
    tool: { id: "shell", version: "1.0.0" },
    args: ref("a"),
    delivery: {
      classVocabulary: "heniochos/effect-class@1",
      class: "irreversible",
      idempotency: "none",
      boundary: "host",
      key: H("b"),
      argsDigest: `hmac-sha256:${"a".repeat(64)}`,
      recovery: {
        delivery: "at-most-once",
        onDoubt: "surface",
        onUnknown: "surface",
        maxAttempts: 1,
      },
    },
    timeoutMs: 1000,
    parent: 1,
  };
  const surface = { toolCallId: "toolu_1" };

  it("admits a preview, a surface, both and neither, and refuses every other form", () => {
    for (const v of [
      { ...body, preview: ref("c") },
      { ...body, surface },
      { ...body, preview: ref("c"), surface },
      body,
    ]) {
      expect(valid(EffectIntendedBodyV2Schema, v)).toBe(true);
    }
    for (const v of [
      { ...body, extra: 1 },
      { ...body, preview: "the call's preview, inline" },
      { ...body, toolCallId: "toolu_1" },
      { ...body, surface: { ...surface, call: "toolu_1" } },
      { ...body, surface: {} },
      { ...body, surface: { toolCallId: "" } },
      { ...body, surface: { toolCallId: "t".repeat(257) } },
      { ...body, surface: { toolCallId: "toolu 1" } },
    ]) {
      expect(valid(EffectIntendedBodyV2Schema, v)).toBe(false);
    }
    expect(
      valid(EffectIntendedBodyV2Schema, { ...body, surface: { toolCallId: "t".repeat(256) } }),
    ).toBe(true);
    // Each revision-1 body is still valid at revision 1, and a revision-2 member is not.
    expect(valid(EffectIntendedBodySchema, body)).toBe(true);
    expect(valid(EffectIntendedBodySchema, { ...body, surface })).toBe(false);
    const committed = JSON.parse(
      readFileSync(new URL("../schemas/effect-intended.2.json", import.meta.url), "utf8"),
    ) as { $id: string };
    expect(committed.$id).toBe("heniochos/effect-intended@2");
  });
});
