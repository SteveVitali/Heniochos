// Stand-ins for T78's resume tests, each typed by the seam the kernel calls. The kernel has no `effects` edge
// (package-graph.csv row 33), so T41's resumer is played over the test ledger: read and admit (closed, parked),
// the takeover through the ledger's fenced `acquire` with the resume facts, the crash-loop guard counted from
// durable records, each cut-off call closed as `model.call.failed{aborted, driver_stop}`, then the handoff with a
// recovery report the test scripts. The real resumer, gate and store meet the kernel on T94's composed run.
import { type EventEnvelope, type RunRef, err, kindTable, ok, refusal } from "@heniochos/contracts";
import type { CallOutcome } from "@heniochos/contracts/harness";
import {
  EFFECT_CLASSES,
  type EffectGate,
  type EventDraft,
  type RecoveryReport,
} from "@heniochos/contracts/run";
import {
  KERNEL_PRODUCERS,
  type Position,
  type ResumePort,
  type ResumeRequest,
  type UnparkRequest,
} from "../src/index.js";
import { RUN, type StandInPlane, type TestLedger, plane, recorder } from "./support.js";

const H = (c: string) => `sha256:${c.repeat(64)}` as const;
const PROGRESS = ["ledger.step.closed", "ledger.turn.closed", "ledger.input.received"];
const TERMINAL = /^ledger\.run\.(completed|failed|cancelled|budget_exhausted|refused)$/u;
const pos = (e: EventEnvelope): Position => ({ seq: e.seq, hash: e.hash });

export interface StandInResumer extends ResumePort {
  readonly requests: ResumeRequest[];
}
/** T41's procedure over the test ledger, parking at `max` resumes without a progress fact; `report` is the recovery's answer. */
export function standInResumer(
  ledger: TestLedger,
  script: { report?: Partial<RecoveryReport>; pending?: number; max?: number } = {},
): StandInResumer {
  const max = script.max ?? 5;
  const read = async (run: RunRef) => {
    const f = {
      resumes: 0,
      parked: undefined as Position | undefined,
      terminal: undefined as Position | undefined,
      unparks: new Map<string, Position>(),
      open: new Map<string, { call: number; attempt: number }>(),
    };
    for await (const e of ledger.reader.events(run)) {
      const p = e.payload as { call: number; attempt: number; operation?: string };
      const key = `${p.call}:${p.attempt}`;
      if (e.kind === "ledger.run.resumed") {
        f.resumes += 1;
      } else if (e.kind === "ledger.run.unparked") {
        f.unparks.set(String(p.operation), pos(e));
        [f.resumes, f.parked] = [0, undefined];
      } else if (e.kind === "ledger.run.parked") {
        f.parked = pos(e);
      } else if (TERMINAL.test(e.kind)) {
        f.terminal = pos(e);
      } else if (e.kind === "model.call.requested") {
        f.open.set(key, { call: p.call, attempt: p.attempt });
      } else if (e.kind.startsWith("model.call.")) {
        f.open.delete(key);
      }
      if (PROGRESS.includes(e.kind)) {
        [f.resumes, f.parked] = [0, undefined];
      }
    }
    return f;
  };
  const draft = (kind: string, id: string, payload: unknown) =>
    ({ kind, schema: { id, digest: H("0") }, payload }) as EventDraft;
  const self: StandInResumer = {
    requests: [],
    resume: (run, o) => resume(run, o),
    async unpark(run, request, o) {
      const f = await read(run);
      if (f.terminal) {
        return ok({ refused: { code: "closed", terminal: f.terminal } as never });
      }
      const before = f.unparks.get(request.operation);
      if (before) {
        return ok({ unparked: before, repeated: true as const });
      }
      return f.parked
        ? resume(run, o, request)
        : err(refusal("not_parked", "only a parked run is unparked", ["run"]));
    },
  };
  async function resume(run: RunRef, o: ResumeRequest, unpark?: UnparkRequest) {
    self.requests.push(o);
    const f = await read(run);
    if (f.terminal) {
      return ok({ refused: { code: "closed", terminal: f.terminal } as never });
    }
    if (f.parked && !unpark) {
      return ok({
        refused: { code: "parked", at: f.parked, resumesWithoutProgress: f.resumes } as never,
      });
    }
    // The running code identity, whole, as T41's resumer records it (its `strategy` the run's component-id binding).
    const taken = await ledger.acquire(run, KERNEL_PRODUCERS, {
      resume: {
        code: { check: "pinned", result: "equal", identity: o.code },
        resumesWithoutProgress: unpark ? 1 : f.resumes + 1,
      },
      ...(unpark ? { unpark: { by: unpark.by, operation: unpark.operation } as never } : {}),
    } as never);
    if (!taken.ok) {
      return ok({ refused: taken.error as never });
    }
    const { writer, lease } = taken.value;
    const now = await read(run);
    if (now.resumes >= max) {
      await writer.append([
        draft("ledger.run.parked", "heniochos/ledger/run-parked@1", {
          resumesWithoutProgress: now.resumes,
          maxResumesWithoutProgress: max,
        }),
      ]);
      await lease.release();
      const h = await ledger.reader.head(run);
      return ok({
        parked: { at: { seq: h.seq, hash: h.hash }, resumesWithoutProgress: now.resumes },
      });
    }
    for (const c of now.open.values()) {
      await writer.append([
        draft("model.call.failed", "heniochos/model/call-failed@1", {
          ...c,
          error: { class: "aborted", retryable: false },
          reconstructed: { reason: "driver_stop" },
        }),
      ]);
    }
    const report = {
      run,
      steps: ["acquire", "fence", "fold", "act", "report"],
      effects: [],
      interrupted: [],
      unknown: [],
      held: [],
      ...script.report,
    } as unknown as RecoveryReport;
    return ok({
      resumed: { effects: report, approvals: { pending: script.pending ?? 0 } },
      writer,
      lease,
    });
  }
  return self;
}

/** One checkpoint fact: an effect's intent with its class, or the plane's external action for a call. */
export type Checkpoint =
  { readonly intent: string; readonly class: string } | { readonly action: string };
/** An effect gate that logs each intent with its class, then dispatches: the seam's order as T37's gate commits it. */
export function loggingGate(log: Checkpoint[]): EffectGate {
  const run: EffectGate["run"] = async (proposal, _context, exec) => {
    log.push({ intent: proposal.tool.id, class: (proposal.spec as { class: string }).class });
    const outcome = await exec({ effect: 1, attempt: 1 } as never);
    return ok({ effect: { ordinal: 1 }, state: "settled", outcome, attempts: 1 } as never);
  };
  return { run } as unknown as EffectGate;
}
/** A plane whose executor runs each call through the permit's gate (`bypass`: around it), logging the action. */
export function gatedPlane(log: Checkpoint[], bypass = false): StandInPlane {
  const p = plane();
  const act = (tool: string) => (log.push({ action: tool }), { kind: "ok", tool, result: {} });
  return {
    ...p,
    async execute(call, permit) {
      p.executed.push({ call, permit });
      if (bypass || !permit.effects) {
        return act(call.tool) as unknown as CallOutcome;
      }
      const view = await permit.effects.run(
        {
          tool: { id: call.tool, version: "1.0.0" },
          spec: { class: permit.effect.effectClass },
        } as never,
        {} as never,
        async () => act(call.tool) as never,
      );
      return (view.ok ? view.value.outcome : { kind: "tool_error" }) as unknown as CallOutcome;
    },
  };
}
/**
 * The checkpoint conformance case (REQ-POS-208): every side-effecting call a composition proposes runs, and
 * runs only after its intent with its `effect.class@1` class. Returns its findings; none means it passes.
 */
export function checkpointFindings(
  log: readonly Checkpoint[],
  calls: readonly string[],
): readonly string[] {
  const findings: string[] = [];
  for (const tool of calls) {
    const action = log.findIndex((x) => "action" in x && x.action === tool);
    const intent = log.findIndex((x) => "intent" in x && x.intent === tool);
    if (action < 0) {
      findings.push(`${tool}: never executed`);
    } else if (intent < 0 || intent > action) {
      findings.push(`${tool}: executed with no intent recorded before it`);
    } else if (
      !(EFFECT_CLASSES as readonly string[]).includes((log[intent] as { class: string }).class)
    ) {
      findings.push(`${tool}: its intent carries no effect.class@1 class`);
    }
  }
  return findings;
}
/** Every kind a test asserts on is a stated kind of the registry. */
export const stated = (kind: string) =>
  kindTable.find((k) => k.kind === kind)?.maxBodyBytes !== "unknown";

/** A promise that never settles: a holder that hangs there until its process is killed. */
export const never = () => new Promise<never>(() => undefined);
/** The model plane's stand-in builders, its completion carrying the response's tool-call count as `model`'s does (ADR-340). */
export function toolRecorder(): ReturnType<typeof recorder> {
  const r = recorder();
  return {
    ...r,
    ended: async (request, end) => {
      const d = await r.ended(request, end);
      return d.ok && end.type === "finish"
        ? ok({ ...d.value, payload: { ...(d.value.payload as object), toolCalls: end.toolCalls } })
        : d;
    },
  } as ReturnType<typeof recorder>;
}
/**
 * `loggingGate`, each intent also committed on the run's stream before the dispatch, as T37's decide group commits
 * it (ADR-340): the record a resume reads as the call answered. The kernel owns no `effects` kind, so it goes
 * through the store's own sink. `after(n)` runs once the n-th intent is durable: a hold or a host stop.
 */
export function intentGate(
  ledger: TestLedger,
  log: Checkpoint[],
  after: (n: number) => unknown = () => undefined,
): EffectGate {
  const inner = loggingGate(log);
  let n = 0;
  const run: EffectGate["run"] = async (proposal, context, exec) => {
    n += 1;
    const payload = { effect: { run: RUN, ordinal: n }, tool: proposal.tool.id };
    await ledger.reader.sink(RUN).append([
      {
        kind: "effects.effect.intended",
        schema: { id: "heniochos/effects/effect-intended@1", digest: H("0") },
        payload,
      } as EventDraft,
    ]);
    ledger.log.push({ kind: "effects.effect.intended", producer: "effects", payload });
    await after(n);
    return inner.run(proposal, context, exec);
  };
  return { run } as unknown as EffectGate;
}
/** `inner`, except that its `at`-th proposal never answers: the call is begun and never decided. */
export function holding<P extends StandInPlane>(inner: P, at: number): P & { held(): boolean } {
  let n = 0;
  return {
    ...inner,
    propose: (call) => ((n += 1), n === at ? never() : inner.propose(call)),
    held: () => n >= at,
  };
}
