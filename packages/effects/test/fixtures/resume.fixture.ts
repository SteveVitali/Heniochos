// T41's resume rig: a run recorded on the memory or SQLite store by process 1 (its plan and strategy
// binding, effects begun through the gate, model calls), then resumed by other processes of the same
// host, whose probe reports every other pid dead (a takeover is `holder_dead` at once). Each resumer
// takes the composer's gate factory over T39's fence, revalidate and reservation fakes, the ledger's
// chain check and version decode, and a stand-in of `model`'s builder of the `ReconstructedCallBuilder`
// seam type (ADR-162: `effects` has no `model` edge; `model`'s suite holds the real `failedDraft` to the
// type). `kernel.strategy.bound`'s body is T51's, so this rig states fixture fields for it, as T23 did.
// Synthetic values only.
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import type {
  ContentRef,
  Digest,
  EventEnvelope,
  KindSpec,
  RunRef,
  StoreScope,
} from "@heniochos/contracts";
import type {
  Decision,
  DecisionContext,
  DecisionPoint,
  ProposedEffect,
} from "@heniochos/contracts/authority";
import type {
  CodeIdentity,
  DecisionDrafts,
  EffectGate,
  EventDraft,
  ReconstructedCallBuilder,
  RunHeader,
} from "@heniochos/contracts/run";
import { type EffectGateConfig, createEffectGate } from "@heniochos/effects";
import {
  type ResumeOptions,
  type Resumer,
  type ResumerConfig,
  type ResumerDeps,
  type UnparkRequest,
  createResumer,
} from "@heniochos/effects/replay";
import {
  type FixtureTime,
  type LedgerWriter,
  type RunLedger,
  SPEC_VERSIONS,
  type StoreAdapter,
  createLedger,
  createMemoryStore,
  decodeEvent,
  fixtureTime,
  loadKindRegistry,
  testKeystore,
} from "@heniochos/ledger";
import { openSqliteStore } from "@heniochos/ledger/sqlite";
import {
  contextOf,
  cref,
  decisionDrafts as baseDrafts,
  decisions,
  gateTable,
  proposal,
} from "./gate.fixture.js";
import { HEADER, SCOPE } from "./ledger.fixture.js";
import {
  type ActionLog,
  type Variant,
  VARIANTS,
  actions,
  fence,
  memoryWorld,
  reservations,
  revalidator,
} from "./recovery.fixture.js";

export const PRODUCERS = [
  { part: "effects" },
  { part: "authority" },
  { part: "ledger" },
  { part: "model" },
  { part: "sandbox" },
  { part: "compose" },
  { part: "kernel" },
] as const;
export const PLACEMENTS = ["placement-1"] as never;
const hex = (c: string) => c.repeat(64);
export const PLAN = `sha256:${hex("7")}` as Digest;
export const STRATEGY = {
  id: "@heniochos/t41-fixture#react",
  version: "1.0.0",
  knobsHash: `sha256:${hex("8")}` as Digest,
} as const;
/** The native run's code identity at start: its plan digest and strategy binding. */
export const CODE = { planDigest: PLAN, strategy: STRATEGY } as unknown as CodeIdentity;
/** The operator who unparks, and a principal. */
export const OPERATOR = { kind: "operator", id: "operator-1" } as UnparkRequest["by"];
export const PRINCIPAL = { kind: "principal", id: "principal-1" } as UnparkRequest["by"];
/** The header's plan binding and strategy binding that record it. */
export const HEADER_PLAN = {
  planDigest: PLAN,
  definitionDigest: "sdk-built",
  identified: false,
  plan: { digest: `sha256:${hex("6")}`, digestDomain: "structural@1", byteLength: 1 },
  bindings: {},
} as const;
export const HEADER_STRATEGY = {
  schema: { id: "heniochos/t41-fixture/strategy-bound@1", digest: `sha256:${hex("2")}` },
  payload: { ...STRATEGY },
} as const;
const STRATEGY_BOUND = "kernel.strategy.bound";
/** An adopter kind a newer writer stamps at version 2 (REQ-POS-817's newer stamp). */
export const STAMPED = (versions: number[]): KindSpec =>
  ({
    kind: "_t41.fixture.stamped",
    prefix: "_t41",
    owner: "_t41",
    category: "durable-event",
    durability: "durable",
    streams: ["run"],
    status: "adopter-registered",
    versions,
    retention: "eval",
    contentSlots: [],
    maxBodyBytes: 256,
    tier: "C0",
    intent: false,
    sources: ["test"],
  }) as unknown as KindSpec;
/** The gate's table, with `kernel.strategy.bound` given fixture fields until T51 states it. */
export const resumeTable = (): KindSpec[] =>
  gateTable().map((k) =>
    k.kind === STRATEGY_BOUND && k.maxBodyBytes === "unknown"
      ? ({
          ...k,
          versions: [1],
          retention: "audit",
          contentSlots: [],
          maxBodyBytes: 4096,
          tier: "C0",
          intent: false,
        } as KindSpec)
      : k,
  );
const MODEL_SCHEMAS = {
  requested: {
    id: "heniochos/model/call-requested@1",
    digest: "sha256:112761cfb8562d4f904633ecc158ec637a2bad923e228439a2837d30816645e7",
  },
  failed: {
    id: "heniochos/model/call-failed@1",
    digest: "sha256:63cab41e6e3772fea67b65a67eea38be7ae009889fde612d571cc9cfd14aeeeb",
  },
} as const;
/** A cut-off model call's request: the fields the resumer reads (the call, the attempt, the effect ceiling) and its content slot. */
export const requestedCall = (call: number, attempt = 1, effectCeiling?: string): EventDraft =>
  ({
    kind: "model.call.requested",
    schema: MODEL_SCHEMAS.requested,
    scope: { step: 1 },
    payload: { call, attempt, request: cref("e"), ...(effectCeiling ? { effectCeiling } : {}) },
  }) as unknown as EventDraft;
export const completedCall = (call: number, attempt = 1): EventDraft =>
  ({
    kind: "model.call.completed",
    schema: { id: "heniochos/model/call-completed@1", digest: `sha256:${hex("0")}` },
    payload: { call, attempt, response: cref("f") },
  }) as unknown as EventDraft;
/** The stand-in of `model`'s `failedDraft` (ADR-162), as the seam type states it; the tests check its drafts against the committed schema. */
export const callFailed: ReconstructedCallBuilder = (i) => ({
  ok: true,
  value: {
    draft: {
      kind: "model.call.failed",
      schema: MODEL_SCHEMAS.failed,
      ...(i.step ? { scope: { step: i.step } } : {}),
      payload: {
        call: i.call,
        attempt: i.attempt,
        error: i.error,
        reconstructed: { reason: i.reconstructed },
        ...(i.providerEffects ? { providerEffects: i.providerEffects } : {}),
      },
    } as unknown as EventDraft,
    artifacts: [],
  },
});
export const completedTerminal = (): EventDraft =>
  ({
    kind: "ledger.run.completed",
    schema: {
      id: "heniochos/terminal-outcome@1",
      digest: "sha256:8fc73e879affd1d32c43c5c8a9689f74f36a5a134d66492db545da6d8087f9b4",
    },
    payload: {
      kind: "completed",
      reason: "answered",
      cause: "subject",
      verification: { required: false, status: "not-run" },
    },
  }) as unknown as EventDraft;
export const cancelledTerminal = (): EventDraft =>
  ({
    kind: "ledger.run.cancelled",
    schema: {
      id: "heniochos/terminal-outcome@1",
      digest: "sha256:8fc73e879affd1d32c43c5c8a9689f74f36a5a134d66492db545da6d8087f9b4",
    },
    payload: { kind: "cancelled", by: "operator", reason: cref("9"), cause: "operator" },
  }) as unknown as EventDraft;

/** The decision point, whose `ask` carries a deadline `askMs` after the rig's clock (the approval's recorded instant). */
function deciding(time: FixtureTime, askMs: () => number): ReturnType<typeof decisions> {
  const d = decisions();
  const base = d.decide.bind(d);
  d.decide = async (e: ProposedEffect, c: DecisionContext) => {
    const out = (await base(e, c)) as Decision & { deadline?: string };
    return out.verdict === "ask"
      ? ({ ...out, deadline: new Date(time.clock.now() + askMs()).toISOString() } as Decision)
      : out;
  };
  return d;
}

export interface ResumeRig {
  readonly time: FixtureTime;
  readonly store: StoreAdapter;
  /** Process `pid`'s ledger over the one store. */
  ledger(pid: number): RunLedger;
  readonly writer: LedgerWriter;
  readonly run: RunRef;
  readonly decide: DecisionPoint & { verdict: Decision["verdict"] };
  readonly context: DecisionContext;
  readonly world: ReturnType<typeof memoryWorld>;
  readonly log: ActionLog;
  /** The ask deadline, in ms after now, for the next `ask`. */
  askMs: number;
  /** The recorded variant of each effect ordinal. */
  readonly variants: Variant[];
  /** Process 1's gate over its writer. */
  readonly gate: EffectGate;
  /** Process `pid`'s resumer; `over` replaces seams. */
  resumer(
    pid: number,
    over?: Partial<ResumerDeps>,
    config?: ResumerConfig,
    gate?: {
      readonly config?: EffectGateConfig;
      readonly deps?: Partial<Parameters<typeof createEffectGate>[1]>;
    },
  ): Resumer;
  options(over?: Partial<ResumeOptions>): ResumeOptions;
  events(kinds?: readonly string[]): Promise<readonly EventEnvelope[]>;
  head(): Promise<number>;
}

export type StoreKind = "memory" | "sqlite";
// The SQLite files' directory is made on the first SQLite rig, so a suite that only imports this module leaves nothing behind.
let dir: string | undefined;
const opened: { close(): void }[] = [];
const sqlitePath = () =>
  join((dir ??= mkdtempSync(join(tmpdir(), "heniochos-t41-resume-"))), `${opened.length}.db`);
/** Closes every SQLite store this module opened and deletes their files. */
export function cleanup(): void {
  for (const s of opened.splice(0)) {
    s.close();
  }
  if (dir) {
    rmSync(dir, { recursive: true, force: true });
  }
  dir = undefined;
}

export async function resumeRig(
  kind: StoreKind = "memory",
  o: {
    readonly plan?: boolean;
    readonly strategy?: boolean;
    readonly producers?: readonly { readonly part: string }[];
    readonly extensions?: readonly KindSpec[];
    readonly header?: Partial<RunHeader>;
  } = {},
): Promise<ResumeRig> {
  const time = fixtureTime();
  const store =
    kind === "memory"
      ? createMemoryStore({ scope: SCOPE }, { clock: time.clock })
      : (((s) => (opened.push(s), s))(
          openSqliteStore(
            { scope: SCOPE as StoreScope, path: sqlitePath() },
            { clock: time.clock },
          ),
        ) as StoreAdapter);
  const registry = loadKindRegistry({
    table: resumeTable(),
    ...(o.extensions ? { extensions: o.extensions } : {}),
  });
  const keystore = testKeystore();
  const host = (pid: number) => ({
    process: { host: "host-1", pid, processStart: "2026-01-01T00:00:00.000Z" },
    probe: (h: { pid: number }) =>
      h.pid === pid ? { kind: "running" as const } : { kind: "gone" as const },
  });
  const ledger = (pid: number) =>
    createLedger(
      { leaseMs: 30_000 },
      { store, registry, timers: time.timers, clock: time.clock, host: host(pid), keystore },
    );
  const first = ledger(1);
  const producers = o.producers ?? PRODUCERS;
  const plan = o.plan === false ? {} : { plan: HEADER_PLAN };
  const strategy = o.strategy === false || o.plan === false ? {} : { strategy: HEADER_STRATEGY };
  const created = await first.createRun(
    { ...HEADER, ...plan, ...strategy, ...o.header } as RunHeader,
    producers,
  );
  if (!created.ok) {
    throw new Error(`createRun refused: ${created.error.code}`);
  }
  const writer = created.value;
  const rig = {} as { askMs: number };
  rig.askMs = 60_000;
  const decide = deciding(time, () => rig.askMs);
  const context = contextOf(writer.run);
  const world = memoryWorld();
  const log: ActionLog = { calls: [] };
  const variants: Variant[] = [];
  const decisionDrafts: DecisionDrafts = baseDrafts;
  const gateOf = (
    w: LedgerWriter,
    extra: Partial<Parameters<typeof createEffectGate>[1]> = {},
    config: EffectGateConfig = {},
  ) =>
    createEffectGate(config, {
      writer: w,
      reader: first.reader,
      lease: w.lease,
      decide,
      decisionDrafts,
      clock: time.clock,
      ...extra,
    });
  const events = async (kinds?: readonly string[]) => {
    const out: EventEnvelope[] = [];
    for await (const e of first.reader.events(writer.run as RunRef, kinds ? { kinds } : {})) {
      out.push(e);
    }
    return out;
  };
  return Object.assign(rig, {
    time,
    store,
    ledger,
    writer,
    run: writer.run as RunRef,
    decide,
    context,
    world,
    log,
    variants,
    gate: gateOf(writer),
    resumer(
      pid: number,
      over: Partial<ResumerDeps> = {},
      config: ResumerConfig = {},
      gate: {
        readonly config?: EffectGateConfig;
        readonly deps?: Partial<Parameters<typeof createEffectGate>[1]>;
      } = {},
    ) {
      const l = ledger(pid);
      return createResumer(config, {
        ledger: l,
        producers,
        effects: (s) =>
          gateOf(
            s.writer as LedgerWriter,
            {
              reader: s.reader,
              lease: s.lease,
              fence: fence("confirmed", () => s.writer, l.reader),
              revalidator: revalidator(),
              reservations: reservations(),
              ...gate.deps,
            },
            gate.config ?? {},
          ),
        verify: (run, options) =>
          l.verify(
            { kind: "run", ref: run } as never,
            options?.anchor ? { anchor: options.anchor } : {},
          ),
        versions: { supported: SPEC_VERSIONS, decode: (e) => decodeEvent(e, registry) },
        callFailed,
        clock: time.clock,
        ...over,
      });
    },
    options: (over: Partial<ResumeOptions> = {}): ResumeOptions => ({
      code: CODE,
      placements: PLACEMENTS,
      context,
      actions: actions(world, (e) => variants[e - 1] as Variant, log),
      ...over,
    }),
    events,
    head: async () =>
      ((await first.reader.head(writer.run as RunRef)) as { seq?: number }).seq ?? 0,
  }) as ResumeRig;
}

/** Begins (and with `dispatch`, dispatches) one effect of variant `v` through process 1's gate, recording its variant at its ordinal. */
export async function effect(
  r: ResumeRig,
  v: Variant,
  o: {
    readonly dispatch?: boolean;
    readonly verdict?: Decision["verdict"];
    readonly tool?: string;
    readonly args?: ContentRef;
    readonly settle?: boolean;
  } = {},
): Promise<number> {
  const before = r.decide.verdict;
  r.decide.verdict = o.verdict ?? "permit";
  const t = await r.gate.begin(proposal(VARIANTS[v], o.args, o.tool ?? "acme-send"), r.context);
  r.decide.verdict = before;
  if (!t.ok) {
    throw new Error(`begin refused: ${t.error.code}`);
  }
  const ordinal = t.value.effect.ordinal;
  r.variants[ordinal - 1] = v;
  if (o.dispatch || o.settle) {
    const p = await r.gate.dispatch(
      t.value,
      v === "Ip" ? { precondition: { pre: `sha256:${hex("4")}` } } : undefined,
    );
    if (!p.ok) {
      throw new Error(`dispatch refused: ${p.error.code}`);
    }
    if (o.settle) {
      r.world.apply(ordinal, p.value.key);
      const s = await r.gate.settle(ordinal, {
        kind: "ok",
        tool: o.tool ?? "acme-send",
        result: { content: cref("7"), label: cref("8") },
      } as never);
      if (!s.ok) {
        throw new Error(`settle refused: ${s.error.code}`);
      }
    }
  }
  return ordinal;
}
