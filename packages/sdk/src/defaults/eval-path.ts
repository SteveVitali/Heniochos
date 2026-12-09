/**
 * `LiveCoreComposition.eval` (T94i; spec §3.2's `eval`; REQ-DX-110 as a part; D-T91-5; D-T92-3;
 * ADR-313). It binds `evals`' local-task runner over the composition: §3.2's `dataset` is a stored
 * dataset version, `runner: 'local-task'` is `LOCAL_TASK_RUNNER`, `scoringRun: 'separate'` is a scoring
 * run per attempt, and `scorer: 'test-command'` reads as `heniochos/verifier@1`, kind `reward-file`.
 * - `engine` is the started engine, its credential an auth session of the host's `LocalIdentity`, taken
 *   once, at the first subject start; each subject starts through `runs/start`, so `launch` binds it;
 * - `reader` and `open` are the store's (`eval-scorer.ts`), `wake` the store's commit wake-ups;
 * - the eval path answers `launch` for its own subjects (`ask`): an operation `<trial>.<attempt>` maps
 *   to its case through `trialId`, and its run takes the host's `LiveRuns.run` inputs with the case's
 *   fresh workspace, the forbid layer over the case's protected files and the case's coding task;
 * - every case is checked, and its task's texts sealed, before any subject starts.
 * Construction reads nothing; a call before the engine or store role is ready answers its code.
 */
import {
  type Digest,
  type ImmutableRef,
  type Refusal,
  RefusedError,
  type Result,
  type RunRef,
  type StoreScope,
  digest,
  err,
  ok,
  refusal,
} from "@heniochos/contracts";
import type { ErasureScopeRef } from "@heniochos/contracts/authority";
import { POLICY_SCHEMA, PROTECTED_PATHS } from "@heniochos/authority";
import { defaultLayout } from "@heniochos/deployment";
import {
  BENCHMARK_FIXTURE_SCHEMA,
  BENCHMARK_FIXTURE_SCHEMA_ID,
  type BenchmarkCase,
  type CaseRecord,
  type DatasetStore,
  type LocalTaskConfig,
  type LocalTaskDeps,
  type LocalTaskReport,
  type RewardFileConfig,
  createLocalTaskRunner,
  createRewardFileVerifier,
  trialId,
} from "@heniochos/evals";
import { type LoadedWorkspace, loadWorkspaceManifest } from "@heniochos/sandbox";
import { TEST_COMMAND_KIND, type TestCommandConfig } from "@heniochos/verify";
import type { EvalRunInputs, LiveRunInputs, LiveRunLaunch, LiveRuns } from "./composed-engine.js";
import { caseOracle } from "./eval-oracle.js";
import { type EvalScorer, evalScorer } from "./eval-scorer.js";
import type { CompositionHost } from "./host.js";
import type { LiveCoreComposition } from "./live.js";
import type { CustodyStart, LiveEngine, LiveStore } from "./roles.js";
import { type CodingTaskFields, VERIFICATION_POLICIES } from "./task.js";

const PART = "sdk";
/** The erasure scope the eval's task texts are sealed in: no run captures into it, and the store holds none of its bytes. */
export const EVAL_TASK_SCOPE = "heniochos.evals.tasks";
/** The in-loop test command's failed-assertion receipt key, beside the case's executed-assertion key. */
export const EVAL_FAILED_KEY = "assertions_failed";
const OPERATION = /^(trial-[0-9a-f]{32})\.([1-9][0-9]{0,2})$/u;

/** One eval: the runner's configuration, the dataset version and its store, and each case's verifier. */
export interface EvalRequest {
  /** `evals`' `LocalTaskConfig`: refused as `evals` refuses it. */
  readonly config: LocalTaskConfig;
  /** The stored dataset version the runner walks. */
  readonly version: Digest;
  /** The store holding it (T100's benchmark fixture at the leg; a test's own). */
  readonly datasets: Pick<DatasetStore, "get">;
  /** Each case's validated verifier: its spec, its validated tuple's digest and its scorer's declaration. */
  readonly verifier: (record: CaseRecord) => RewardFileConfig;
  /** The verifiers' sandbox field, in place of the composition's (a test's fixture backend). */
  readonly sandbox?: LiveCoreComposition["sandbox"];
}
/** What the eval path is built over: the composition's fields, its host port and its engine inputs. */
export interface EvalPathInputs {
  readonly fields: () => Pick<LiveCoreComposition, "engine" | "store" | "sandbox">;
  /** The current custody start: the eval's own scope seals through its own port (ADR-311). */
  readonly custody: () => Pick<CustodyStart, "scoped" | "retire"> | undefined;
  readonly host: CompositionHost;
  readonly runs: LiveRuns;
  readonly ids: () => string;
  /** Wraps the runner's wake-up (a test's mutant); default the store's commit wake-ups as they are. */
  readonly wake?: (wake: Wake) => Wake;
}
type Wake = (
  run: RunRef,
  after: number,
  options?: { readonly signal?: AbortSignal },
) => Promise<void>;
export interface EvalPath {
  /** Runs one eval to its report, or answers its refusal. */
  run(request: EvalRequest): Promise<Result<LocalTaskReport, Refusal>>;
  /** The engine's ask for the running eval's subjects. */
  readonly ask: EvalRunInputs;
}
/** One case, checked and bound before any subject starts. */
interface BoundCase {
  readonly record: CaseRecord;
  readonly data: BenchmarkCase;
  readonly verifier: RewardFileConfig;
  readonly fields?: CodingTaskFields;
}
interface Running {
  readonly request: EvalRequest;
  readonly trials: ReadonlyMap<string, BoundCase>;
  readonly subjects: Map<string, { readonly bound: BoundCase; readonly root: string }>;
  readonly byRun: Map<string, LiveRunInputs>;
  readonly root: string;
}

const refusalOf = (e: unknown): Refusal => {
  if (e instanceof RefusedError) {
    return e.refusal;
  }
  throw e;
};
const inside = (path: string, root: string) => path === root || path.startsWith(`${root}/`);
const fail = (code: string, reason: string, path: readonly (string | number)[]): never => {
  throw new RefusedError(PART, refusal(code, reason, path));
};

/** The store's commit wake-up in `RecordWatch.wake`'s shape: the run's committed head passed `after`. */
function commitWake(ledger: LiveStore["ledger"]): Wake {
  return (run, after, options) =>
    new Promise<void>((resolve) => {
      const done = () => {
        off();
        options?.signal?.removeEventListener("abort", done);
        resolve();
      };
      const off = ledger.onCommit((w) => {
        const same = w.stream.kind === "run" && (w.stream.ref as RunRef).run === run.run;
        if (same && w.head.kind === "committed" && w.head.seq > after) {
          done();
        }
      });
      options?.signal?.addEventListener("abort", done, { once: true });
      void ledger.reader.head(run).then((h) => h.kind === "committed" && h.seq > after && done());
    });
}

/** A case's starting workspace: its files and its protected tests, as `file` entries. */
function manifestOf(data: BenchmarkCase): LoadedWorkspace {
  const files = { ...data.files, ...data.tests.files };
  const loaded = loadWorkspaceManifest({
    schema: "heniochos/workspace-manifest@1",
    entries: Object.fromEntries(
      Object.entries(files).map(([path, text]) => [path, { kind: "file", content: { text } }]),
    ),
  });
  return loaded.ok ? loaded.value : fail("case_invalid", loaded.error.reason, ["case", "files"]);
}
/** The repository layer forbidding the subject's writes to the case's instrument files and outputs. */
function forbidLayer(root: string, spec: RewardFileConfig["spec"]) {
  const files = [...spec.instrument.map((f) => f.file), spec.outputs.json, spec.outputs.txt];
  return {
    layer: "repository",
    document: {
      schema: POLICY_SCHEMA,
      grants: [],
      forbid: [
        {
          id: "evals-protected-instruments",
          kind: "fs.write",
          scope: {
            paths: { include: files.map((f) => `${root}/${f}`), except: [] },
            mode: "modify",
          },
        },
      ],
    },
  };
}
/** The floor's protected paths a case's files would hold, which no materialisation writes (ADR-303). */
const protectedIn = (paths: readonly string[]) => {
  const floor = Object.values(PROTECTED_PATHS)
    .flat()
    .map((p) => (p.endsWith("/**") ? { dir: p.slice(0, -3) } : { file: p }));
  return paths.filter((p) =>
    floor.some((f) => ("dir" in f ? inside(p, f.dir) : p === f.file || p.endsWith(`/${f.file}`))),
  );
};

export function evalPath(inputs: EvalPathInputs): EvalPath {
  let running: Running | undefined;
  let busy = false;

  /** The case's checks, before any subject starts: its verifier's workspace and its files. */
  function check(record: CaseRecord, at: number, bound: RewardFileConfig, root: string) {
    const data = record.data as unknown as BenchmarkCase;
    const { cwd } = bound.spec;
    const roots = (inputs.runs.authority.roots ?? []).map((r) => (r as { root: string }).root);
    if (
      !inside(cwd, root) ||
      inside(cwd, `${root}/subjects`) ||
      roots.some((r) => inside(cwd, r))
    ) {
      fail(
        "verifier_cwd_invalid",
        "a verifier works under the eval root, apart from every subject",
        ["cases", at, "verifier", "cwd"],
      );
    }
    const held = protectedIn([...Object.keys(data.files ?? {}), ...Object.keys(data.tests.files)]);
    if (held.length > 0) {
      fail("workspace_protected", "a case's files hold no floor-protected path (D-T94d-1)", [
        "cases",
        at,
        "files",
      ]);
    }
    createRewardFileVerifier(bound);
    return data;
  }

  /** The case's coding task: its ids and digests, and its texts sealed in the eval's own scope. */
  async function fieldsOf(
    record: CaseRecord,
    data: BenchmarkCase,
    principal: string,
    scope: StoreScope,
  ): Promise<CodingTaskFields> {
    // Custody lets a content port hold one scope, so the eval's scope has its own, closed once sealed.
    const custody =
      inputs.custody() ?? fail("custody_unavailable", "the custody role is not ready", ["custody"]);
    const own = { scope, erasureScope: EVAL_TASK_SCOPE } as unknown as ErasureScopeRef;
    const sealed = async (text: string) => {
      const s = await custody.scoped(own).seal(own, 0, new TextEncoder().encode(text));
      return s.kind === "sealed" ? s.ref : fail(s.code, s.reason, ["task"]);
    };
    const schema = { id: BENCHMARK_FIXTURE_SCHEMA_ID, digest: digest(BENCHMARK_FIXTURE_SCHEMA) };
    const ref = (value: unknown): ImmutableRef => {
      const d = digest(value);
      return schema.digest.ok && d.ok
        ? { schema: { id: schema.id, digest: schema.digest.value }, digest: d.value }
        : fail("case_invalid", "a case's parts have a canonical form", ["case"]);
    };
    const [instruction, statement] = [await sealed(data.instruction), await sealed(data.title)];
    await custody.retire(own);
    return {
      id: record.case,
      revision: 0,
      instruction,
      authoredBy: { kind: "principal", principal },
      scope: { workspace: ref(data.files), exclusions: [] },
      aggregation: ref({ case: record.digest, requirements: ["tests"] }),
      requirement: {
        id: "tests",
        statement,
        predicate: { kind: "assertion-group", definition: ref(data.tests) },
        evidence: [ref(data.tests.files)],
        coverage: {
          domain: instruction,
          exclusions: [],
          adequacy: "bounded-fixture",
          acceptedLimitations: [],
        },
      },
    } as unknown as CodingTaskFields;
  }

  /**
   * The in-loop test command: the case's `tests.command` over the subject's workspace, its
   * protected tests the oracle's (ADR-365).
   */
  function configOf(launch: LiveRunLaunch, data: BenchmarkCase, root: string, timeoutMs: number) {
    const [instance] = launch.definition.verify.stopOn;
    const component = launch.definition.plan.components.find((c) => c.name === instance);
    const implDigest = inputs.host.implDigests([TEST_COMMAND_KIND]).digests[TEST_COMMAND_KIND];
    if (!component || !implDigest) {
      return undefined;
    }
    const config: TestCommandConfig = {
      instance: instance as string,
      version: component.declaration.version,
      implDigest,
      argv: data.tests.command,
      cwd: root,
      ...caseOracle(data, root),
      timeoutMs,
      receipt: { executed: data.tests.receiptKey, failed: EVAL_FAILED_KEY },
      minExecuted: 1,
      validator: {
        declaration: {
          scorer: { id: TEST_COMMAND_KIND, version: component.declaration.version },
          scale: { kind: "binary" },
          direction: "higher",
          gating: true,
          threshold: true,
        },
        onNotScorable: VERIFICATION_POLICIES.onNotScorable,
      },
      onFail: VERIFICATION_POLICIES.onFail,
    };
    return config;
  }

  /** The eval subject's inputs: the host's, with the case's workspace, forbid layer and coding task. */
  function subjectInputs(launch: LiveRunLaunch, bound: BoundCase, root: string): LiveRunInputs {
    const base = inputs.runs.run(launch);
    const { request } = base;
    const { verification: _host, ...rest } = request;
    const config =
      bound.fields && launch.definition.verify.stopOn.length > 0
        ? configOf(launch, bound.data, root, bound.verifier.spec.timeoutMs)
        : undefined;
    return {
      ...base,
      request: {
        ...rest,
        placement: { ...request.placement, workspace: [root] },
        workspace: { manifest: manifestOf(bound.data), root },
        admission: {
          facts: { ...request.admission.facts, writableRoots: [root] },
          layers: [...(request.admission.layers ?? []), forbidLayer(root, bound.verifier.spec)],
        },
        ...(config && bound.fields ? { verification: { config, task: bound.fields } } : {}),
      },
    };
  }

  const ask: EvalRunInputs = (launch) => {
    const now = running;
    if (!now) {
      return undefined;
    }
    if (!launch.operation) {
      // A resume or the sweep: the eval's subject by the run its start recorded.
      const kept = now.byRun.get(launch.run.run);
      return kept ? ok(kept) : undefined;
    }
    const m = OPERATION.exec(launch.operation.id);
    if (!m) {
      return undefined;
    }
    const bound = now.trials.get(m[1] as string);
    if (!bound) {
      return err(
        refusal("eval_operation_unmapped", "the eval's operation names no case of its version", [
          "operation",
        ]),
      );
    }
    const root = `${now.root}/subjects/${launch.operation.id}`;
    const made = inputs.host.freshWorkspace(root, []);
    if (!made.ok) {
      return made as Result<never, Refusal>;
    }
    const given = subjectInputs(launch, bound, root);
    now.subjects.set(`${m[1]}`, { bound, root });
    now.byRun.set(launch.run.run, given);
    return ok(given);
  };

  async function run(request: EvalRequest): Promise<Result<LocalTaskReport, Refusal>> {
    const fields = inputs.fields();
    const [engine, store] = [fields.engine(), fields.store()];
    if (!engine.ok || !store.ok) {
      return (engine.ok ? store : engine) as Result<never, Refusal>;
    }
    if (busy) {
      return err(refusal("eval_running", "one eval runs at a time", ["eval"]));
    }
    busy = true;
    try {
      return ok(await walk(request, engine.value, store.value));
    } catch (e) {
      return err(refusalOf(e));
    } finally {
      running = undefined;
      busy = false;
    }
  }

  async function walk(request: EvalRequest, engine: LiveEngine, live: LiveStore) {
    const layout = defaultLayout(inputs.host.facts());
    const root = layout.ok
      ? `${layout.value.root}/evals`
      : fail("host_unavailable", "the host's layout has no eval root", ["host"]);
    const scorer: EvalScorer = evalScorer({
      live,
      host: inputs.host,
      authority: inputs.runs.authority,
      identity: inputs.runs.identity,
      sandbox: request.sandbox ?? ((r) => inputs.fields().sandbox(r)),
      principal: request.config?.principal,
      ids: inputs.ids,
    });
    const now: Running = {
      request,
      trials: new Map(),
      subjects: new Map(),
      byRun: new Map(),
      root,
    };
    const base = commitWake(live.ledger);
    const runner = createLocalTaskRunner(request.config, {
      engine: engine.engine,
      // The evaluation's credential: an auth session of the host's identity, taken at the first start.
      credential: () => {
        const opened = inputs.runs.identity.openAuthSession();
        return opened.ok
          ? opened.value
          : fail(opened.error.code, opened.error.reason, ["credential"]);
      },
      reader: live.ledger.reader,
      wake: inputs.wake ? inputs.wake(base) : base,
      datasets: request.datasets,
      open: scorer.open,
      ...(typeof request.verifier === "function"
        ? { verifier: (record: CaseRecord) => createRewardFileVerifier(request.verifier(record)) }
        : {}),
      seams: (trial, subject) => {
        const held =
          now.subjects.get(trial.trial) ??
          fail("trial_unknown", "the trial's subject started", ["trial"]);
        const { record, verifier } = held.bound;
        const version = verifier.declaration.scorer.version;
        return scorer.seams(
          { record, spec: verifier.spec, version, subjectRoot: held.root },
          subject,
        );
      },
    } as LocalTaskDeps);
    // Registered before any read, so a start that names an eval operation now is the eval's to answer.
    running = now;
    const dataset = request.datasets.get(request.version);
    const c = runner.config;
    for (const [at, record] of (dataset?.cases ?? []).entries()) {
      const verifier = request.verifier(record);
      const data = check(record, at, verifier, root);
      const fields = await fieldsOf(record, data, c.principal, live.scope);
      for (let replicate = 1; replicate <= c.replicates; replicate++) {
        const id = trialId({
          experiment: c.experiment,
          cell: c.cell,
          case: record.case,
          replicate,
        });
        (now.trials as Map<string, BoundCase>).set(id, { record, data, verifier, fields });
      }
    }
    return runner.run(request.version);
  }

  return { run, ask };
}
