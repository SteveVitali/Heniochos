/**
 * In-memory fakes of the run seams (SD-047; spec §4.4; K7 §6.3 and §6.4 S2). Each implements its
 * `contracts` declaration and never redeclares it: `EventSink` and `LedgerReader` (T9), `ModelClient`
 * (T12), `ExecHandle` (T10), `DecisionPoint` (T11), `BudgetMeter` (T10) and `Scorer` (T12); and the
 * enforcement probe run admission binds, over `contracts/compute`'s probe report (T64a).
 *
 * Each fake is made by the factory convention, `createFakeX(config, deps)`. `config` is JSON data
 * checked against the fake's published shape. `deps` holds seams and the ambient clock, ids and
 * randomness, and a missing seam or an invalid configuration refuses at construction. With the
 * deterministic sources below injected, every fake is deterministic. A fake claims no real enforcement:
 * - its sandbox isolation is `emulated`;
 * - its usage and cost are explicit unknowns;
 * - its keyed digests use one fixed, public key, which seals nothing.
 */
import { createHash } from "node:crypto";
import {
  type AccountRef,
  type AmbientDeps,
  type ByteStream,
  type Clock,
  type ContentDigest,
  type Digest,
  type EventEnvelope,
  type EventSeq,
  type Id,
  type IdSource,
  type ImmutableRef,
  type Instant,
  type JsonObject,
  type JsonSchema,
  type ProducerRef,
  type RandomSource,
  type Reason,
  type RecordRef,
  type Refusal,
  type RunRef,
  type StoreScope,
  RefusedError,
  abortable,
  ambient,
  callSignal,
  checkKindName,
  closable,
  digest,
  keyedDigest,
  refusal,
  requireSeams,
  reserveAttributes,
  unwrap,
  validateConfig,
} from "@heniochos/contracts";
import type {
  CapabilityRequirement,
  Decision,
  DecisionPoint,
  GenerationTuple,
  ProposedEffect,
  SandboxProfile,
} from "@heniochos/contracts/authority";
import type {
  DimensionProbe,
  ExecHandle,
  FileEntry,
  HolderGeneration,
  ProbeReport,
  SandboxCapabilities,
} from "@heniochos/contracts/compute";
import type { Scorer } from "@heniochos/contracts/measurement";
import {
  DEFAULT_RETRYABLE_CLASSES,
  type CostRecord,
  type ModelCapabilities,
  type ModelClient,
  type ModelError,
  type ModelEvent,
  type ModelRequest,
  type UsageRecord,
} from "@heniochos/contracts/model";
import type {
  BudgetMeter,
  ControlOutcome,
  EventSink,
  LedgerReader,
  OperationRef,
} from "@heniochos/contracts/run";

const PART = "testkit";
/** The fakes' one digest key: fixed and public, so keyed digests reproduce. It seals nothing. */
const FAKE_KEY = new Uint8Array(32);
const hash = (value: unknown): Digest => unwrap(digest(value), PART);
const keyed = (value: unknown): ContentDigest => unwrap(keyedDigest(FAKE_KEY, value), PART);
/** Canonical equality: the same canonical JSON text. */
const same = (a: unknown, b: unknown): boolean => hash(a) === hash(b);
const iso = (ms: number): Instant => new Date(ms).toISOString();
const id = <K extends string>(s: string): Id<K> => s as Id<K>;
const seq = (n: number): EventSeq => n as EventSeq;
const schemaRef = (schemaId: string) => ({ id: schemaId, digest: hash(schemaId) });
const reasonOf = (code: string, domain: string): Reason => ({ code, schema: schemaRef(domain) });
const aborted = (options?: { readonly signal?: AbortSignal; readonly timeoutMs?: number }): void =>
  callSignal(options)?.throwIfAborted();
const encode = (text: string): Uint8Array => new TextEncoder().encode(text);
const shape = (
  required: readonly string[],
  properties: Record<string, JsonSchema> = {},
): JsonSchema => ({ type: "object", required: [...required], properties });
const OBJECT: JsonSchema = { type: "object" };
const STRINGS: JsonSchema = { type: "array", items: { type: "string" } };
/** A record on one of a fake's own control streams (its journal), addressed by position and content. */
const journalRef = (
  scope: StoreScope,
  domain: "accounting" | "authority",
  stream: string,
  n: number,
  body: unknown,
): RecordRef => ({
  stream: { kind: "control", ref: { scope, partition: id("testkit"), domain, stream: id(stream) } },
  seq: seq(n),
  hash: hash(body),
});

/** A clock whose first read is `startMs` and which advances `stepMs` on every later read. */
export function steppedClock(startMs = 0, stepMs = 1): Clock {
  let t = startMs - stepMs;
  return { now: () => (t += stepMs) };
}

/** Ids `<prefix>-1`, `<prefix>-2`, … in order. */
export function sequentialIds(prefix = "id"): IdSource {
  let n = 0;
  return { next: () => `${prefix}-${(n += 1)}` };
}

/** Mulberry32 over a 32-bit seed: one seed gives one sequence on every runtime. */
export function seededRandom(seed = 1): RandomSource {
  let s = seed >>> 0;
  return {
    next() {
      s = (s + 0x6d2b79f5) >>> 0;
      let t = Math.imul(s ^ (s >>> 15), 1 | s);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    },
  };
}

// ---- EventSink and LedgerReader ----

export interface FakeLedgerConfig {
  readonly scope: StoreScope;
  /** The producer every event is recorded under (default: testkit's part, no instance). */
  readonly producer?: ProducerRef;
  /** The conversation every run of this ledger belongs to (default: one fixed id). */
  readonly conversation?: string;
}
/** One store scope's in-memory ledger: it reads every run stream of the scope, and gives a sink per run. */
export interface FakeLedger extends LedgerReader {
  sink(run: RunRef): EventSink;
}
/** Every event is recorded as reported from an offline placement: the fake mediates nothing. */
const REPORTED = {
  origin: "reported",
  placement: "offline",
  missing: [],
  coverage: [],
  completeness: "unknown",
} as const;

export function createFakeLedger(config: FakeLedgerConfig, deps: AmbientDeps = {}): FakeLedger {
  const c = validateConfig<FakeLedgerConfig>(
    PART,
    shape(["scope"], { scope: OBJECT, producer: OBJECT, conversation: { type: "string" } }),
    config,
  );
  const { clock, ids } = ambient(deps);
  const producer: ProducerRef = c.producer ?? { part: PART };
  const conversation = id<"conversation">(c.conversation ?? "fake-conversation");
  const streams = new Map<string, EventEnvelope[]>();
  const read = (run: RunRef): readonly EventEnvelope[] =>
    same(run.scope, c.scope) ? (streams.get(run.run) ?? []) : [];
  const genesis = (run: RunRef): Digest => hash({ genesis: run });
  const append = async (run: RunRef, group: Parameters<EventSink["append"]>[0]) => {
    if (!same(run.scope, c.scope)) {
      throw new RefusedError(
        PART,
        refusal("scope_mismatch", "the run is outside this ledger's store scope"),
      );
    }
    if (group.length === 0) {
      throw new RefusedError(
        PART,
        refusal("empty_group", "a commit group holds at least one event"),
      );
    }
    for (const d of group) {
      const bad = checkKindName(d.kind);
      if (bad) {
        throw new RefusedError(PART, bad);
      }
    }
    const log = [...read(run)];
    const before = log.length;
    const commit = id<"commit">(ids.next());
    const at = iso(clock.now());
    for (const d of group) {
      const body = {
        kind: d.kind,
        schema: d.schema,
        at,
        stream: { kind: "run" as const, ref: run },
        seq: seq(log.length + 1),
        previous: log.at(-1)?.hash ?? genesis(run),
        commit,
        producer,
        scope: { conversation, ...d.scope },
        causes: d.causes ?? [],
        evidence: REPORTED,
        attrs: reserveAttributes(d.attrs),
        payload: d.payload,
      };
      log.push({ ...body, hash: hash(body) });
    }
    streams.set(run.run, log); // the whole group commits, or (on any refusal above) none of it
    const last = log.at(-1) as EventEnvelope;
    return {
      head: { kind: "committed" as const, seq: last.seq, hash: last.hash },
      commit,
      first: seq(before + 1),
      last: last.seq,
    };
  };
  return {
    scope: c.scope,
    sink: (run) => ({
      append(group, options) {
        const signal = callSignal(options);
        return abortable(
          Promise.resolve().then(() => (signal?.throwIfAborted(), append(run, group))),
          signal,
        );
      },
    }),
    async head(run, options) {
      aborted(options);
      const last = read(run).at(-1);
      return last
        ? { kind: "committed", seq: last.seq, hash: last.hash }
        : { kind: "empty", seq: 0, hash: genesis(run) };
    },
    async *events(run, options = {}) {
      for (const e of read(run)) {
        aborted(options);
        if (
          e.seq > (options.after ?? 0) &&
          e.seq <= (options.until ?? Infinity) &&
          (!options.kinds || options.kinds.includes(e.kind))
        ) {
          yield e;
        }
      }
    },
    async get(ref, options) {
      aborted(options);
      return read(ref.run).find((e) => e.seq === ref.seq && e.hash === ref.hash);
    },
  };
}

// ---- ModelClient ----

/** One scripted model turn: its text, its tool calls, or a provider error of the given class. */
export interface FakeTurn {
  readonly text?: string;
  readonly toolCalls?: readonly { readonly name: string; readonly args: JsonObject }[];
  readonly error?: ModelError["class"];
}
export interface FakeModelConfig {
  /** The scope of the fake's own usage records. */
  readonly scope: StoreScope;
  readonly turns: readonly FakeTurn[];
  readonly capabilities?: ModelCapabilities;
}
/** A replaying model client that also keeps every request it was sent. */
export interface FakeModel extends ModelClient {
  readonly requests: readonly ModelRequest[];
}
const UNKNOWN = { state: "unknown", reason: "unsupported", evidence: [] } as const;
const ADAPTER = { kind: "@heniochos/testkit#fakeModel", version: "0.0.0" } as const;

/** A model call's usage and cost as explicit unknowns: the fake meters nothing (REQ-DX-157's one usage record). */
function unknownUsage(
  scope: StoreScope,
  call: string,
  purpose: ModelRequest["purpose"],
  observation: RecordRef,
): { usage: UsageRecord; cost: CostRecord } {
  const attribution = {
    kind: "aggregate",
    reconciliation: "unmatched",
    coverageGroup: { id: id<"coverage-group">("testkit.fake-model"), scope },
    boundRuns: [],
    candidateCharges: [],
    purposes: { kind: "known", values: [purpose] },
  } as const;
  const usage: UsageRecord = {
    schema: schemaRef("heniochos/usage@1"),
    observationId: observation,
    channel: "provider",
    source: { observer: id("testkit.fake-model"), participantClass: "native" },
    scope: { kind: "call", id: call, epoch: UNKNOWN },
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
      schema: schemaRef("heniochos/testkit/fake-usage-modifiers@1"),
      digest: hash("none"),
    },
    attribution,
    posting: "evidence-only",
  };
  const cost: CostRecord = {
    reported: UNKNOWN,
    estimated: UNKNOWN,
    coverage: { complete: false, missing: ["price"] },
    usage: [observation],
    posting: "evidence-only",
    attribution,
    service: "unattributed",
    rateComponents: [],
  };
  return { usage, cost };
}

/** Replays `turns` in order, one per `stream` call; past the last turn a call ends with `invalid_request`. */
export function createFakeModel(config: FakeModelConfig, deps: AmbientDeps = {}): FakeModel {
  const c = validateConfig<FakeModelConfig>(
    PART,
    shape(["scope", "turns"], {
      scope: OBJECT,
      turns: { type: "array", items: OBJECT },
      capabilities: OBJECT,
    }),
    config,
  );
  const { ids } = ambient(deps);
  const requests: ModelRequest[] = [];
  return {
    requests,
    async capabilities(model, options) {
      aborted(options);
      return c.capabilities && same(c.capabilities.model, model)
        ? c.capabilities
        : refusal("capabilities_unknown", "the fake model declares no capabilities for this model");
    },
    estimate: (request) => {
      const tokens = String(Math.ceil(JSON.stringify(request.messages).length / 4));
      return {
        cost: { state: "unpriced" },
        inputTokens: { value: tokens, method: "heuristic", errorBound: tokens },
        outputCap: String(request.output.maxTokens),
      };
    },
    async *stream(request, _call, options) {
      const turn = c.turns[requests.length];
      requests.push(request);
      const signal = callSignal(options);
      const callId = ids.next();
      const { usage, cost } = unknownUsage(
        c.scope,
        callId,
        request.purpose,
        journalRef(c.scope, "accounting", "fake-model-usage", requests.length, { call: callId }),
      );
      const out: ModelEvent[] = [
        {
          type: "start",
          model: request.model,
          dialect: "testkit-fake",
          adapter: ADAPTER,
          request: { digest: hash(request), injected: [] },
          warnings: [],
        },
      ];
      if (turn?.text !== undefined) {
        out.push(
          { type: "text_delta", block: 0, delta: turn.text },
          { type: "text_end", block: 0 },
        );
      }
      for (const t of turn?.toolCalls ?? []) {
        out.push({
          type: "tool_call",
          call: ids.next(),
          name: t.name,
          argumentsJson: JSON.stringify(t.args),
          parsed: t.args,
        });
      }
      const error = turn === undefined ? "invalid_request" : turn.error;
      const calls = turn?.toolCalls?.length ?? 0;
      out.push(
        error
          ? {
              type: "error",
              error: {
                class: error,
                retryable: (DEFAULT_RETRYABLE_CLASSES as readonly string[]).includes(error),
              },
              usage,
              cost,
            }
          : {
              type: "finish",
              stop: calls ? "tool_use" : "end_turn",
              rawStop: undefined,
              usage,
              cost,
              reasoningBlocks: 0,
              toolCalls: calls,
            },
      );
      for (const e of out) {
        if (signal?.aborted) {
          yield { type: "aborted", by: "signal", usage, cost };
          return;
        }
        yield e;
      }
    },
  };
}

// ---- ExecHandle ----

export interface FakeProgram {
  readonly stdout?: string;
  readonly stderr?: string;
  readonly code?: number;
}
export interface FakeExecConfig {
  readonly placement: string;
  /** The placement's current holder generation: a request under another one refuses as stale. */
  readonly fence: HolderGeneration;
  /** Program name → its scripted output. `echo` is built in and prints its arguments; any other unknown program exits 127. */
  readonly programs?: Readonly<Record<string, FakeProgram>>;
  /** The workspace's initial files: path → UTF-8 text. */
  readonly files?: Readonly<Record<string, string>>;
}
/** An emulated workspace that also exposes its files for inspection. */
export interface FakeExec extends ExecHandle {
  readonly files: ReadonlyMap<string, Uint8Array>;
}
const FAKE_SANDBOX: SandboxCapabilities = {
  backend: { id: id("testkit.fake-exec"), version: "0.0.0", location: "local" },
  isolation: "emulated",
  enforcement: {
    env: { allowlistOnly: true },
    fsRead: { roots: true, denyBelowRoot: true },
    fsWrite: { roots: true, protectedPaths: true },
    net: { denyAll: true, brokerHop: "none" },
    proc: { killTree: true, noNewPrivs: false },
  },
  features: { fence: "stop", snapshot: [], writeSet: "digest-diff", pty: false },
};

export function createFakeExec(config: FakeExecConfig, deps: AmbientDeps = {}): FakeExec {
  const c = validateConfig<FakeExecConfig>(
    PART,
    shape(["placement", "fence"], {
      placement: { type: "string" },
      fence: OBJECT,
      programs: OBJECT,
      files: OBJECT,
    }),
    config,
  );
  const { random } = ambient(deps);
  const files = new Map(Object.entries(c.files ?? {}).map(([p, text]) => [p, encode(text)]));
  let closed = false;
  const handle = closable(() => {
    closed = true;
  });
  const sha = (bytes: Uint8Array): Digest =>
    `sha256:${createHash("sha256").update(bytes).digest("hex")}`;
  const stream = (bytes: Uint8Array): ByteStream =>
    new ReadableStream({ start: (ctl) => (bytes.length && ctl.enqueue(bytes), ctl.close()) });
  const outside = (path: string): Refusal | null =>
    closed
      ? refusal("handle_closed", "the handle is closed")
      : path === "" || path.startsWith("/") || path.split("/").includes("..")
        ? refusal(
            "path_outside_workspace",
            "a workspace path is relative and stays inside the workspace",
          )
        : null;
  return {
    placement: id(c.placement),
    capabilities: FAKE_SANDBOX,
    files,
    async exec(command, request, options) {
      aborted(options);
      if (closed) {
        return refusal("handle_closed", "the handle is closed");
      }
      if (!same(request.fence, c.fence)) {
        return refusal(
          "stale_fence",
          "the request's holder generation is not the placement's current one",
        );
      }
      const [program = "", ...args] =
        command.kind === "argv" ? command.argv : ["sh", "-c", command.script];
      const scripted =
        c.programs && Object.hasOwn(c.programs, program) ? c.programs[program] : undefined;
      const run: FakeProgram =
        program === "echo"
          ? { stdout: `${args.join(" ")}\n` }
          : (scripted ?? { stderr: `${program}: not found\n`, code: 127 });
      const env = request.environment;
      const completion = {
        environment: {
          placement: id<"placement">(c.placement),
          exposures: env.exposures,
          names: Object.keys(env.allowlist).sort(),
          credentialNames: [],
        },
        exit: { kind: "code", code: run.code ?? 0 },
        ms: Math.floor(random.next() * 100),
      } as const;
      return {
        kind: "completed",
        completion,
        stdout: stream(encode(run.stdout ?? "")),
        stderr: stream(encode(run.stderr ?? "")),
      };
    },
    async readFile(path, options = {}) {
      aborted(options);
      const bytes = files.get(path);
      const max = options.maxBytes ?? Infinity;
      return (
        outside(path) ??
        (bytes
          ? { kind: "read", bytes: bytes.slice(0, max), truncated: bytes.length > max }
          : refusal("not_found", "no file at the path"))
      );
    },
    async writeFile(path, bytes, options = {}) {
      aborted(options);
      const pre = files.get(path);
      const denied =
        outside(path) ??
        (options.expectPre !== undefined && (!pre || sha(pre) !== options.expectPre)
          ? refusal(
              "pre_image_mismatch",
              "the file differs from the expected pre-image; nothing was written",
            )
          : null);
      if (denied) {
        return denied;
      }
      files.set(path, bytes.slice());
      return { kind: "written", post: sha(bytes) };
    },
    async *list(path, options = {}) {
      const prefix = path === "" || path === "." ? "" : `${path.replace(/\/$/, "")}/`;
      for (const [p, bytes] of [...files].sort(([a], [b]) => (a < b ? -1 : 1))) {
        aborted(options);
        if (!p.startsWith(prefix) || (!options.recursive && p.slice(prefix.length).includes("/"))) {
          continue;
        }
        const entry: FileEntry = { path: p, kind: "file", size: bytes.length };
        yield options.digests ? { ...entry, digest: sha(bytes) } : entry;
      }
    },
    close: () => handle.close(),
  };
}

// ---- The enforcement probe ----

export interface FakeProbeConfig {
  /** The level every probe reports: `none` (no usable enforcement, every dimension missing its helper), `partial` (network unenforced) or `full`. */
  readonly level: ProbeReport["level"];
}
/**
 * A sandbox backend's capability record and enforcement probe, the shape admission binds (`authority`'s
 * `EnforcementBackend`; HOST-03a's seam fake), over the emulated workspace's record. It runs nothing: each
 * probe reports the configured level for the profile it was given, which it keeps for inspection.
 */
export interface FakeProbe {
  readonly capabilities: SandboxCapabilities;
  probe(profile: SandboxProfile): Promise<ProbeReport>;
  readonly probed: readonly SandboxProfile[];
}
const LEVELS = ["full", "partial", "none"];

export function createFakeProbe(config: FakeProbeConfig, deps: AmbientDeps = {}): FakeProbe {
  const c = validateConfig<FakeProbeConfig>(
    PART,
    shape(["level"], { level: { enum: LEVELS } }),
    config,
  );
  const { clock } = ambient(deps);
  const probed: SandboxProfile[] = [];
  const missing: DimensionProbe = { state: "none", prerequisite: "helper_missing" };
  const dimension = (d: string): DimensionProbe =>
    c.level === "none"
      ? missing
      : c.level === "partial" && d === "net"
        ? { state: "partial", prerequisite: "helper_missing" }
        : { state: "enforced" };
  return {
    capabilities: FAKE_SANDBOX,
    probed,
    async probe(profile) {
      probed.push(profile);
      const dimensions = Object.fromEntries(
        ["env", "fsRead", "fsWrite", "net", "proc"].map((d) => [d, dimension(d)]),
      ) as ProbeReport["dimensions"];
      return {
        at: iso(clock.now()),
        level: c.level,
        profile: hash(profile),
        capabilities: hash(FAKE_SANDBOX),
        backend: FAKE_SANDBOX.backend.id,
        facts: {},
        dimensions,
      };
    },
  };
}

// ---- DecisionPoint ----

export interface FakeDecisionConfig {
  /** Requirement kinds this policy permits. An effect is permitted only when it has requirements and every one is listed. */
  readonly permit: readonly CapabilityRequirement["kind"][];
  /** Requirement kinds that ask a routine approver instead. Any other effect is denied (deny by default). */
  readonly ask?: readonly CapabilityRequirement["kind"][];
  readonly ttlMs?: number;
}
/** A table-driven decision point that keeps every decision in its own journal. */
export interface FakeDecisionPoint extends DecisionPoint {
  readonly journal: readonly Decision[];
}
const DENY_REASONS = "heniochos/testkit/fake-decision-reason@1";

export function createFakeDecisionPoint(
  config: FakeDecisionConfig,
  deps: AmbientDeps = {},
): FakeDecisionPoint {
  const c = validateConfig<FakeDecisionConfig>(
    PART,
    shape(["permit"], { permit: STRINGS, ask: STRINGS, ttlMs: { type: "integer", minimum: 1 } }),
    config,
  );
  const { clock, ids } = ambient(deps);
  const ttl = c.ttlMs ?? 60_000;
  const journal: Decision[] = [];
  const record = (scope: StoreScope, effect: ProposedEffect): RecordRef =>
    journalRef(scope, "authority", "fake-decisions", journal.length + 1, effect);
  const rule = (
    scope: StoreScope,
    generation: GenerationTuple,
    effect: ProposedEffect,
    denial?: string,
  ): Decision => {
    const kinds = effect.requirements.map((r) => r.kind);
    const at = clock.now();
    const decision: Decision =
      !denial && kinds.length > 0 && kinds.every((k) => c.permit.includes(k))
        ? {
            verdict: "permit",
            authorization: {
              scope,
              generation,
              effect: effect.effect,
              args: effect.argsDigest,
              expiresAt: iso(at + ttl),
              decision: record(scope, effect),
              requirements: hash(effect.requirements),
              singleUse: true,
            },
          }
        : !denial && kinds.some((k) => c.ask?.includes(k))
          ? {
              verdict: "ask",
              class: "routine",
              deadline: iso(at + ttl),
              binding: hash(effect),
              approval: id(ids.next()),
            }
          : {
              verdict: "deny",
              reason: reasonOf(denial ?? "no_policy", DENY_REASONS),
              record: record(scope, effect),
            };
    journal.push(decision);
    return decision;
  };
  const verify: DecisionPoint["verify"] = (ref, exact) =>
    same(ref.effect, exact.effect.effect) &&
    ref.args === exact.effect.argsDigest &&
    ref.requirements === hash(exact.effect.requirements) &&
    same(ref.generation, exact.generation);
  return {
    journal,
    verify,
    async decide(effect, context, options) {
      aborted(options);
      return rule(context.run.scope, context.generation, effect);
    },
    async revalidate(ref, effect, _why, options) {
      aborted(options);
      const denial = !verify(ref, { effect, generation: ref.generation })
        ? "binding_mismatch"
        : Date.parse(ref.expiresAt) <= clock.now()
          ? "authorization_expired"
          : undefined;
      return rule(ref.scope, ref.generation, effect, denial);
    },
  };
}

// ---- BudgetMeter ----

export interface FakeBudgetConfig {
  /** Each account's allocation: an account-vector key (`model_calls`, `money:USD`, …) → its integer ceiling. */
  readonly accounts: readonly {
    readonly account: AccountRef;
    readonly allocation: Readonly<Record<string, string>>;
  }[];
}
interface AccountState {
  readonly ref: AccountRef;
  revision: number;
  readonly allocation: Readonly<Record<string, string>>;
  readonly committed: Record<string, string>;
  readonly held: Map<string, Readonly<Record<string, string>>>;
}
const BUDGET_REASONS = "heniochos/testkit/fake-budget-reason@1";
const INTEGER = /^(0|[1-9][0-9]*)$/;
const add = (vectors: readonly Readonly<Record<string, string>>[]): Record<string, string> => {
  const out: Record<string, string> = {};
  for (const v of vectors) {
    for (const [k, n] of Object.entries(v)) {
      out[k] = String(BigInt(out[k] ?? "0") + BigInt(n));
    }
  }
  return out;
};

/**
 * Reserve, settle, view and exposure over integer allocations. A reservation past an allocation
 * refuses (`budget_exhausted`). Settling commits the whole reservation, because the fake proves no
 * capacity unused. Transfers, accounting advances and corrections refuse (`fake_unsupported`). A repeated
 * operation returns its first outcome, never a second charge; the same id with another request refuses.
 */
export function createFakeBudget(config: FakeBudgetConfig, deps: AmbientDeps = {}): BudgetMeter {
  void deps; // the meter reads no clock, id or randomness: its outcomes follow from its inputs alone
  const c = validateConfig<FakeBudgetConfig>(
    PART,
    shape(["accounts"], { accounts: { type: "array", items: shape(["account", "allocation"]) } }),
    config,
  );
  const accounts = new Map<string, AccountState>(
    c.accounts.map((a) => [
      a.account.id,
      { ref: a.account, revision: 0, allocation: a.allocation, committed: {}, held: new Map() },
    ]),
  );
  const outcomes = new Map<string, ControlOutcome>();
  let n = 0;
  const find = (account: AccountRef): AccountState | undefined => {
    const a = accounts.get(account.id);
    return a && same(a.ref, account) ? a : undefined;
  };
  const control = (
    operation: OperationRef,
    method: string,
    request: unknown,
    apply: () => string | null,
  ): ControlOutcome => {
    const requestDigest = {
      scope: operation.scope,
      digest: keyed({ method, request }),
      domain: "scoped-request@1",
      epoch: 0,
    } as const;
    const fence = journalRef(operation.scope, "accounting", "fake-budget", (n += 1), {
      method,
      request,
      operation,
    });
    const prior = outcomes.get(operation.id);
    if (prior) {
      const bound =
        prior.kind === "accepted" ? prior.receipt.binding.requestDigest : prior.requestDigest;
      if (bound.digest === requestDigest.digest) {
        return prior.kind === "accepted"
          ? { ...prior, receipt: { ...prior.receipt, replayed: true } }
          : prior;
      }
      return {
        kind: "refused",
        reason: reasonOf("operation_conflict", BUDGET_REASONS),
        fence,
        operation,
        requestDigest,
        definitive: true,
      };
    }
    const why = apply();
    const out: ControlOutcome = why
      ? {
          kind: "refused",
          reason: reasonOf(why, BUDGET_REASONS),
          fence,
          operation,
          requestDigest,
          definitive: true,
        }
      : {
          kind: "accepted",
          receipt: {
            accepted: fence,
            result: {},
            operation,
            binding: {
              schema: schemaRef(`heniochos/testkit/fake-budget-${method}@1`),
              target: fence.stream,
              method,
              requestDigest,
            },
            targets: [],
            replayed: false,
          },
        };
    outcomes.set(operation.id, out);
    return out;
  };
  const mutate =
    (account: AccountRef, expectedRevision: number, change: (a: AccountState) => string | null) =>
    (): string | null => {
      const a = find(account);
      if (!a) {
        return "account_unknown";
      }
      if (expectedRevision !== a.revision) {
        return "revision_stale";
      }
      const why = change(a);
      if (!why) {
        a.revision += 1;
      }
      return why;
    };
  const unsupported = (method: string) => async (request: unknown, operation: OperationRef) =>
    control(operation, method, request, () => "fake_unsupported");
  return {
    async reserve(request, operation, options) {
      aborted(options);
      return control(
        operation,
        "reserve",
        request,
        mutate(request.account, request.expectedRevision, (a) => {
          if (a.held.has(request.reservation)) {
            return "reservation_exists";
          }
          const spent = add([a.committed, ...a.held.values()]);
          for (const [k, v] of Object.entries(request.amount)) {
            const cap = a.allocation[k];
            if (
              !INTEGER.test(v) ||
              cap === undefined ||
              BigInt(spent[k] ?? "0") + BigInt(v) > BigInt(cap)
            ) {
              return INTEGER.test(v) ? "budget_exhausted" : "amount_invalid";
            }
          }
          a.held.set(request.reservation, request.amount);
          return null;
        }),
      );
    },
    async settle(settlement, operation, options) {
      aborted(options);
      return control(
        operation,
        "settle",
        settlement,
        mutate(settlement.account, settlement.expectedRevision, (a) => {
          const held = a.held.get(settlement.reservation);
          if (!held) {
            return "reservation_unknown";
          }
          a.held.delete(settlement.reservation);
          Object.assign(a.committed, add([a.committed, held]));
          return null;
        }),
      );
    },
    transfer: unsupported("transfer"),
    account: unsupported("account"),
    correct: unsupported("correct"),
    async view(account, options) {
      aborted(options);
      const a = find(account);
      if (!a) {
        return refusal("account_unknown", "the meter holds no such account");
      }
      return {
        account: a.ref,
        state: "active",
        revision: a.revision,
        allocation: { ...a.allocation },
        committed: { ...a.committed },
        reserved: add([...a.held.values()]),
        closureReserve: {},
        observedOverrun: {},
        cursors: [],
      };
    },
    async exposure(account, options) {
      aborted(options);
      const a = find(account);
      if (!a) {
        return refusal("account_unknown", "the meter holds no such account");
      }
      const exposures = [...a.held].map(([reservation, amount]) => ({
        account: a.ref,
        reservation: id<"reservation">(reservation),
        amount,
        cause: "dispatched" as const,
        evidence: [],
      }));
      return {
        account: a.ref,
        exposures,
        tariff: {},
        retry: {},
        closure: {},
        bound: add([...a.held.values()]),
      };
    },
  };
}

// ---- Scorer ----

export interface FakeScorerConfig {
  /** The verdict per case, keyed by the case's digest: the scored record's raw value. */
  readonly verdicts: Readonly<Record<string, JsonObject>>;
  readonly scale: ImmutableRef;
}
export interface FakeScorerDeps extends AmbientDeps {
  readonly reader: LedgerReader;
}
/** Its codes are values of the registered `outcome.not-scorable-reason@1` domain. */
const NOT_SCORABLE_REASONS = "heniochos/testkit/not-scorable-reason@1";

/**
 * Scores a frozen run by its case's verdict, after reading the run's terminal event through the
 * reader. A missing terminal event is not-scorable (`evidence_missing`), a case with no verdict is
 * not-scorable (`oracle_unavailable`), and a failed read is errored. Never a zero for missing data.
 */
export function createFakeScorer(config: FakeScorerConfig, deps: FakeScorerDeps): Scorer {
  const c = validateConfig<FakeScorerConfig>(
    PART,
    shape(["verdicts", "scale"], { verdicts: OBJECT, scale: OBJECT }),
    config,
  );
  requireSeams(PART, deps, ["reader"]);
  return {
    identity: { kind: "@heniochos/testkit#fakeScorer", version: "0.0.0" },
    async score(subject, options) {
      aborted(options);
      const target = subject.case;
      const terminal = await deps.reader.get(subject.subject.terminal, options).then(
        (e) => ({ e }),
        () => null,
      );
      if (!terminal) {
        return {
          kind: "errored",
          reason: reasonOf("reader_failed", "heniochos/testkit/fake-scorer-reason@1"),
          cause: "infrastructure",
          target,
        };
      }
      if (!terminal.e) {
        return {
          kind: "not-scorable",
          reason: reasonOf("evidence_missing", NOT_SCORABLE_REASONS),
          cause: "infrastructure",
          target,
        };
      }
      const verdict = Object.hasOwn(c.verdicts, target.digest)
        ? c.verdicts[target.digest]
        : undefined;
      if (!verdict) {
        return {
          kind: "not-scorable",
          reason: reasonOf("oracle_unavailable", NOT_SCORABLE_REASONS),
          cause: "task",
          target,
        };
      }
      return {
        kind: "scored",
        evidence: [{ stream: terminal.e.stream, seq: terminal.e.seq, hash: terminal.e.hash }],
        scale: c.scale,
        target,
        raw: verdict,
      };
    },
  };
}
