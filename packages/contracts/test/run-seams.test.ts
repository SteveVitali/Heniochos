// AC1, AC2 (REQ-ARCH-800, REQ-ARCH-202; SD-031, SD-032; ADR-050, ADR-051): the Run-plane seams sit
// in the `run` subpath (ComputeFence in `compute`, its ADR-022 home), every record they carry has
// one TypeBox source and a committed schema, `RunWriter` is not an `EventSink`, and acceptance,
// performance and stop are three records, none stating another.
import { existsSync, readFileSync } from "node:fs";
import { describe, expect, expectTypeOf, it } from "vitest";
import type { ComputeFence, FenceTarget, HolderGeneration } from "../src/compute/index.js";
import { type CallOptions, check, seamTypeHomes } from "../src/index.js";
import type {
  AppendReceipt,
  EffectSettlement,
  EventSink,
  LeaseStatus,
  LedgerReader,
  OperationReceipt,
  RunLease,
  RunWriter,
  StopEvidence,
  StopResult,
  StoreAdmission,
  StoreProfile,
} from "../src/run/index.js";
import { schemaSources } from "../src/schemas.js";
import {
  AppendReceiptSchema,
  EffectSettlementSchema,
  EventDraftSchema,
  LeaseStatusSchema,
  OperationReceiptSchema,
  StopEvidenceSchema,
  StoreAdmissionSchema,
} from "../src/sources/run.js";
import { PACKAGE_DIR } from "./support/node.js";
import { H, immutableRef, recordRef, runRef, scope } from "./support/values.js";

const valid = (schema: object, value: unknown) =>
  check(schema, JSON.parse(JSON.stringify(value))).ok;
const report = (entry: string) =>
  JSON.parse(readFileSync(`${PACKAGE_DIR}api/${entry}.api.json`, "utf8")) as {
    exports: Record<string, { kind: string }>;
  };
/** Seam interfaces and the rule's own input and output types: TypeScript over generated record types. */
const DECLARED = new Set([
  "EventSink",
  "RunWriter",
  "LedgerReader",
  "RunLease",
  "StoreProfile",
  "ComputeFence",
  "OperationQuery",
  "StoredOperation",
  "OperationResolution",
  // T10's seams and their call results (ADR-053, ADR-054, ADR-055).
  "BudgetMeter",
  "ExecHandle",
  "ExecResult",
  "ReadFileResult",
  "WriteFileResult",
  // T82's interactive seam beside the ExecHandle (ADR-270).
  "InteractiveCommand",
  "InteractiveExec",
  "InteractiveStart",
  "SpawnGuard",
  "SpawnGuardContext",
  // T13's seam, contract and ceiling types, declared over sourced records (ADR-072, ADR-078).
  "ResumeGate",
  "DecideRetry",
  "Ceiling",
  // T23's seam, declared over sourced records (ADR-111).
  "Ledger",
  // T25's takeover result: two seams and a sourced body (ADR-118).
  "LeasedRun",
  // T33's byte forms and the redactor seam, declared over sourced records (ADR-142, ADR-144).
  "ContentInput",
  "ContentResult",
  "RedactionResult",
  "Redactor",
  "RunContent",
  // T37's gate seam, its call types and the stage-C hook, declared over sourced records (ADR-153, ADR-154).
  "EffectGate",
  "DispatchPermit",
  "EffectPreparation",
  "EffectRecheck",
  "MarkerHook",
  "MarkerSlot",
  "DecisionDrafts",
  // T38's projection contract, declared over its sourced declaration (ADR-156).
  "Projection",
  // T39's recovery request, its caller actions and the reservation hold, declared over sourced records (ADR-159).
  "RecoveryRequest",
  "RecoveryActions",
  "RecoveringEffect",
  "HelperEffect",
  "ProbeAction",
  "ProbeVerdict",
  "ReservationHold",
  // T41's reconstructed-call builder seam, declared over sourced records (ADR-162).
  "ReconstructedCallInput",
  "ReconstructedCallBuilder",
  // T49's probe vocabularies: unions over the literal lists the probe report's source spells (ADR-188).
  "ProbeDimension",
  "Prerequisite",
  "CustodyTarget",
  // T58's scope transaction seam and its group, refusal and stream-target types, declared over sourced records (ADR-209).
  "ScopeJournal",
  "ScopeGroup",
  "ScopeRefusal",
  "StreamAt",
]);

const effect = { run: runRef, ordinal: 2 };
const acceptance = {
  operation: { scope, principal: "principal-1", id: "op-1" },
  binding: {
    method: "effects.send",
    schema: { id: "heniochos/send@1", digest: H("1") },
    target: { kind: "run", ref: runRef },
    requestDigest: {
      domain: "scoped-request@1",
      scope,
      epoch: 0,
      digest: `hmac-sha256:${"a".repeat(64)}`,
    },
  },
  accepted: recordRef,
  targets: [recordRef],
  result: { queued: true },
  replayed: false,
};
const performance = {
  effect,
  attempt: { effect, attempt: 1 },
  state: "settled_unknown",
  settled: { ...recordRef, seq: 7 },
};
const stop = {
  subject: { placement: "placement-1", holder: "holder-1", generation: 1 },
  mechanism: "process-tree",
  observedAt: "2026-11-12T18:40:00Z",
  proof: [{ ...recordRef, seq: 8 }],
  coveredDescendants: [],
  keyHolders: [],
  keyReleaseProof: [],
  residual: [],
  externalEffects: [{ effect, state: "unknown", proof: [] }],
};

describe("the run and compute subpaths (AC1)", () => {
  it("export maps, seam homes and built entry points agree", () => {
    const manifest = JSON.parse(readFileSync(`${PACKAGE_DIR}package.json`, "utf8")) as {
      exports: Record<string, unknown>;
    };
    expect(Object.keys(manifest.exports)).toEqual(expect.arrayContaining(["./run", "./compute"]));
    for (const name of [
      "EventSink",
      "RunWriter",
      "Ledger",
      "LedgerReader",
      "RunLease",
      "StoreProfile",
    ]) {
      expect(seamTypeHomes[name], name).toBe("./run");
    }
    expect(seamTypeHomes.ComputeFence).toBe("./compute");
    expect(Object.keys(report("run").exports)).toEqual(
      expect.arrayContaining([
        "EventSink",
        "RunWriter",
        "Ledger",
        "LedgerReader",
        "RunHeader",
        "RunLease",
        "StoreProfile",
        "idempotencyKey",
        "evaluateClosure",
        "resolveOperation",
      ]),
    );
    expect(Object.keys(report("compute").exports)).toEqual(
      expect.arrayContaining(["ComputeFence"]),
    );
  });

  it("every exported record type has one TypeBox source and a committed schema; the rest are declared over them", () => {
    const sources = schemaSources as unknown as Record<string, { $id: string }>;
    for (const entry of ["run", "compute"]) {
      for (const [name, e] of Object.entries(report(entry).exports)) {
        if (!["type", "interface"].includes(e.kind) || DECLARED.has(name)) {
          continue;
        }
        // A record type names its schema at its revision (`@1`, or a later revision registered beside it);
        // its id may carry its owner's segment, as `ledger/run-created` does (T94n.7; worker ruling 2).
        const id = sources[name]?.$id;
        expect(id, name).toMatch(/^heniochos\/([a-z-]+\/)?[a-z-]+@[1-9][0-9]*$/);
        const [base, revision] = (id as string).slice("heniochos/".length).split("@");
        expect(existsSync(`${PACKAGE_DIR}schemas/${base}.${revision}.json`), name).toBe(true);
      }
    }
    // The seam modules reach only generated record types, T2's call, result and stream conventions,
    // T3's id brand and their sibling seam modules (the result convention since T23's `Ledger`).
    // T49 adds the compute vocabulary module: literal lists only, no implementation (ADR-188).
    const allowed = [
      "../generated/types.js",
      "../cancellation.js",
      "../result.js",
      "../streams.js",
      "../identity.js",
      "./seams.js",
      "./budget.js",
      "./content.js",
      "./effects.js",
      "./vocabulary.js",
    ];
    for (const file of [
      "src/run/seams.ts",
      "src/run/budget.ts",
      "src/run/content.ts",
      "src/run/effects.ts",
      "src/run/projection.ts",
      "src/run/resume.ts",
      "src/compute/index.ts",
      "src/compute/seams.ts",
    ]) {
      const specifiers = [
        ...readFileSync(`${PACKAGE_DIR}${file}`, "utf8").matchAll(/from "([^"]+)"/g),
      ].map((m) => m[1]);
      expect(new Set(specifiers), file).toEqual(
        new Set(specifiers.filter((s) => allowed.includes(s as string))),
      );
    }
  });

  it("RunWriter extends EventSink, and a borrowed append capability cannot be used as the fenced writer", () => {
    expectTypeOf<RunWriter>().toMatchTypeOf<EventSink>();
    expectTypeOf<EventSink>().not.toMatchTypeOf<RunWriter>();
    const sink: EventSink = { append: async () => ({}) as AppendReceipt };
    // @ts-expect-error an EventSink holds no run, fence or head
    const writer: RunWriter = sink;
    expect(writer).toBe(sink);
    expectTypeOf<RunWriter["head"]>().toMatchTypeOf<{ readonly kind: "empty" | "committed" }>();
  });

  it("the seams follow T2's conventions: injectable call options, observer unsubscribe, synchronous admission", () => {
    expectTypeOf<Parameters<EventSink["append"]>[1]>().toEqualTypeOf<CallOptions | undefined>();
    expectTypeOf<ReturnType<RunLease["onLost"]>>().toEqualTypeOf<() => void>();
    expectTypeOf<ReturnType<RunLease["assertDispatchable"]>>().toEqualTypeOf<
      Promise<LeaseStatus>
    >();
    expectTypeOf<ReturnType<StoreProfile["admit"]>>().toEqualTypeOf<StoreAdmission>();
    expectTypeOf<ReturnType<LedgerReader["events"]>>().toMatchTypeOf<AsyncIterable<unknown>>();
    type Stop = Parameters<ComputeFence["stop"]>;
    expectTypeOf<Stop[0]>().toEqualTypeOf<HolderGeneration>();
    expectTypeOf<Stop[1]>().toEqualTypeOf<FenceTarget>();
    expectTypeOf<Stop[2]>().toEqualTypeOf<CallOptions | undefined>();
    expectTypeOf<ReturnType<ComputeFence["stop"]>>().toEqualTypeOf<Promise<StopResult>>();
  });

  it("the append, lease and store-admission records validate, and their fixed members hold", () => {
    expect(
      valid(EventDraftSchema, {
        schema: immutableRef.schema,
        kind: "_app.step.done",
        payload: { n: 1 },
      }),
    ).toBe(true);
    expect(
      valid(EventDraftSchema, {
        schema: immutableRef.schema,
        kind: "_app.step.done",
        attrs: { resource: 0 },
        payload: {},
      }),
    ).toBe(false);
    expect(
      valid(EventDraftSchema, {
        schema: immutableRef.schema,
        kind: "_app.step.done",
        seq: 3,
        payload: {},
      }),
    ).toBe(false);
    const receipt = {
      commit: "commit-1",
      first: 3,
      last: 4,
      head: { kind: "committed", seq: 4, hash: H("4") },
    };
    expect(valid(AppendReceiptSchema, receipt)).toBe(true);
    expect(
      valid(AppendReceiptSchema, { ...receipt, head: { kind: "empty", seq: 0, hash: H("0") } }),
    ).toBe(false);
    expect(valid(LeaseStatusSchema, { kind: "lost", why: "superseded" })).toBe(true);
    expect(valid(LeaseStatusSchema, { kind: "lost", why: "expired" })).toBe(false);
    expect(
      valid(StoreAdmissionSchema, {
        kind: "refused",
        code: "store_capability_missing",
        reason: "no unique effect slot",
        missing: ["uniqueEffectSlot"],
      }),
    ).toBe(true);
    expect(
      valid(StoreAdmissionSchema, {
        kind: "refused",
        code: "store_capability_missing",
        reason: "x",
        missing: [],
      }),
    ).toBe(false);
    expect(
      valid(StoreAdmissionSchema, {
        kind: "refused",
        code: "store_capability_missing",
        reason: "x",
        missing: ["bestEffort"],
      }),
    ).toBe(false);
  });
});

describe("acceptance, performance and stop are three records (AC2; REQ-ARCH-800)", () => {
  const records = [
    ["acceptance", OperationReceiptSchema, acceptance],
    ["performance", EffectSettlementSchema, performance],
    ["stop", StopEvidenceSchema, stop],
  ] as const;

  it("each fixture validates under its own schema only", () => {
    for (const [name, schema] of records) {
      for (const [other, , value] of records) {
        expect(valid(schema, value), `${other} as ${name}`).toBe(name === other);
      }
    }
  });

  it("a settlement of a never-dispatched effect carries no attempt, and a dispatched one must", () => {
    const { attempt: _a, ...bare } = performance;
    expect(valid(EffectSettlementSchema, { ...bare, state: "abandoned" })).toBe(true);
    expect(valid(EffectSettlementSchema, { ...performance, state: "abandoned" })).toBe(false);
    expect(valid(EffectSettlementSchema, bare)).toBe(false);
  });

  it("no record type has a member that states, or is typed as, another record", () => {
    type Typed<T, U> = { [K in keyof T]-?: NonNullable<T[K]> extends U ? K : never }[keyof T];
    type Settlement = EffectSettlement;
    expectTypeOf<Typed<OperationReceipt, Settlement | StopEvidence | StopResult>>().toBeNever();
    expectTypeOf<Typed<Settlement, OperationReceipt | StopEvidence | StopResult>>().toBeNever();
    expectTypeOf<Typed<StopEvidence, OperationReceipt | Settlement>>().toBeNever();
    // The facts each record states: no record carries another's.
    type Accepts = "accepted" | "replayed" | "receipt";
    type Performs = "settled" | "state" | "attempt" | "performed";
    type Stops = "mechanism" | "observedAt" | "stopped" | "stop";
    expectTypeOf<Extract<keyof OperationReceipt, Performs | Stops>>().toBeNever();
    expectTypeOf<Extract<keyof Settlement, Accepts | Stops>>().toBeNever();
    expectTypeOf<Extract<keyof StopEvidence, Accepts | Performs>>().toBeNever();
    expect(
      Object.keys(acceptance).filter(
        (k) => Object.hasOwn(performance, k) || Object.hasOwn(stop, k),
      ),
    ).toEqual([]);
    expect(Object.keys(performance).filter((k) => Object.hasOwn(stop, k))).toEqual([]);
  });
});
