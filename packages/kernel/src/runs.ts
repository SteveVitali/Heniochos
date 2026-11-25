/**
 * `runs/resume` and `runs/unpark` in process (spec §9.6; REQ-POS-405, REQ-KRN-131; ADR-261): the
 * two run-control handlers `createEngine`'s `methods` takes. Each runs behind the engine's router,
 * which has asked authority for `run.control` with the principal as subject, and wraps the kernel's
 * own entry point (ADR-260 decision 2): `runs/resume` wraps `Kernel.resume`, and `runs/unpark`
 * wraps `Kernel.unpark`. Neither re-implements the resumer's procedure, its park rule or its
 * refusal order.
 *
 * A handler answers once its result class is settled, never waiting for the run's exit, and the
 * answer is read from the run's committed records, so it never depends on when the handler reads:
 * - an unpark is settled once its `ledger.run.unparked`, which carries this call's operation,
 *   commits;
 * - a resume's takeover is the first `ledger.run.resumed` after the head the handler checked (a
 *   per-run queue keeps this handler set's calls on one run apart). A continued run is settled by
 *   the first record of the kernel's own loop after it, and a park by the kernel's `parked` exit;
 * - every other exit is read from the exit and those records once the exit settles.
 *
 * The host holds the driven run's handle, and the run drives on after the answer.
 */
import {
  type CallOptions,
  type EventEnvelope,
  type EventSeq,
  type Head,
  type RecordRef,
  type Refusal,
  RefusedError,
  type RunRef,
  refusal,
} from "@heniochos/contracts";
import type { EngineCall, EngineHandled, EngineHandler } from "@heniochos/contracts/engine";
import type { RunEnv } from "@heniochos/contracts/harness";
import type { LedgerReader, ResumeRefusal } from "@heniochos/contracts/run";
import type { Kernel, KernelExit, KernelRunHandle } from "./kernel.js";

const PART = "kernel";
/**
 * The kinds only the kernel's own loop appends on a resumed run. T41's procedure, the gate's fence
 * and recovery, and T63's approvals never append one, so the first after a takeover means the run
 * is driven.
 */
const LOOP_KINDS: ReadonlySet<string> = new Set([
  "ledger.turn.opened",
  "ledger.turn.closed",
  "ledger.step.opened",
  "ledger.step.closed",
  "ledger.input.steered",
  "kernel.retry.scheduled",
  "kernel.retry.abandoned",
  "model.call.requested",
]);

/** What the two handlers run over; the composition binds each (T94). */
export interface ResumeHandlerDeps {
  /** The kernel whose entry points the handlers wrap. */
  readonly kernel: Pick<Kernel, "resume" | "unpark">;
  /** The run's store reader: its committed head and records, which settle each answer. */
  readonly reader: Pick<LedgerReader, "head" | "events">;
  /** The run's seams, as its host binds them for a driven run. */
  runEnv(run: RunRef): RunEnv | Promise<RunEnv>;
  /**
   * The host that holds the driven run's handle: its exit, its driver stops and its cancellation.
   */
  hold(handle: KernelRunHandle): void;
  /**
   * A hint that resolves once the run's committed head may have passed `after`; never an answer.
   */
  wake(run: RunRef, after: number, options?: CallOptions): Promise<void>;
}
/** The handlers by wire name, for `createEngine`'s `methods`. */
export type ResumeMethods = Readonly<Record<"runs/resume" | "runs/unpark", EngineHandler>>;

const refused = (code: string, reason: string, path?: readonly string[]): EngineHandled => ({
  kind: "refused",
  refusal: refusal(code, reason, path),
});
const unavailable = (code: string, reason: string): EngineHandled => ({
  kind: "unavailable",
  refusal: refusal(code, reason),
});
const recordOf = (run: RunRef, at: { readonly seq: number; readonly hash: string }) =>
  ({ stream: { kind: "run", ref: run }, seq: at.seq, hash: at.hash }) as RecordRef;
const accepted = (
  run: RunRef,
  at: { readonly seq: number; readonly hash: string },
  value?: unknown,
): EngineHandled => ({
  kind: "accepted",
  record: recordOf(run, at),
  target: { kind: "run", ref: run },
  ...(value === undefined ? {} : { value }),
});
const sameHead = (a: Head, b: Head) => a.kind === b.kind && a.seq === b.seq && a.hash === b.hash;
/** A typed `ResumeRefusal` carries no `kind`; it appends nothing by its type (R4 §3.8). */
const isResumeRefusal = (r: Refusal | ResumeRefusal): r is ResumeRefusal => !("kind" in r);

/**
 * A refusal that came before this call's takeover: `run_unknown` is `not_found`, `seam_missing` is
 * `unavailable`, every other code unchanged.
 */
function answerBefore(r: Refusal | ResumeRefusal): EngineHandled {
  if (isResumeRefusal(r)) {
    return refused(r.code, `the kernel refused the resume: ${r.code}`);
  }
  if (r.code === "run_unknown") {
    return refused("not_found", r.reason, ["run"]);
  }
  return r.code === "seam_missing"
    ? { kind: "unavailable", refusal: r }
    : { kind: "refused", refusal: r };
}

/**
 * This call's takeover among the records after the checked head: an unpark's by its operation, a
 * resume's the first.
 */
function takeoverOf(records: readonly EventEnvelope[], operation: string | undefined) {
  return operation === undefined
    ? records.find((e) => e.kind === "ledger.run.resumed")
    : records.find(
        (e) =>
          e.kind === "ledger.run.unparked" &&
          (e.payload as { readonly operation?: unknown }).operation === operation,
      );
}

/** The answer the records and, once it settles, the exit give; none while the class is open. */
function classify(
  run: RunRef,
  records: readonly EventEnvelope[],
  operation: string | undefined,
  exit: KernelExit | undefined,
): EngineHandled | undefined {
  const mine = takeoverOf(records, operation);
  const isDriven =
    mine !== undefined && records.some((e) => e.seq > mine.seq && LOOP_KINDS.has(e.kind));
  if (mine && (operation !== undefined || isDriven)) {
    return accepted(run, mine);
  }
  if (!exit) {
    return undefined;
  }
  switch (exit.kind) {
    case "parked":
      return accepted(run, exit.at);
    case "unparked":
      // The resumer's own repeat of a recorded unpark this engine holds no receipt for: nothing
      // appended now.
      return accepted(run, exit.at, { repeated: true });
    case "resume_refused":
      if (isResumeRefusal(exit.refusal) || !mine) {
        return answerBefore(exit.refusal);
      }
      return accepted(run, mine);
    case "suspended":
      return mine
        ? accepted(run, mine)
        : unavailable(exit.stop.replaceAll("-", "_"), "the run's ledger could not be read");
    case "ended":
    case "awaiting_decision":
      if (mine) {
        return accepted(run, mine);
      }
      throw new RefusedError(
        PART,
        refusal("takeover_unrecorded", "the run was driven with no takeover of this call's"),
      );
  }
}

/**
 * Runs `work` after every earlier call on the same key has settled, so one handler set's calls on
 * one run never interleave between the head check and the settled class.
 */
function queue() {
  const tails = new Map<string, Promise<unknown>>();
  return <T>(key: string, work: () => Promise<T>): Promise<T> => {
    const next = (tails.get(key) ?? Promise.resolve()).then(work);
    const tail = next.then(
      () => undefined,
      () => undefined,
    );
    tails.set(key, tail);
    // Dropping the settled tail keeps the map to the runs with a call in flight; it never rejects.
    void tail.then(() => tails.get(key) === tail && tails.delete(key));
    return next;
  };
}

/**
 * Creates the `runs/resume` and `runs/unpark` handlers over the kernel, the run's reader, its
 * seams, its host and its wake-up hint.
 */
export function resumeHandlers(deps: ResumeHandlerDeps): ResumeMethods {
  const serially = queue();

  /** Re-reads the records after `from` at each wake-up and at the exit, until the class settles. */
  async function settle(
    run: RunRef,
    from: EventSeq,
    handle: KernelRunHandle,
    operation: string | undefined,
    options?: CallOptions,
  ): Promise<EngineHandled> {
    const seen: { exit?: KernelExit } = {};
    const exited = handle.exit.then((x) => {
      seen.exit = x;
    });
    const records: EventEnvelope[] = [];
    let after = from;
    for (;;) {
      // The exit is taken before the read, so the read holds every record committed before it.
      const exit = seen.exit;
      for await (const e of deps.reader.events(run, { ...options, after })) {
        records.push(e);
        after = e.seq;
      }
      const answer = classify(run, records, operation, exit);
      if (answer) {
        return answer;
      }
      // A hint that throws or rejects falls back to the exit: the same class, only later.
      const hint = Promise.resolve()
        .then(() => deps.wake(run, after, options))
        .catch(() => exited);
      await Promise.race([exited, hint]);
    }
  }

  function handler(unpark: boolean): EngineHandler {
    return async (call: EngineCall, options?: CallOptions) => {
      // The router checked the params against the method's schema, and gave a mutating call with an
      // action its operation and principal.
      const { run, expectedHead } = call.params as { run: RunRef; expectedHead: Head };
      const { operation, principal } = call as Required<EngineCall>;
      const { deployment, tenant, store, storeEpoch } = run.scope;
      const key = JSON.stringify([deployment, tenant, store, storeEpoch, run.run]);
      return serially(key, async () => {
        let head: Head;
        let env: RunEnv;
        try {
          head = await deps.reader.head(run, options);
          env = await deps.runEnv(run);
        } catch {
          // Nothing was asked of the kernel, so nothing was mutated.
          return unavailable("ledger_unavailable", "the run's head or seams could not be read");
        }
        if (head.kind === "empty") {
          return refused("not_found", "the store holds no committed event of the run", ["run"]);
        }
        if (!sameHead(head, expectedHead)) {
          return refused("conflict", "the run's committed head is not the expected head", [
            "params",
            "expectedHead",
          ]);
        }
        const by = { kind: "principal", id: principal.subject.principal } as const;
        const handle = unpark
          ? deps.kernel.unpark(run, { by, operation: operation.id }, env)
          : deps.kernel.resume(run, env);
        deps.hold(handle);
        // A head that is not empty is a committed position.
        const from = head.seq as EventSeq;
        return settle(run, from, handle, unpark ? operation.id : undefined, options);
      });
    };
  }

  return Object.freeze({ "runs/resume": handler(false), "runs/unpark": handler(true) });
}
