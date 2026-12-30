/**
 * The composed engine (T94h; ADR-311; D-T79-8's and D-T79-6's engine clauses, D-T85-3's `admit`
 * clause, D-T65-5's input port, D-T84-5's handler clause, D-T77-4's notes; REQ-DX-110 as a part). T94l
 * binds its content release, export provenance, governance and erasure here (ADR-324, ADR-325), and
 * T94n.9 its disclosures, each plaintext export's gate over its run's own account (ADR-363).
 * `startEnginePlane` binds the in-process engine's four seams when the supervisor starts the engine
 * role, over the started store, the custody start, the supervisor's gate and the host's `LocalIdentity`:
 * - `authority` is `credentialed` over the identity behind the closed-session check;
 * - `commit` is budget's `requestCommitter` over the engine's store-scoped request key, the MAC key of
 *   the engine's own erasure scope, which custody creates on its first release and keeps; it is
 *   released once here and held, and the run's input port commits under the same committer;
 * - `receipts` is `ledger`'s receipt journal over the scope's reader (T94n.7; ADR-357): a `runs/start`
 *   receipt is rebuilt from its run's header, which records the submission `launch` is given, and every
 *   other method's is held for the engine's life (ADR-312 decision 1);
 * - `methods` is `c0Methods` over the run methods (`launch` asks the gate's `admit` first), the
 *   approval methods over each run's mediator, the content read, the streams and T78a's handlers,
 *   whose `kernel` resumes through `resumeComposedRun`'s body.
 * The composition's run host holds every run it drives; at most one is live at a time, and `drain`
 * stops each with the host-shutdown driver stop. Every composed run is the stored definition's run.
 */
import {
  type AmbientDeps,
  type Digest,
  type Instant,
  type Issue,
  type RecordRef,
  type Refusal,
  RefusedError,
  type RequestCommitment,
  type Result,
  RUN_OUTCOMES,
  type RunRef,
  err,
  ok,
  refusal,
} from "@heniochos/contracts";
import type {
  Engine,
  EngineBinding,
  EngineFrame,
  EngineHandled,
  EngineHandler,
  EnginePrincipal,
} from "@heniochos/contracts/engine";
import type {
  AnswerCallResult,
  AuthenticatedSubmission,
  ErasureScopeRef,
} from "@heniochos/contracts/authority";
import type { ComputeFence } from "@heniochos/contracts/compute";
import type { PrincipalInput, RunEnv } from "@heniochos/contracts/harness";
import type { OperationRef } from "@heniochos/contracts/run";
import type { CallOptions, EventEnvelope } from "@heniochos/contracts";
import {
  type ApprovalMediator,
  type AuthorityConfig,
  type ContentReleaseAuthority,
  type LocalIdentity,
  eligibleAnswer,
} from "@heniochos/authority";
import { requestCommitter } from "@heniochos/budget";
import type { EngineDrain, EngineStart } from "@heniochos/deployment";
import {
  type KernelExit,
  type KernelRunHandle,
  type RunHost,
  type UnparkRequest,
  approvalMethods,
  c0Methods,
  contentMethods,
  createEngine,
  createStreams,
  credentialed,
  memoryDefinitions,
  resumeHandlers,
  runMethods,
} from "@heniochos/kernel";
import {
  type EraseCoordinator,
  type Governance,
  createReceiptJournal,
  referencedDigests,
  uuidv7,
} from "@heniochos/ledger";
import type { PublishedDefinition } from "./assembly.js";
import { cancelRun, composedSweeper, resumeRun } from "./composed-resume.js";
import {
  type ComposedRun,
  type ComposedRunDeps,
  type ComposedRunRequest,
  type ComposedRunSeams,
  type HeldAnswer,
  REBUILT_TOOLS,
  type StartedRun,
  startRun,
} from "./composed-run.js";
import { type ExportDestination, checkExports, engineRelease } from "./engine-content.js";
import { type RestoreSources, engineGovernance } from "./engine-governance.js";
import type { CompositionHost } from "./host.js";
import type { LiveCoreComposition } from "./live.js";
import type { CustodyStart, LiveStore } from "./roles.js";
import { type OwningRun, capturingRun, engineDisclosures, runAccount } from "./run-disclosure.js";

const PART = "sdk";
/** The engine's own erasure scope: its MAC key is the store-scoped request key, and no run captures into it. */
const REQUEST_SCOPE = "heniochos.engine.requests";
const TERMINAL = RUN_OUTCOMES.map((o) => `ledger.run.${o}`);
const SUBSCRIBING: ReadonlySet<string> = new Set([
  "runs/subscribe",
  "runs/watch",
  "approvals/watch",
]);

/** One run the engine drives: its id, its principal, the stored definition and, on a start, its task and operation. */
export interface LiveRunLaunch {
  readonly run: RunRef;
  readonly principal: string;
  readonly definition: PublishedDefinition;
  readonly task?: PrincipalInput;
  /** The start's operation (`runs/start`'s); none on a resume or the sweep (T94i). */
  readonly operation?: OperationRef;
  /**
   * On a resume, an unpark, a cancel or the sweep (FIX.18): the operation the run's start recorded,
   * read from its header (`run-created@2`'s `submission.operation`; ADR-357); else none.
   */
  readonly recorded?: OperationRef;
}
/** One run's inputs that no published data, host port or composition field carries (ADR-299 decision 12). */
export interface LiveRunInputs {
  readonly request: Pick<ComposedRunRequest, "limits" | "placement" | "admission"> &
    Partial<Pick<ComposedRunRequest, "overlay" | "workspace" | "mode" | "verification" | "skills">>;
  readonly seams: ComposedRunSeams;
  /** The run's sandbox field, in place of the composition's (a test's fixture backend); default the composition's. */
  readonly sandbox?: LiveCoreComposition["sandbox"];
}
/** The composition's engine inputs, in place of the engine's seams (ADR-311): none of them is a seam. */
export interface LiveRuns {
  /** The host's `LocalIdentity` (authority's `bootstrapLocalIdentity`): the router, each run's admission and its mediator ask it. */
  readonly identity: LocalIdentity;
  /** The host's authority configuration (ADR-301 decision 5): its policy layers, roots, broker and operator settings. */
  readonly authority: AuthorityConfig;
  /** The shipped definitions, each stored and tagged by its key at every engine start. */
  readonly definitions: Readonly<Record<string, PublishedDefinition>>;
  /** One run's inputs, for a start, a resume or the sweep. */
  run(launch: LiveRunLaunch): LiveRunInputs;
}
/** One in-process client of the engine, over one auth session's credential. */
export interface LiveClient {
  readonly call: EngineBinding;
  /** Closes the client: its session's credential is dropped and refused from then on, and its subscriptions end. */
  close(): void;
}
/** The started engine role's plane, behind the engine field and the supervisor's engine connection. */
export interface EnginePlane {
  readonly engine: Engine;
  /** Binds `credential`, or the owner's new auth session, as an in-process client. */
  connect(credential?: unknown): Result<LiveClient, Refusal>;
  frames(subscription: string): AsyncIterable<EngineFrame>;
  heartbeat(): void;
  drain(deadline: Instant): Promise<EngineDrain>;
  /** The governance module over the started store (T94l; ADR-325). */
  readonly governance: Governance;
  /** The erase coordinator over the store and that module (T94l; ADR-325). */
  readonly erasure: EraseCoordinator;
  /** Settles once the start-up sweep has ended, however it ended (FIX.18; ADR-433). */
  readonly swept: Promise<void>;
}
/**
 * The eval path's ask (T94i, FIX.18; ADR-433): the inputs of an eval's own subject, by the start's
 * operation or, on a resume, by the operation its start recorded; a typed refusal for an eval
 * operation that maps to no case; or undefined for any other launch, which `LiveRuns.run` answers.
 */
export type EvalRunInputs = (launch: LiveRunLaunch) => Result<LiveRunInputs, Refusal> | undefined;
/** What the engine role starts over: the supervisor's start, the started store and custody, and the composition. */
export interface EnginePlaneInputs {
  readonly start: EngineStart;
  readonly live: LiveStore;
  readonly custody: Pick<CustodyStart, "keystore" | "retire" | "scoped">;
  readonly runs: LiveRuns;
  readonly host: CompositionHost;
  readonly fields: () => Pick<
    LiveCoreComposition,
    "store" | "model" | "sandbox" | "keystore" | "egress"
  >;
  readonly ambient: AmbientDeps;
  /** The eval path's ask, before `runs.run` (T94i). */
  readonly evals?: EvalRunInputs;
  /** The export configuration (T94l; ADR-324): the destinations `content/export` may name; none by default. */
  readonly exports?: readonly ExportDestination[];
  /** A restored store's restore sources (T94m.3; ADR-334); none by default. */
  readonly restore?: RestoreSources;
}

const runKey = (run: RunRef) => `${run.scope.store}/${run.run}`;
const refusalOf = (e: Refusal | readonly Issue[]): Refusal =>
  Array.isArray(e)
    ? refusal("definition_invalid", "the stored definition does not compile", ["definition"])
    : (e as Refusal);

/**
 * The run's header facts: its principal, its conversation, its recorded submission (ADR-357) and
 * the definition digest its plan binding names.
 */
async function headerOf(reader: LiveStore["ledger"]["reader"], run: RunRef) {
  type Created = {
    readonly principal?: string;
    readonly conversation?: string;
    readonly submission?: { readonly operation?: OperationRef };
  };
  let created: Created | undefined;
  let definition: unknown;
  for await (const e of reader.events(run, {
    kinds: ["ledger.run.created", "compose.plan.bound"],
  })) {
    if (e.kind === "ledger.run.created") {
      created ??= e.payload as Created;
    } else {
      definition ??= (e.payload as { binding?: { definitionDigest?: unknown } }).binding
        ?.definitionDigest;
    }
  }
  return created ? { ...created, definition } : undefined;
}

/** What the host holds of a run, and the settling of its end, by which the host has dropped it. */
interface Held<T> {
  readonly it: T;
  readonly gone: Promise<void>;
}
/**
 * The composition's run host (deliverable 1): it lists its handles, which `runHost()` cannot, so the
 * drain reaches each driven run. One run is live at a time: the lesser of the profile's `activeRuns`
 * and the sidecar's one broker (ADR-297 decision 3); a claim past it is refused `run_limit_reached`.
 * It holds a run by the drive the engine keeps, until that drive's exit settles, and by a resume's late
 * handle, until the resume is kept or refused; a refused one leaves the run held as it was (ADR-456).
 */
function composedHost(limit: number) {
  const kept = new Map<string, Held<StartedRun>>();
  const late = new Map<string, Held<KernelRunHandle>>();
  let live = 0;
  /** Holds `it` until `end` settles; a rejection (a resume whose build threw) ends it too (ADR-374 decision 5). */
  const put = <T>(held: Map<string, Held<T>>, run: RunRef, it: T, end: Promise<unknown>) => {
    const key = runKey(run);
    const drop = () => void (held.get(key)?.it === it && held.delete(key));
    held.set(key, { it, gone: end.then(drop, drop) });
  };
  const host: RunHost & {
    keep(started: StartedRun): void;
    /** Holds a resume's late handle until `resumed`, its resume's answer, settles. */
    await(handle: KernelRunHandle, resumed: Promise<unknown>): void;
    readonly kept: (run: RunRef) => Held<StartedRun> | undefined;
    readonly late: (run: RunRef) => Held<KernelRunHandle> | undefined;
    readonly handles: () => readonly KernelRunHandle[];
    claim(): Result<() => void, Refusal>;
  } = {
    keep: (s) => put(kept, s.run.handle.run, s, s.run.handle.exit),
    await: (h, resumed) => put(late, h.run, h, resumed),
    // The run methods hold each launched handle, which `keep` holds already.
    hold: () => undefined,
    kept: (run) => kept.get(runKey(run)),
    late: (run) => late.get(runKey(run)),
    held: (run) => host.kept(run)?.it.run.handle ?? host.late(run)?.it,
    // A kept drive stands for its run's late handle too, so each run is listed once.
    handles: () => [
      ...[...kept.values()].map((h) => h.it.run.handle),
      ...[...late].flatMap(([key, h]) => (kept.has(key) ? [] : [h.it])),
    ],
    claim() {
      if (live >= limit) {
        return err(
          refusal("run_limit_reached", `at most ${limit} composed run is live at a time`, ["run"]),
        );
      }
      live += 1;
      let held = true;
      return ok(() => {
        live -= held ? 1 : 0;
        held = false;
      });
    },
  };
  return host;
}

/**
 * Runs `build` holding a claimed live-run slot: a throw releases the slot, then propagates (ADR-374
 * decision 2). The caller's `keep` stays outside it: once kept, the run's exit releases the slot.
 */
async function releasedOnThrow<T>(release: () => void, build: () => Promise<T>): Promise<T> {
  try {
    return await build();
  } catch (e) {
    release();
    throw e;
  }
}

/**
 * F7's pre-check (T94n.2; ADR-339), from the run's record before any takeover: an answer goes on only for
 * the run's own pending ask. The run has no terminal record; the approval was requested on this run and
 * is unresolved; the submission names the binding its decision record committed; and its effect is still
 * pending approval, or, for an egress ask (recorded after its origin's dispatch marker), its origin was
 * dispatched. An approve of an effect T94n's table cannot rebuild is refused too (worker ruling 1 for
 * T94n.2). A held `write` or `edit` approve goes on: after the takeover the gate reads its precondition,
 * or settles it `abandoned` where its own check fails (T94n.2b; ADR-342). Anything else is answered here,
 * with nothing appended.
 */
export async function precheck(
  reader: LiveStore["ledger"]["reader"],
  run: RunRef,
  operation: string,
  s: AuthenticatedSubmission,
): Promise<Result<AnswerCallResult, Refusal> | undefined> {
  const events: EventEnvelope[] = [];
  for await (const e of reader.events(run)) {
    events.push(e);
  }
  const body = (e?: EventEnvelope) => (e?.payload ?? {}) as Record<string, unknown>;
  const ofApproval = (kind: string) =>
    events.find((e) => e.kind === kind && body(e).approval === s.approval?.id);
  const refused = (code: string) =>
    ok({
      kind: "submission-refused",
      operation: { scope: run.scope, id: operation },
      reason: { code },
    } as unknown as AnswerCallResult);
  if (events.some((e) => TERMINAL.includes(e.kind))) {
    return err(refusal("closed", "the run has ended", ["run"]));
  }
  const request = ofApproval("authority.approval.requested");
  if (!request) {
    return refused("malformed-submission");
  }
  const resolved = ofApproval("authority.approval.resolved");
  if (resolved) {
    const record = { stream: resolved.stream, seq: resolved.seq, hash: resolved.hash };
    const resolution = { kind: resolved.kind, record };
    return ok({ kind: "already-resolved", resolution } as unknown as AnswerCallResult);
  }
  const decided = events.find(
    (e) =>
      e.kind === "authority.decision.recorded" &&
      (body(e).approval as { id?: unknown } | undefined)?.id === s.approval.id,
  );
  if ((body(decided).approval as { binding?: unknown })?.binding !== s.binding) {
    return refused("answer-binding-mismatch");
  }
  const n = (request.scope as { effect?: number } | undefined)?.effect;
  const on = (kind: string) =>
    events.filter((e) => e.kind === kind && (e.scope as { effect?: number })?.effect === n);
  const marker = on("effects.effect.dispatched")[0];
  const egress = marker !== undefined && marker.seq < request.seq;
  const pending = !marker && on("effects.effect.settled").length === 0;
  if (!pending && !egress) {
    return refused("stale-submission");
  }
  const intent = body(on("effects.effect.intended")[0]) as { tool?: { id?: string } };
  const approve = s.choice?.approve === true && !egress;
  if (approve && !REBUILT_TOOLS.includes(intent.tool?.id as string)) {
    const why = `the composed run cannot rebuild ${JSON.stringify(intent.tool?.id)}'s step from its record`;
    return err(refusal("recovery_unsupported", why, ["approval"]));
  }
  return undefined;
}

/**
 * A handle returned at once over a resume that settles later (deliverable 9): its exit is the resumed
 * run's, or `resume_refused` with the refusal the gate, the reopen or the host gave, appending nothing.
 */
function lateHandle(
  run: RunRef,
  pending: Promise<Result<KernelRunHandle, Refusal>>,
  reader: LiveStore["ledger"]["reader"],
): KernelRunHandle {
  let real: KernelRunHandle | undefined;
  let stop: Parameters<KernelRunHandle["stop"]>[0] | undefined;
  const settled = pending.then((r) => {
    if (r.ok) {
      real = r.value;
      if (stop) {
        real.stop(stop);
      }
    }
    return r;
  });
  const exit: Promise<KernelExit> = settled.then((r) =>
    r.ok ? r.value.exit : { kind: "resume_refused", refusal: r.error },
  );
  const driven = async () => {
    const r = await settled;
    if (!r.ok) {
      throw new RefusedError(PART, refusal("run_not_driven", "the run's resume was refused"));
    }
    return r.value;
  };
  // The exit of a resume whose build threw rejects; `done` carries a handler, so its rejection is
  // observed while no caller awaits it (ADR-374 decision 5).
  const done = exit.then((x) =>
    x.kind === "ended" ? x.outcome : new Promise<never>(() => undefined),
  );
  done.catch(() => undefined);
  return {
    run,
    exit,
    done,
    send: async (...a) => (await driven()).send(...a),
    cancel: async (...a) => (await driven()).cancel(...a),
    stop(s) {
      stop = s;
      real?.stop(s);
    },
    interrupt: (turn) => real?.interrupt(turn),
    events: (after, options) =>
      reader.events(run, { ...options, ...(after !== undefined ? { after } : {}) }),
  };
}

/** Binds the engine's four seams at the engine role's start (deliverable 1); a refusal starts no engine. */
export async function startEnginePlane(
  i: EnginePlaneInputs,
): Promise<Result<EnginePlane, Refusal>> {
  const { start, live, runs, ambient } = i;
  const { scope, ledger } = live;
  const { reader } = ledger;
  // The export configuration, checked first: a repeated or malformed destination id starts no engine.
  const exports = i.exports ?? [];
  const configured = checkExports(exports);
  if (configured) {
    return err(configured);
  }
  // A run's and a conversation's id: a UUIDv7 its creator mints (`ledger`'s source), on the composition's clock.
  const minted = uuidv7(ambient.clock ? { clock: ambient.clock } : {});
  const ids = () => minted.next();
  // The store-scoped request key: custody creates the engine scope's keys on their first release and
  // keeps them, so the key is the same across engine and custody restarts, and no run's erasure reaches it.
  const released = await i.custody.keystore.scopeKeys({
    scope: { scope, erasureScope: REQUEST_SCOPE } as never,
    epoch: 0,
  });
  if ("code" in released) {
    return err(released);
  }
  const commit = requestCommitter(new Uint8Array(released.keys.mac), 0);
  await released.keys.close();

  // The closed-session check (deliverable 5): a session the host's close named is refused before the identity is asked.
  const closed = new Set<string>();
  const sessionOf = (c: unknown) =>
    typeof c === "object" && c !== null ? (c as { session?: unknown }).session : undefined;
  const guarded: Pick<LocalIdentity, "authorize"> = {
    authorize(credential, call) {
      const session = sessionOf(credential);
      return typeof session === "string" && closed.has(session)
        ? err(
            refusal("not_authenticated", "the auth session was closed by its client", [
              "credential",
            ]),
          )
        : runs.identity.authorize(credential, call);
    },
  };
  const identity = { ...runs.identity, authorize: guarded.authorize } as LocalIdentity;
  const authority = credentialed(guarded as never);
  // An invocation's session, resolved by its id to the credential this engine holds and authorized
  // through the guarded identity, so a closed session's is refused (T94k.2; ADR-322).
  const sessions = {
    held: (session: string) => authority.credential({ session } as never),
    authorize: guarded.authorize,
  };

  // The shipped definitions, stored under their canonical digests and tagged by name (deliverable 3).
  const definitions = memoryDefinitions();
  for (const [name, definition] of Object.entries(runs.definitions)) {
    const stored = await definitions.put(definition);
    if (!stored.ok) {
      return stored;
    }
    const was = (await definitions.pointer(name)) ?? null;
    await definitions.tag(name, stored.value.digest, was);
  }

  const host = composedHost(Math.min(start.limits.activeRuns, 1));
  const ended = async (run: RunRef) => {
    for await (const e of reader.events(run, { kinds: TERMINAL })) {
      return TERMINAL.includes(e.kind);
    }
    return false;
  };
  /**
   * A live-run slot; a held run whose terminal is committed is only closing its broker, so its exit is awaited.
   * A resume's own late handle is held while it waits for its run's slot (T94n.9), so it is not one of them.
   */
  const claim = async (resuming?: RunRef): Promise<Result<() => void, Refusal>> => {
    const first = host.claim();
    const held = host.handles().filter((h) => h.run.run !== resuming?.run);
    if (first.ok || !(await Promise.all(held.map((h) => ended(h.run)))).every(Boolean)) {
      return first;
    }
    await Promise.all(held.map((h) => h.exit));
    return host.claim();
  };
  // Governance calls and port retirements run in one order, so no retirement closes a port a call is using.
  let order: Promise<unknown> = Promise.resolve();
  const serially = <T>(f: () => Promise<T>): Promise<T> => {
    const next = order.then(f);
    order = next.catch(() => undefined);
    return next;
  };
  const approvalsOf = new Map<string, StartedRun["approvals"]>();
  // Each run's sandbox fence, kept past its exit for an erasure's compute stop (ADR-325).
  const fencesOf = new Map<string, () => ComputeFence | undefined>();
  // The owner index (deliverable 7): each run's erasure scope to its principal, from its `ledger.run.created`,
  // the last run's (ADR-311), and to every run of the scope with its conversation, each once, in the order
  // their headers committed, of which a plaintext export is charged to the capturing run (FIX.4; ADR-386).
  const owners = new Map<string, string>();
  const owning = new Map<string, OwningRun[]>();
  const indexed = new Set<string>();
  const index = async (run: RunRef) => {
    if (indexed.has(run.run)) {
      return;
    }
    const header = await headerOf(reader, run);
    if (typeof header?.principal === "string") {
      indexed.add(run.run);
      const at = (await reader.erasureScope(run)).erasureScope;
      owners.set(at, header.principal);
      const listed = owning.get(at) ?? [];
      listed.push({
        run,
        principal: header.principal,
        conversation: header.conversation as string,
      });
      owning.set(at, listed);
    }
  };
  const runStreams = async () =>
    (await reader.streams()).flatMap((s) => (s.kind === "run" ? [s.ref as RunRef] : []));
  // The store answers its streams in creation order, a run's at its header's commit (`ORDER BY id`; a map's
  // insertion order), and the hook's calls run in one serial order, so each scope's list keeps commit order.
  for (const run of await runStreams()) {
    await index(run);
  }
  let indexing: Promise<void> = Promise.resolve();
  ledger.onCommit((w) => {
    if (w.stream.kind === "run") {
      const run = w.stream.ref as RunRef;
      indexing = indexing.then(() => index(run)).catch(() => undefined);
    }
  });
  // The engine's live disclosures (T94n.9; ADR-363): each plaintext export's gate over its run's account,
  // rebuilt under the run scope's key from custody's start port, as run admission releases it.
  const disclosures = engineDisclosures({
    // Once the index has every run whose header committed before the call, the scope's runs in that order,
    // each one's committed records read under the call's signal for the digests they reference (ADR-386).
    async owning(refs, principal, options) {
      await indexing;
      const runs = owning.get(refs[0]?.erasureScope ?? "") ?? [];
      return capturingRun(runs, refs, principal, async (o) => {
        const digests = new Set<string>();
        for await (const e of reader.events(o.run, options)) {
          referencedDigests(e.payload, digests);
        }
        return digests;
      });
    },
    // A held run whose terminal is committed is only closing its broker, so its exit is awaited, as `claim` does.
    async held(run) {
      const h = host.held(run);
      if (h && (await ended(run))) {
        await h.exit;
      }
      return host.held(run) !== undefined;
    },
    // The kept entry; a held run with none has an exit that settled, so its export rebuilds once it has.
    async meter(run) {
      const kept = host.kept(run)?.it.budget();
      if (!kept) {
        await host.held(run)?.exit;
      }
      return kept;
    },
    account: (o) => runAccount(ledger, i.custody.keystore, o),
    // Called only at an export's end, after the plane's start.
    retire: (scopes) => serially(() => unheld(scopes)),
  });
  // T70's `covers`, which the secret-use check of each run the engine starts or resumes takes (ADR-364),
  // under a name the launch's claim does not shadow; T70's authority is read at the check, after the start.
  const covering: Pick<ContentReleaseAuthority, "covers"> = {
    covers: (ref, to) => release.authority.covers(ref, to),
  };

  /** The commit hint (deliverable 8): the run's head passed `after`, or the run's held handle exited. */
  const wake = (run: RunRef, after: number, options?: CallOptions) =>
    new Promise<void>((resolve) => {
      const done = () => {
        off();
        options?.signal?.removeEventListener("abort", done);
        resolve();
      };
      const off = ledger.onCommit((w) => {
        if (w.stream.kind === "run" && (w.stream.ref as RunRef).run === run.run) {
          if (w.head.kind === "committed" && w.head.seq > after) {
            done();
          }
        }
      });
      options?.signal?.addEventListener("abort", done, { once: true });
      void host.held(run)?.exit.then(done, done);
      void reader.head(run).then((h) => h.kind === "committed" && h.seq > after && done());
    });
  /** The principal's runs, in the store's stream order (deliverable 8; T42's listing over the store). */
  const listing = async (principal: EnginePrincipal) => {
    const out: RunRef[] = [];
    for (const run of await runStreams()) {
      if ((await headerOf(reader, run))?.principal === principal.subject.principal) {
        out.push(run);
      }
    }
    return out;
  };

  /** The run's deps: the composition's fields and host, the host's authority and identity, the engine's committer. */
  const depsOf = (inputs: LiveRunInputs): ComposedRunDeps => {
    const fields = i.fields();
    return {
      composition: {
        store: () => fields.store(),
        model: (r) => fields.model(r),
        keystore: () => fields.keystore(),
        egress: (s, d) => fields.egress(s, d),
        sandbox: inputs.sandbox ?? ((r) => fields.sandbox(r)),
      },
      host: i.host,
      authority: runs.authority,
      identity,
      seams: inputs.seams,
      ...ambient,
    };
  };
  const requestOf = (launch: LiveRunLaunch, conversation: string, inputs: LiveRunInputs) =>
    ({
      ...inputs.request,
      definition: launch.definition,
      run: launch.run,
      spec: {
        principal: launch.principal,
        conversation: { scope, conversation },
        ...(launch.task ? { task: launch.task } : {}),
      },
    }) as ComposedRunRequest;
  // The drain's mark, set before the drain reads its held runs (ADR-456). Every takeover for an answer or a
  // cancel reads it after its claim and after its build, and `keep` stops a handle it takes after it.
  let draining = false;
  const shutdown = refusal("host_shutdown", "the engine is draining", ["engine"]);
  const halted = () => (draining ? shutdown : undefined);
  const keep = (started: StartedRun, release: () => void) => {
    const { handle } = started.run;
    approvalsOf.set(handle.run.run, started.approvals);
    if (started.fence) {
      fencesOf.set(handle.run.run, started.fence);
    }
    // Once the run has exited, its scope's content port is closed; a later read opens one again.
    // A store drained while the exit settles reads nothing here: the scope's port is closed with it (T94j).
    const done = async () => {
      release();
      await serially(() => reader.erasureScope(handle.run).then((s) => i.custody.retire(s))).catch(
        () => undefined,
      );
    };
    void handle.exit.then(done, done);
    host.keep(started);
    if (draining) {
      handle.stop("host_shutdown");
    }
    return handle;
  };

  /** A launch's inputs: the eval path's for its own subjects (T94i), else the host's `runs.run`. */
  const inputsOf = (launch: LiveRunLaunch): Result<LiveRunInputs, Refusal> =>
    i.evals?.(launch) ?? ok(runs.run(launch));
  /** A resume takes its run's slot first, so no plaintext export's rebuilt meter writes the account beside it (T94n.9). */
  async function resumed(run: RunRef, unpark?: UnparkRequest, held?: HeldAnswer) {
    const free = await disclosures.resuming(run);
    return taking(run, unpark, held).finally(free);
  }
  /** The resume handlers' `kernel` (deliverable 9): the stored definition's run, resumed through `buildRun`. */
  async function taking(
    run: RunRef,
    unpark?: UnparkRequest,
    held?: HeldAnswer,
  ): Promise<Result<KernelRunHandle, Refusal>> {
    const release = await claim(run);
    if (!release.ok) {
      return release;
    }
    const r = await releasedOnThrow(release.value, async () => {
      const stop = held && halted();
      if (stop) {
        return err(stop);
      }
      const built = await buildOf(run);
      if (!built.ok) {
        return built;
      }
      const [q, d, o] = built.value;
      return resumeRun(q, d, {
        ...o,
        ...(unpark ? { unpark } : {}),
        ...(held ? { held, halted } : {}),
      });
    });
    if (!r.ok) {
      release.value();
      return err(refusalOf(r.error));
    }
    return ok(keep(r.value, release.value));
  }
  /** The parked cancel (T94n.2; ADR-339): the stored definition's build, closed through its resumer's cancel. */
  async function cancelled(run: RunRef, cancel: Parameters<typeof cancelRun>[2]) {
    const release = await claim();
    if (!release.ok) {
      return release;
    }
    // The slot is released once the cancel answers, or throws (ADR-374 decision 2).
    try {
      const stop = halted();
      if (stop) {
        return err(stop);
      }
      const built = await buildOf(run);
      const [q, d, o] = built.ok ? built.value : [];
      const r =
        q && d
          ? await cancelRun(q, d, cancel, { ...o, halted })
          : (built as Result<never, Refusal>);
      return r.ok ? r : err(refusalOf(r.error));
    } finally {
      release.value();
    }
  }
  /** A run's request, deps and build options, from its header and its stored definition. */
  async function buildOf(run: RunRef) {
    const header = await headerOf(reader, run);
    const stored =
      typeof header?.definition === "string"
        ? await definitions.get(header.definition as Digest)
        : undefined;
    if (!header || !stored) {
      return err(
        header
          ? refusal("definition_unavailable", "the run's definition is not stored here", [
              "definition",
            ])
          : refusal("run_unknown", "the store holds no header of the run", ["run"]),
      );
    }
    const recorded = header.submission?.operation;
    const launch: LiveRunLaunch = {
      run,
      principal: header.principal as string,
      definition: stored.document as unknown as PublishedDefinition,
      ...(recorded ? { recorded } : {}),
    };
    const asked = inputsOf(launch);
    if (!asked.ok) {
      return asked;
    }
    const inputs = asked.value;
    return ok([
      requestOf(launch, header.conversation as string, inputs),
      depsOf(inputs),
      {
        definitionDigest: stored.digest,
        commit,
        // An approval route serves the run while the engine holds it (T94j; ADR-317).
        channel: () => host.held(run) !== undefined,
        sessions,
        release: covering,
      },
    ] as const);
  }

  // The start-up sweep (REQ-PLAT-315; ADR-307 decision 12): `composedSweeper` over this store at the
  // engine role's start, its runs held by this host. It awaits each resumed run's exit, so the role's start
  // does not await it: until it ends, `launch` refuses `sweep_pending`, appending nothing; a handler's
  // resume meets the one-live-run rule like any other.
  // Its `bound` answers no run, since C0 records no engine binding (REQ-RUN-612 is C2).
  const pending = refusal(
    "sweep_pending",
    "the start-up sweep is still resuming this store's runs",
    ["engine"],
  );
  const sweeper = composedSweeper(
    { composition: i.fields(), ...(ambient.clock ? { clock: ambient.clock } : {}) },
    async (run) => {
      const r = await resumed(run);
      return r.ok ? ok({ handle: r.value } as unknown as ComposedRun) : r;
    },
  );
  let sweeping: Promise<unknown> | undefined = sweeper.ok
    ? sweeper.value
        .sweep({ limit: start.limits.gcBatch })
        .catch(() => undefined)
        .finally(() => (sweeping = undefined))
    : undefined;
  const swept = (sweeping ?? Promise.resolve()).then(() => undefined);

  // Each `runs/start` call's request commitment, by its operation, while its handler runs: `launch`
  // records it on the run's header as the submission the receipt journal reads (ADR-357).
  const submitted = new Map<string, RequestCommitment>();
  const operationKey = (o: OperationRef) => `${o.principal}\u0000${o.id}`;
  const runPart = runMethods({
    reader,
    wake,
    definitions,
    host,
    runs: listing,
    async launch(definition, request) {
      // The gate first (D-T85-3's `admit` clause): a refusal starts nothing.
      const admitted = start.gate.admit();
      if (sweeping && admitted.kind === "admitted") {
        return err(pending);
      }
      if (admitted.kind !== "admitted") {
        return err(refusal(admitted.code, "the deployment gate admits no run now", ["gate"]));
      }
      const release = await claim();
      if (!release.ok) {
        return release;
      }
      const started = await releasedOnThrow(release.value, async () => {
        const launch: LiveRunLaunch = {
          run: { scope, run: ids() } as unknown as RunRef,
          principal: request.principal.subject.principal,
          definition: definition.document as unknown as PublishedDefinition,
          ...(request.task ? { task: request.task } : {}),
          operation: request.operation,
        };
        const asked = inputsOf(launch);
        if (!asked.ok) {
          return asked;
        }
        const inputs = asked.value;
        const commitment = submitted.get(operationKey(request.operation));
        return startRun(requestOf(launch, ids(), inputs), depsOf(inputs), {
          definitionDigest: definition.digest,
          commit,
          ...(commitment
            ? { submission: { operation: request.operation, request: commitment } }
            : {}),
          // An approval route serves the run while the engine holds it (T94j; ADR-317).
          channel: () => host.held(launch.run) !== undefined,
          sessions,
          release: covering,
        });
      });
      if (!started.ok) {
        release.value();
        return err(refusalOf(started.error));
      }
      return ok(keep(started.value, release.value));
    },
  });
  // Each run's last call in line, and what ends each waiting call at once when the drain begins.
  const line = new Map<string, Promise<void>>();
  const waiting = new Set<() => void>();
  /**
   * Routes an answer or a cancel of `run` to who can take it (ADR-456): in place, to the run's kept drive,
   * while its signal is open; else `parked`, the takeover of a run no drive of this engine can act on
   * (ADR-339). A call that cannot be taken in place waits, one call of a run at a time in the order they
   * came, until the signal opens, or no drive is kept and no resume is pending. After each wait it reads
   * again which drive is kept. The caller's abort and the drain end the wait; it has no timer, and nothing
   * is sent again after a refusal.
   */
  async function routed<T>(
    run: RunRef,
    signal: AbortSignal | undefined,
    to: {
      driven(kept: StartedRun): Promise<T>;
      parked(): Promise<T>;
      unavailable(why: Refusal): T;
    },
  ): Promise<T> {
    const now = host.kept(run)?.it;
    if (now?.drive.open()) {
      return to.driven(now);
    }
    const key = runKey(run);
    let [stop, done] = [() => undefined as void, () => undefined as void];
    const stopped = new Promise<void>((resolve) => (stop = resolve));
    const answered = new Promise<void>((resolve) => (done = resolve));
    const before = line.get(key) ?? Promise.resolve();
    const last = before.then(() => answered);
    line.set(key, last);
    void last.then(() => line.get(key) === last && line.delete(key));
    waiting.add(stop);
    signal?.addEventListener("abort", stop, { once: true });
    if (signal?.aborted) {
      stop();
    }
    try {
      for (let next: Promise<void> | undefined = before; next;) {
        await Promise.race([next, stopped]);
        if (signal?.aborted) {
          return to.unavailable(refusal("ledger_unavailable", "the call was aborted as it waited"));
        }
        if (draining) {
          return to.unavailable(shutdown);
        }
        const kept = host.kept(run);
        if (kept?.it.drive.open()) {
          return await to.driven(kept.it);
        }
        next = kept ? Promise.race([kept.it.drive.changed(), kept.gone]) : host.late(run)?.gone;
      }
      return await to.parked();
    } finally {
      signal?.removeEventListener("abort", stop);
      waiting.delete(stop);
      done();
    }
  }
  const unavailableAnswer = (run: RunRef, operation: string, code: string) =>
    ok({
      kind: "unavailable",
      operation: { scope: run.scope, id: operation },
      reason: { code },
    } as unknown as AnswerCallResult);
  /**
   * F7 (T94n.2; ADR-339): an answer to a run no drive of this engine can act on takes the run over through
   * `resumed`, after the pre-check, with the answer held for the resume binding. Its reply is the
   * resumed mediator's result, or `unavailable` with the exit's reason if the resume ends first.
   */
  async function heldAnswer(
    run: RunRef,
    { credential, operation, submission }: Omit<HeldAnswer, "reply">,
  ): Promise<Result<AnswerCallResult, Refusal>> {
    const pre = await precheck(reader, run, operation, submission);
    if (pre) {
      return pre;
    }
    let reply: HeldAnswer["reply"] = () => undefined;
    const replied = new Promise<Result<AnswerCallResult, Refusal>>((r) => (reply = r));
    const r = await resumed(run, undefined, { credential, operation, submission, reply });
    const exit: Promise<KernelExit> = r.ok
      ? r.value.exit
      : Promise.resolve({ kind: "resume_refused", refusal: r.error });
    const ended = exit.then((x) => {
      const e = x as { kind: string; stop?: string; refusal?: { code?: string } };
      return unavailableAnswer(run, operation, e.refusal?.code ?? e.stop ?? e.kind);
    });
    return Promise.race([replied, ended]);
  }
  /** The run's mediator, `own`, its `answer` routed. */
  const routedMediator = (run: RunRef, own: ApprovalMediator): ApprovalMediator => ({
    ...own,
    answer: (credential, operation, submission, options) =>
      routed(run, options?.signal, {
        driven: (kept) =>
          (kept.approvals()?.mediator ?? own).answer(credential, operation, submission, options),
        parked: () => heldAnswer(run, { credential, operation, submission }),
        unavailable: (why) => unavailableAnswer(run, operation, why.code),
      }),
  });
  const approvals = approvalMethods({
    store: scope,
    runs: listing,
    approvals(run) {
      const built = approvalsOf.get(run.run)?.();
      return (
        built && {
          mediator: routedMediator(run, built.mediator),
          eligible: (view, principal) =>
            eligibleAnswer(
              view.class,
              { kind: "human", principal: principal.subject.principal } as never,
              { approve: true, scope: "once" } as never,
              built.route(),
            ).ok,
        }
      );
    },
    credential: (p) => authority.credential(p),
  });
  /** Closes each scope's content port unless a driven run holds it, so no call leaves a scope's keys held. */
  const unheld = async (scopes: readonly ErasureScopeRef[]) => {
    const driven = await Promise.all(host.handles().map((h) => reader.erasureScope(h.run)));
    for (const s of scopes) {
      if (!driven.some((d) => d.erasureScope === s.erasureScope)) {
        await i.custody.retire({ scope, erasureScope: s.erasureScope } as ErasureScopeRef);
      }
    }
  };
  const retire = (scopes: readonly ErasureScopeRef[]) => serially(() => unheld(scopes));
  // The one release authority, then governance and the erase coordinator over it (T94l; ADR-324, ADR-325).
  const release = engineRelease({
    scope,
    ledger,
    identity: guarded,
    owner: runs.identity.owner.principal,
    exports,
    retire,
    ids,
    ...(ambient.clock ? { clock: ambient.clock } : {}),
    disclosures,
  });
  const data = engineGovernance({
    scope,
    ledger,
    custody: i.custody,
    identity,
    owners,
    held: (run) => host.held(run),
    fence: (run) => fencesOf.get(run.run)?.(),
    disclosures,
    exports,
    retire: unheld,
    serially,
    ...(ambient.clock ? { clock: ambient.clock } : {}),
    ...(ambient.ids ? { ids: ambient.ids } : {}),
    ...(i.restore ? { restore: i.restore } : {}),
  });
  const content = contentMethods({
    // The store's controlled read; then the scope's content port is closed unless its run is driven, so
    // no read leaves a scope's keys held, and a read after the scope's erasure finds them destroyed.
    async read(ref, options) {
      const r = await reader.content(ref, options);
      await retire([{ scope, erasureScope: ref.erasureScope } as ErasureScopeRef]);
      return r;
    },
    owner: (ref) => owners.get(ref.erasureScope),
    release: release.port((q, o) => data.erasure.reserve(q, o)),
    credential: (p) => authority.credential(p),
    exports: exports.map((d) => d.id),
    provenance: (r, o) => release.provenance(r, o),
    ...(ambient.clock ? { clock: ambient.clock } : {}),
  });
  const streams = createStreams({}, { reader, wake, runs: listing, approvals });
  /** A resume's late handle, held from the call until the resume is kept or refused (ADR-456). */
  const resuming = (run: RunRef, unpark?: UnparkRequest) => {
    const taken = resumed(run, unpark);
    const handle = lateHandle(run, taken, reader);
    host.await(handle, taken);
    return handle;
  };
  const resume = resumeHandlers({
    kernel: { resume: (run) => resuming(run), unpark: resuming },
    reader,
    // `resumeComposedRun`'s body builds the run's seams through `buildRun`, so the handlers' env is empty.
    runEnv: () => ({}) as RunEnv,
    // `resuming` holds its handle.
    hold: () => undefined,
    wake,
  });
  const over: EngineHandled = {
    kind: "refused",
    refusal: refusal("closed", "the run has ended", ["run"]),
  };
  /** The parked cancel's takeover (T94n.2; ADR-339), answered from the record as the run methods' cancel is. */
  async function parkedCancel(call: Parameters<EngineHandler>[0]): Promise<EngineHandled> {
    const p = call.params as { run: RunRef; reason: string };
    if (await ended(p.run)) {
      return over;
    }
    const r = await cancelled(p.run, {
      reason: p.reason,
      credential: authority.credential(call.principal as EnginePrincipal),
      operation: (call.operation as OperationRef).id,
    });
    const closed = r.ok ? (r.value as { refused?: { code: string } }).refused : undefined;
    if (!r.ok || closed) {
      const why = r.ok ? refusal(closed?.code as string, "the run has ended", ["run"]) : r.error;
      return { kind: why.code === shutdown.code ? "unavailable" : "refused", refusal: why };
    }
    let last: EventEnvelope | undefined;
    for await (const e of reader.events(p.run, { kinds: ["ledger.run.cancelled"] })) {
      last = e;
    }
    const record = { stream: last?.stream, seq: last?.seq, hash: last?.hash } as RecordRef;
    return { kind: "accepted", record, target: record.stream, value: { terminal: "cancelled" } };
  }
  /**
   * `runs/cancel` (T94n.2; ADR-339), routed as an answer is (ADR-456): through the run methods' cancel,
   * unchanged, while the run's kept drive can act on it; else through the parked cancel's takeover. A run
   * whose terminal is committed is refused `closed` before any wait.
   */
  const cancel: EngineHandler = async (call, options) => {
    const { run } = call.params as { run: RunRef };
    const driven = () => (runPart["runs/cancel"] as EngineHandler)(call, options);
    const head = await reader.head(run, options);
    if (head.kind === "empty" || host.kept(run)?.it.drive.open()) {
      return driven();
    }
    if (await ended(run)) {
      return over;
    }
    return routed(run, options?.signal, {
      driven,
      parked: () => parkedCancel(call),
      unavailable: (why) => ({ kind: "unavailable", refusal: why }),
    });
  };
  // `runs/start` keeps its call's commitment for `launch` until it answers; the engine runs one call
  // at a time per operation, so no other call replaces it meanwhile.
  const starting: EngineHandler = async (call, options) => {
    const key = operationKey(call.operation as OperationRef);
    submitted.set(key, call.request as RequestCommitment);
    try {
      return await runPart["runs/start"](call, options);
    } finally {
      submitted.delete(key);
    }
  };
  const engine = createEngine(
    { store: scope },
    {
      authority,
      commit,
      receipts: createReceiptJournal(reader, scope),
      methods: c0Methods(
        { ...runPart, "runs/start": starting, "runs/cancel": cancel },
        approvals.methods,
        // Each export call ends what it opened when it settles (T94n.9).
        { ...content, "content/export": disclosures.ending(content["content/export"]) },
        streams.methods,
        resume,
      ),
    },
  );

  return ok({
    engine,
    governance: data.governance,
    erasure: data.erasure,
    swept,
    connect(given?: unknown) {
      const opened = given === undefined ? runs.identity.openAuthSession() : ok(given);
      if (!opened.ok) {
        return opened;
      }
      const credential = opened.value;
      const bound = engine.bind(credential);
      const subscriptions: string[] = [];
      return ok({
        async call(request, options) {
          const answer = await bound(request, options);
          const method = (request as { method?: unknown }).method;
          const id = (answer as { result?: { subscription?: unknown } }).result?.subscription;
          if (typeof method === "string" && SUBSCRIBING.has(method) && typeof id === "string") {
            subscriptions.push(id);
          }
          return answer;
        },
        close() {
          const session = sessionOf(credential);
          if (typeof session === "string") {
            closed.add(session);
            authority.drop(session);
          }
          for (const id of subscriptions.splice(0)) {
            streams.close(id);
          }
        },
      });
    },
    frames: (subscription) => streams.frames(subscription),
    heartbeat: () => streams.heartbeat(),
    async drain(deadline) {
      // The mark first, so no call that waits, and no takeover still building, takes a run over after it.
      draining = true;
      waiting.forEach((stop) => stop());
      // Every live disclosure revoked and every slot marked, begun without waiting, so a revoke queued
      // behind a slow handoff never holds the runs' stop; awaited with the exits, under the deadline (ADR-364).
      const revoked = disclosures.revokeAll();
      // The host-shutdown driver stop: each run suspends at its next directive boundary (ADR-260).
      const driven = host.handles();
      const exits: (KernelExit | undefined)[] = driven.map(() => undefined);
      driven.forEach((h, n) => {
        void h.exit.then((x) => (exits[n] = x));
        h.stop("host_shutdown");
      });
      let timer: ReturnType<typeof setTimeout> | undefined;
      const late = new Promise<void>((resolve) => {
        const now = ambient.clock?.now() ?? Date.now();
        timer = setTimeout(resolve, Math.max(0, Date.parse(deadline) - now));
      });
      await Promise.race([Promise.all([...driven.map((h) => h.exit), revoked]), late]);
      clearTimeout(timer);
      // A run still driven at the deadline is reported, never hidden.
      return {
        completed: exits.every((x) => x !== undefined),
        suspended: exits.filter((x) => x?.kind === "suspended").length,
      };
    },
  });
}
