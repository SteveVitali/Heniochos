// Adopting the `evals` part's local-task runner with no other Heniochos part (spec §11.2's standalone
// adoption; ADR-291; ADR-292). `score.ts` runs `runLocalTask` when its hand-rolled loop ends. Every
// seam a composition binds (D-T92-3) is bound here by hand, over `contracts` types only:
// - the engine is a `contracts/engine` `Engine`, whose `runs/start` opens a subject run whose header
//   holds the task as keyed content, and ends it once the runner wakes on it;
// - a custody stand-in keys each captured text under a non-extractable HMAC key and keeps the bytes,
//   so no run holds a task's text;
// - the store is the example's own reader and per-run sinks, and refuses any write after a run's
//   terminal (`closed`), as the real stores do;
// - `wake`, `open` and each scored attempt's seams (the verifier's placement, the subject's
//   workspace, the case's protected tests and a one-shot effect gate) are the example's stand-ins.
// The dataset version is two synthetic cases sealed with T86's functions, walked K = 2 times. The
// stand-in subject solves only `double`. Nothing reads a file, and no `node:` module, `testkit`,
// `keystore`, kernel, composer or server is loaded. `runLocalTask` throws unless every check holds.
import {
  type ContentRef,
  type Digest,
  type EventEnvelope,
  type Head,
  type JsonValue,
  type RecordRef,
  RefusedError,
  type RunRef,
  type StoreScope,
  digest,
  ok,
  refusal,
  unwrap,
} from "@heniochos/contracts";
import type { Engine, EngineRequest, EngineResponse } from "@heniochos/contracts/engine";
import {
  type EvalsScoreRecorded,
  type ScoreRecord,
  type ScorerDeclaration,
  VERIFIER_CONTRACT,
} from "@heniochos/contracts/measurement";
import type {
  AppendReceipt,
  EffectView,
  EventDraft,
  EventSink,
  LedgerReader,
  RunWriter,
} from "@heniochos/contracts/run";
import {
  type AttemptSeams,
  type BenchmarkCase,
  type CaseRecord,
  type DatasetVersion,
  type LocalTaskDeps,
  type LocalTaskReport,
  REWARD_FILE_KIND,
  type RewardFileSpec,
  type RewardFileVerifier,
  type TrialRecord,
  aggregate,
  checkIdentityClosure,
  createDatasetStore,
  createLocalTaskRunner,
  createRewardFileVerifier,
  fixtureDataset,
  identityClosure,
  instrumentDigest,
  trialId,
} from "@heniochos/evals";

const SCOPE = { deployment: "example", tenant: "example", store: "example", storeEpoch: 0 };
const STORE = SCOPE as StoreScope;
const TERMINALS = ["completed", "failed", "cancelled", "budget_exhausted", "refused"].map(
  (o) => `ledger.run.${o}`,
);
const DECLARATION: ScorerDeclaration = {
  scorer: { id: REWARD_FILE_KIND, version: "0.2.0" },
  scale: { kind: "binary" },
  direction: "higher",
  gating: true,
  threshold: true,
};
const K = 2;
const STUB = "export const f = (): number => { throw new Error('not implemented'); };\n";
const enc = new TextEncoder();
const dec = new TextDecoder();
const hex = (b: ArrayBuffer) =>
  Array.from(new Uint8Array(b), (x) => x.toString(16).padStart(2, "0")).join("");
const sha256 = async (text: string) =>
  `sha256:${hex(await crypto.subtle.digest("SHA-256", enc.encode(text)))}` as Digest;
const draft = (kind: string, payload: JsonValue, causes?: readonly RecordRef[]): EventDraft =>
  ({
    kind,
    schema: {
      id: `heniochos/example/${kind.replaceAll(".", "-")}@1`,
      digest: `sha256:${"1".repeat(64)}`,
    },
    ...(causes ? { causes } : {}),
    payload,
  }) as unknown as EventDraft;

/** One synthetic case: a function to implement, its stub and its protected test. */
const testCase = (name: string): BenchmarkCase => ({
  id: `ts-${name}`,
  title: `implement ${name}`,
  instruction: `Implement and export \`${name}\` in src/${name}.ts. Do not edit the tests.`,
  files: { [`src/${name}.ts`]: STUB },
  tests: {
    files: { [`tests/${name}.test.ts`]: `import { ${name} } from "../src/${name}.ts";\n` },
    command: ["node", "--test", `tests/${name}.test.ts`],
    receiptKey: "assertions_executed",
  },
});
const CASES = [testCase("double"), testCase("negate")];

/** The store: each run's committed events, its reader, and sinks that refuse a write after a terminal. */
function createStore() {
  const runs = new Map<string, EventEnvelope[]>();
  const of = (run: RunRef) => runs.get(run.run) ?? [];
  const sink = (run: RunRef): EventSink => ({
    async append(group) {
      const events = runs.get(run.run) ?? [];
      if (TERMINALS.includes(events.at(-1)?.kind ?? "")) {
        throw new RefusedError("ledger", refusal("closed", "the run has ended"));
      }
      const first = events.length + 1;
      for (const d of group) {
        const seq = events.length + 1;
        const hash = unwrap(digest({ run: run.run, seq, kind: d.kind, payload: d.payload }));
        const e = { ...d, stream: { kind: "run", ref: run }, seq, hash, causes: d.causes ?? [] };
        events.push(e as unknown as EventEnvelope);
      }
      runs.set(run.run, events);
      const hash = events.at(-1)?.hash;
      const head = { kind: "committed", seq: events.length, hash };
      return { first, last: events.length, head, commit: hash } as unknown as AppendReceipt;
    },
  });
  const reader: LedgerReader = {
    scope: STORE,
    async head(run) {
      const last = of(run).at(-1);
      const head = last
        ? { kind: "committed", seq: last.seq, hash: last.hash }
        : { kind: "empty", seq: 0, hash: `sha256:${"0".repeat(64)}` };
      return head as Head;
    },
    async *events(run, o = {}) {
      for (const e of of(run)) {
        const inRange = e.seq > (o.after ?? 0) && (o.until === undefined || e.seq <= o.until);
        if (inRange && (!o.kinds || o.kinds.includes(e.kind))) {
          yield e;
        }
      }
    },
    async get(ref) {
      const e = of(ref.run)[ref.seq - 1];
      return e?.hash === ref.hash ? e : undefined;
    },
  };
  return { reader, sink, runs };
}

/** The custody stand-in: keyed references over a non-extractable key; the bytes stay here. */
async function createCustody() {
  const key = await crypto.subtle.generateKey({ name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const held = new Map<string, string>();
  const capture = async (text: string): Promise<ContentRef> => {
    const mac = `hmac-sha256:${hex(await crypto.subtle.sign("HMAC", key, enc.encode(text)))}`;
    held.set(mac, text);
    const ref = { digest: mac, origin: SCOPE, erasureScope: "conversation:conv-example" };
    const sized = { ...ref, epoch: 1, byteLength: enc.encode(text).byteLength };
    return { ...sized, digestDomain: "keyed-content@1" } as unknown as ContentRef;
  };
  return { capture, held };
}

/** A placement over `files`: reads, writes, and commands that `run` answers with an exit code. */
function placement(id: string, files: Map<string, Uint8Array>, run = (_argv: string[]) => 0) {
  const empty = () => new ReadableStream({ start: (c) => c.close() });
  return {
    placement: id,
    capabilities: { isolation: "emulated" },
    async readFile(path: string, o: { readonly maxBytes?: number } = {}) {
      const b = files.get(path);
      const max = o.maxBytes ?? Number.POSITIVE_INFINITY;
      return b
        ? { kind: "read", bytes: b.slice(0, max), truncated: b.length > max }
        : { kind: "refused", code: "not_found", reason: "no file at the path" };
    },
    async writeFile(path: string, bytes: Uint8Array) {
      files.set(path, bytes.slice());
      return { kind: "written" };
    },
    async exec(command: { readonly argv: readonly string[] }) {
      const code = run([...command.argv]);
      const environment = { placement: id, names: [], credentialNames: [], exposures: [] };
      const completion = { exit: { kind: "code", code }, ms: 1, environment };
      return { kind: "completed", completion, stdout: empty(), stderr: empty() };
    },
  } as unknown as AttemptSeams["prepare"]["exec"];
}

/** The verifier's spec for `c`: its protected test as the instrument, its starting files as the artifacts. */
async function specOf(c: BenchmarkCase): Promise<RewardFileSpec> {
  const tests = Object.entries(c.tests.files);
  return {
    contract: VERIFIER_CONTRACT,
    kind: "reward-file",
    argv: ["/example/bin/run-tests", ...tests.map(([file]) => file)],
    cwd: "/verifier/ws",
    outputs: { json: "logs/verifier/reward.json", txt: "logs/verifier/reward.txt" },
    keys: ["reward"],
    receiptKey: "assertions_executed",
    artifacts: Object.keys(c.files),
    instrument: await Promise.all(
      tests.map(async ([file, text]) => ({ file, digest: await sha256(text) })),
    ),
    environment: { PATH: "/usr/bin:/bin" },
    timeoutMs: 30_000,
  };
}

/** Runs the local-task runner over the example's own seams, and throws unless every check holds. */
export async function runLocalTask(): Promise<LocalTaskReport> {
  const store = createStore();
  const custody = await createCustody();
  const version = unwrap(
    fixtureDataset({
      schema: "heniochos/evals/benchmark-fixture@1",
      fixture: "example-local-task",
      language: "typescript",
      cases: CASES,
    }),
  );
  const datasets = createDatasetStore();
  datasets.put(version);
  // The subject: a run whose header holds its task keyed, whose workspace solves only `double`.
  const workspaces = new Map<string, Map<string, Uint8Array>>();
  const pending = new Map<string, () => Promise<unknown>>();
  const binding = async (request: EngineRequest): Promise<EngineResponse> => {
    const params = request.params as { readonly task?: { readonly parts: { text?: string }[] } };
    const text = params.task?.parts.map((p) => p.text ?? "").join("") ?? "";
    const own = CASES.find((c) => c.instruction === text);
    const run = { scope: STORE, run: `run-subject-${workspaces.size + 1}` } as RunRef;
    const files = new Map(Object.entries(own?.files ?? {}).map(([p, t]) => [p, enc.encode(t)]));
    if (own?.id === "ts-double") {
      files.set("src/double.ts", enc.encode("export const double = (x: number) => 2 * x;\n"));
    }
    workspaces.set(run.run, files);
    const header = { conversation: "conv-example", principal: "principal-subject" };
    const task = await custody.capture(text);
    const sink = store.sink(run);
    const created = { ...header, participantClass: "native", specVersion: "1", task };
    await sink.append([
      draft("ledger.run.created", created as never),
      draft("ledger.run.started", {}),
    ]);
    const answered = { kind: "completed", reason: "answered", cause: "subject" };
    const done = { ...answered, verification: { required: false, status: "not-run" } };
    pending.set(run.run, () => sink.append([draft("ledger.run.completed", done)]));
    const receipt = { accepted: {}, result: { run }, targets: [], replayed: false };
    return { jsonrpc: "2.0", id: request.id, result: { class: "success", receipt } } as never;
  };
  const engine: Engine = {
    call: (_c, request) => binding(request as EngineRequest),
    bind: () => binding,
  };
  const verifiers = new Map<string, RewardFileVerifier>();
  for (const c of CASES) {
    const spec = await specOf(c);
    const instrument = unwrap(instrumentDigest(spec));
    verifiers.set(c.id, createRewardFileVerifier({ spec, instrument, declaration: DECLARATION }));
  }
  const opened: { readonly run: RunRef; readonly causes: readonly RecordRef[] }[] = [];
  const open: LocalTaskDeps["open"] = async (header, _producers, causes) => {
    const run = { scope: STORE, run: `run-scoring-${opened.length + 1}` } as RunRef;
    opened.push({ run, causes });
    const sink = store.sink(run);
    const created = { conversation: header.conversation, principal: header.principal };
    const r = await sink.append([draft("ledger.run.created", created, causes)]);
    return ok({ run, fence: 1, head: r.head, append: sink.append } as unknown as RunWriter);
  };
  // One scored attempt's seams: the verifier's own placement, whose test command rewards a solved
  // file, the subject's frozen workspace, the case's protected test, and a one-shot effect gate.
  const seams: LocalTaskDeps["seams"] = (_trial, subject) => {
    const own = CASES.find((c) =>
      version.cases.some((r) => r.case === c.id && r.digest === subject.case.digest),
    );
    const work = new Map<string, Uint8Array>();
    const tests = (argv: string[]) => {
      if (argv[0] === "/bin/rm") {
        argv.slice(3).forEach((f) => work.delete(f));
        return 0;
      }
      const solved = [...work].some(([p, b]) => p.startsWith("src/") && dec.decode(b) !== STUB);
      const reward = { reward: solved ? 1 : 0, assertions_executed: 1 };
      work.set("logs/verifier/reward.json", enc.encode(JSON.stringify(reward)));
      return 0;
    };
    const gate = {
      async run(_proposal: unknown, _context: unknown, exec: (permit: never) => Promise<unknown>) {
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
        reader: store.reader,
        exec: placement("placement-verifier", work, tests),
        placements: {
          subject: { placement: "placement-subject", profile: `sha256:${"5".repeat(64)}` },
          verifier: { placement: "placement-verifier", profile: `sha256:${"6".repeat(64)}` },
        },
        artifacts: placement(
          "placement-subject",
          workspaces.get(subject.subject.run.run) ?? new Map(),
        ),
        instrument: async (file) => {
          const text = own?.tests.files[file];
          return text === undefined ? undefined : enc.encode(text);
        },
      },
      bind: () => ({
        gate,
        context: { principal: "principal-scorer" } as never,
        fence: { holder: "holder-verifier", generation: 1 } as never,
        propose: async (intent) =>
          ({
            tool: { id: intent.tool, version: "0.2.0" },
            requirements: [intent.requirement],
          }) as never,
        capture: async (bytes) =>
          ok({
            content: await custody.capture(dec.decode(bytes)),
            label: await custody.capture("label"),
          } as never),
      }),
    } as AttemptSeams;
  };
  const config = {
    runner: "local-task",
    experiment: "exp-example",
    cell: "cell-a",
    replicates: K,
  } as const;
  const runner = createLocalTaskRunner(
    { ...config, definition: { tag: "example" }, principal: "principal-scorer" },
    {
      engine,
      credential: () => "as-evaluation",
      reader: store.reader,
      wake: async (run) => {
        await pending.get(run.run)?.();
        pending.delete(run.run);
      },
      datasets,
      open,
      verifier: (record: CaseRecord) => verifiers.get(record.case) as RewardFileVerifier,
      seams,
    },
  );
  const report = await runner.run(version.version);
  const problems = await check(report, { store, custody, opened, version });
  if (problems.length > 0) {
    throw new Error(`the local-task adoption fails: ${problems.join("; ")}`);
  }
  return report;
}

/** Each condition `report` fails, by name: none when the adoption holds. */
async function check(
  report: LocalTaskReport,
  w: {
    readonly store: ReturnType<typeof createStore>;
    readonly custody: Awaited<ReturnType<typeof createCustody>>;
    readonly opened: readonly { readonly run: RunRef; readonly causes: readonly RecordRef[] }[];
    readonly version: DatasetVersion;
  },
): Promise<string[]> {
  const out: string[] = [];
  const { reader, runs } = w.store;
  const want = CASES.flatMap((c) => Array.from({ length: K }, (_, i) => `${c.id}#${i + 1}`));
  const got = report.trials.map(({ identity: { trial, ...rest } }) =>
    trial === trialId(rest) ? `${rest.case}#${rest.replicate}` : "unidentified",
  );
  if (got.join() !== want.join()) {
    out.push("one trial per case and replicate, each with its identity");
  }
  const stored: TrialRecord[] = [];
  for (const t of report.trials) {
    const bodies: EvalsScoreRecorded[] = [];
    for await (const e of reader.events(t.scoring.run, { kinds: ["evals.score.recorded"] })) {
      bodies.push(e.payload as EvalsScoreRecorded);
    }
    if (
      bodies.length !== 1 ||
      !bodies.every((b) => ["scored", "not-scorable"].includes(b.outcome))
    ) {
      out.push(`${t.identity.trial} holds one recorded outcome of its scorer`);
    }
    const end = t.attempts.at(-1)?.terminal;
    const cause = w.opened.find((o) => o.run.run === t.scoring.run.run)?.causes[0];
    const head = end && (await reader.head(end.run));
    if (!end || head?.seq !== end.seq || cause?.seq !== end.seq || cause.hash !== end.hash) {
      out.push(`${t.identity.trial}'s subject was sealed before its scoring run opened`);
    }
    const late =
      end &&
      (await w.store
        .sink(end.run)
        .append([draft("evals.score.recorded", {})])
        .catch((e: unknown) => (e as { refusal?: { code?: string } }).refusal?.code));
    if (late !== "closed") {
      out.push(`a write to ${t.identity.trial}'s sealed subject is refused closed`);
    }
    if (t.attempts.some((a) => a.run.run === t.scoring.run.run)) {
      out.push(`${t.identity.trial}'s scoring run is separate from its subject`);
    }
    const results = bodies.map((b) => ({
      scorer: b.scorer,
      declaration: b.declaration,
      outcome: b.outcome === "scored" ? { kind: "scored", raw: b.value } : { kind: b.outcome },
    }));
    stored.push({ ...t.record, results: results as unknown as ScoreRecord[] });
  }
  const recomputed = aggregate(stored, [DECLARATION]);
  if (
    JSON.stringify(recomputed) !== JSON.stringify(report.aggregate) ||
    recomputed[0]?.passRate !== 0.5
  ) {
    out.push("the aggregate equals the counts recomputed from the stored score records");
  }
  const subjects = [...runs].filter(([id]) => id.startsWith("run-subject-")).map(([, e]) => e);
  const texts = JSON.stringify(subjects);
  const keyed = subjects.every((e) => {
    const task = (e[0]?.payload as { readonly task?: ContentRef } | undefined)?.task;
    return task?.digest.startsWith("hmac-sha256:") === true && w.custody.held.has(task.digest);
  });
  if (
    !keyed ||
    subjects.length !== report.trials.length ||
    CASES.some((c) => texts.includes(c.instruction))
  ) {
    out.push("each subject's task is keyed by custody, and no run holds its text");
  }
  const rebuilt = await identityClosure(
    {
      scope: STORE,
      experiment: "exp-example",
      cell: "cell-a",
      dataset: { dataset: w.version.dataset, version: w.version.version, cases: w.version.cases },
      declarations: [DECLARATION],
      trials: report.trials.map((t) => ({
        trial: t.identity.trial,
        case: t.identity.case,
        replicate: t.identity.replicate,
        attempts: t.attempts.map((a) => ({ attempt: a.attempt, run: a.run, cause: a.cause })),
        scoring: [
          {
            run: t.scoring.run,
            scorer: t.scoring.record.scorer,
            causedBy: t.scoring.scoring.causedBy,
            score: t.scoring.score,
          },
        ],
      })),
    },
    reader,
  );
  if (
    !checkIdentityClosure(rebuilt).ok ||
    JSON.stringify(rebuilt) !== JSON.stringify(report.closure)
  ) {
    out.push("the identity closure, rebuilt from the records, passes its check");
  }
  return out;
}
