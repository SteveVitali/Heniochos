// The C0 methods' test world (T79): the real kernel over the kernel suite's test ledger, behind
// `createEngine` with every C0 handler (`c0Methods`, T78a's two among them), and stand-ins of the
// parts the kernel has no edge to, each in the shape of the real one: T31's router authority (an auth
// session's ceiling and its decider kind), T62's mediator over a run's approvals, T70's content
// release with its per-step re-checks, T33's controlled read and T71's provenance index. A spy trail
// keeps every outbound call. Every id, digest and byte is fictitious.
import {
  type ContentRef,
  type Digest,
  type RecordRef,
  type RunRef,
  err,
  ok,
  refusal,
} from "@heniochos/contracts";
import type { ApprovalView, AuthenticatedSubmission } from "@heniochos/contracts/authority";
import type {
  EngineAuthority,
  EngineFrame,
  EngineRequest,
  EngineResponse,
} from "@heniochos/contracts/engine";
import type { ModelClient, ModelEvent } from "@heniochos/contracts/model";
import type { ContentResult } from "@heniochos/contracts/run";
import { requestCommitter } from "@heniochos/budget";
import { sequentialIds, steppedClock } from "@heniochos/testkit";
import {
  type ExportChannel,
  type ExportRecord,
  type KernelDefinition,
  type ReleasePort,
  approvalMethods,
  c0Methods,
  contentMethods,
  createEngine,
  createKernel,
  createStreams,
  credentialed,
  memoryDefinitions,
  resumeHandlers,
  runHost,
  runMethods,
} from "../src/index.js";
import { OWNER, standInJournal } from "./engine-support.js";
import {
  DEFINITION,
  POLICY,
  RUN_ID,
  SCOPE,
  SPEC,
  type Turn,
  inputPort,
  manualTimer,
  rig,
  testLedger,
} from "./support.js";

export const ALL = [
  "run.start",
  "run.observe",
  "run.control",
  "approval.answer",
  "content.read",
  "content.export",
] as const;
export const runId = (n: number) => `0190a1b2-c3d4-7e5f-8a9b-${n.toString(16).padStart(12, "0")}`;
export const nextTurn = () => new Promise<void>((x) => setImmediate(x));
export async function until(f: () => boolean | Promise<boolean>) {
  for (let i = 0; i < 2_000 && !(await f()); i += 1) {
    await nextTurn();
  }
  return f();
}
export const gate = () => {
  let open = () => undefined as void;
  const opened = new Promise<void>((x) => (open = x));
  return { opened, open: () => open() };
};
export const ref = (c: string, owner = "o", byteLength = 20): ContentRef =>
  ({
    origin: SCOPE,
    erasureScope: `${owner}.content`,
    epoch: 0,
    digest: `hmac-sha256:${c.repeat(64)}`,
    digestDomain: "keyed-content@1",
    byteLength,
  }) as unknown as ContentRef;
/** Fictitious captured bytes: what no frame, record, error or outbound call may carry. */
export const PLAINTEXT = "captured-plaintext-T79-fixture";
const H = (c: string) => `sha256:${c.repeat(64)}` as Digest;
/** The recorded decision a non-owner read is denied by (C1's P-audit, a stand-in here). */
export const DENIAL = {
  stream: { kind: "run", ref: { scope: SCOPE, run: RUN_ID } },
  seq: 7,
  hash: H("f"),
} as unknown as RecordRef;

/** A model whose first request waits after `start` until `release`, or until its call is aborted. */
function holdable(inner: ModelClient) {
  const held = gate();
  let calls = 0;
  const model = {
    ...inner,
    async *stream(request, call, options) {
      calls += 1;
      for await (const e of inner.stream(request, call, options)) {
        yield e;
        if (calls === 1 && e.type === "start") {
          const signal = options?.signal;
          const aborted = new Promise<void>((x) => signal?.addEventListener("abort", () => x()));
          await Promise.race([held.opened, aborted]);
          if (signal?.aborted) {
            yield { type: "aborted", by: "signal" } as unknown as ModelEvent;
            return;
          }
        }
      }
    },
  } as ModelClient;
  return { model, release: held.open };
}

/** A view of one pending approval, in T62's shape. */
export const viewOf = (approval: string, run: RunRef, cls: ApprovalView["class"]): ApprovalView =>
  ({
    approval,
    run,
    effect: 1,
    generation: 1,
    state: "pending",
    class: cls,
    deadline: "2026-11-25T23:00:00.000Z",
    binding: H(approval === "approval-1" ? "b" : "c"),
    scope: ["fs.write:/w"],
    offered: ["once"],
    preview: { ref: ref("9"), complete: true },
    controls: { deny: true, approve: true },
    history: [],
  }) as unknown as ApprovalView;
/** A credential's auth session, with the decider kind T62's mediator authenticates it as. */
interface Session {
  readonly kind: "auth-session";
  readonly decider: string;
  readonly marker: string;
}

/**
 * T31's router authority, as `standInAuthority` mirrors it, whose auth sessions also name the decider
 * kind T62's mediator authenticates them as, and carry a marker no output may hold.
 */
interface SessionAuthority extends EngineAuthority {
  open(ceiling?: readonly string[], principal?: string, decider?: string): Session;
}
function sessionAuthority(trail: string[]): SessionAuthority {
  const opened = new WeakMap<
    object,
    { ceiling: readonly string[]; principal: string; session: string }
  >();
  let n = 0;
  return {
    open(ceiling: readonly string[] = ALL, principal = OWNER.principal, decider = "human") {
      const session = Object.freeze({
        kind: "auth-session",
        decider,
        marker: `credential-marker-${principal}`,
      }) as Session;
      n += 1;
      opened.set(session, { ceiling, principal, session: `session-${n}` });
      return session;
    },
    authorize(credential: unknown, call: { readonly method: string; readonly action: string }) {
      trail.push(`ask:${call.method}:${call.action}`);
      const s = typeof credential === "object" && credential ? opened.get(credential) : undefined;
      if (!s) {
        return err(refusal("not_authenticated", "only an opened auth session authenticates"));
      }
      if (!s.ceiling.includes(call.action)) {
        return err(refusal("forbidden", "the auth session's ceiling does not reach this action"));
      }
      const subject = { ...OWNER, principal: s.principal };
      return ok({ subject, session: s.session, generation: 1, ...call } as never);
    },
  };
}

/** T62's mediator over a run's approvals, deciding as T57's stage A does: binding, then eligibility. */
function standInMediator(world: { trail: string[]; views: ApprovalView[]; resolved: unknown[] }) {
  return {
    list: (credential: unknown) => {
      world.trail.push("mediator.list");
      return Promise.resolve(
        typeof credential === "object" && credential
          ? ok(world.views)
          : err(refusal("not_authenticated", "no auth session")),
      );
    },
    answer(credential: unknown, operation: string, s: AuthenticatedSubmission) {
      world.trail.push(`mediator.answer:${operation}`);
      const view = world.views.find((v) => v.approval === s.approval.id);
      const decider = (credential as Session).decider;
      const op = { scope: SCOPE, principal: OWNER.principal, id: operation } as never;
      const refused = (code: string) =>
        ok({ kind: "submission-refused", operation: op, reason: { code, schema: {} } } as never);
      if (s.binding !== view?.binding) {
        return Promise.resolve(refused("answer-binding-mismatch"));
      }
      // A sandbox-widening ask is human-interactive: no policy rule, auto-approver or peer approves it.
      if (s.choice.approve && view.class === "human-interactive") {
        return Promise.resolve(refused("ineligible-answerer"));
      }
      const record = { stream: { kind: "run", ref: view.run }, seq: 9, hash: H("e") } as RecordRef;
      const resolution = s.choice.approve ? "approved" : "denied";
      world.resolved.push({ approval: view.approval, resolution, decider: { kind: decider } });
      world.views = world.views.map((v) =>
        v.approval === view.approval ? ({ ...v, state: resolution } as ApprovalView) : v,
      );
      return Promise.resolve(
        ok({ kind: "committed", receipt: { result: "denied", committed: { record } } } as never),
      );
    },
  };
}

/** T70's release over a decision log: plaintext only on `plaintext: true`, each step re-checked. */
function standInRelease(world: {
  trail: string[];
  decisions: unknown[];
  delivered: Uint8Array[];
  revokeBefore: "decrypt" | "enqueue" | "handoff" | undefined;
  read: (r: ContentRef) => Promise<ContentResult>;
}): ReleasePort {
  const revoked = (step: string) =>
    world.revokeBefore === step
      ? err(refusal("authority_revoked", `revoked before ${step}`))
      : null;
  return {
    decide(credential, request) {
      world.trail.push(`release.decide:${request.plaintext === true}`);
      if (typeof credential !== "object" || !credential) {
        return Promise.resolve(err(refusal("not_authenticated", "no auth session")));
      }
      const delivery = request.plaintext === true ? "plaintext" : "reference-only";
      const body = { decision: `disclosure-${world.decisions.length + 1}`, delivery } as const;
      world.decisions.push({ ...body, operation: request.operation, recipient: request.recipient });
      const seq = world.decisions.length;
      const record = { stream: { kind: "control" }, seq, hash: H("d") } as unknown as RecordRef;
      return Promise.resolve(ok({ body, record }));
    },
    open(decision) {
      world.trail.push(`release.open:${decision}`);
      const queued: Uint8Array[] = [];
      const channel: ExportChannel = {
        async decrypt(r) {
          world.trail.push("release.decrypt");
          const no = revoked("decrypt");
          const read = no ? undefined : await world.read(r);
          return no ?? (read?.state === "ok" ? ok(read.bytes) : err(refusal("missing", "gone")));
        },
        enqueue(chunk) {
          world.trail.push("release.enqueue");
          const no = revoked("enqueue");
          return Promise.resolve(no ?? ok(queued.push(new Uint8Array(chunk))));
        },
        handoff() {
          world.trail.push("release.handoff");
          const no = revoked("handoff");
          world.delivered.push(...(no ? [] : queued.splice(0)));
          return Promise.resolve(no ?? ok(1));
        },
      };
      return Promise.resolve(ok(channel));
    },
  };
}

export interface WorldOptions {
  readonly turns?: readonly Turn[];
  /** The ledger's envelopes on a fixed clock and fixed commit ids, for the recorded transcript. */
  readonly fixed?: boolean;
  readonly exports?: readonly string[];
  readonly queue?: number;
  /** Holds the first model call open after `start` until `release`. */
  readonly hold?: boolean;
  /** The launcher binds another digest than the definition's, as a faulty composition would. */
  readonly misbind?: boolean;
}

/** The engine over every C0 handler, the real kernel and the stand-ins; `call` answers loosely. */
export async function c0World(o: WorldOptions = {}) {
  const fixed = o.fixed ? { clock: steppedClock(0, 1), ids: sequentialIds("commit") } : {};
  const port = inputPort();
  let runs = 0;
  // The first run is the suite's `RUN`, which the guards' meter is opened for.
  const kernelIds = { next: () => ((runs += 1) === 1 ? RUN_ID : runId(runs)) };
  const r = await rig(
    o.turns ?? [{ text: "done" }],
    { inputs: port.port, timer: manualTimer().timer, ids: kernelIds },
    POLICY,
    undefined,
    testLedger(fixed),
  );
  const held = o.hold ? holdable(r.env.model as ModelClient) : undefined;
  const env = held ? { ...r.env, model: held.model } : r.env;
  const trail: string[] = [];
  const stand = sessionAuthority(trail);
  const authority = credentialed(stand);
  const host = runHost();
  const definitions = memoryDefinitions();
  const started: RunRef[] = [];
  const contents = new Map<string, ContentResult>();
  const world = {
    trail,
    views: [] as ApprovalView[],
    resolved: [] as unknown[],
    decisions: [] as unknown[],
    delivered: [] as Uint8Array[],
    provenance: [] as ExportRecord[],
    reads: [] as string[],
    revokeBefore: undefined as "decrypt" | "enqueue" | "handoff" | undefined,
    read: (c: ContentRef) => {
      world.reads.push(c.digest);
      const found = contents.get(c.digest);
      return Promise.resolve(
        found?.state === "ok"
          ? { ...found, bytes: new Uint8Array(found.bytes) }
          : (found ?? ({ state: "missing" } as ContentResult)),
      );
    },
  };
  const watch = { reader: r.ledger.reader, wake: nextTurn };
  const listing = () => Promise.resolve(started);
  const runPart = runMethods({
    ...watch,
    definitions,
    host,
    runs: listing,
    launch(definition, request) {
      trail.push(`launch:${definition.digest}`);
      const def: KernelDefinition = {
        ...DEFINITION,
        plan: { ...DEFINITION.plan, definitionDigest: o.misbind ? H("0") : definition.digest },
      };
      const handle = createKernel(def, r.deps).start(
        { ...SPEC, ...(request.task ? { task: request.task } : {}) },
        env,
      );
      started.push(handle.run);
      return Promise.resolve(ok(handle));
    },
  });
  const approvals = approvalMethods({
    store: SCOPE,
    runs: listing,
    approvals: (run) =>
      world.views.some((v) => v.run.run === run.run)
        ? {
            mediator: standInMediator(world),
            eligible: (_v, principal) => principal.subject.principal === OWNER.principal,
          }
        : undefined,
    credential: (p) => authority.credential(p),
  });
  const content = contentMethods({
    read: (c) => world.read(c),
    owner: (c) => (c.erasureScope === "o.content" ? OWNER.principal : "someone-else"),
    decideRead: (_p, c) => {
      trail.push(`decideRead:${c.digest.slice(-4)}`);
      return Promise.resolve({ permit: false, decision: DENIAL });
    },
    release: standInRelease(world),
    credential: (p) => authority.credential(p),
    ...(o.exports ? { exports: o.exports } : {}),
    provenance(record) {
      world.provenance.push(record);
      const at = { stream: { kind: "system" }, seq: world.provenance.length, hash: H("a") };
      return Promise.resolve(ok(at as unknown as RecordRef));
    },
    clock: steppedClock(0, 1),
  });
  const streams = createStreams(o.queue ? { queue: o.queue } : {}, {
    ...watch,
    runs: listing,
    approvals,
  });
  const resume = resumeHandlers({
    kernel: { resume: () => undefined as never, unpark: () => undefined as never },
    reader: r.ledger.reader,
    runEnv: () => env,
    hold: (h) => host.hold(h),
    wake: nextTurn,
  });
  const receipts = standInJournal();
  const engine = createEngine(
    { store: SCOPE },
    {
      authority,
      receipts,
      commit: requestCommitter(new Uint8Array(32).fill(0x79), 0),
      methods: c0Methods(runPart, approvals.methods, content, streams.methods, resume),
    },
  );
  let rpcId = 0;
  const open = (...a: Parameters<typeof stand.open>) => stand.open(...a);
  const owner = open();
  const call = async (method: string, params: Record<string, unknown>, as: unknown = owner) =>
    (await engine.call(as, {
      jsonrpc: "2.0",
      id: (rpcId += 1),
      method,
      params,
    } as EngineRequest)) as EngineResponse & {
      readonly result?: Record<string, unknown> & {
        readonly receipt?: { readonly result: Record<string, unknown> };
      };
      readonly error?: { readonly data: Record<string, unknown> };
    };
  /** Every frame of a subscription, read until `stop` holds or the stream ends. */
  async function framesOf(subscription: string, stop: (f: EngineFrame[]) => boolean) {
    const out: EngineFrame[] = [];
    const it = streams.frames(subscription)[Symbol.asyncIterator]();
    while (!stop(out)) {
      const next = await Promise.race([it.next(), until(() => false).then(() => undefined)]);
      if (!next || next.done) {
        break;
      }
      out.push(next.value);
    }
    return out;
  }
  return {
    r,
    world,
    trail,
    engine,
    authority,
    stand,
    host,
    definitions,
    streams,
    receipts,
    contents,
    started,
    open,
    owner,
    call,
    framesOf,
    release: () => held?.release(),
  };
}
export type World = Awaited<ReturnType<typeof c0World>>;
