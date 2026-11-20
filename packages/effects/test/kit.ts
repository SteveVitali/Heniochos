// The effects part's conformance kit (SD-048, SD-077; ADR-101, ADR-247, ADR-248; T73 AC1 to AC4;
// REQ-RUN-343, REQ-RUN-306, REQ-RUN-360). Its construction is the `EffectGate`, refused without its
// writer, reader, lease, decision point or decision drafts. S2 adopts the part as R3 §3.5 does: the
// hand-rolled loop of `hand-rolled.ts`, which adopts only `ledger` and `effects`, makes each of the bare
// loop's tool calls one durable effect over a memory store. S3 runs every case T28, T37 and T39 to T42
// handed this kit (T28's ledger cases over the memory and SQLite stores, D-T28-3), the hand-rolled
// adoption's guarantees, and the crash matrix with its storm, its shell and edit kills and its
// mutants. S4 shows each configuration key takes effect, `maxAttempts` among them. `effects` has no
// real backend, so S6 is not applicable. CI-11a runs it from a transpiled copy, so it imports only
// public entry points (S1); its module-load probe admits the ledger store beside `effects` (ADR-247).
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import type { ContentRef, JsonValue, RunRef } from "@heniochos/contracts";
import type { CapabilityRequirement } from "@heniochos/contracts/authority";
import type {
  EffectGate,
  EffectSpec,
  LeaseStatus,
  RunLease,
  RunWriter,
} from "@heniochos/contracts/run";
import { type EffectGateConfig, type EffectGateDeps, createEffectGate } from "@heniochos/effects";
import { type StoreAdapter, createMemoryStore, opaqueHost, testKeystore } from "@heniochos/ledger";
import { openSqliteStore } from "@heniochos/ledger/sqlite";
import {
  type KitAdoption,
  type KnobCase,
  type LoopSeams,
  type Scenario,
  type StandaloneKit,
  standInDecisionDrafts,
} from "@heniochos/testkit";
import { HAND_ROLLED_CASES } from "./adoption-cases.js";
import { EFFECTS_CASES } from "./cases.js";
import { CRASH_CASES, CRASH_MUTANTS } from "./crash/cases.js";
import { HEADER, REGISTRY, SCOPE, context, okOf } from "./crash/rig.js";
import {
  PRODUCERS,
  contextOf,
  cref,
  decisionDrafts,
  decisions,
  gateRig,
  proposal,
} from "./fixtures/gate.fixture.js";
import {
  VARIANTS,
  actions,
  fence,
  memoryWorld,
  reservations,
  revalidator,
} from "./fixtures/recovery.fixture.js";
import { EFFECTS_GATE_CASES } from "./gate-cases.js";
import { startLoop } from "./hand-rolled.js";
import { EFFECTS_LEDGER_CASES, ledgerCases } from "./ledger-cases.js";
import { EFFECTS_RECOVERY_CASES } from "./recovery-cases.js";
import { EFFECTS_RESUME_CASES } from "./resume-cases.js";
import { EFFECTS_SETTLEMENT_CASES } from "./settlement-cases.js";
import { EFFECTS_WAIT_CASES } from "./wait-cases.js";

const FAR = "2099-01-01T00:00:00.000Z";
/** The gate's seams over the bare loop's: its sink and reader as the run's writer, a held lease, its decision point. */
function gateDeps(seams: LoopSeams): EffectGateDeps {
  const run = { scope: seams.reader.scope, run: "run-1" } as RunRef;
  const fenced = { stream: { kind: "run", ref: run }, fence: 1 } as unknown as RunWriter["fence"];
  const held = { kind: "held", expiresAt: FAR } as LeaseStatus;
  const writer: RunWriter = {
    run,
    fence: fenced,
    head: { kind: "empty", seq: 0, hash: `sha256:${"0".repeat(64)}` },
    append: (group, options) => seams.sink.append(group, options),
  };
  const lease: RunLease = {
    fence: fenced,
    expiresAt: FAR as RunLease["expiresAt"],
    renew: () => Promise.resolve(held),
    release: () => Promise.resolve(),
    onLost: () => () => undefined,
    assertDispatchable: () => Promise.resolve(held),
  };
  return {
    writer,
    reader: seams.reader,
    lease,
    decide: seams.decisions,
    decisionDrafts: standInDecisionDrafts(cref("9")),
  };
}

const EXEC: CapabilityRequirement = {
  kind: "exec",
  scope: {
    program: "echo",
    cwd: { include: ["/**"], except: [] },
    pty: false,
    commands: "opaque",
    network: "none",
  },
} as unknown as CapabilityRequirement;
/** S2: the hand-rolled loop over a memory store, with each of the bare loop's `exec` calls one durable effect. */
async function adopt(_seams: LoopSeams): Promise<KitAdoption> {
  const loop = await startLoop(
    {
      store: createMemoryStore({ scope: SCOPE }),
      host: opaqueHost,
      keystore: testKeystore(),
      registry: REGISTRY,
      decide: decisions(),
      decisionDrafts,
      recovery: () => ({ revalidator: revalidator() }),
    },
    HEADER,
  );
  const result = await loop.writer.content.capture({
    bytes: new TextEncoder().encode("ran"),
    mediaType: "text/plain",
  });
  if (!result.ok) {
    throw new Error(`capture refused: ${result.error.code}`);
  }
  const spec = VARIANTS.Ik as EffectSpec;
  return {
    tools: {
      exec: {
        description: "Runs one command, given as `argv`, as one durable effect.",
        requires: () => EXEC,
        async run(args) {
          const bytes = new TextEncoder().encode(JSON.stringify(args));
          const view = await loop.call("exec", spec, bytes, context(loop.writer.run), () =>
            Promise.resolve(okOf("exec", result.value.ref as ContentRef)),
          );
          return { state: view.state, attempts: view.attempts };
        },
      },
    },
    dispose: () => loop.writer.lease.release(),
  };
}

/** T28's ledger cases over a SQLite store each case opens in its own temporary directory (D-T28-3). */
const SQLITE_LEDGER_CASES: readonly Scenario[] = EFFECTS_LEDGER_CASES.map((base, i) => ({
  id: `${base.id}-on-sqlite`,
  async run(ctx) {
    const dir = mkdtempSync(join(tmpdir(), "heniochos-t73-ledger-"));
    const opened: ReturnType<typeof openSqliteStore>[] = [];
    const open = (): StoreAdapter => {
      const s = openSqliteStore({ scope: SCOPE, path: join(dir, `${opened.length}.db`) });
      opened.push(s);
      return s;
    };
    try {
      return await (ledgerCases(open)[i] as Scenario).run(ctx);
    } finally {
      opened.forEach((s) => s.close());
      rmSync(dir, { recursive: true, force: true });
    }
  },
}));

const must = <T>(
  r:
    | { readonly ok: true; readonly value: T }
    | { readonly ok: false; readonly error: { readonly code: string } },
): T => {
  if (!r.ok) {
    throw new Error(`refused: ${r.error.code}`);
  }
  return r.value;
};
const placements = ["placement-1"] as never;
/** A gate on a fresh memory-store run whose writer's lease records what the gate asks of it. */
async function knobRig(config: EffectGateConfig) {
  const r = await gateRig();
  const asked: number[] = [];
  type Lost = (why: "superseded" | "unavailable") => void;
  const lost: Lost[] = [];
  const lease = new Proxy(r.writer.lease, {
    get(t, k) {
      if (k === "assertDispatchable") {
        return (ms: number, o?: object) => (asked.push(ms), t.assertDispatchable(ms, o));
      }
      if (k === "onLost") {
        return (f: Lost) => (lost.push(f), t.onLost(f));
      }
      const v: unknown = Reflect.get(t, k, t);
      return typeof v === "function" ? (v as (...a: unknown[]) => unknown).bind(t) : v;
    },
  });
  return { r, asked, lost, gate: r.gate(config, { lease }) };
}
/** Begins and dispatches one effect of `spec` through `gate`, leaving it in flight. */
async function inFlight(
  gate: EffectGate,
  ctx: Parameters<EffectGate["begin"]>[1],
  spec: EffectSpec,
) {
  return must(await gate.dispatch(must(await gate.begin(proposal(spec), ctx))));
}
const KNOBS: readonly KnobCase[] = [
  {
    // D-T28-3: the cap counts durable markers, so one cut-off attempt is capped at 1 and re-executed at 2.
    name: "maxAttempts",
    values: [1, 2],
    async observe(_ctx, value) {
      const { r, gate } = await knobRig({ maxAttempts: value as number });
      await inFlight(gate, r.context, VARIANTS.O);
      const taken = await r.acquire(2, [...PRODUCERS, { part: "sandbox" }]);
      const next = r.gate(
        { maxAttempts: value as number },
        {
          fence: fence("confirmed", () => taken.writer, r.ledger.reader),
          revalidator: revalidator(),
          reservations: reservations(),
        },
        taken.writer,
      );
      must(
        await next.recover({
          takeover: taken.resumed,
          placements,
          context: contextOf(taken.writer.run),
          actions: actions(memoryWorld(), () => "O"),
        }),
      );
      return must(await next.view(1)).outcome as unknown as JsonValue;
    },
  },
  {
    name: "foldMarkers",
    values: [true, false],
    async observe(_ctx, value) {
      const { r, gate } = await knobRig({ foldMarkers: value as boolean });
      must(await gate.begin(proposal(VARIANTS.O), r.context, { immediate: true }));
      return (await r.groups()).at(-1) ?? [];
    },
  },
  {
    name: "onUnknown",
    values: [{ external: "surface" }, { external: "fail" }],
    async observe(_ctx, value) {
      const onUnknown = value as NonNullable<EffectGateConfig["onUnknown"]>;
      const { r, gate } = await knobRig({ onUnknown });
      must(await gate.begin(proposal(VARIANTS.X), r.context));
      const [intent] = await r.events(["effects.effect.intended"]);
      return (intent?.payload as { delivery: { recovery: JsonValue } }).delivery.recovery;
    },
  },
  {
    name: "leaseMs",
    values: [30_000, 60_000],
    async observe(_ctx, value) {
      const { r, asked, gate } = await knobRig({ leaseMs: value as number });
      await inFlight(gate, r.context, VARIANTS.X);
      return asked;
    },
  },
  {
    name: "fenceMs",
    values: [10_000, 20_000],
    async observe(_ctx, value) {
      const { r, gate } = await knobRig({ fenceMs: value as number });
      await inFlight(gate, r.context, VARIANTS.X);
      const taken = await r.acquire(2, [...PRODUCERS, { part: "sandbox" }]);
      const deadlines: string[] = [];
      const f = fence("confirmed", () => taken.writer, r.ledger.reader);
      const next = r.gate(
        { fenceMs: value as number },
        {
          fence: { stop: (p, t) => (deadlines.push(t.deadline), f.stop(p, t)) },
          revalidator: revalidator(),
          reservations: reservations(),
        },
        taken.writer,
      );
      must(
        await next.recover({
          takeover: taken.resumed,
          placements,
          context: contextOf(taken.writer.run),
          actions: actions(memoryWorld(), () => "X"),
        }),
      );
      return deadlines;
    },
  },
  {
    // The hard stop's delay after a lost lease: read from the timer the gate sets, never waited for.
    name: "graceMs",
    values: [2_000, 5_000],
    async observe(_ctx, value) {
      const { r, lost, gate } = await knobRig({ graceMs: value as number });
      const entered = Promise.withResolvers<void>();
      void gate.run(proposal(VARIANTS.X), r.context, () => {
        entered.resolve();
        return new Promise(() => undefined);
      });
      await entered.promise;
      const real = globalThis.setTimeout;
      const delays: number[] = [];
      globalThis.setTimeout = ((f: () => void, ms?: number) => (
        delays.push(ms ?? 0),
        real(f, ms)
      )) as typeof setTimeout;
      try {
        lost.forEach((f) => f("superseded"));
      } finally {
        globalThis.setTimeout = real;
      }
      return delays;
    },
  },
];

export const kit: StandaloneKit<EffectGateConfig, EffectGateDeps> = {
  part: "effects",
  tier: "C0",
  config: {
    maxAttempts: 3,
    foldMarkers: true,
    onUnknown: { external: "surface" },
    leaseMs: 30_000,
    fenceMs: 10_000,
    graceMs: 2_000,
  },
  deps: gateDeps,
  construct: (config, deps) => createEffectGate(config, deps),
  required: { config: [], seams: ["writer", "reader", "lease", "decide", "decisionDrafts"] },
  adopt,
  scenarios: [
    ...EFFECTS_CASES,
    ...EFFECTS_LEDGER_CASES,
    ...SQLITE_LEDGER_CASES,
    ...EFFECTS_GATE_CASES,
    ...EFFECTS_RECOVERY_CASES,
    ...EFFECTS_SETTLEMENT_CASES,
    ...EFFECTS_RESUME_CASES,
    ...EFFECTS_WAIT_CASES,
    ...HAND_ROLLED_CASES,
    ...CRASH_CASES,
  ],
  mutants: CRASH_MUTANTS,
  knobs: KNOBS,
};
