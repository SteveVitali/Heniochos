// A hand-rolled loop that adopts only `ledger` and `effects` (R3 §3.5; REQ-RUN-306). No kernel, tools or
// authority part: the loop opens its run on a store, takes it over after any start and recovers first,
// and makes each tool call one durable effect through the `EffectGate`. It gets durable intents and
// markers, a key bound to the recorded arguments, a typed `unknown` instead of a silent duplicate,
// recovery by class and a run lease that fences a second process. Its decision is its own, recorded as
// `authority.decision.recorded`, and is not enforced authority.
import type { RunRef } from "@heniochos/contracts";
import type { DecisionContext, DecisionPoint, Revalidator } from "@heniochos/contracts/authority";
import type { ComputeFence, FenceTarget } from "@heniochos/contracts/compute";
import type {
  DecisionDrafts,
  DispatchPermit,
  EffectGate,
  EffectOutcome,
  EffectProposal,
  EffectSpec,
  EffectView,
  LedgerReader,
  RecoveryActions,
  RecoveryReport,
  ReservationHold,
  RunHeader,
} from "@heniochos/contracts/run";
import { createEffectGate } from "@heniochos/effects";
import {
  type KeystoreProvider,
  type KindRegistry,
  type LeaseHost,
  type LedgerWriter,
  type StoreAdapter,
  createLedger,
} from "@heniochos/ledger";

export interface LoopDeps {
  readonly store: StoreAdapter;
  readonly host: LeaseHost;
  readonly keystore: KeystoreProvider;
  readonly registry?: KindRegistry;
  /** The loop's own decision and its record. */
  readonly decide: DecisionPoint;
  readonly decisionDrafts: DecisionDrafts;
  /** What recovery needs over a taken-over run: the compute fence, the revalidate seam, the reservation hold. */
  recovery(
    writer: LedgerWriter,
    reader: LedgerReader,
  ): {
    readonly fence?: ComputeFence;
    readonly revalidator: Revalidator;
    readonly reservations?: ReservationHold;
  };
}
export interface Loop {
  readonly writer: LedgerWriter;
  readonly gate: EffectGate;
  /** What recovery found and did when this process took the run over. */
  readonly recovered?: RecoveryReport;
  /** One tool call as one durable effect: its arguments captured, then begin, dispatch, the tool, settle. */
  call(
    tool: string,
    spec: EffectSpec,
    args: Uint8Array,
    context: DecisionContext,
    exec: (permit: DispatchPermit) => Promise<EffectOutcome>,
  ): Promise<EffectView>;
}
export interface Recovery {
  readonly placements: FenceTarget["placements"];
  readonly context: DecisionContext;
  readonly actions: RecoveryActions;
}
const PRODUCERS = [{ part: "_loop" }, { part: "effects" }];

function loopOver(deps: LoopDeps, writer: LedgerWriter, reader: LedgerReader): Loop {
  const gate = createEffectGate(
    {},
    {
      writer,
      reader,
      lease: writer.lease,
      decide: deps.decide,
      decisionDrafts: deps.decisionDrafts,
      ...deps.recovery(writer, reader),
    },
  );
  return {
    writer,
    gate,
    async call(tool, spec, args, context, exec) {
      const captured = await writer.content.capture({ bytes: args, mediaType: "application/json" });
      if (!captured.ok) {
        throw Object.assign(new Error(`capture refused: ${captured.error.code}`), {
          code: `capture_refused_${captured.error.code}`,
        });
      }
      const ref = captured.value.ref;
      const proposal = {
        tool: { id: tool, version: "1.0.0" },
        spec,
        args: ref,
        preview: ref,
        requirements: [{ kind: "net.connect", scope: {} }],
        origin: "model",
        mediation: { origin: "mediated" },
        timeoutMs: 60_000,
      } as unknown as EffectProposal;
      const view = await gate.run(proposal, context, exec);
      if (!view.ok) {
        throw Object.assign(new Error(`effect refused: ${view.error.code}`), {
          code: `effect_refused_${view.error.code}`,
        });
      }
      return view.value;
    },
  };
}

/** Opens a new run: its header group under a fresh lease. */
export async function startLoop(deps: LoopDeps, header: RunHeader): Promise<Loop> {
  const { store, host, keystore, registry } = deps;
  const ledger = createLedger({}, { store, host, keystore, ...(registry ? { registry } : {}) });
  const created = await ledger.createRun(header, PRODUCERS);
  if (!created.ok) {
    throw Object.assign(new Error(`run refused: ${created.error.code}`), {
      code: `run_refused_${created.error.code}`,
    });
  }
  return loopOver(deps, created.value, ledger.reader);
}

/** After any start: takes the run over (a live holder is refused `held`), then recovers first. */
export async function resumeLoop(deps: LoopDeps, run: RunRef, recovery: Recovery): Promise<Loop> {
  const { store, host, keystore, registry } = deps;
  const ledger = createLedger({}, { store, host, keystore, ...(registry ? { registry } : {}) });
  const taken = await ledger.acquire(run, PRODUCERS);
  if (!taken.ok) {
    throw Object.assign(new Error(`takeover refused: ${taken.error.code}`), {
      code: `takeover_refused_${taken.error.code}`,
    });
  }
  const loop = loopOver(deps, taken.value.writer as LedgerWriter, ledger.reader);
  const recovered = await loop.gate.recover({ takeover: taken.value.resumed, ...recovery });
  if (!recovered.ok) {
    throw Object.assign(new Error(`recovery refused: ${recovered.error.code}`), {
      code: `recovery_refused_${recovered.error.code}`,
    });
  }
  return { ...loop, recovered: recovered.value };
}
