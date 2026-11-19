// T13 AC3 to AC8 (SD-038, SD-178, SD-179, SD-180, SD-194, SD-195; REQ-ARCH-215, REQ-ARCH-216; ADR-073
// to ADR-078): the closed `CallOutcome` with its guard mapping; the assembly, segment, final-output,
// concurrency and stop-kind records; lineage-qualified handles and encrypted labels, with label joins
// that are pure and monotone; the rewind receipt; the reveal, behaviour-change, revocation, memory and
// import records; and the injected revalidate and resume-gate seams.
import { readFileSync } from "node:fs";
import { describe, expect, expectTypeOf, it } from "vitest";
import { type ImmutableRef, check, seamTypeHomes } from "../src/index.js";
import {
  type ExposureFact,
  type FlowLabel,
  type Revalidator,
  joinFlowLabels,
  joinIntegrity,
  untrustedSinceTrustedInput,
} from "../src/authority/index.js";
import {
  CALL_OUTCOME_GUARDS,
  CALL_OUTCOME_KINDS,
  CALL_REJECTIONS,
  type ContextRewindReceipt,
  type Revocation,
  REJECTION_GUARDS,
  checkRewindReceipt,
  narrowBy,
} from "../src/harness/index.js";
import { GUARD_COUNTERS, type ResumeGate } from "../src/run/index.js";
import * as calls from "../src/sources/calls.js";
import * as flow from "../src/sources/flow.js";
import {
  ContextRewindReceiptSchema,
  HandleBindingSchema,
  HandleResolutionSchema,
} from "../src/sources/harness.js";
import { schemaSources } from "../src/schemas.js";
import { PACKAGE_DIR } from "./support/node.js";
import { H, prng, runRef, scope } from "./support/values.js";

const valid = (schema: object, value: unknown) =>
  check(schema, JSON.parse(JSON.stringify(value))).ok;
/** A fixture as its generated type: the brands are type-level only. */
const typed = <T>(v: unknown): T => JSON.parse(JSON.stringify(v)) as T;
const report = (entry: string) =>
  JSON.parse(readFileSync(`${PACKAGE_DIR}api/${entry}.api.json`, "utf8")) as {
    exports: Record<string, { kind: string }>;
  };
const content = (c = "a") => ({
  origin: scope,
  erasureScope: "es-1",
  epoch: 0,
  digest: `hmac-sha256:${c.repeat(64)}`,
  digestDomain: "keyed-content@1",
  byteLength: 4,
});
const event = (seq: number) => ({ run: runRef, seq, hash: H("e") });
const item = (seq: number, n = 1) => ({ event: event(seq), item: n });
const head = { kind: "committed", seq: 9, hash: H("f") };
const position = (epoch: number) => ({ run: runRef, head, epoch, boundary: event(2) });
const effect = (ordinal: number) => ({ run: runRef, ordinal });
const record = { stream: { kind: "run", ref: runRef }, seq: 3, hash: H("b") };
const ref = (c: string) => ({
  schema: { id: "heniochos/instruction-item@1", digest: H("c") },
  digest: H(c),
});
/** The exhaustive join test runs about 7,000 joins; under the parallel suite it takes seconds (chain notes: heavy suites). */
const HEAVY = 60_000;
const generation = {
  storeEpoch: 0,
  session: 1,
  principalPolicy: 1,
  grants: 1,
  writer: 1,
  scopeFreeze: 0,
  placement: 0,
};

describe("CallOutcome and the guard mapping (AC3; SD-178)", () => {
  const outcomes = [
    {
      kind: "rejected",
      rejection: "invalid_arguments",
      errors: [{ pointer: "/path", expected: "string", received: "number" }],
    },
    { kind: "denied", tool: "edit", decision: record },
    { kind: "ok", tool: "read", result: { content: content(), label: content("b") } },
    { kind: "tool_error", tool: "shell", errorClass: "execution_failed", message: content() },
    { kind: "timeout", tool: "shell", stop: "hard", acknowledged: true },
    { kind: "cancelled", tool: "shell", stop: "cooperative" },
    { kind: "unknown", tool: "write" },
  ];

  it("is a closed set: each kind validates, and an unknown kind, error class or rejection fails Check", () => {
    expect(calls.CallOutcomeSchema.anyOf.map((b) => b.properties.kind.const)).toEqual([
      ...CALL_OUTCOME_KINDS,
    ]);
    for (const o of outcomes) {
      expect(valid(calls.CallOutcomeSchema, o), o.kind).toBe(true);
    }
    for (const bad of [
      { kind: "skipped", tool: "read" },
      { ...outcomes[3], errorClass: "_custom" },
      { ...outcomes[0], rejection: "schema_mismatch" },
      { ...outcomes[4], stop: "soft" },
    ]) {
      expect(valid(calls.CallOutcomeSchema, bad), JSON.stringify(bad)).toBe(false);
    }
    const six = Array.from({ length: 6 }, (_, i) => ({
      pointer: `/a/${i}`,
      expected: "string",
      received: "number",
    }));
    expect(valid(calls.CallOutcomeSchema, { ...outcomes[0], errors: six })).toBe(false);
  });

  it("each rejection code maps to exactly one guard counter, and the outcome table is K3's", () => {
    expect(Object.keys(REJECTION_GUARDS).sort()).toEqual([...CALL_REJECTIONS].sort());
    for (const r of CALL_REJECTIONS) {
      expect(
        GUARD_COUNTERS.filter((g) => g === REJECTION_GUARDS[r]),
        r,
      ).toHaveLength(1);
    }
    expect(Object.keys(CALL_OUTCOME_GUARDS).sort()).toEqual([...CALL_OUTCOME_KINDS].sort());
    const expected: Record<string, [string[], string[]]> = {
      rejected: [["maxConsecutiveMalformed"], []],
      denied: [["maxIdenticalToolErrors"], []],
      ok: [[], ["maxConsecutiveMalformed", "maxConsecutiveToolErrors"]],
      tool_error: [["maxConsecutiveToolErrors", "maxIdenticalToolErrors"], []],
      timeout: [["maxConsecutiveToolErrors", "maxIdenticalToolErrors"], []],
      cancelled: [[], []],
      unknown: [[], []],
    };
    for (const [kind, [counts, resets]] of Object.entries(expected)) {
      const m = CALL_OUTCOME_GUARDS[kind as keyof typeof CALL_OUTCOME_GUARDS];
      expect([...m.counts], kind).toEqual(counts);
      expect([...m.resets], kind).toEqual(resets);
      for (const g of [...m.counts, ...m.resets]) {
        expect(GUARD_COUNTERS as readonly string[]).toContain(g);
      }
    }
    for (const r of CALL_REJECTIONS) {
      expect(CALL_OUTCOME_GUARDS.rejected.counts).toEqual([REJECTION_GUARDS[r]]);
    }
  });
});

describe("assembly, final output, concurrency and stop kinds (AC4; SD-179, SD-180)", () => {
  const count = { value: 10, method: "local_tokenizer" };
  const segment = {
    tier: "stable",
    source: "plan",
    ref: event(1),
    class: "structural",
    trust: "endorsed",
    role: "system",
    chunk: H("1"),
    tokens: count,
  };
  const range = { first: 0, chunks: 1, tokens: count };
  const assembly = {
    assembler: { kind: "@heniochos/context#tiered", version: "0.1.0" },
    need: "full",
    epoch: 0,
    tiers: {
      stable: range,
      context: range,
      history: range,
      volatile: { first: 3, chunks: 0, tokens: { value: 0, method: "heuristic" } },
    },
    boundaries: { stable: 0, context: 1, history: 2 },
    bySource: { plan: count, tool: count },
    notices: [],
    window: { tokens: 200000, provenance: "capability" },
    estimate: { inputTokens: 30, method: "reported_plus_delta", errorBound: 5 },
  };

  it("the assembly record and its segments validate; only a plan or framework segment is structural; an unknown tier or source fails", () => {
    expect(valid(calls.AssemblyRecordSchema, assembly)).toBe(true);
    expect(valid(calls.AssemblySegmentSchema, segment)).toBe(true);
    expect(
      valid(calls.AssemblySegmentSchema, { ...segment, source: "tool", class: "content" }),
    ).toBe(true);
    for (const bad of [
      { ...segment, source: "tool" },
      { ...segment, tier: "cache" },
      { ...segment, source: "repo" },
      { ...segment, trust: "trusted" },
    ]) {
      expect(valid(calls.AssemblySegmentSchema, bad), JSON.stringify(bad)).toBe(false);
    }
    // The record names a need by its view: every `ContextNeed` view validates, and nothing else does.
    const views = calls.ContextNeedSchema.anyOf.map((b) => b.properties.view.const as string);
    for (const need of views) {
      expect(valid(calls.AssemblyRecordSchema, { ...assembly, need }), need).toBe(true);
    }
    for (const bad of [
      { ...assembly, need: "rewind" },
      { ...assembly, bySource: { repo: count } },
      { ...assembly, tiers: { ...assembly.tiers, volatile: undefined } },
    ]) {
      expect(valid(calls.AssemblyRecordSchema, bad)).toBe(false);
    }
  });

  it("final output, concurrency and stop kind validate their fixtures and reject an unknown kind; a truncated output carries no repair", () => {
    expect(
      valid(calls.FinalOutputSchema, {
        kind: "valid",
        route: "submit",
        result: content(),
        repairs: ["R2"],
        strict: "enforced",
      }),
    ).toBe(true);
    expect(
      valid(calls.FinalOutputSchema, {
        kind: "invalid",
        route: "native",
        rejection: "invalid_arguments",
        errors: [],
        repairs: [],
      }),
    ).toBe(true);
    expect(valid(calls.FinalOutputSchema, { kind: "truncated", route: "native" })).toBe(true);
    for (const bad of [
      { kind: "truncated", route: "native", repairs: ["R1"] },
      { kind: "accepted", route: "native" },
      { kind: "valid", route: "tool", result: content(), repairs: [], strict: "enforced" },
    ]) {
      expect(valid(calls.FinalOutputSchema, bad)).toBe(false);
    }
    expect(
      valid(calls.CallConcurrencySchema, { mode: "shared", keys: ["fs:/work/a.ts", "*-read"] }),
    ).toBe(true);
    for (const bad of [{ mode: "parallel" }, { mode: "shared", keys: ["/work/a.ts"] }]) {
      expect(valid(calls.CallConcurrencySchema, bad)).toBe(false);
    }
    for (const s of ["hard", "cooperative"]) {
      expect(check(calls.StopKindSchema, s).ok).toBe(true);
    }
    expect(check(calls.StopKindSchema, "graceful").ok).toBe(false);
    expect(check(calls.CompactionReasonSchema, "_custom").ok).toBe(false);
  });
});

describe("handles and labels (AC5; REQ-ARCH-215; SD-038)", () => {
  const binding = {
    id: { kind: "out", ordinal: 3 },
    lineage: "lin-1",
    origin: runRef,
    introduced: item(4, 2),
    at: { epoch: 1 },
    content: content(),
    labelRef: content("c"),
  };

  it("a handle without lineage, or without its exact item and epoch or head, fails validation", () => {
    expect(valid(HandleBindingSchema, binding)).toBe(true);
    expect(valid(HandleBindingSchema, { ...binding, at: { head } })).toBe(true);
    const { lineage: _l, ...noLineage } = binding;
    const { introduced: _i, ...noItem } = binding;
    const { at: _a, ...noPosition } = binding;
    for (const bad of [
      noLineage,
      noItem,
      noPosition,
      { ...binding, introduced: event(4) },
      { ...binding, at: { epoch: 1, head } },
      { ...binding, at: {} },
    ]) {
      expect(valid(HandleBindingSchema, bad)).toBe(false);
    }
    expect(valid(HandleResolutionSchema, { kind: "available", binding, content: content() })).toBe(
      true,
    );
    expect(
      valid(HandleResolutionSchema, {
        kind: "unavailable",
        state: "deleted",
        reason: { code: "x", schema: { id: "heniochos/reason@1", digest: H("1") } },
      }),
    ).toBe(false);
  });

  it("a label is encrypted at rest in its record shapes: a content reference, never a plaintext label or text", () => {
    const label = typed<FlowLabel>({
      integrity: "untrusted",
      readers: { kind: "unknown" },
      coverage: "closed",
      sources: [{ provenance: content("d"), generation }],
    });
    expect(valid(flow.FlowLabelSchema, label)).toBe(true);
    expect(valid(flow.LabeledRefSchema, { content: content(), label: content("b") })).toBe(true);
    for (const plain of [label, "untrusted", { integrity: "untrusted" }]) {
      expect(valid(flow.LabeledRefSchema, { content: content(), label: plain })).toBe(false);
      expect(valid(HandleBindingSchema, { ...binding, labelRef: plain })).toBe(false);
    }
    const members = Object.keys(flow.FlowLabelSchema.properties).sort().join();
    const embeds = (s: unknown): boolean =>
      !!s &&
      typeof s === "object" &&
      (Object.keys((s as { properties?: object }).properties ?? {})
        .sort()
        .join() === members ||
        Object.values(s).some(embeds));
    expect(
      Object.entries(schemaSources)
        .filter(([n, s]) => n !== "FlowLabel" && embeds(s))
        .map(([n]) => n),
    ).toEqual([]);
  });

  it(
    "the joins are pure and monotone: joining with an untrusted input never yields a more trusted label (exhaustive over small domains)",
    () => {
      const A = ref("a");
      const B = ref("b");
      const readers = [
        { kind: "unknown" },
        { kind: "policies", all: [A] },
        { kind: "policies", all: [B] },
        { kind: "policies", all: [A, B] },
      ] as const;
      const labels: FlowLabel[] = [];
      for (const integrity of ["endorsed", "untrusted", "unknown"] as const) {
        for (const r of readers) {
          for (const coverage of ["closed", "opaque"] as const) {
            for (const s of ["1", "2"]) {
              labels.push(
                typed<FlowLabel>({
                  integrity,
                  readers: r,
                  coverage,
                  sources: [{ provenance: content(s), generation }],
                }),
              );
            }
          }
        }
      }
      const deepFreeze = (o: unknown): void => {
        if (o && typeof o === "object") {
          Object.values(o).forEach(deepFreeze);
          Object.freeze(o);
        }
      };
      labels.forEach(deepFreeze);
      const rank = (i: string) => ["endorsed", "untrusted", "unknown"].indexOf(i);
      const constraints = (l: FlowLabel) =>
        l.readers.kind === "unknown" ? null : new Set(l.readers.all.map((x) => x.digest));
      let n = 0;
      for (const a of labels) {
        for (const b of labels) {
          const j = joinFlowLabels([a, b]);
          expect(j).toEqual(joinFlowLabels([b, a]));
          expect(j).toEqual(joinFlowLabels([a, b]));
          if (n++ % 97 === 0) {
            expect(valid(flow.FlowLabelSchema, j)).toBe(true);
          }
          expect(rank(j.integrity)).toBe(Math.max(rank(a.integrity), rank(b.integrity)));
          if (b.integrity !== "endorsed") {
            expect(j.integrity).not.toBe("endorsed");
          }
          const cj = constraints(j);
          const ca = constraints(a);
          const cb = constraints(b);
          if (ca === null || cb === null) {
            expect(cj).toBeNull();
          } else {
            for (const c of [...ca, ...cb]) {
              expect(cj?.has(c)).toBe(true);
            }
          }
          if (a.coverage === "opaque" || b.coverage === "opaque") {
            expect(j.coverage).toBe("opaque");
          }
          for (const s of [...a.sources, ...b.sources]) {
            expect(j.sources).toContainEqual(s);
          }
        }
      }
      for (const a of labels) {
        expect(joinFlowLabels([a, a])).toEqual(joinFlowLabels([a]));
      }
      const rand = prng(13);
      const pick = () => labels[Math.floor(rand() * labels.length)] as FlowLabel;
      for (let i = 0; i < 300; i++) {
        const [a, b, c] = [pick(), pick(), pick()];
        expect(joinFlowLabels([joinFlowLabels([a, b]), c])).toEqual(
          joinFlowLabels([a, joinFlowLabels([b, c])]),
        );
        expect(joinFlowLabels([a, b, c])).toEqual(joinFlowLabels([c, b, a]));
      }
      expect(joinIntegrity("endorsed", "unknown")).toBe("unknown");
      expect(() => joinFlowLabels([] as unknown as [FlowLabel])).toThrow(/at least one/);
    },
    HEAVY,
  );

  it("untrustedSinceTrustedInput is the interval indicator: set by an untrusted or unknown input since the last principal input, and never a clearance", () => {
    const P = (quotesUntrusted = false): ExposureFact => ({
      kind: "principal-input",
      quotesUntrusted,
    });
    const I = (integrity: "endorsed" | "untrusted" | "unknown"): ExposureFact => ({
      kind: "input",
      integrity,
    });
    const cases: [ExposureFact[], boolean][] = [
      [[], false],
      [[I("endorsed")], false],
      [[I("untrusted")], true],
      [[I("untrusted"), P()], false],
      [[P(), I("unknown")], true],
      [[P(true)], true],
      [[I("untrusted"), P(), I("endorsed")], false],
      [[P(), I("untrusted"), I("endorsed")], true],
    ];
    for (const [facts, out] of cases) {
      expect(untrustedSinceTrustedInput(facts), JSON.stringify(facts)).toBe(out);
    }
    const tainted = typed<FlowLabel>({
      integrity: "untrusted",
      readers: { kind: "unknown" },
      coverage: "closed",
      sources: [{ provenance: content("d"), generation }],
    });
    expect(untrustedSinceTrustedInput([I("untrusted"), P()])).toBe(false);
    expect(joinFlowLabels([tainted]).integrity).toBe("untrusted");
  });
});

describe("the rewind receipt (AC6; REQ-ARCH-215)", () => {
  const receipt: ContextRewindReceipt = JSON.parse(
    JSON.stringify({
      operation: { scope, principal: "p-1", id: "op-1" },
      op: "rewind",
      before: position(1),
      after: position(2),
      recorded: event(10),
      createdHandles: [],
      unresolved: [effect(3)],
      stateManifest: ref("1"),
      to: position(1),
      by: "principal",
      suffix: { from: event(5), through: head, effects: 3 },
      settledSuffix: [
        { effect: effect(1), outcome: record },
        { effect: effect(2), outcome: record },
      ],
      effectsMeaning: "still-applied-not-reverted",
      removed: [{ kind: "principal-input", item: item(6) }],
      receiptContent: content(),
    }),
  ) as ContextRewindReceipt;

  it("a complete receipt that removes only principal input validates and checks", () => {
    expect(valid(ContextRewindReceiptSchema, receipt)).toBe(true);
    expect(checkRewindReceipt(receipt).ok).toBe(true);
  });

  it("a receipt without a complete effect enumeration, or removing anything but principal input, fails", () => {
    const { settledSuffix: _s, ...noSuffix } = receipt;
    for (const bad of [
      noSuffix,
      { ...receipt, effectsMeaning: "reverted" },
      { ...receipt, removed: [{ kind: "tool-result", item: item(7) }] },
      { ...receipt, removed: [{ kind: "principal-input", item: item(6), workspace: true }] },
    ]) {
      expect(valid(ContextRewindReceiptSchema, bad)).toBe(false);
    }
    const codes = (r: unknown) => {
      const c = checkRewindReceipt(r as ContextRewindReceipt);
      return c.ok ? [] : c.error.map((i) => i.code);
    };
    expect(codes({ ...receipt, suffix: { ...receipt.suffix, effects: 4 } })).toEqual([
      "context/rewind_receipt_incomplete",
    ]);
    expect(codes({ ...receipt, unresolved: [] })).toEqual(["context/rewind_receipt_incomplete"]);
    expect(
      codes({ ...receipt, unresolved: [effect(2)], suffix: { ...receipt.suffix, effects: 2 } }),
    ).toEqual(["context/rewind_effect_duplicate"]);
    expect(codes({ ...receipt, removed: [...receipt.removed, ...receipt.removed] })).toEqual([
      "context/rewind_removal_duplicate",
    ]);
  });
});

describe("reveal, behaviour change, revocation, memory and import (AC7; REQ-ARCH-216)", () => {
  it("a reveal carries only prebound bytes, and a behaviour change requires its recompilation marker", () => {
    const reveal = { plan: H("1"), item: ref("2"), content: content() };
    expect(valid(flow.InstructionRevealSchema, reveal)).toBe(true);
    for (const bad of [
      { ...reveal, version: ref("3") },
      { ...reveal, text: "new rules" },
      { ...reveal, content: "plain bytes" },
    ]) {
      expect(valid(flow.InstructionRevealSchema, bad)).toBe(false);
    }
    const change = {
      subject: "skill",
      version: ref("4"),
      recompile: { from: H("1"), to: H("2"), binding: record },
    };
    expect(valid(flow.BehaviorChangeSchema, change)).toBe(true);
    const { recompile: _r, ...unmarked } = change;
    expect(valid(flow.BehaviorChangeSchema, unmarked)).toBe(false);
    expect(
      valid(flow.BehaviorChangeSchema, { ...change, recompile: { from: H("1"), binding: record } }),
    ).toBe(false);
  });

  it("a revocation can only narrow: it has no member that adds, and narrowBy keeps a subset of the active set", () => {
    expectTypeOf<keyof Revocation>().toEqualTypeOf<
      "subject" | "prior" | "withdrawn" | "recorded"
    >();
    const revocation: Revocation = JSON.parse(
      JSON.stringify({
        subject: "instruction",
        prior: ref("0"),
        withdrawn: [ref("2")],
        recorded: record,
      }),
    ) as Revocation;
    // @ts-expect-error a revocation cannot grant a version
    const widened: Revocation = { ...revocation, granted: [ref("9")] };
    expect(valid(flow.RevocationSchema, revocation)).toBe(true);
    expect(valid(flow.RevocationSchema, widened)).toBe(false);
    expect(valid(flow.RevocationSchema, { ...revocation, withdrawn: [] })).toBe(false);
    expectTypeOf(narrowBy).returns.toEqualTypeOf<ImmutableRef[]>();
    const rand = prng(216);
    for (let i = 0; i < 200; i++) {
      const active = ["1", "2", "3", "4", "5"].filter(() => rand() < 0.6).map(ref);
      const out = narrowBy(active, {
        ...revocation,
        withdrawn: [ref(String(1 + Math.floor(rand() * 6)))],
      });
      expect(out.length).toBeLessThanOrEqual(active.length);
      for (const v of out) {
        expect(active).toContainEqual(v);
      }
      for (const w of revocation.withdrawn) {
        expect(narrowBy(active, revocation)).not.toContainEqual(w);
      }
    }
  });

  it("memory acceptance publishes content, lineage, receipt and the channel CAS in one record, or is unreachable", () => {
    const published = {
      kind: "published",
      content: content(),
      lineage: { copiedFrom: content("b"), copy: record },
      receipt: record,
      channel: { channel: "mem-1", expectedBase: head, next: { ...head, seq: 10 } },
    };
    expect(valid(flow.MemoryAcceptanceSchema, published)).toBe(true);
    const { channel: _c, ...noCas } = published;
    const { receipt: _r, ...noReceipt } = published;
    for (const bad of [
      noCas,
      noReceipt,
      {
        kind: "unreachable",
        reason: { code: "cas_conflict", schema: { id: "heniochos/reason@1", digest: H("1") } },
        content: content(),
      },
    ]) {
      expect(valid(flow.MemoryAcceptanceSchema, bad)).toBe(false);
    }
  });

  it("a selected import is inert, records complete loss, and has no field that can carry a secret", () => {
    const selected = {
      source: ref("1"),
      stage: "preview",
      inert: true,
      loss: {
        complete: true,
        fields: [
          { pointer: "/mcpServers/github/env/TOKEN", disposition: "dropped", reason: "credential" },
        ],
      },
      secretNeeds: [{ name: "GITHUB_TOKEN" }],
    };
    expect(valid(flow.SelectedImportSchema, selected)).toBe(true);
    for (const bad of [
      { ...selected, inert: false },
      { ...selected, loss: { complete: false, fields: [] } },
      { ...selected, secretNeeds: [{ name: "GITHUB_TOKEN", value: "ghp_x" }] },
      { ...selected, install: true },
    ]) {
      expect(valid(flow.SelectedImportSchema, bad), JSON.stringify(bad)).toBe(false);
    }
    const strings: string[] = [];
    const walk = (s: unknown, path: string): void => {
      if (!s || typeof s !== "object") {
        return;
      }
      const o = s as Record<string, unknown>;
      if (o.type === "string" && o.pattern === undefined && o.const === undefined) {
        strings.push(path);
      }
      for (const [k, v] of Object.entries(o)) {
        walk(v, `${path}/${k}`);
      }
    };
    walk(flow.SelectedImportSchema, "");
    expect(strings).toEqual([]);
  });
});

describe("the authority-flow seams (AC8; SD-194, SD-195)", () => {
  it("the revalidate and resume-gate seams are exported, injected interfaces with no default implementation in contracts", () => {
    expect(report("authority").exports.Revalidator?.kind).toBe("interface");
    expect(report("run").exports.ResumeGate?.kind).toBe("interface");
    expect([
      seamTypeHomes.Revalidator,
      seamTypeHomes.ResumeGate,
      seamTypeHomes.ControlStrategy,
    ]).toEqual(["./authority", "./run", "./harness"]);
    for (const entry of ["index", "run", "authority", "harness"]) {
      for (const [name, e] of Object.entries(report(entry).exports)) {
        if (/revalidat|resumegate/i.test(name)) {
          expect(["interface", "type"], `${entry} ${name}`).toContain(e.kind);
        }
      }
    }
    expectTypeOf<Parameters<Revalidator["revalidate"]>[0]>().toHaveProperty("purpose");
    expectTypeOf<Awaited<ReturnType<ResumeGate["check"]>>["verdict"]>().toEqualTypeOf<
      "admit" | "refuse"
    >();
  });

  it("their records validate: revalidation is only for re-dispatch, resume and compensation, and a refusal states its reason", () => {
    const authorization = {
      scope,
      decision: record,
      effect: effect(1),
      args: `hmac-sha256:${"a".repeat(64)}`,
      requirements: H("2"),
      generation,
      expiresAt: "2026-11-13T00:00:00Z",
      singleUse: true,
    };
    const permit = {
      purpose: "redispatch",
      effect: effect(1),
      recorded: { kind: "permit", authorization },
    };
    expect(valid(flow.RevalidationRequestSchema, permit)).toBe(true);
    expect(
      valid(flow.RevalidationRequestSchema, {
        purpose: "resume",
        effect: effect(2),
        recorded: {
          kind: "pending-approval",
          approval: "ap-1",
          binding: H("3"),
          deadline: "2026-11-13T01:00:00Z",
        },
      }),
    ).toBe(true);
    expect(valid(flow.RevalidationRequestSchema, { ...permit, purpose: "dispatch" })).toBe(false);
    expect(valid(flow.ResumeGateRequestSchema, { run: runRef, moment: "start-up", head })).toBe(
      true,
    );
    expect(valid(flow.ResumeGateRequestSchema, { run: runRef, moment: "shutdown", head })).toBe(
      false,
    );
    expect(valid(flow.ResumeGateVerdictSchema, { verdict: "refuse" })).toBe(false);
  });

  it("every new module imports only TypeBox and contracts' own modules, so the contracts S0 cases cover them", () => {
    for (const f of [
      "sources/control.ts",
      "sources/calls.ts",
      "sources/flow.ts",
      "sources/strategy.ts",
      "authority/labels.ts",
      "harness/vocabulary.ts",
    ]) {
      const specifiers = [
        ...readFileSync(`${PACKAGE_DIR}src/${f}`, "utf8").matchAll(/from "([^"]+)"/g),
      ].map((m) => m[1] as string);
      for (const s of specifiers) {
        expect(s === "typebox" || s.startsWith("./") || s.startsWith("../"), `${f} ${s}`).toBe(
          true,
        );
      }
    }
  });
});
