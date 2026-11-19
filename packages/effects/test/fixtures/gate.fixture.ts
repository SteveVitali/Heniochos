// The gate's rig (T37): a ledger over the memory or SQLite store (SD-080: the effects suites take
// ledger stores as devDependencies, never a source import), fixture time, a scriptable decision
// point and the authority side's decision drafts. `authority.decision.recorded` is stated (T55), so
// the rig runs it on its stated fields, and its drafts come from testkit's stand-in of `authority`'s
// builder, which `authority`'s suite holds alike (D-T37-1; ADR-205): `effects` has no `authority`
// edge. Synthetic values only.
import {
  type ContentRef,
  type EventEnvelope,
  type KindSpec,
  type RunRef,
  kindTable,
} from "@heniochos/contracts";
import type {
  Authorization,
  Decision,
  DecisionContext,
  DecisionPoint,
  ProposedEffect,
} from "@heniochos/contracts/authority";
import type {
  DecisionDrafts,
  EffectGate,
  EffectProposal,
  EffectSpec,
  EventDraft,
  LeasedRun,
} from "@heniochos/contracts/run";
import { type EffectGateConfig, createEffectGate } from "@heniochos/effects";
import {
  type FixtureTime,
  type LedgerWriter,
  type RunLedger,
  type StoreAdapter,
  createLedger,
  createMemoryStore,
  fixtureTime,
  loadKindRegistry,
  testKeystore,
} from "@heniochos/ledger";
import { standInDecisionDrafts } from "@heniochos/testkit";
import { HEADER, SCOPE } from "./ledger.fixture.js";

export const PRODUCERS = [{ part: "effects" }, { part: "authority" }] as const;
/** T39's fake compute fence records its stop observation as `sandbox.fence.applied`, whose body is T61's: fixture fields until then. */
const FENCE = "sandbox.fence.applied";
/** The generated table, with `sandbox.fence.applied` (until T61 states it) given fixture fields. */
export const gateTable = (): KindSpec[] =>
  kindTable.map((k) =>
    k.kind === FENCE && k.maxBodyBytes === "unknown"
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

const hex = (c: string) => c.repeat(64);
/** A keyed content reference in the fixture scope. */
export const cref = (c: string): ContentRef =>
  ({
    origin: SCOPE,
    erasureScope: "conversation:c-1",
    epoch: 0,
    digest: `hmac-sha256:${hex(c)}`,
    digestDomain: "keyed-content@1",
    byteLength: 16,
  }) as unknown as ContentRef;
export const spec = (over: Partial<EffectSpec> = {}): EffectSpec =>
  ({ class: "irreversible", idempotency: "none", boundary: "external", ...over }) as EffectSpec;
/** A proposal of tool `tool` with arguments `args`, of the given spec. */
export const proposal = (
  s: EffectSpec,
  args: ContentRef = cref("a"),
  tool = "acme-send",
  over: Partial<EffectProposal> = {},
): EffectProposal =>
  ({
    tool: { id: tool, version: "1.0.0" },
    spec: s,
    args,
    requirements: [{ kind: "net.connect", scope: {} }],
    origin: "model",
    preview: cref("f"),
    mediation: { origin: "mediated" },
    timeoutMs: 60_000,
    ...over,
  }) as unknown as EffectProposal;

/** The scriptable decision point: `decide` answers `verdict` (or never, while `hang`), and `revalidate` permits while `policy` has a rule. */
export interface ScriptedDecisions extends DecisionPoint {
  verdict: Decision["verdict"];
  policy: "rule" | "none";
  hang: boolean;
  readonly calls: { decide: number; revalidate: number };
}
export function decisions(verdict: Decision["verdict"] = "permit"): ScriptedDecisions {
  const auth = (e: ProposedEffect): Authorization =>
    ({
      scope: SCOPE,
      decision: {
        stream: {
          kind: "control",
          ref: { scope: SCOPE, partition: "p-1", domain: "authority", stream: "d" },
        },
        seq: 1,
        hash: `sha256:${hex("b")}`,
      },
      effect: e.effect,
      args: e.argsDigest,
      requirements: `sha256:${hex("c")}`,
      generation: {
        storeEpoch: 0,
        session: 1,
        principalPolicy: 1,
        grants: 1,
        writer: 1,
        scopeFreeze: 0,
        placement: 0,
      },
      expiresAt: "2099-01-01T00:00:00.000Z",
      singleUse: true,
    }) as unknown as Authorization;
  const answer = (v: Decision["verdict"], e: ProposedEffect): Decision =>
    (v === "permit"
      ? { verdict: v, authorization: auth(e) }
      : v === "deny"
        ? {
            verdict: v,
            reason: {
              code: "no_policy",
              schema: { id: "heniochos/t37/reason@1", digest: `sha256:${hex("d")}` },
            },
            record: auth(e).decision,
          }
        : {
            verdict: v,
            approval: `ap-${e.effect.ordinal}`,
            binding: `sha256:${hex("e")}`,
            class: "routine",
            deadline: "2099-01-01T00:00:00.000Z",
          }) as Decision;
  const d: ScriptedDecisions = {
    verdict,
    policy: "rule",
    hang: false,
    calls: { decide: 0, revalidate: 0 },
    decide: async (e) => (
      (d.calls.decide += 1),
      d.hang ? new Promise<Decision>(() => {}) : answer(d.verdict, e)
    ),
    revalidate: async (_ref, e) => (
      (d.calls.revalidate += 1),
      answer(d.policy === "rule" ? "permit" : "deny", e)
    ),
    verify: (ref, exact) =>
      ref.effect.ordinal === exact.effect.effect.ordinal && ref.args === exact.effect.argsDigest,
  };
  return d;
}
/** The authority side's drafts: testkit's stand-in of `authority`'s builder, whose ask requests hold the requirements as captured content. */
export const decisionDrafts: DecisionDrafts = standInDecisionDrafts(cref("9"));

/** The decision context of the rig's principal on `run`. */
export const contextOf = (run: RunRef): DecisionContext =>
  ({
    run,
    principal: "principal-1",
    residency: "attached",
    approverEligibility: "human",
    generation: {
      storeEpoch: 0,
      session: 1,
      principalPolicy: 1,
      grants: 1,
      writer: 1,
      scopeFreeze: 0,
      placement: 0,
    },
    evaluatedAt: "2026-01-01T00:00:00.000Z",
    policy: {
      schema: { id: "heniochos/t37/policy@1", digest: `sha256:${hex("2")}` },
      digest: `sha256:${hex("3")}`,
    },
    budgetAccount: { scope: SCOPE, account: "acct-1" },
    taintFacts: [],
  }) as unknown as DecisionContext;

export interface GateRig {
  readonly time: FixtureTime;
  readonly store: StoreAdapter;
  /** The first process's ledger: its reader, chain check and content reads, with the rig's keystore. */
  readonly ledger: RunLedger;
  readonly writer: LedgerWriter;
  readonly decide: ScriptedDecisions;
  readonly context: DecisionContext;
  /** A gate over the rig's writer (or `writer`), with `deps` overriding its seams. */
  gate(
    config?: EffectGateConfig,
    deps?: Partial<Parameters<typeof createEffectGate>[1]>,
    writer?: LedgerWriter,
  ): EffectGate;
  /** Every committed event of the run, in order, optionally of `kinds` only. */
  events(kinds?: readonly string[]): Promise<readonly EventEnvelope[]>;
  /** The committed groups of the run after its header, as kind lists. */
  groups(): Promise<readonly string[][]>;
  /** Process `pid` takes the run over (the rig's host reports every other pid dead), at the raised fence. */
  takeOver(pid: number): Promise<LedgerWriter>;
  /** The same takeover with its `ledger.run.resumed` body, under `producers` (T39's recovery). */
  acquire(
    pid: number,
    producers?: readonly { readonly part: string }[],
  ): Promise<LeasedRun & { readonly writer: LedgerWriter }>;
}
const host = (pid: number) => ({
  process: { host: "host-1", pid, processStart: "2026-01-01T00:00:00.000Z" },
  probe: (h: { pid: number }) =>
    h.pid === pid ? { kind: "running" as const } : { kind: "gone" as const },
});

export async function gateRig(
  o: {
    readonly verdict?: Decision["verdict"];
    readonly store?: StoreAdapter;
    readonly fault?: { point: number };
    readonly producers?: readonly { readonly part: string }[];
  } = {},
): Promise<GateRig> {
  const time = fixtureTime();
  const store =
    o.store ??
    createMemoryStore(
      { scope: SCOPE },
      {
        clock: time.clock,
        fault: (p) => {
          if (o.fault && p === o.fault.point) {
            throw new Error("injected fault");
          }
        },
      },
    );
  const registry = loadKindRegistry({ table: gateTable() });
  const keystore = testKeystore();
  const ledgerOf = (pid: number) =>
    createLedger(
      { leaseMs: 30_000 },
      { store, registry, timers: time.timers, clock: time.clock, host: host(pid), keystore },
    );
  const first = ledgerOf(1);
  const created = await first.createRun(HEADER, o.producers ?? PRODUCERS);
  if (!created.ok) {
    throw new Error(`createRun refused: ${created.error.code}`);
  }
  const writer = created.value;
  const decide = decisions(o.verdict);
  const context = contextOf(writer.run);
  const events = async (kinds?: readonly string[]) => {
    const out: EventEnvelope[] = [];
    for await (const e of first.reader.events(writer.run as RunRef, kinds ? { kinds } : {})) {
      out.push(e);
    }
    return out;
  };
  return {
    time,
    store,
    ledger: first,
    writer,
    decide,
    context,
    gate: (config = {}, deps = {}, w = writer) =>
      createEffectGate(config, {
        writer: w,
        reader: first.reader,
        lease: w.lease,
        decide,
        decisionDrafts,
        clock: time.clock,
        ...deps,
      }),
    events,
    async groups() {
      const out = new Map<string, string[]>();
      for (const e of await events()) {
        out.set(e.commit, [...(out.get(e.commit) ?? []), e.kind]);
      }
      return [...out.values()].slice(1);
    },
    async takeOver(pid) {
      const r = await ledgerOf(pid).acquire(writer.run, PRODUCERS);
      if (!r.ok) {
        throw new Error(`takeover refused: ${r.error.code}`);
      }
      return r.value.writer as LedgerWriter;
    },
    async acquire(pid, producers = PRODUCERS) {
      const r = await ledgerOf(pid).acquire(writer.run, producers);
      if (!r.ok) {
        throw new Error(`takeover refused: ${r.error.code}`);
      }
      return r.value as LeasedRun & { readonly writer: LedgerWriter };
    },
  };
}
