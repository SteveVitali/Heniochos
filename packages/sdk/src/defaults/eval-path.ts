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
 *   fresh workspace, the forbid layer over the case's protected files and the case's coding task; the
 *   workspace also takes the host binding's `local` entries the host's operator include covers (ADR-422);
 * - every case is checked, and its task's texts sealed, before any subject starts;
 * - the in-loop test command's environment is the request's `testEnvironment`, checked first
 *   (ADR-400);
 * - an eval bound at the composition's construction (FIX.18; ADR-433) is mapped at the engine
 *   role's start, before the start-up sweep: a resume maps by the operation the run's header
 *   records, over the subject's existing root, so the sweep resumes a killed subject on its case's
 *   inputs; an operation of the eval form that no bound eval maps is refused
 *   `eval_operation_unmapped`; a later call of the bound version runs over that mapping once the
 *   sweep has ended, and reads back a trial an earlier engine scored.
 * Construction reads nothing; a call before the engine or store role is ready answers its code.
 */
import {
  type Digest,
  type EventSeq,
  type ImmutableRef,
  type RecordRef,
  type Refusal,
  RefusedError,
  type Result,
  type RunRef,
  type StoreScope,
  digest,
  err,
  findCredentials,
  ok,
  refusal,
} from "@heniochos/contracts";
import type { ErasureScopeRef } from "@heniochos/contracts/authority";
import type { ScoringSubject } from "@heniochos/contracts/measurement";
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
  /**
   * Each subject's in-loop test command's whole environment: `PATH` alone, checked before any subject
   * starts, and never the host's own. With none, the command's environment is empty.
   */
  readonly testEnvironment?: { readonly PATH: string };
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
  /** The eval bound at the composition's construction, which `bind` maps (FIX.18; ADR-433). */
  readonly bound?: EvalRequest;
  /** The engine's start-up sweep's end, which a later call of the bound version waits for. */
  readonly swept?: () => Promise<void>;
}
type Wake = (
  run: RunRef,
  after: number,
  options?: { readonly signal?: AbortSignal },
) => Promise<void>;
export interface EvalPath {
  /** Runs one eval to its report, or answers its refusal. */
  run(request: EvalRequest): Promise<Result<LocalTaskReport, Refusal>>;
  /** The engine's ask for an eval's subjects. */
  readonly ask: EvalRunInputs;
  /**
   * Maps the bound eval over the started store, before the engine role's start begins its sweep
   * (FIX.18; ADR-433): each case checked and its task sealed, each trial of its version bound, and
   * each subject the store holds entered with its root. With no eval bound it does nothing.
   */
  bind(live: LiveStore): Promise<Result<void, Refusal>>;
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
  /** The checked test environment, frozen, or none. */
  readonly environment: { readonly PATH: string } | undefined;
}

const refusalOf = (e: unknown): Refusal => {
  if (e instanceof RefusedError) {
    return e.refusal;
  }
  throw e;
};
const inside = (path: string, root: string) => path === root || path.startsWith(`${root}/`);
const unmapped = () =>
  err(
    refusal("eval_operation_unmapped", "the eval's operation names no case of its version", [
      "operation",
    ]),
  );
/**
 * Deps no runner is bound over: `evals` validates a bound eval's configuration with them, before
 * any engine is bound.
 */
const none = () => undefined;
const UNBOUND = {
  ...{ engine: {}, reader: {}, datasets: {} },
  ...{ credential: none, wake: none, open: none, verifier: none, seams: none },
} as unknown as LocalTaskDeps;
const fail = (code: string, reason: string, path: readonly (string | number)[]): never => {
  throw new RefusedError(PART, refusal(code, reason, path));
};

const ENV_INVALID = "test_environment_invalid";
/** An absolute path with no empty, `.` or `..` component and no trailing `/` (but `/` itself). */
const NORMAL = /^(?:\/(?!\.\.?(?:\/|$))[^/]+)+$|^\/$/u;
/** Whether `s` holds a control character, U+0000 to U+001F or U+007F. */
const control = (s: string) => [...s].some((c) => c < " " || c === "\u007f");
/** A host policy grant as a layer's document holds it, before admission parses it. */
interface HostGrant {
  readonly kind?: unknown;
  readonly mode?: unknown;
  readonly scope?: { readonly paths?: { readonly include?: unknown } };
}
/** `sandbox`'s case fold (ADR-360; `src/macos/credentials.ts`), which it does not export. */
const fold = (s: string): string =>
  s.normalize("NFD").toLowerCase().toUpperCase().toLowerCase().normalize("NFD");
const within = (path: string, dir: string) => dir === "/" || inside(path, dir);
/**
 * Each `fs.write` include of the host's own layers, which reach every subject's writes, as a
 * directory: `dir/**` and `dir/*` both the subtree `dir`, wider than `authority`'s compile, which
 * drops `dir/*` from a box's allows while its monitor still permits it.
 */
const hostWrites = (layers: readonly { readonly document: unknown }[] = []): string[] =>
  layers.flatMap(({ document }) => {
    const grants = (document as { readonly grants?: unknown } | null)?.grants;
    return (Array.isArray(grants) ? (grants as (HostGrant | null)[]) : [])
      .filter((g) => g?.kind === "fs.write" && (g.mode === "permit" || g.mode === "ask"))
      .flatMap((g) => {
        const include = g?.scope?.paths?.include;
        return Array.isArray(include) ? include.filter((p) => typeof p === "string") : [];
      })
      .map((p: string) => p.replace(/\/\*\*?$/u, "") || "/");
  });
/**
 * The eval's in-loop test environment (ADR-400): a plain object holding `PATH` alone, read once; a
 * string of 1 to 4,096 characters with no control character and no credential-shaped span; each
 * segment absolute, normal, outside the layout root and apart from every host write grant, compared
 * under the case fold. A refusal names `PATH` and a segment's index, never a value or a caller's key.
 */
function environmentOf(given: unknown, layoutRoot: string, writes: readonly string[]) {
  if (given === undefined) {
    return undefined;
  }
  const at = ["testEnvironment"];
  const proto: unknown =
    typeof given === "object" && given !== null ? Object.getPrototypeOf(given) : undefined;
  if (
    (proto !== Object.prototype && proto !== null) ||
    Reflect.ownKeys(given as object).some((key) => key !== "PATH")
  ) {
    return fail(ENV_INVALID, "the test environment is a plain object holding PATH alone", at);
  }
  const PATH: unknown = (given as { readonly PATH?: unknown }).PATH;
  if (typeof PATH !== "string" || PATH.length === 0 || PATH.length > 4_096) {
    return fail(ENV_INVALID, "PATH is a string of 1 to 4,096 characters", [...at, "PATH"]);
  }
  if (control(PATH) || findCredentials(PATH).length > 0) {
    return fail(ENV_INVALID, "PATH holds no control character and no credential", [...at, "PATH"]);
  }
  const [layout, written] = [fold(layoutRoot), writes.map(fold)];
  for (const [i, segment] of PATH.split(":").entries()) {
    const path = [...at, "PATH", i];
    if (!NORMAL.test(segment)) {
      return fail(ENV_INVALID, "each PATH segment is an absolute, normal path", path);
    }
    const f = fold(segment);
    if (within(f, layout)) {
      return fail(ENV_INVALID, "no PATH segment is in the layout root, where subjects write", path);
    }
    if (written.some((w) => within(f, w) || within(w, f))) {
      return fail(ENV_INVALID, "no PATH segment holds or lies in a host write grant's path", path);
    }
  }
  return Object.freeze({ PATH });
}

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

/**
 * The scoring run the store holds for `subject` (FIX.18; ADR-433): a run whose header is caused by
 * the subject's terminal and carries its trial (`scoring.ts`' header), with a score recorded; else
 * none.
 */
async function scoredRun(reader: LiveStore["ledger"]["reader"], subject: ScoringSubject) {
  const { terminal } = subject.subject;
  const judged = (c: RecordRef) =>
    c.stream.kind === "run" &&
    (c.stream.ref as RunRef).run === terminal.run.run &&
    c.seq === terminal.seq &&
    c.hash === terminal.hash;
  for (const stream of await reader.streams()) {
    const run = stream.ref as RunRef;
    let caused = false;
    for await (const e of stream.kind === "run"
      ? reader.events(run, { until: 1 as EventSeq })
      : []) {
      const trial = (e.correlate as { trial?: unknown } | undefined)?.trial;
      caused = trial === subject.trial.trial && (e.causes ?? []).some(judged);
    }
    if (caused && (await some(reader.events(run, { kinds: ["evals.score.recorded"] })))) {
      return run;
    }
  }
  return undefined;
}
/** Whether `events` yields a record. */
async function some(events: AsyncIterable<unknown>) {
  for await (const e of events) {
    return e !== undefined;
  }
  return false;
}

/**
 * A subject's starting workspace (ADR-422): the case's files and protected tests as `file` entries and,
 * beside them, each `local` entry of the host binding's workspace whose source the host's configured
 * operator include covers, at its own path and unchanged. The cover is `sandbox`'s (`scanWorkspace`: the
 * source is an include entry or lies under one), and every other host entry is left out. A carried
 * entry at, over or under a path the case holds, read under the case fold, refuses the start.
 */
function manifestOf(
  data: BenchmarkCase,
  host?: LoadedWorkspace,
  include: readonly string[] = [],
): Result<LoadedWorkspace, Refusal> {
  const files = { ...data.files, ...data.tests.files };
  const covered = (src: string) => include.some((i) => src === i || src.startsWith(`${i}/`));
  const carried = Object.entries(host?.doc.entries ?? {}).filter(
    ([, e]) => e.kind === "local" && covered(e.src),
  );
  const held = Object.keys(files).map(fold);
  const clash = carried.find(([rel]) =>
    held.some((p) => inside(p, fold(rel)) || inside(fold(rel), p)),
  );
  if (clash) {
    return err(
      refusal("manifest_invalid", "a host entry lies at, over or under a path the case holds", [
        "workspace",
        "entries",
        clash[0],
      ]),
    );
  }
  const loaded = loadWorkspaceManifest({
    schema: "heniochos/workspace-manifest@1",
    entries: {
      ...Object.fromEntries(
        Object.entries(files).map(([path, text]) => [path, { kind: "file", content: { text } }]),
      ),
      ...Object.fromEntries(carried),
    },
  });
  if (loaded.ok) {
    return loaded;
  }
  // With carried entries, the loader's refusal (its 256-entry bound among them) is answered typed at the
  // workspace; the case's files alone fail as before.
  return carried.length > 0
    ? err(
        refusal(loaded.error.code, loaded.error.reason, [
          "workspace",
          ...(loaded.error.path ?? []),
        ]),
      )
    : fail("case_invalid", loaded.error.reason, ["case", "files"]);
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
  // The bound eval's mapping, from the engine role's start for the engine's life (FIX.18; ADR-433).
  let binding: Running | undefined;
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
  function configOf(
    launch: LiveRunLaunch,
    data: BenchmarkCase,
    root: string,
    timeoutMs: number,
    environment: Running["environment"],
  ) {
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
      ...(environment ? { environment } : {}),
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

  /**
   * The eval subject's inputs: the host's, with the case's workspace (and the host binding's covered
   * `local` entries, ADR-422), forbid layer and coding task.
   */
  function subjectInputs(
    launch: LiveRunLaunch,
    bound: BoundCase,
    root: string,
    environment: Running["environment"],
  ): Result<LiveRunInputs, Refusal> {
    const base = inputs.runs.run(launch);
    const { request } = base;
    const { verification: _host, ...rest } = request;
    // The host's configured include only narrows what is proposed; each placement still admits under
    // the include its run's own record binds (`recordedOperator`; ADR-401).
    const manifest = manifestOf(
      bound.data,
      request.workspace?.manifest,
      inputs.runs.authority.operator?.workspaceInclude,
    );
    if (!manifest.ok) {
      return manifest;
    }
    const config =
      bound.fields && launch.definition.verify.stopOn.length > 0
        ? configOf(launch, bound.data, root, bound.verifier.spec.timeoutMs, environment)
        : undefined;
    return ok({
      ...base,
      request: {
        ...rest,
        placement: { ...request.placement, workspace: [root] },
        workspace: { manifest: manifest.value, root },
        admission: {
          facts: { ...request.admission.facts, writableRoots: [root] },
          layers: [...(request.admission.layers ?? []), forbidLayer(root, bound.verifier.spec)],
        },
        ...(config && bound.fields ? { verification: { config, task: bound.fields } } : {}),
      },
    });
  }

  /** The bound trial `<trial>.<attempt>` names, entered in `subjects` with its root (FIX.18). */
  function entered(now: Running, operation: string) {
    const m = OPERATION.exec(operation);
    const bound = m ? now.trials.get(m[1] as string) : undefined;
    if (!m || !bound) {
      return undefined;
    }
    const held = { bound, root: `${now.root}/subjects/${operation}` };
    now.subjects.set(m[1] as string, held);
    return held;
  }
  /**
   * A resume, an unpark, a cancel or the sweep (FIX.18; ADR-433): the inputs kept for the run in
   * this engine's life, else, for the operation its header records, its bound trial's over the
   * subject's existing root; an eval operation no bound eval maps is refused; any other run is
   * `LiveRuns.run`'s.
   */
  function resumedOf(launch: LiveRunLaunch): Result<LiveRunInputs, Refusal> | undefined {
    const kept = running?.byRun.get(launch.run.run) ?? binding?.byRun.get(launch.run.run);
    if (kept) {
      return ok(kept);
    }
    const operation = launch.recorded?.id ?? "";
    if (!OPERATION.test(operation)) {
      return undefined;
    }
    const held = binding && entered(binding, operation);
    if (!binding || !held) {
      return unmapped();
    }
    const given = subjectInputs(launch, held.bound, held.root, binding.environment);
    if (given.ok) {
      binding.byRun.set(launch.run.run, given.value);
    }
    return given;
  }

  const ask: EvalRunInputs = (launch) => {
    const now = running;
    if (!launch.operation) {
      return resumedOf(launch);
    }
    if (!now) {
      return undefined;
    }
    const m = OPERATION.exec(launch.operation.id);
    if (!m) {
      return undefined;
    }
    const bound = now.trials.get(m[1] as string);
    if (!bound) {
      return unmapped();
    }
    const root = `${now.root}/subjects/${launch.operation.id}`;
    const made = inputs.host.freshWorkspace(root, []);
    if (!made.ok) {
      return made as Result<never, Refusal>;
    }
    const given = subjectInputs(launch, bound, root, now.environment);
    if (!given.ok) {
      return given;
    }
    now.subjects.set(`${m[1]}`, { bound, root });
    now.byRun.set(launch.run.run, given.value);
    return given;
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

  /** A new, empty mapping of `request`: its layout root, its test environment checked (ADR-400). */
  function rootOf(request: EvalRequest) {
    const layout = defaultLayout(inputs.host.facts());
    const top = layout.ok
      ? layout.value.root
      : fail("host_unavailable", "the host's layout has no eval root", ["host"]);
    const root = `${top}/evals`;
    const environment = environmentOf(
      request.testEnvironment,
      top,
      hostWrites(inputs.runs.authority.policies),
    );
    return { request, trials: new Map(), subjects: new Map(), byRun: new Map(), root, environment };
  }
  /** Each case of the version checked and its task sealed, then each of its trials bound to it. */
  async function fill(now: Running, live: LiveStore, c: LocalTaskConfig) {
    const { request } = now;
    const dataset = request.datasets.get(request.version);
    for (const [at, record] of (dataset?.cases ?? []).entries()) {
      const verifier = request.verifier(record);
      const data = check(record, at, verifier, now.root);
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
  }

  async function bind(live: LiveStore): Promise<Result<void, Refusal>> {
    const request = inputs.bound;
    if (!request) {
      return ok(undefined);
    }
    try {
      const now: Running = rootOf(request);
      await fill(now, live, createLocalTaskRunner(request.config, UNBOUND).config);
      // Each subject the store holds, by the operation its header records; a later attempt's wins.
      const { reader } = live.ledger;
      for (const s of await reader.streams()) {
        for await (const e of s.kind === "run"
          ? reader.events(s.ref as RunRef, { until: 1 as EventSeq })
          : []) {
          const recorded = e.payload as { submission?: { operation?: { id?: unknown } } } | null;
          const operation = recorded?.submission?.operation?.id;
          if (typeof operation === "string") {
            entered(now, operation);
          }
        }
      }
      binding = now;
      return ok(undefined);
    } catch (e) {
      return err(refusalOf(e));
    }
  }

  async function walk(given: EvalRequest, engine: LiveEngine, live: LiveStore) {
    // A call of the bound version runs the bound eval over its mapping, kept in force (FIX.18).
    const held = given.version === inputs.bound?.version ? binding : undefined;
    // Before the runner is built, so a refused test environment starts nothing (ADR-400).
    const now: Running = held ?? rootOf(given);
    const { request } = now;
    const scorer: EvalScorer = evalScorer({
      live,
      host: inputs.host,
      authority: inputs.runs.authority,
      identity: inputs.runs.identity,
      sandbox: request.sandbox ?? ((r) => inputs.fields().sandbox(r)),
      principal: request.config?.principal,
      ids: inputs.ids,
    });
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
        const entry =
          now.subjects.get(trial.trial) ??
          fail("trial_unknown", "the trial's subject started", ["trial"]);
        const { record, verifier } = entry.bound;
        const version = verifier.declaration.scorer.version;
        return scorer.seams(
          { record, spec: verifier.spec, version, subjectRoot: entry.root },
          subject,
        );
      },
      // The bound eval's trial an earlier engine scored is read back, never scored again (FIX.18).
      ...(held
        ? { scored: (subject: ScoringSubject) => scoredRun(live.ledger.reader, subject) }
        : {}),
    } as LocalTaskDeps);
    // Registered before any read, so a start that names an eval operation now is the eval's to answer.
    running = now;
    if (held) {
      // The runner's first start waits out the start-up sweep, which resumes the bound subjects.
      await inputs.swept?.();
    } else {
      await fill(now, live, runner.config);
    }
    return runner.run(request.version);
  }

  return { run, ask, bind };
}
