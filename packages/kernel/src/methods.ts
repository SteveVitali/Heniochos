/**
 * The engine's C0 run methods (spec §9.6's inventory; REQ-DX-202, -203, -216, REQ-POS-309): the
 * handlers `createEngine`'s `methods` takes for `runs/start|send|cancel|close|get|list|events`, the
 * host that holds each driven run's handle, the router authority that keeps each authorized auth
 * session's credential in memory for the parts that authorize it again, and `c0Methods`, which
 * assembles every C0 handler with T78a's two. Each handler runs behind the router, which has asked
 * authority for the method's action with the principal as subject. Every answer is read from the
 * run's committed records, never from a volatile state: `runs/start` answers only once the run's
 * header group has committed, with its cursor.
 */
import {
  type CallOptions,
  type EventEnvelope,
  type EventSeq,
  type RecordRef,
  type Refusal,
  RefusedError,
  type Result,
  type RunRef,
  RUN_OUTCOMES,
  refusal,
} from "@heniochos/contracts";
import {
  ENGINE_METHODS,
  type EngineAuthority,
  type EngineCall,
  type EngineHandled,
  type EngineHandler,
  type EngineMethods,
  type EnginePrincipal,
} from "@heniochos/contracts/engine";
import type { PrincipalInput } from "@heniochos/contracts/harness";
import type { LedgerReader, OperationRef } from "@heniochos/contracts/run";
import { type DefinitionRef, type DefinitionStore, resolveDefinition } from "./definitions.js";
import type { StoredDefinition } from "./definitions.js";
import type { KernelRunHandle } from "./kernel.js";

const PART = "kernel";
/** The kinds that end a run's header group (R2 §3.5): its start, or its refusal in the header. */
const HEADER_ENDS: ReadonlySet<string> = new Set(["ledger.run.started", "ledger.run.refused"]);
const TERMINAL: ReadonlySet<string> = new Set(RUN_OUTCOMES.map((o) => `ledger.run.${o}`));
/** The methods `createEngine` serves itself: discovery and the receipt listing. */
const ENGINE_OWN: ReadonlySet<string> = new Set([
  "session/hello",
  "server/discover",
  "runs/receipts",
]);

/** The run's committed record, and the hint that it may have grown past a position. */
export interface RecordWatch {
  readonly reader: Pick<LedgerReader, "head" | "events">;
  /** A hint that resolves once the run's committed head may have passed `after`; never an answer. */
  wake(run: RunRef, after: number, options?: CallOptions): Promise<void>;
}
/** The host that holds each run this engine drives: the handles the methods start or resume. */
export interface RunHost {
  hold(handle: KernelRunHandle): void;
  held(run: RunRef): KernelRunHandle | undefined;
}
/** The router's authority, keeping each authorized auth session's credential in memory only. */
export interface CredentialedAuthority extends EngineAuthority {
  /** The credential the router authorized for this principal's auth session, if still held. */
  credential(principal: EnginePrincipal): unknown;
  /** Drops a closed or evicted auth session's credential. */
  drop(session: string): void;
}
/** What `runs/start` asks the composition for: the run of a stored definition (T94 binds compose). */
export interface LaunchRequest {
  readonly principal: EnginePrincipal;
  readonly operation: OperationRef;
  readonly task?: PrincipalInput;
}
export interface RunMethodDeps extends RecordWatch {
  readonly definitions: DefinitionStore;
  /**
   * Starts the stored definition's run: its kernel, whose header's plan binding records the
   * definition's digest, over the run's spec and seams; a refusal starts nothing.
   */
  launch(
    definition: StoredDefinition,
    request: LaunchRequest,
    options?: CallOptions,
  ): Promise<Result<KernelRunHandle, Refusal>>;
  readonly host: RunHost;
  /** The runs `runs/list` shows the principal, in listing order (T42's listing; T94 binds it). */
  runs(principal: EnginePrincipal, options?: CallOptions): Promise<readonly RunRef[]>;
}
export type RunMethods = Readonly<
  Record<
    | "runs/start"
    | "runs/send"
    | "runs/cancel"
    | "runs/close"
    | "runs/get"
    | "runs/list"
    | "runs/events",
    EngineHandler
  >
>;

export const runKey = (run: RunRef): string => {
  const { deployment, tenant, store, storeEpoch } = run.scope;
  return JSON.stringify([deployment, tenant, store, storeEpoch, run.run]);
};
export const recordOf = (e: EventEnvelope): RecordRef =>
  ({ stream: e.stream, seq: e.seq, hash: e.hash }) as RecordRef;
export const refused = (code: string, why: string, path?: readonly string[]): EngineHandled => ({
  kind: "refused",
  refusal: refusal(code, why, path),
});
export const value = (v: unknown): EngineHandled => ({ kind: "value", value: v });
export const accepted = (record: RecordRef, more: unknown, targets?: readonly RecordRef[]) =>
  ({
    kind: "accepted",
    record,
    target: record.stream,
    ...(targets ? { targets } : {}),
    value: more,
  }) as EngineHandled;

/**
 * The first committed record of `run` after `after` that `match` takes, re-read at each wake-up;
 * undefined once `stop` settles with none committed.
 */
export async function firstAfter(
  watch: RecordWatch,
  run: RunRef,
  after: number,
  match: (e: EventEnvelope) => boolean,
  stop: Promise<unknown>,
  options?: CallOptions,
): Promise<EventEnvelope | undefined> {
  const seen = { stopped: false };
  const stopped = stop.then(
    () => (seen.stopped = true),
    () => (seen.stopped = true),
  );
  for (let at = after; ;) {
    // Taken before the read, so the read holds every record committed before the stop.
    const isLast = seen.stopped;
    const from = at > 0 ? { after: at as EventSeq } : {};
    for await (const e of watch.reader.events(run, { ...options, ...from })) {
      if (match(e)) {
        return e;
      }
      at = e.seq;
    }
    if (isLast) {
      return undefined;
    }
    const hint = Promise.resolve()
      .then(() => watch.wake(run, at, options))
      .catch(() => stopped);
    await Promise.race([stopped, hint]);
  }
}

/** The C0 host: each run's live handle, dropped once the run's driving exits. */
export function runHost(): RunHost {
  const handles = new Map<string, KernelRunHandle>();
  return Object.freeze({
    hold(handle: KernelRunHandle) {
      const key = runKey(handle.run);
      handles.set(key, handle);
      // Dropping the settled handle keeps the map to driven runs; the exit never rejects.
      void handle.exit.then(() => handles.get(key) === handle && handles.delete(key));
    },
    held: (run: RunRef) => handles.get(runKey(run)),
  });
}

/**
 * The router's authority over `authority`, holding each authorized auth session's credential by its
 * session id in process memory only: it is never recorded, logged, serialized or returned to a
 * client. A credential the authority no longer authorizes is dropped, as is one `drop` names.
 */
export function credentialed(authority: EngineAuthority): CredentialedAuthority {
  const held = new Map<string, unknown>();
  return Object.freeze({
    authorize(credential: unknown, call: { readonly method: string; readonly action: string }) {
      const asked = authority.authorize(credential, call);
      if (asked.ok) {
        held.set(asked.value.session, credential);
      } else {
        for (const [session, c] of held) {
          if (c === credential) {
            held.delete(session);
          }
        }
      }
      return asked;
    },
    credential: (principal: EnginePrincipal) => held.get(principal.session),
    drop: (session: string) => void held.delete(session),
  });
}

/** Whether the run has a committed terminal record. */
async function isEnded(watch: RecordWatch, run: RunRef, options?: CallOptions) {
  const kinds = [...TERMINAL];
  for await (const e of watch.reader.events(run, { ...options, kinds })) {
    return TERMINAL.has(e.kind);
  }
  return false;
}
/** The definition digest the run's header group bound (`compose.plan.bound`'s plan binding). */
async function boundDefinition(watch: RecordWatch, run: RunRef, options?: CallOptions) {
  const kinds = ["compose.plan.bound"];
  for await (const e of watch.reader.events(run, { ...options, kinds })) {
    return (e.payload as { binding?: { definitionDigest?: unknown } }).binding?.definitionDigest;
  }
  return undefined;
}

/** Creates the run-method handlers over the run's committed record, its host and the definitions. */
export function runMethods(deps: RunMethodDeps): RunMethods {
  const unknownRun = refused("not_found", "the store holds no committed event of the run", ["run"]);
  const notDriven = refused(
    "run_not_driven",
    "this engine drives no live handle of the run; a suspended run is reached through its resume",
    ["run"],
  );
  const isUnknown = async (run: RunRef, options?: CallOptions) =>
    (await deps.reader.head(run, options)).kind === "empty";

  async function start(call: EngineCall, options?: CallOptions): Promise<EngineHandled> {
    const p = call.params as { definition: DefinitionRef; task?: PrincipalInput };
    const { principal, operation } = call as Required<EngineCall>;
    const definition = await resolveDefinition(deps.definitions, p.definition, options);
    if (!definition.ok) {
      return { kind: "refused", refusal: definition.error };
    }
    const task = p.task ? { task: p.task } : {};
    const launched = await deps.launch(
      definition.value,
      { principal, operation, ...task },
      options,
    );
    if (!launched.ok) {
      return { kind: "refused", refusal: launched.error };
    }
    const handle = launched.value;
    deps.host.hold(handle);
    const run = handle.run;
    const end = await firstAfter(
      deps,
      run,
      0,
      (e) => HEADER_ENDS.has(e.kind),
      handle.exit,
      options,
    );
    if (!end) {
      // The run's driving exited before its header group committed, so nothing was recorded.
      return {
        kind: "unavailable",
        refusal: refusal("ledger_unavailable", "the run's header group was not committed"),
      };
    }
    if ((await boundDefinition(deps, run, options)) !== definition.value.digest) {
      throw new RefusedError(
        PART,
        refusal(
          "definition_unrecorded",
          "the run's header does not record the definition's digest",
        ),
      );
    }
    const cursor = { run, seq: end.seq };
    return accepted(recordOf(end), { run, header: cursor, definition: definition.value.digest });
  }

  async function send(call: EngineCall): Promise<EngineHandled> {
    const p = call.params as {
      run: RunRef;
      input: PrincipalInput;
      whenBusy?: "steer" | "follow_up";
    };
    const handle = deps.host.held(p.run);
    if (!handle) {
      return (await isUnknown(p.run)) ? unknownRun : notDriven;
    }
    let outcome: Awaited<ReturnType<KernelRunHandle["send"]>>;
    try {
      outcome = await handle.send(p.input, call.operation as OperationRef, {
        ...(p.whenBusy ? { whenBusy: p.whenBusy } : {}),
      });
    } catch (e) {
      if (e instanceof RefusedError) {
        // The kernel refuses before it commits the input (SD-130).
        return { kind: "refused", refusal: e.refusal };
      }
      throw e;
    }
    if (outcome.kind !== "accepted") {
      throw new RefusedError(PART, refusal("input_unadmitted", "the input was not admitted"));
    }
    return accepted(outcome.receipt.accepted, outcome.receipt.result);
  }

  async function cancel(call: EngineCall, options?: CallOptions): Promise<EngineHandled> {
    const p = call.params as { run: RunRef; reason: string };
    const handle = deps.host.held(p.run);
    if (!handle) {
      return (await isUnknown(p.run, options)) ? unknownRun : notDriven;
    }
    if (await isEnded(deps, p.run, options)) {
      return refused("closed", "the run has ended", ["run"]);
    }
    const head = await deps.reader.head(p.run, options);
    try {
      await handle.cancel(p.reason, "principal");
    } catch (e) {
      if (e instanceof RefusedError) {
        return { kind: "refused", refusal: e.refusal };
      }
      throw e;
    }
    const isTerminal = (e: EventEnvelope) => TERMINAL.has(e.kind);
    const ended = await firstAfter(deps, p.run, head.seq, isTerminal, handle.exit, options);
    if (!ended && (await isEnded(deps, p.run, options))) {
      // The run ended between the check and the cancel, which then changed nothing.
      return refused("closed", "the run has ended", ["run"]);
    }
    if (!ended) {
      throw new RefusedError(PART, refusal("cancel_unrecorded", "the run stopped unrecorded"));
    }
    return accepted(recordOf(ended), { terminal: ended.kind.slice("ledger.run.".length) });
  }

  return Object.freeze({
    "runs/start": start,
    "runs/send": send,
    "runs/cancel": cancel,
    async "runs/close"(call: EngineCall, options?: CallOptions) {
      const run = (call.params as { run: RunRef }).run;
      // Idle activation is C1 (§9.6, `runs.start({activation: 'await_input'})`): no C0 run is keep-open.
      return (await isUnknown(run, options))
        ? unknownRun
        : refused("not_keep_open", "no run is keep-open at C0; idle activation is C1", ["run"]);
    },
    async "runs/get"(call: EngineCall, options?: CallOptions) {
      const run = (call.params as { run: RunRef }).run;
      const head = await deps.reader.head(run, options);
      return head.kind === "empty" ? unknownRun : value({ run, head });
    },
    async "runs/list"(call: EngineCall, options?: CallOptions) {
      const p = call.params as { after?: number; limit?: number };
      const all = await deps.runs(call.principal as EnginePrincipal, options);
      const from = p.after ?? 0;
      return value({ runs: all.slice(from, from + (p.limit ?? 1024)) });
    },
    async "runs/events"(call: EngineCall, options?: CallOptions) {
      const p = call.params as { run: RunRef; after?: number; limit?: number };
      if (await isUnknown(p.run, options)) {
        return unknownRun;
      }
      const events: EventEnvelope[] = [];
      const after = p.after ? { after: p.after as EventSeq } : {};
      for await (const e of deps.reader.events(p.run, { ...options, ...after })) {
        if (events.push(e) >= (p.limit ?? 1024)) {
          break;
        }
      }
      return value({ events });
    },
  });
}

/**
 * Every C0 handler for `createEngine`'s `methods`: the groups given, T78a's `runs/resume` and
 * `runs/unpark` among them unchanged. Every registered method the engine does not serve itself
 * must have exactly one handler, or the set is refused `seam_missing`.
 */
export function c0Methods(...groups: readonly EngineMethods[]): EngineMethods {
  const out: Record<string, EngineHandler> = {};
  for (const [name, handler] of groups.flatMap((g) => Object.entries(g))) {
    if (out[name] !== undefined || ENGINE_OWN.has(name) || handler === undefined) {
      const why = `${name} is bound twice, or is a method the engine serves itself`;
      throw new RefusedError(PART, refusal("config_invalid", why));
    }
    out[name] = handler;
  }
  const missing = ENGINE_METHODS.filter((m) => !ENGINE_OWN.has(m.name) && !out[m.name]);
  if (missing.length > 0) {
    const names = missing.map((m) => m.name).join(", ");
    throw new RefusedError(PART, refusal("seam_missing", `no handler serves ${names}`));
  }
  return Object.freeze(out);
}
