// The crash matrix's rig (SD-077), shared by its crash children and the process that recovers: a run of
// one cell's variants opened on a store, either through the real gate over a ledger (`gate`) or
// through the hand-rolled loop of `../hand-rolled.ts`; the takeover that recovers it; and the
// recovery actions over the world. Every reference a record carries is content captured in the run's
// own erasure scope, so the ledger's checker holds the whole store. Synthetic values only.
import type { ContentRef, EventEnvelope, RunRef, StoreScope } from "@heniochos/contracts";
import type { DecisionContext } from "@heniochos/contracts/authority";
import type {
  EffectGate,
  EffectOutcome,
  LedgerReader,
  RecoveryActions,
  RecoveryReport,
  RunHeader,
} from "@heniochos/contracts/run";
import { createEffectGate } from "@heniochos/effects";
import {
  type LeaseHost,
  type LedgerWriter,
  type StoreAdapter,
  createLedger,
  loadKindRegistry,
  testKeystore,
} from "@heniochos/ledger";
import { standInDecisionDrafts } from "@heniochos/testkit";
import {
  contextOf,
  cref,
  decisionDrafts,
  decisions,
  gateTable,
  proposal,
  spec,
} from "../fixtures/gate.fixture.js";
import {
  VARIANTS,
  type Variant,
  fence,
  reservations,
  revalidator,
} from "../fixtures/recovery.fixture.js";
import { type LoopDeps, resumeLoop, startLoop } from "../hand-rolled.js";
import type { World } from "./world.js";

export type Loop = "gate" | "hand-rolled";
export const SCOPE = {
  deployment: "dep-1",
  tenant: "ten-1",
  store: "store-t73",
  storeEpoch: 0,
} as StoreScope;
export const HEADER = {
  conversation: "0190a1b2-c3d4-7e5f-8a9b-0c1d2e3f4a73",
  principal: "unknown",
  participantClass: "native",
  start: "started",
} as RunHeader;
export const PRODUCERS = [{ part: "effects" }, { part: "authority" }, { part: "sandbox" }];
export const PLACEMENTS = ["placement-1"] as never;
export const REGISTRY = loadKindRegistry({ table: gateTable() });
export const context = (run: RunRef): DecisionContext => contextOf(run);
const utf8 = (t: string) => new TextEncoder().encode(t);

export const okOf = (tool: string, ref: ContentRef): EffectOutcome =>
  ({ kind: "ok", tool, result: { content: ref, label: ref } }) as EffectOutcome;

/** One run of the rig: its writer, its gate, and the content it captured. */
export interface RunRig {
  readonly run: RunRef;
  readonly writer: LedgerWriter;
  readonly gate: EffectGate;
  readonly args: ContentRef;
  readonly recovered?: RecoveryReport;
}

function loopDeps(
  store: StoreAdapter,
  host: LeaseHost,
  verdict: "permit" | "ask",
  requirements: { ref?: ContentRef },
): LoopDeps {
  return {
    store,
    host,
    keystore: testKeystore(),
    registry: REGISTRY,
    decide: decisions(verdict),
    decisionDrafts: (d, e, c) => standInDecisionDrafts(requirements.ref ?? cref("9"))(d, e, c),
    recovery: (writer, reader) => ({
      fence: fence("confirmed", () => writer, reader),
      revalidator: revalidator(),
      reservations: reservations(),
    }),
  };
}

async function capture(writer: LedgerWriter, text: string): Promise<ContentRef> {
  const c = await writer.content.capture({ bytes: utf8(text), mediaType: "text/plain" });
  if (!c.ok) {
    throw Object.assign(new Error(`capture refused: ${c.error.code}`), {
      code: `capture_refused_${c.error.code}`,
    });
  }
  return c.value.ref as ContentRef;
}

/** Opens a new run under `loop` whose decision point answers `verdict`, with its arguments captured. */
export async function openRun(
  loop: Loop,
  store: StoreAdapter,
  host: LeaseHost,
  verdict: "permit" | "ask" = "permit",
): Promise<RunRig> {
  if (loop === "hand-rolled") {
    const requirements: { ref?: ContentRef } = {};
    const l = await startLoop(loopDeps(store, host, verdict, requirements), HEADER);
    requirements.ref = await capture(l.writer, "the call's requirements");
    return {
      run: l.writer.run,
      writer: l.writer,
      gate: l.gate,
      args: await capture(l.writer, "{}"),
    };
  }
  const ledger = createLedger({}, { store, host, registry: REGISTRY, keystore: testKeystore() });
  const created = await ledger.createRun(HEADER, PRODUCERS);
  if (!created.ok) {
    throw new Error(`createRun refused: ${created.error.code}`);
  }
  const writer = created.value;
  const requirements = await capture(writer, "the call's requirements");
  const gate = createEffectGate(
    {},
    {
      writer,
      reader: ledger.reader,
      lease: writer.lease,
      decide: decisions(verdict),
      decisionDrafts: standInDecisionDrafts(requirements),
    },
  );
  return { run: writer.run, writer, gate, args: await capture(writer, "{}") };
}

/**
 * A seeded fault in what recovery reads (the matrix's reader-side mutants): every intent's recorded
 * plan rewritten to today's re-executable reading, or the markers earlier holders wrote hidden, as an
 * attempt count kept in memory would see them.
 */
export type ReaderFault = "plan-rewritten" | "markers-hidden";
function faulted(reader: LedgerReader, fault: ReaderFault, fenceNow: number): LedgerReader {
  const rewrite = (e: EventEnvelope): EventEnvelope | undefined => {
    const p = e.payload as { delivery?: { class?: string; recovery?: object }; fence?: number };
    if (fault === "markers-hidden") {
      return e.kind === "effects.effect.dispatched" && (p.fence ?? 0) < fenceNow ? undefined : e;
    }
    if (e.kind !== "effects.effect.intended" || p.delivery?.class !== "irreversible") {
      return e;
    }
    const delivery = {
      ...p.delivery,
      class: "idempotent",
      recovery: { ...p.delivery.recovery, onDoubt: "reexecute" },
    };
    return { ...e, payload: { ...p, delivery } } as EventEnvelope;
  };
  return {
    scope: reader.scope,
    head: (r, o) => reader.head(r, o),
    get: async (ref, o) => ((e) => e && rewrite(e))(await reader.get(ref, o)),
    async *events(r, o) {
      for await (const e of reader.events(r, o)) {
        const x = rewrite(e);
        if (x) {
          yield x;
        }
      }
    },
  };
}

/** Takes `run` over under `loop` and recovers it with `actions` first, as every start does. */
export async function takeOver(
  loop: Loop,
  store: StoreAdapter,
  host: LeaseHost,
  run: RunRef,
  actions: RecoveryActions,
  fault?: ReaderFault,
): Promise<RunRig & { readonly recovered: RecoveryReport }> {
  const recovery = { placements: PLACEMENTS, context: context(run), actions };
  if (loop === "hand-rolled") {
    const l = await resumeLoop(loopDeps(store, host, "permit", {}), run, recovery);
    return {
      run,
      writer: l.writer,
      gate: l.gate,
      args: await capture(l.writer, "{}"),
      recovered: l.recovered as RecoveryReport,
    };
  }
  const ledger = createLedger({}, { store, host, registry: REGISTRY, keystore: testKeystore() });
  const taken = await ledger.acquire(run, PRODUCERS);
  if (!taken.ok) {
    throw Object.assign(new Error(`takeover refused: ${taken.error.code}`), {
      code: `takeover_refused_${taken.error.code}`,
    });
  }
  const writer = taken.value.writer as LedgerWriter;
  const reader = fault ? faulted(ledger.reader, fault, writer.fence.fence) : ledger.reader;
  const gate = createEffectGate(
    {},
    {
      writer,
      reader,
      lease: writer.lease,
      decide: decisions(),
      decisionDrafts,
      fence: fence("confirmed", () => writer, ledger.reader),
      revalidator: revalidator(),
      reservations: reservations(),
    },
  );
  const recovered = await gate.recover({ takeover: taken.value.resumed, ...recovery });
  if (!recovered.ok) {
    throw Object.assign(new Error(`recovery refused: ${recovered.error.code}`), {
      code: `recovery_refused_${recovered.error.code}`,
    });
  }
  return { run, writer, gate, args: await capture(writer, "{}"), recovered: recovered.value };
}

/** A seeded fault in the recovery actions (the matrix's recovery-side mutants). */
export type ActionFault = "key-per-attempt" | "compensation-dropped";
/**
 * The recovery actions over `world` for a run whose effects are `variants` by ordinal. A helper an
 * earlier recovery began is re-executed as itself: a compensation undoes its parent again (it is
 * absence-safe), a probe reads. With `hang`, every action stops inside its attempt, after its
 * marker: the process is cut off there.
 */
export function worldActions(
  world: World,
  run: string,
  variants: readonly Variant[],
  o: { readonly hang?: () => Promise<never>; readonly fault?: ActionFault } = {},
): RecoveryActions {
  const variant = (effect: number): Variant | undefined => variants[effect - 1];
  return {
    propose: (s) =>
      ({
        effect: { run: undefined, ordinal: s.effect },
        args: s.intent.args,
        argsDigest: s.intent.delivery.argsDigest,
        requirements: [{ kind: "net.connect", scope: {} }],
        origin: "model",
        effectClass: s.intent.delivery.class,
        preview: s.intent.args,
        mediation: { origin: "mediated" },
      }) as never,
    async execute(s, permit) {
      if (o.hang) {
        return o.hang();
      }
      const tool = s.intent.tool.id;
      const v = variant(s.effect);
      if (s.intent.parent !== undefined) {
        if (tool === "acme-undo") {
          world.undo(run, s.intent.parent);
        }
      } else if (v) {
        const key = o.fault === "key-per-attempt" ? `${permit.key}#${permit.attempt}` : permit.key;
        world.act(run, s.effect, v, key);
      }
      return okOf(tool, s.intent.args);
    },
    probe(s) {
      const v = variant(s.effect);
      if (!v || VARIANTS[v].probe === undefined) {
        return undefined;
      }
      const ref = s.intent.args;
      return {
        proposal: proposal(spec({ class: "observe", idempotency: "none" }), ref, "acme-lookup", {
          preview: ref,
        }),
        consistency: "read-your-writes",
        async run() {
          if (o.hang) {
            return o.hang();
          }
          return {
            outcome: okOf("acme-lookup", ref),
            verdict:
              world.seen(run, s.effect).applied > 0
                ? { verdict: "applied", outcome: okOf(s.intent.tool.id, ref) }
                : { verdict: "not_applied" },
          };
        },
      };
    },
    compensation(s) {
      const v = variant(s.effect);
      if (!v || VARIANTS[v].compensation === undefined || o.fault === "compensation-dropped") {
        return undefined;
      }
      const ref = s.intent.args;
      return {
        proposal: proposal(spec({ class: "idempotent", idempotency: "key" }), ref, "acme-undo", {
          preview: ref,
        }),
        async run() {
          if (o.hang) {
            return o.hang();
          }
          world.undo(run, s.effect);
          return okOf("acme-undo", ref);
        },
      };
    },
  };
}
