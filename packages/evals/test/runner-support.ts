// The local-task runner's kit-ready world (T92; SD-163; ADR-291), over stand-ins of the `contracts`
// seams, written so T92a's kit stages and adoption build on it unchanged. The store is testkit's fake
// ledger behind a sink that refuses any write after a run's terminal (`closed`), as the real stores
// do. The engine is a hand-rolled `contracts/engine` `Engine`: its `runs/start` opens a subject run
// whose header captures the task as keyed content (the custody stand-in keeps the bytes, never the
// run), then ends it as the case's script says, at once or on the runner's wake-up. Each case's
// verifier is T91's reward-file verifier over a stand-in placement whose protected test command
// writes the scripted reward file; the effect gate is a stand-in; `OpenScoringRun` records each
// header and its causes. The real ledger, SQLite store and keystore are in `tooling/test/`
// (evals-custody.test.mjs). Imports only public entry points and fixtures, and reads no file.
import {
  type Digest,
  type EventEnvelope,
  type JsonValue,
  type RecordRef,
  RefusedError,
  type RunRef,
  type StoreScope,
  ok,
  refusal,
} from "@heniochos/contracts";
import type { DecisionContext } from "@heniochos/contracts/authority";
import type { Engine, EngineRequest, EngineResponse } from "@heniochos/contracts/engine";
import type { PrincipalInput } from "@heniochos/contracts/harness";
import { type ScorerDeclaration, VERIFIER_CONTRACT } from "@heniochos/contracts/measurement";
import type { EffectView, EventSink, RunHeader, RunWriter } from "@heniochos/contracts/run";
import {
  type AttemptSeams,
  type BenchmarkCase,
  type CaseRecord,
  type DatasetVersion,
  type LocalTaskConfig,
  type LocalTaskDeps,
  REWARD_FILE_KIND,
  type RewardFileSpec,
  type RewardFileVerifier,
  createDatasetStore,
  createLocalTaskRunner,
  createRewardFileVerifier,
  fixtureDataset,
  instrumentDigest,
} from "@heniochos/evals";
import { createFakeExec, createFakeLedger } from "@heniochos/testkit";
import { BENCHMARK } from "./fixtures/benchmark.fixture.js";

export const SCOPE = {
  deployment: "dep-1",
  tenant: "ten-1",
  store: "store-t92",
  storeEpoch: 0,
} as StoreScope;
export const H = (c: string) => `sha256:${c.repeat(64)}` as Digest;
export const DECLARATION: ScorerDeclaration = {
  scorer: { id: REWARD_FILE_KIND, version: "0.2.0" },
  scale: { kind: "binary" },
  direction: "higher",
  gating: true,
  threshold: true,
};
export const CONFIG: LocalTaskConfig = {
  runner: "local-task",
  experiment: "exp-t92",
  cell: "cell-a",
  replicates: 3,
  definition: { tag: "coding" },
  principal: "principal-scorer",
};
export const PASS = '{"reward":1,"assertions_executed":3}';
export const FAIL = '{"reward":0,"assertions_executed":3}';
/** A reward file without the declared key: not-scorable `reward_key_missing` (E3). */
export const KEY_MISSING = '{"score":1,"assertions_executed":3}';
const PROGRAM = "/fixture/bin/run-tests";
const JSON_OUT = "logs/verifier/reward.json";
const TXT_OUT = "logs/verifier/reward.txt";
const FENCE = { holder: "holder-verifier", generation: 1 } as never;
const TERMINALS = ["completed", "failed", "cancelled", "budget_exhausted", "refused"];
const utf8 = (s: string) => new TextEncoder().encode(s);
const hex = (b: Uint8Array) => Array.from(b, (x) => x.toString(16).padStart(2, "0")).join("");
const sha = async (s: string) =>
  hex(new Uint8Array(await crypto.subtle.digest("SHA-256", utf8(s))));

/** How a subject attempt ends: its terminal kind, payload and `run.cause@1` cause. */
export type SubjectEnd = "answered" | "gave-up" | "infrastructure" | "operator";
const ENDS: Readonly<Record<SubjectEnd, { kind: string; payload: JsonValue }>> = {
  answered: {
    kind: "ledger.run.completed",
    payload: {
      kind: "completed",
      reason: "answered",
      cause: "subject",
      verification: { required: false, status: "not-run" },
    },
  },
  "gave-up": {
    kind: "ledger.run.failed",
    payload: { kind: "failed", reason: "strategy_gave_up", cause: "subject" },
  },
  infrastructure: {
    kind: "ledger.run.failed",
    payload: { kind: "failed", reason: "sandbox_unavailable", cause: "infrastructure" },
  },
  operator: {
    kind: "ledger.run.cancelled",
    payload: { kind: "cancelled", cause: "operator", by: "operator" },
  },
};
/** One case's script: how its attempts end, in order (the last repeats), and the reward file its tests write. */
export interface Script {
  readonly ends?: readonly SubjectEnd[];
  /** The reward file's text, or null for none (default a passing one). */
  readonly reward?: string | null;
}
export interface WorldOptions {
  /** How many of the fixture's cases the version holds (default 3). */
  readonly cases?: number;
  readonly scripts?: Readonly<Record<string, Script>>;
  readonly config?: Partial<LocalTaskConfig>;
  /** Each subject ends only when the runner wakes on it. */
  readonly hold?: boolean;
  /** The engine records the task inline in the header, outside custody. */
  readonly inlineTask?: boolean;
  /** The engine refuses every `runs/start`. */
  readonly refuseStart?: boolean;
}

/** A keyed reference of the stand-in custody: the bytes stay with custody, the run holds the reference. */
const keyedRef = async (text: string) => ({
  digest: `hmac-sha256:${await sha(`key|${text}`)}`,
  origin: SCOPE,
  erasureScope: "conversation:conv-t92",
  epoch: 1,
  digestDomain: "keyed-content@1",
  byteLength: utf8(text).byteLength,
});
const draft = (kind: string, payload: unknown, causes?: readonly RecordRef[]) =>
  ({
    kind,
    schema: { id: `heniochos/fixture/${kind.replaceAll(".", "-")}@1`, digest: H("1") },
    ...(causes ? { causes } : {}),
    payload,
  }) as never;

/** The fake ledger, behind sinks that refuse any write after the run's terminal (`closed`). */
function sealingLedger() {
  const ledger = createFakeLedger({ scope: SCOPE, conversation: "conv-t92" });
  const sink = (run: RunRef): EventSink => ({
    async append(group, options) {
      const head = await ledger.head(run);
      const at = { run, seq: head.seq, hash: head.hash } as never;
      const last = head.kind === "committed" ? await ledger.get(at) : null;
      if (last && TERMINALS.includes(last.kind.slice("ledger.run.".length))) {
        throw new RefusedError("ledger", refusal("closed", "the run has ended"));
      }
      return ledger.sink(run).append(group, options);
    },
  });
  return { ...ledger, sink };
}

/** The verifier's spec for `c`: its protected tests as the instrument, its starting files as the artifacts. */
async function specOf(c: BenchmarkCase): Promise<RewardFileSpec> {
  const tests = Object.entries(c.tests.files);
  return {
    contract: VERIFIER_CONTRACT,
    kind: "reward-file",
    argv: [PROGRAM, ...tests.map(([file]) => file)],
    cwd: "/verifier/ws",
    outputs: { json: JSON_OUT, txt: TXT_OUT },
    keys: ["reward"],
    receiptKey: "assertions_executed",
    artifacts: Object.keys(c.files),
    instrument: await Promise.all(
      tests.map(async ([file, text]) => ({ file, digest: `sha256:${await sha(text)}` as Digest })),
    ),
    environment: { PATH: "/usr/bin:/bin" },
    timeoutMs: 30_000,
  };
}

/** The verifier's stand-in placement: the clear program removes, and the test command writes `reward`. */
function verifierPlacement(reward: string | null, log: string[][]) {
  const base = createFakeExec({ placement: "placement-verifier", fence: FENCE });
  const files = base.files as Map<string, Uint8Array>;
  const done = (code: number) => ({
    kind: "completed" as const,
    completion: {
      exit: { kind: "code" as const, code },
      ms: 1,
      environment: {
        placement: "placement-verifier",
        names: ["PATH"],
        credentialNames: [],
        exposures: [],
      },
    },
    stdout: new ReadableStream({ start: (c) => c.close() }),
    stderr: new ReadableStream({ start: (c) => c.close() }),
  });
  return {
    ...base,
    async exec(command: { readonly argv?: readonly string[] }) {
      const argv = command.argv ?? [];
      log.push([...argv]);
      if (argv[0] === "/bin/rm") {
        argv.slice(3).forEach((f) => files.delete(f));
        return done(0);
      }
      if (reward !== null) {
        files.set(JSON_OUT, utf8(reward));
      }
      return done(0);
    },
  } as unknown as typeof base;
}

/** One world: the store, the engine, the dataset version, the verifiers and the runner over them. */
export async function world(o: WorldOptions = {}) {
  const ledger = sealingLedger();
  const fixture = { ...BENCHMARK, cases: BENCHMARK.cases.slice(0, o.cases ?? 3) };
  const version = (fixtureDataset(fixture) as { value: DatasetVersion }).value;
  const datasets = createDatasetStore();
  datasets.put(version);
  const byInstruction = new Map(fixture.cases.map((c) => [c.instruction, c]));
  const custody = new Map<string, string>();
  const starts: { operationId: string; definition: unknown; task?: PrincipalInput }[] = [];
  const pending = new Map<string, () => Promise<unknown>>();
  const subjects: RunRef[] = [];
  let wakes = 0;
  const reply = (request: EngineRequest, result: unknown) =>
    ({ jsonrpc: "2.0", id: request.id, result }) as unknown as EngineResponse;
  const binding = async (request: EngineRequest): Promise<EngineResponse> => {
    const p = request.params as (typeof starts)[number];
    starts.push(p);
    if (o.refuseStart) {
      const no = refusal("definition_invalid", "the stand-in refuses every start");
      return reply(request, { class: "refused-before-mutation", accepted: false, refusal: no });
    }
    const text = p.task?.parts.map((x) => (x.kind === "text" ? x.text : "")).join("") ?? "";
    const c = byInstruction.get(text);
    const attempt = Number(p.operationId.split(".").at(-1));
    const ends = (c && o.scripts?.[c.id]?.ends) ?? ["answered"];
    const end = ENDS[ends[Math.min(attempt, ends.length) - 1] ?? "answered"];
    const run = { scope: SCOPE, run: `run-subject-${starts.length}` } as RunRef;
    subjects.push(run);
    const task = o.inlineTask ? { inline: text } : await keyedRef(text);
    custody.set((task as { digest?: string }).digest ?? "", text);
    const header = {
      conversation: "conv-t92",
      principal: "principal-subject",
      participantClass: "native",
      specVersion: "1",
      task,
    };
    const sink = ledger.sink(run);
    await sink.append([
      draft("ledger.run.created", header),
      draft("ledger.run.started", { fence: 1 }),
    ]);
    const finish = () => sink.append([draft(end.kind, end.payload)]);
    if (o.hold) {
      pending.set(run.run, finish);
    } else {
      await finish();
    }
    return reply(request, {
      class: "success",
      receipt: { accepted: {}, result: { run }, targets: [], replayed: false },
    });
  };
  /** Each credential the engine was bound with, in order. */
  const binds: unknown[] = [];
  const engine: Engine = {
    call: (_credential, request) => binding(request as EngineRequest),
    bind: (credential) => (binds.push(credential), binding),
  };
  const verifiers = new Map<string, RewardFileVerifier>();
  for (const c of fixture.cases) {
    const spec = await specOf(c);
    const instrument = (instrumentDigest(spec) as { value: Digest }).value;
    verifiers.set(c.id, createRewardFileVerifier({ spec, instrument, declaration: DECLARATION }));
  }
  const opened: { header: RunHeader; causes: readonly RecordRef[] }[] = [];
  const open: LocalTaskDeps["open"] = async (header, _producers, causes) => {
    opened.push({ header, causes });
    const run = { scope: SCOPE, run: `run-scoring-${opened.length}` } as RunRef;
    const sink = ledger.sink(run);
    const r = await sink.append([
      draft("ledger.run.created", { conversation: header.conversation }, causes),
      draft("ledger.run.started", { fence: 1 }, causes),
    ]);
    const append: RunWriter["append"] = (group, options) => sink.append(group, options);
    return ok({ run, fence: 1, head: r.head, append } as unknown as RunWriter);
  };
  const commands: string[][] = [];
  const seamsFor: LocalTaskDeps["seams"] = (_trial, subject) => {
    const own = fixture.cases.find((x) => subject.case.digest === caseDigest(version, x.id));
    if (!own) {
      throw new Error("the scored subject's case is not in the version");
    }
    const reward = o.scripts?.[own.id]?.reward;
    return attemptSeams(own, reward === undefined ? PASS : reward, commands, ledger);
  };
  const deps: LocalTaskDeps = {
    engine,
    credential: () => "as-evaluation",
    reader: ledger,
    wake: async (run) => {
      wakes += 1;
      const finish = pending.get(run.run);
      pending.delete(run.run);
      await finish?.();
    },
    datasets,
    open,
    verifier: (record: CaseRecord) => verifiers.get(record.case) as RewardFileVerifier,
    seams: seamsFor,
  };
  const config = { ...CONFIG, ...o.config };
  const events = async (run: RunRef) => {
    const out: EventEnvelope[] = [];
    for await (const e of ledger.events(run)) {
      out.push(e);
    }
    return out;
  };
  return {
    ledger,
    version,
    fixture,
    binds,
    starts,
    opened,
    subjects,
    commands,
    custody,
    deps,
    config,
    events,
    wakes: () => wakes,
    runner: () => createLocalTaskRunner(config, deps),
  };
}

/** The digest of case `id` in `version`. */
const caseDigest = (version: DatasetVersion, id: string) =>
  version.cases.find((c) => c.case === id)?.digest;

/** One scored attempt's seams for case `c`: the verifier's placement, the subject's files and the case's instrument. */
function attemptSeams(
  c: BenchmarkCase,
  reward: string | null,
  commands: string[][],
  reader: LocalTaskDeps["reader"],
): AttemptSeams {
  const context = { principal: "principal-scorer" } as unknown as DecisionContext;
  const gate = {
    async run(
      _proposal: unknown,
      _context: DecisionContext,
      exec: (permit: never) => Promise<EffectView["outcome"]>,
    ) {
      const outcome = await exec({ signal: new AbortController().signal } as never);
      return ok({
        effect: { ordinal: 1 },
        state: "settled",
        attempts: 1,
        outcome,
      } as unknown as EffectView);
    },
  };
  return {
    prepare: {
      reader,
      exec: verifierPlacement(reward, commands),
      placements: {
        subject: { placement: "placement-subject", profile: H("5") },
        verifier: { placement: "placement-verifier", profile: H("6") },
      },
      artifacts: createFakeExec({ placement: "placement-subject", fence: FENCE, files: c.files }),
      instrument: async (file) => {
        const text = c.tests.files[file];
        return text === undefined ? undefined : utf8(text);
      },
    },
    bind: () => ({
      gate,
      context,
      fence: FENCE,
      propose: async (intent) =>
        ({
          tool: { id: intent.tool, version: "0.2.0" },
          requirements: [intent.requirement],
        }) as never,
      capture: async (bytes) =>
        ok({ content: await keyedRef(hex(bytes)), label: await keyedRef("label") } as never),
    }),
  };
}
