// Stand-ins of the seams the kernel runs over, each typed by its `contracts` seam or by budget's guard
// (T51; ADR-193). The kernel has no `ledger` or `model` edge (package-graph.csv row 33), so a ledger
// over testkit's fake ledger plays the `Ledger` seam: it opens a run with T23's header order, appends
// each draft under its kind's registry owner among the run's producers, and refuses what a real store
// refuses here (an unknown or unstated kind, a body over its cap, an owner the writer lacks). It also
// refuses a body that fails its committed schema, a check of its own that a real store does not make
// (D-T93b-1). The scripted model client holds its request until the pull after `start`,
// as `model`'s dispatch gate does (ADR-167). The guard is budget's real `ExecutionGuard` over its memory
// journal. Each fixture is synthetic; nothing reads the network, the home directory or a secret.
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import {
  type AccountRef,
  type AmbientDeps,
  type ContentRef,
  type ProducerRef,
  type EventEnvelope,
  type JsonObject,
  type RecordRef,
  type Refusal,
  type RunRef,
  type StoreScope,
  check,
  kindTable,
  ok,
  refusal,
} from "@heniochos/contracts";
import type {
  CapabilityRequirement,
  DecisionContext,
  ProposedEffect,
} from "@heniochos/contracts/authority";
import type {
  CallOutcome,
  ControlStrategy,
  Directive,
  Observation,
  RunEnv,
  RunSpec,
} from "@heniochos/contracts/harness";
import type {
  ModelClient,
  ModelEvent,
  ModelRequest,
  UsageRecord,
} from "@heniochos/contracts/model";
import type {
  AppendError,
  EffectGate,
  EventDraft,
  ExecutionEnvelopePolicy,
  JournalLimits,
  LeaseRequest,
  LeasedRun,
  Ledger,
  RunHeader,
  RunLease,
  RunWriter,
  TakeoverRefusal,
} from "@heniochos/contracts/run";
import {
  type ExecutionGuard,
  createBudgetMeter,
  createExecutionGuard,
  createMemoryJournal,
  requestCommitter,
  resolveExecutionEnvelope,
} from "@heniochos/budget";
import {
  createFakeDecisionPoint,
  createFakeLedger,
  sequentialIds,
  steppedClock,
} from "@heniochos/testkit";
import {
  type CallRecorder,
  type KernelDefinition,
  type KernelDeps,
  type AdmissionAnswer,
  type Permit,
  type PlaneCall,
  type Proposal,
  type ToolPlane,
  createKernel,
} from "../src/index.js";

export const SCOPE = {
  deployment: "dep-1",
  tenant: "ten-1",
  store: "store-t51",
  storeEpoch: 0,
} as StoreScope;
export const RUN_ID = "0190a1b2-c3d4-7e5f-8a9b-0c1d2e3f4a51";
export const RUN = { scope: SCOPE, run: RUN_ID } as RunRef;
const H = (c: string) => `sha256:${c.repeat(64)}` as const;
export const SPEC: RunSpec = {
  conversation: { scope: SCOPE, conversation: "conv-1" },
  principal: "principal-1",
  task: { parts: [{ kind: "text", text: "fix the test" }] },
} as unknown as RunSpec;
/** default@1 with cost not enforced (the scripted model is unpriced) and an immediate retry. */
export const POLICY: ExecutionEnvelopePolicy = resolveExecutionEnvelope("default@1", {
  budget: { cost_usd: "not-enforced" },
  retry: { backoff: { initialMs: 0, factor: 1, capMs: 0, jitter: false, honorRetryAfter: false } },
});
/** A conservative request bound: its canonical JSON's UTF-8 bytes, which a byte-level tokenizer never exceeds (as budget's kit bounds the bare loop). */
export const bytesBound: NonNullable<KernelDeps["bound"]> = (request) => ({
  request: {
    method: "utf8-bytes",
    version: "1",
    domain: { request: H("e"), model: request.model.model, dialect: "anthropic-messages" },
    tokens: String(new TextEncoder().encode(JSON.stringify(request)).length),
    bound: {
      kind: "conservative",
      maxError: "0",
      evidence: H("6"),
      domain: "byte-level tokenizers",
    },
  },
});
export const withBudget = (dims: Record<string, number>): ExecutionEnvelopePolicy =>
  ({ ...POLICY, budget: { ...POLICY.budget, ...dims } }) as ExecutionEnvelopePolicy;
export const STRATEGY_ID = "@heniochos/kernel-test#loop";
/** The memory and SQLite stores' journal limits (T23, T24), as the store's descriptor states them. */
export const LIMITS: JournalLimits = {
  maxEventsPerGroup: 64,
  maxMetadataBytesPerGroup: 262_144,
  maxEncryptedContentBytesPerGroup: 16_777_216,
  maxRecordBytes: 65_536,
} as JournalLimits;
const REF = { schema: { id: "heniochos/kernel-test/closure@1", digest: H("c") }, digest: H("d") };
/** A closure reserve that covers the kernel's closing commit at the stores' record limit (three records). */
export const RESERVE: KernelDefinition["closure"] = {
  identity: REF,
  serializer: REF,
  ...{
    maxAttempts: 3,
    maxFrontierSlots: 8,
    maxOpenEffects: 8,
    maxOpenChildren: 0,
    maxPendingApprovals: 4,
    maxPendingInputs: 1,
    maxResidualEntriesPerPage: 8,
    maxResidualPages: 2,
  },
  terminalClasses: ["completed", "failed", "cancelled", "budget_exhausted", "refused"],
  protected: {
    events: 16,
    metadataBytes: 3 * 65_536,
    contentBytes: 0,
    work: { scope: SCOPE, id: "acct-recovery" },
  },
} as unknown as KernelDefinition["closure"];
export const DEFINITION: KernelDefinition = {
  plan: {
    plan: {
      origin: SCOPE,
      erasureScope: "conv-1.content",
      epoch: 0,
      digest: `hmac-sha256:${"1".repeat(64)}`,
      digestDomain: "keyed-content@1",
      byteLength: 10,
    },
    planDigest: H("2"),
    definitionDigest: "sdk-built",
    identified: false,
    bindings: {},
  } as unknown as KernelDefinition["plan"],
  strategy: {
    id: STRATEGY_ID,
    version: "1.0.0",
    knobs: { maxRounds: 2, mode: "plain" },
  } as KernelDefinition["strategy"],
  envelope: POLICY,
  model: { endpoint: "fixture-endpoint", model: "fixture-model" } as KernelDefinition["model"],
  maxOutputTokens: 256,
  closure: RESERVE,
};

const schemaCache = new Map<string, unknown>();
/** The committed body schema of `id` (`heniochos/<path>@<n>` → `packages/contracts/schemas/<path>.<n>.json`). */
export function committedSchema(id: string): unknown {
  const m = /^heniochos\/(.+)@(\d+)$/u.exec(id);
  if (!m) {
    throw new Error(`not a schema id: ${id}`);
  }
  if (!schemaCache.has(id)) {
    schemaCache.set(
      id,
      JSON.parse(
        readFileSync(
          fileURLToPath(new URL(`../../contracts/schemas/${m[1]}.${m[2]}.json`, import.meta.url)),
          "utf8",
        ),
      ),
    );
  }
  return schemaCache.get(id);
}

export interface Logged {
  readonly kind: string;
  readonly producer: string;
  readonly payload: unknown;
  readonly scope?: unknown;
}
export interface TestLedger extends Pick<Ledger, "createRun" | "describe"> {
  readonly reader: ReturnType<typeof createFakeLedger>;
  readonly log: Logged[];
  readonly headers: RunHeader[];
  /** The captured content each run was opened with. */
  readonly contents: unknown[];
  /** Fails the n-th append after the header (1-based) with `unavailable`. */
  failAppend?: number;
  /** Fails every append while set, as a store that accepts none (`unavailable`). */
  down?: boolean;
  /** The journal limits the store's descriptor states (default: the stores'). */
  limits?: JournalLimits;
  /** T25's takeover over the run's fence: refused `held` while its holder lives, else the fence raised with `ledger.run.resumed`. */
  acquire(
    run: RunRef,
    producers: readonly ProducerRef[],
    request?: LeaseRequest,
  ): Promise<{ ok: true; value: LeasedRun } | { ok: false; error: TakeoverRefusal }>;
  /** The run's holder process died: its lease lapses, so a takeover reads `holder_dead`. */
  kill(run: RunRef): void;
  /** The run's lease reports `lost` to its observers, as the store's renewal would. */
  lose(run: RunRef, why: "superseded" | "unavailable"): void;
}
/** The fake host's lease holder, recorded on each takeover. */
export const HOLDER = {
  instance: "holder-1",
  host: "host.invalid",
  pid: 4242,
  processStart: "2026-11-25T00:00:00.000Z",
} as const;
const owner = (kind: string) => kindTable.find((k) => k.kind === kind);
const appendError = (e: AppendError) => Object.assign(new Error(e.code), { error: e });

/** The test ledger; `ambientDeps` fixes its envelopes' clock and commit ids for a recorded transcript. */
export function testLedger(ambientDeps: AmbientDeps = {}): TestLedger {
  const fake = createFakeLedger({ scope: SCOPE }, ambientDeps);
  /** Each run's current fence, whether its holder lives and its lease's observers. */
  const runs = new Map<
    string,
    {
      fence: number;
      live: boolean;
      released?: boolean;
      lost: ((why: "superseded" | "unavailable") => void)[];
    }
  >();
  const self: TestLedger = {
    log: [],
    headers: [],
    contents: [],
    reader: fake,
    describe: () =>
      ({ capabilities: { limits: self.limits ?? LIMITS } }) as ReturnType<Ledger["describe"]>,
    async createRun(header, producers, _evidence, content) {
      self.headers.push(header);
      self.contents.push(content);
      const run = { scope: SCOPE, run: header.run } as RunRef;
      const sink = fake.sink(run);
      let appends = 0;
      const admit = (group: readonly EventDraft[]): AppendError | undefined => {
        for (const [index, d] of group.entries()) {
          const spec = owner(d.kind);
          const why = (code: string, reason: string): AppendError =>
            ({
              code: "refused",
              reason: "unknown_kind",
              index,
              detail: { kind: "refused", code, reason },
            }) as AppendError;
          if (!spec || spec.maxBodyBytes === "unknown") {
            return why("kind_unloaded", `${d.kind} is not stated`);
          }
          if (!producers.some((p) => p.part === spec.owner)) {
            return why("owner_mismatch", `no producer of ${spec.owner}`);
          }
          if (JSON.stringify(d.payload).length > spec.maxBodyBytes) {
            return why("body_too_large", d.kind);
          }
          if (!d.kind.startsWith("model.")) {
            const c = check(committedSchema(d.schema.id), d.payload);
            if (!c.ok) {
              return why("body_invalid", `${d.kind}: ${JSON.stringify(c.error)}`);
            }
          }
        }
        return undefined;
      };
      const write = async (group: readonly EventDraft[]) => {
        const refused = admit(group);
        if (refused) {
          throw appendError(refused);
        }
        const receipt = await sink.append(group);
        for (const d of group) {
          self.log.push({
            kind: d.kind,
            producer: owner(d.kind)?.owner ?? "?",
            payload: d.payload,
            ...(d.scope ? { scope: d.scope } : {}),
          });
        }
        return receipt;
      };
      const created = {
        specVersion: "heniochos/ledger@1",
        conversation: header.conversation,
        principal: header.principal,
        participantClass: header.participantClass,
        ...(header.forkOf ? { forkOf: header.forkOf } : {}),
        ...(header.effectiveEnvelope ? { effectiveEnvelope: header.effectiveEnvelope } : {}),
      };
      const d = (kind: string, id: string, payload: unknown) =>
        ({ kind, schema: { id, digest: H("0") }, payload }) as EventDraft;
      const group = [
        d("ledger.run.created", "heniochos/ledger/run-created@1", created),
        ...(header.plan
          ? [
              d("compose.plan.bound", "heniochos/compose/plan-bound@1", {
                run,
                binding: header.plan,
              }),
            ]
          : []),
        ...(header.grantsBound
          ? [
              {
                kind: "authority.grants.bound",
                schema: header.grantsBound.schema,
                payload: header.grantsBound.payload,
              } as EventDraft,
            ]
          : []),
        ...(header.strategy
          ? [
              {
                kind: "kernel.strategy.bound",
                schema: header.strategy.schema,
                payload: header.strategy.payload,
              } as EventDraft,
            ]
          : []),
        header.start === "started"
          ? d("ledger.run.started", "heniochos/ledger/run-started@1", { fence: 1 })
          : d("ledger.run.refused", "heniochos/terminal-outcome@1", header.start.refused),
      ];
      try {
        await write(group);
      } catch (e) {
        return { ok: false, error: (e as { error: AppendError }).error };
      }
      runs.set(run.run, { fence: 1, live: true, lost: [] });
      const writerAt = (fence: number): RunWriter => ({
        run,
        fence: fence as unknown as RunWriter["fence"],
        get head() {
          return { kind: "committed", seq: self.log.length, hash: H("f") } as RunWriter["head"];
        },
        async append(g) {
          appends += 1;
          const current = runs.get(run.run)?.fence ?? fence;
          if (current !== fence) {
            throw appendError({ code: "superseded", fence, current } as AppendError);
          }
          if (self.failAppend === appends || self.down) {
            throw appendError({ code: "unavailable", cause: "fixture" } as AppendError);
          }
          return write(g);
        },
      });
      writers.set(run.run, { writerAt, write });
      return ok(writerAt(1));
    },
    async acquire(run, _producers, request) {
      const r = runs.get(run.run);
      const w = writers.get(run.run);
      if (!r || !w) {
        return { ok: false, error: { code: "not_found" } as unknown as TakeoverRefusal };
      }
      if (r.live) {
        return {
          ok: false,
          error: {
            code: "held",
            holder: HOLDER,
            expiresAt: "2026-11-25T01:00:00.000Z",
          } as unknown as TakeoverRefusal,
        };
      }
      const resumed = {
        fence: r.fence + 1,
        previousFence: r.fence,
        reason: r.released ? "released" : "holder_dead",
        holder: HOLDER,
        ...(request?.resume ? { resume: request.resume } : {}),
      };
      const d = (kind: string, id: string, payload: unknown) =>
        ({ kind, schema: { id, digest: H("0") }, payload }) as EventDraft;
      try {
        await w.write([
          ...(request?.unpark
            ? [d("ledger.run.unparked", "heniochos/ledger/run-unparked@1", request.unpark)]
            : []),
          d("ledger.run.resumed", "heniochos/ledger/run-resumed@1", resumed),
        ]);
      } catch (e) {
        return { ok: false, error: (e as { error: TakeoverRefusal }).error };
      }
      Object.assign(r, { fence: r.fence + 1, live: true, released: false, lost: [] });
      const mine = r.fence;
      const lease: RunLease = {
        fence: mine as unknown as RunLease["fence"],
        expiresAt: "2026-11-25T01:00:00.000Z" as RunLease["expiresAt"],
        renew: async () =>
          runs.get(run.run)?.fence === mine
            ? { kind: "held", expiresAt: lease.expiresAt }
            : { kind: "lost", why: "superseded" },
        release: async () => {
          if (runs.get(run.run)?.fence === mine) {
            Object.assign(r, { live: false, released: true });
          }
        },
        onLost: (o) => (r.lost.push(o), () => void r.lost.splice(r.lost.indexOf(o), 1)),
        assertDispatchable: async () => ({ kind: "held", expiresAt: lease.expiresAt }),
      };
      return {
        ok: true,
        value: { writer: w.writerAt(r.fence), lease, resumed } as unknown as LeasedRun,
      };
    },
    kill(run) {
      const r = runs.get(run.run);
      if (r) {
        r.live = false;
      }
    },
    lose(run, why) {
      for (const o of [...(runs.get(run.run)?.lost ?? [])]) {
        o(why);
      }
    },
  };
  const writers = new Map<
    string,
    {
      writerAt: (fence: number) => RunWriter;
      write: (g: readonly EventDraft[]) => Promise<unknown>;
    }
  >();
  return self;
}

/** One scripted response: text, tool calls and a stop; or a provider error of a class. */
export interface Turn {
  readonly text?: string;
  readonly calls?: readonly string[];
  readonly stop?: Extract<ModelEvent, { type: "finish" }>["stop"];
  readonly error?: Extract<ModelEvent, { type: "error" }>["error"]["class"];
  /** The usage's purpose tag; default the request's. `null` leaves the record untagged. */
  readonly tag?: string | null;
  /** End the stream without a terminal event. */
  readonly cut?: boolean;
  /** The provider's retry-after on an error. */
  readonly retryAfterMs?: number;
  /** Its tool calls' arguments do not parse. */
  readonly malformed?: boolean;
}
export interface ScriptedModel extends ModelClient {
  readonly requests: ModelRequest[];
  /** The ledger's length each time a request was dispatched (the pull after `start`). */
  readonly dispatchedAt: number[];
  readonly recorded: ModelEvent[][];
}
const UNKNOWN = { state: "unknown", reason: "unsupported", evidence: [] } as const;
/** A call's usage with every count unknown, as testkit's fake model reports it, tagged with `tag` (default: the request's purpose). */
function usage(request: ModelRequest, tag: string | null | undefined): UsageRecord {
  const purposes =
    tag === null ? { kind: "unknown" } : { kind: "known", values: [tag ?? request.purpose] };
  return {
    schema: { id: "heniochos/usage@1", digest: H("0") },
    observationId: { stream: { kind: "run", ref: RUN }, seq: 1, hash: H("0") },
    channel: "provider",
    source: { observer: "kernel-test", participantClass: "native" },
    scope: { kind: "call", id: `call-${request.call}`, epoch: UNKNOWN },
    accumulation: "final",
    coverage: { complete: false, missing: ["tokens"] },
    input: {
      total: UNKNOWN,
      uncached: UNKNOWN,
      cacheRead: UNKNOWN,
      cacheWrite: UNKNOWN,
      writesByTTL: [],
    },
    output: { total: UNKNOWN, reasoning: UNKNOWN, text: UNKNOWN, other: UNKNOWN },
    modalities: [],
    iterations: [],
    modifiers: {
      schema: { id: "heniochos/kernel-test/modifiers@1", digest: H("0") },
      digest: H("0"),
    },
    attribution: {
      kind: "aggregate",
      reconciliation: "unmatched",
      coverageGroup: { id: "kernel-test", scope: SCOPE },
      boundRuns: [],
      candidateCharges: [],
      purposes,
    },
    posting: "evidence-only",
  } as unknown as UsageRecord;
}
/** A model client that answers each call with the next scripted turn, or replays `replay[call-1][attempt-1]`. */
export function scriptedModel(
  turns: readonly Turn[],
  ledger?: TestLedger,
  replay?: readonly (readonly ModelEvent[])[],
): ScriptedModel {
  const self: ScriptedModel = {
    requests: [],
    dispatchedAt: [],
    recorded: [],
    capabilities: async () => refusal("capabilities_unknown", "scripted"),
    estimate: () =>
      ({
        cost: { state: "unpriced" },
        inputTokens: { value: "1", method: "heuristic", errorBound: "1" },
        outputCap: "1",
      }) as ReturnType<ModelClient["estimate"]>,
    async *stream(request) {
      const n = self.requests.push(request);
      const replayed = replay?.[n - 1];
      const t = turns[n - 1] ?? { text: "done" };
      const u = usage(request, t.tag);
      const events: ModelEvent[] = replayed
        ? [...replayed]
        : [
            {
              type: "start",
              model: request.model,
              dialect: "anthropic-messages",
              adapter: { kind: "@heniochos/kernel-test#scripted", version: "0.0.0" },
              request: { digest: H("a"), injected: [] },
              warnings: [],
            } as ModelEvent,
            ...(t.text ? [{ type: "text_delta", block: 0, delta: t.text } as ModelEvent] : []),
            ...(t.calls ?? []).map((name, i): ModelEvent => ({
              type: "tool_call",
              call: `c${n}-${i}`,
              name,
              argumentsJson: t.malformed ? "{" : "{}",
              parsed: t.malformed ? { malformed: "{" } : {},
            })),
            ...(t.cut
              ? []
              : [
                  t.error
                    ? ({
                        type: "error",
                        error: {
                          class: t.error,
                          retryable: true,
                          ...(t.retryAfterMs !== undefined ? { retryAfterMs: t.retryAfterMs } : {}),
                        },
                        usage: u,
                        cost: {},
                      } as unknown as ModelEvent)
                    : ({
                        type: "finish",
                        stop: t.stop ?? (t.calls?.length ? "tool_use" : "end_turn"),
                        rawStop: undefined,
                        usage: u,
                        cost: {},
                        reasoningBlocks: 0,
                        toolCalls: t.calls?.length ?? 0,
                      } as unknown as ModelEvent),
                ]),
          ];
      self.recorded.push(events);
      for (const [i, e] of events.entries()) {
        if (i === 1) {
          self.dispatchedAt.push(ledger?.log.length ?? -1);
        }
        yield e;
      }
      if (events.length === 1) {
        self.dispatchedAt.push(ledger?.log.length ?? -1);
      }
    },
  };
  return self;
}

/** The model plane's record builders, as a stand-in: small bodies of the registered model kinds. */
export const recorder = (): CallRecorder & { refuse?: boolean } => {
  const r: CallRecorder & { refuse?: boolean } = {
    requested: async (request, _start, mode) =>
      r.refuse
        ? { ok: false, error: refusal("fixture_refused", "scripted") }
        : ok({
            kind: "model.call.requested",
            schema: { id: "heniochos/model/call-requested@1", digest: H("0") },
            payload: {
              call: request.call,
              attempt: request.attempt,
              purpose: request.purpose,
              ...(mode ? { credentialMode: mode } : {}),
            },
          } as EventDraft),
    ended: async (request, end) =>
      ok({
        kind: end.type === "finish" ? "model.call.completed" : "model.call.failed",
        schema: { id: "heniochos/model/call-completed@1", digest: H("0") },
        payload: {
          call: request.call,
          attempt: request.attempt,
          end: end.type,
          ...(end.type === "finish" ? { stop: end.stop } : {}),
        },
      } as EventDraft),
  };
  return r;
};

/** Captured content by reference (an HMAC content digest; nothing is sealed). */
export const cref = (c: string): ContentRef =>
  ({
    origin: SCOPE,
    erasureScope: "conv-1.content",
    epoch: 0,
    digest: `hmac-sha256:${c.repeat(64)}`,
    digestDomain: "keyed-content@1",
    byteLength: 1,
  }) as unknown as ContentRef;
export const READ = {
  kind: "fs.read",
  scope: { paths: { include: ["/work/**"], except: [] } },
} as unknown as CapabilityRequirement;
/** The n-th proposed effect of the run: requirements `requirements` (default a workspace read), class `observe`. */
export const proposal = (
  n: number,
  requirements: readonly CapabilityRequirement[] = [READ],
): ProposedEffect =>
  ({
    origin: "model",
    effect: { run: RUN, ordinal: n },
    args: cref("a"),
    argsDigest: `hmac-sha256:${"d".repeat(64)}`,
    requirements,
    effectClass: "observe",
    preview: cref("f"),
    mediation: {
      origin: "mediated",
      placement: "host",
      missing: [],
      coverage: [],
      completeness: "unknown",
    },
  }) as unknown as ProposedEffect;
/** An `authority.grants.bound` the admission seam answers with: within every `GRANTS_BOUND_LIMITS` bound, and its committed schema's. */
export const GRANTS = {
  schema: {
    id: "heniochos/approval-continuation/grants-bound-body-v4@1",
    digest: "sha256:1fb085f29c188049087c58b1a89d9973d4d3734d269f1e86d209e452633b8479",
  },
  payload: {
    grantSetDigest: H("7"),
    version: 1,
    vocabularies: {
      capability: "heniochos/capability@2",
      policy: "heniochos/policy@1",
      floor: "heniochos/floor@1",
    },
    floorDigest: H("4"),
    policyDigests: [H("8")],
    presets: [],
    admissionOutcomes: [],
    enforcement: {
      probe: { schema: { id: "heniochos/probe-report@1", digest: H("9") }, digest: H("a") },
      profileDigest: H("b"),
      egressDigest: H("c"),
    },
    mode: "interactive",
    standingImports: [],
  },
} as unknown as NonNullable<Extract<AdmissionAnswer, { kind: "admitted" }>["grantsBound"]>;
/** The decision context the rig's provider gives every decision: attached, with a human approver. */
export const CONTEXT = {
  run: RUN,
  principal: "principal-1",
  generation: {
    storeEpoch: 0,
    session: 1,
    placement: 1,
    principalPolicy: 1,
    grants: 1,
    writer: 1,
    scopeFreeze: 0,
  },
  policy: { schema: { id: "heniochos/policy@1", digest: H("3") }, digest: H("3") },
  residency: "attached",
  approverEligibility: "human",
  evaluatedAt: "2026-11-18T00:00:00.000Z",
  budgetAccount: { scope: SCOPE, id: "acct-subject" },
  taintFacts: [],
} as unknown as DecisionContext;
export const okOutcome = (tool: string, label = "x"): CallOutcome =>
  ({ kind: "ok", tool, result: { label } }) as unknown as CallOutcome;
export interface StandInPlane extends ToolPlane {
  readonly proposedEffects: ProposedEffect[];
  readonly executed: { readonly call: PlaneCall; readonly permit: Permit }[];
  readonly refusals: Refusal[];
}
/** A tools plane over the stand-ins: the n-th call proposes `proposal(n, requirements(call))`, with `extra(call)`, and runs as `outcome` says; a refused call is its typed tool error. */
export function plane(
  outcome: (tool: string, permit: Permit, call: PlaneCall) => CallOutcome | Promise<CallOutcome> = (
    tool,
  ) => okOutcome(tool),
  requirements: (call: PlaneCall) => readonly CapabilityRequirement[] = () => [READ],
  extra: (
    call: PlaneCall,
  ) => Omit<Extract<Proposal, { effect: unknown }>, "effect" | "tool"> = () => ({}),
): StandInPlane {
  const self: StandInPlane = {
    proposedEffects: [],
    executed: [],
    refusals: [],
    propose: (call) => {
      const effect = proposal(self.proposedEffects.length + 1, requirements(call));
      self.proposedEffects.push(effect);
      return { effect, tool: call.tool, ...extra(call) };
    },
    execute: async (call, permit) => (
      self.executed.push({ call, permit }),
      outcome(call.tool, permit, call)
    ),
    refused: (call, why) =>
      (self.refusals.push(why),
      {
        kind: "tool_error",
        tool: call.tool,
        errorClass: "sandbox_refused",
        message: cref("e"),
      }) as unknown as CallOutcome,
  };
  return self;
}

/** The run's effect gate, as the kernel hands it to the plane's executor: this plane runs its calls itself, so no member is called. */
export const standInGate = (): EffectGate =>
  new Proxy({} as EffectGate, {
    get: (_t, k) =>
      k === "then"
        ? undefined
        : () => Promise.reject(new Error(`the stand-in gate's ${String(k)} is not called`)),
  });

export type Decide = (o: Observation, kinds: readonly string[]) => Directive;
const STEP: Directive = {
  kind: "model_step",
  purpose: "main",
  need: { view: "full" },
  toolset: "all",
} as Directive;
/** A tool-loop shaped strategy over typed observations: step, dispatch what was proposed, finish on an end of turn. */
export const toolLoop: Decide = (o) => {
  if (!o.last) {
    return o.outcomes.length ? STEP : STEP;
  }
  if (o.last.stop === "tool_use" && o.last.proposed > 0) {
    return {
      kind: "dispatch",
      calls: Array.from({ length: o.last.proposed }, (_, i) => i + 1),
    } as unknown as Directive;
  }
  if (o.last.stop === "max_tokens") {
    return STEP;
  }
  return { kind: "finish", reason: "answered" } as Directive;
};
export const step = (over: Partial<Extract<Directive, { kind: "model_step" }>> = {}) =>
  ({ ...STEP, ...over }) as Directive;
/** A strategy whose state is the kinds folded from the run's committed facts. */
export function strategy(
  decide: Decide = toolLoop,
): ControlStrategy<unknown> & { readonly decided: Directive[] } {
  const decided: Directive[] = [];
  return {
    decided,
    id: STRATEGY_ID as ControlStrategy<unknown>["id"],
    version: "1.0.0",
    family: "tool-loop",
    knobs: [],
    requires: { tools: "none" },
    init: () => [] as string[],
    decide: (s: unknown, o: Observation) => {
      const d = decide(o, s as string[]);
      decided.push(d);
      return d;
    },
    reduce: (s: unknown, e: EventEnvelope) => [...(s as string[]), e.kind],
  } as unknown as ControlStrategy<unknown> & { readonly decided: Directive[] };
}

/** budget's guard over a memory journal, for `run`'s account, built from the envelope the kernel passes (else `policy`); `made` keeps every guard it makes, and `clock` is the guards' clock. */
export function guards(policy: ExecutionEnvelopePolicy, ledger: TestLedger, id = "acct-subject") {
  const account = { scope: SCOPE, id } as AccountRef;
  const made: ExecutionGuard[] = [];
  const meter = createBudgetMeter(
    {
      account,
      owner: RUN,
      allocation: {
        model_calls: "1000",
        input_tokens: "1000000000",
        output_tokens: "1000000000",
        total_tokens: "1000000000",
        "money:USD": "100000000000",
      },
    },
    {
      journal: createMemoryJournal({
        stream: {
          kind: "control",
          ref: { scope: SCOPE, partition: "principal-1", domain: "accounting", stream: id },
        } as never,
      }),
      commit: requestCommitter(new Uint8Array(32).fill(0x5a), 0),
      reader: ledger.reader,
    },
  );
  const opened = meter.open({
    scope: SCOPE,
    principal: "principal-1",
    id: `op-open-${id}`,
  } as never);
  const self = {
    meter,
    made,
    opened,
    clock: steppedClock(0, 1) as { now(): number },
    factory: (
      run: RunRef,
      seams: {
        sink: RunWriter | Parameters<KernelDeps["guard"]>[1]["sink"];
        policy?: ExecutionEnvelopePolicy;
        unpricedOverride?: RecordRef;
      },
    ) => {
      const config = {
        policy: seams.policy ?? policy,
        run,
        account,
        principal: "principal-1",
        startedAt: 0,
        ...(seams.unpricedOverride ? { unpricedOverride: seams.unpricedOverride } : {}),
      };
      const g = createExecutionGuard(config, {
        meter,
        sink: seams.sink,
        reader: ledger.reader,
        clock: self.clock,
        ids: sequentialIds(`g-${id}-${made.length}`),
      });
      made.push(g);
      return g;
    },
  };
  return self;
}

export interface Rig {
  readonly ledger: TestLedger;
  readonly model: ScriptedModel;
  readonly calls: ReturnType<typeof recorder>;
  readonly strategy: ReturnType<typeof strategy>;
  readonly subject: ReturnType<typeof guards>;
  readonly env: RunEnv;
  readonly deps: KernelDeps;
}
/** A kernel over the stand-ins: `turns` script the model; `over` replaces any dependency. */
export async function rig(
  turns: readonly Turn[],
  over: Partial<KernelDeps> = {},
  policy: ExecutionEnvelopePolicy = POLICY,
  replay?: readonly (readonly ModelEvent[])[],
  ledger: TestLedger = testLedger(),
): Promise<Rig> {
  const model = scriptedModel(turns, ledger, replay);
  const subject = guards(policy, ledger);
  await subject.opened;
  const calls = recorder();
  const s = strategy();
  const env = {
    sink: {
      append: async () => Promise.reject(new Error("the kernel appends through its writer")),
    },
    decide: createFakeDecisionPoint({ permit: ["fs.read"] }),
    budget: subject.meter,
    model,
    effects: standInGate(),
  } as unknown as RunEnv;
  const deps: KernelDeps = {
    ledger,
    strategy: s,
    guard: subject.factory as KernelDeps["guard"],
    project: (v) =>
      ({
        system: [],
        messages: [{ role: "user", content: [{ type: "text", text: `step ${v.step}` }] }],
      }) as ReturnType<KernelDeps["project"]>,
    calls,
    bound: bytesBound,
    decisions: { context: () => CONTEXT },
    ids: { next: () => RUN_ID },
    clock: steppedClock(0, 1),
    ...over,
  };
  return {
    ledger,
    model,
    calls,
    strategy: (over.strategy as ReturnType<typeof strategy>) ?? s,
    subject,
    env,
    deps,
  };
}
export const runKernel = async (
  r: Rig,
  definition: KernelDefinition = DEFINITION,
  env: RunEnv = r.env,
) => {
  const handle = createKernel({ ...definition, envelope: definition.envelope }, r.deps).start(
    SPEC,
    env,
  );
  return { handle, exit: await handle.exit };
};
export const kinds = (r: Rig) => r.ledger.log.map((e) => e.kind);
export const payloadsOf = (r: Rig, kind: string) =>
  r.ledger.log.filter((e) => e.kind === kind).map((e) => e.payload as JsonObject);
export type { Refusal };

/**
 * A timer over a manual clock (T65): no wall-clock sleep. `auto` settles each sleep at once, the clock
 * advanced by it; otherwise a sleep waits until `fire` settles the earliest one, the clock moved to its
 * deadline. `armed` keeps every sleep's milliseconds, in order.
 */
export function manualTimer(start = 0, auto = false) {
  let now = start;
  const pending: { at: number; ms: number; resolve: () => void }[] = [];
  const self = {
    clock: { now: () => now },
    armed: [] as number[],
    fired: [] as { ms: number; at: number }[],
    pending,
    timer: {
      sleep(ms: number, signal?: AbortSignal) {
        self.armed.push(ms);
        // Auto: settled once the event loop drains, so work that settles meanwhile still wins its race.
        if (auto) {
          return new Promise<void>((resolve) => {
            const later = setImmediate(
              () => ((now += ms), self.fired.push({ ms, at: now }), resolve()),
            );
            signal?.addEventListener("abort", () => (clearImmediate(later), resolve()), {
              once: true,
            });
          });
        }
        return new Promise<void>((resolve) => {
          const p = { at: now + ms, ms, resolve };
          pending.push(p);
          signal?.addEventListener(
            "abort",
            () => {
              if (pending.includes(p)) {
                pending.splice(pending.indexOf(p), 1);
              }
              resolve();
            },
            { once: true },
          );
        });
      },
    },
    /** Settles the earliest pending sleep once the event loop has drained, the clock at its deadline. */
    fire() {
      setImmediate(() => {
        pending.sort((a, b) => a.at - b.at);
        const p = pending.shift();
        if (!p) {
          return;
        }
        now = Math.max(now, p.at);
        self.fired.push({ ms: p.ms, at: now });
        p.resolve();
      });
    },
  };
  return self;
}
/** The input port over the stand-ins: each capture a fresh content reference, the request committed under a fixed test key. */
export function inputPort() {
  const captured: { mediaType: string; text: string }[] = [];
  const port: NonNullable<KernelDeps["inputs"]> = {
    capture: async (_run, c) => (
      captured.push({ mediaType: c.mediaType, text: new TextDecoder().decode(c.bytes) }),
      cref(String.fromCharCode(97 + (captured.length % 6)))
    ),
    commit: requestCommitter(new Uint8Array(32).fill(0x3c), 0),
  };
  return { port, captured };
}
