// The evals part's conformance kit (SD-048; ADR-101; ADR-281; ADR-291; ADR-292), for part `evals`,
// which owes S0–S4 and S6 (STAGE_TABLE: its real backend is the sandboxed verifier).
// - Construction is `createLocalTaskRunner`, the part's C0 standalone surface (T92a ruling 0). Its
//   configuration is runner-support's `CONFIG`; its deps are a construction-only world's, built once
//   when the module loads, because `deps` is synchronous and `world()` is not. S2's plain-library
//   check and S3's refusal cases only construct; every observation and adoption builds its own world.
// - S2 adopts the runner on testkit's bare loop (adopter.ts).
// - S3 runs the runner's refusals, the `re-run` policy case, teardown, T86's construction refusals
//   (`evals.measurement.construction`), then T86's, T91's and T92's cases.
// - S4 shows each configuration key taking effect, observed through the construction under test.
//   `runner` has one C0 value, so its second value is observed as its refusal. `policy` is an
//   embedded policy (S3's case), and `RUNNER_LIMITS.replicates` refuses at construction, so S4 has
//   no limit case.
// - S6 is bound to LV-01: its `lv01.` scenario reads only the live hook's `KitContext`, so without
//   the hook S6 is not-run, never passed.
// CI-11a runs the kit from a transpiled copy, so it imports only public entry points (S1), and
// nothing outside `contracts`, `testkit` and the part.
import type { JsonValue, RunRef } from "@heniochos/contracts";
import type { Scorer, ScorerDeclaration, ScoringSubject } from "@heniochos/contracts/measurement";
import type { AppendReceipt, EventDraft, EventSink, LedgerReader } from "@heniochos/contracts/run";
import {
  DEFAULT_TRIAL_POLICY,
  type LocalTaskConfig,
  type LocalTaskDeps,
  type LocalTaskReport,
  type TrialPolicy,
  createLocalTaskRunner,
  createMeasurement,
} from "@heniochos/evals";
import {
  type KitContext,
  type KnobCase,
  type PolicyCase,
  type Scenario,
  type StandaloneKit,
  createBareLoop,
} from "@heniochos/testkit";
import { adopt } from "./adopter.js";
import { DECLARATIONS, EVALS_CASES } from "./cases.js";
import { BENCHMARK } from "./fixtures/benchmark.fixture.js";
import { IDENTITY_CASES } from "./identity-cases.js";
import { RUNNER_CASES } from "./runner-cases.js";
import { CONFIG, H, world } from "./runner-support.js";
import { VERIFIER_CASES } from "./verifier-cases.js";

/** The construction under test. */
export type Construct = (config: LocalTaskConfig, deps: LocalTaskDeps) => unknown;
export const construct: Construct = (config, deps) => createLocalTaskRunner(config, deps);
/** The construction-only world: S2's plain-library check and S3's refusal cases never run it. */
const BASE = await world({ cases: 1, config: { replicates: 1 } });
type World = Awaited<ReturnType<typeof world>>;

/** A refusal's code and path, or `constructed`, or `threw` for an untyped error. */
function refusalOf(f: () => unknown): string {
  try {
    f();
    return "constructed";
  } catch (e) {
    const r = (e as { refusal?: { code?: unknown; path?: unknown } }).refusal;
    return Array.isArray(r?.path) ? `${String(r.code)} ${r.path.join(".")}` : "threw";
  }
}

/** T86's three construction refusals, kept as checks now that the kit constructs the runner. */
const measurementConstruction: Scenario = {
  id: "evals.measurement.construction",
  async run(ctx) {
    const deps = { reader: ctx.seams.reader, sink: ctx.seams.sink };
    const make = (config: object, d: object) => () =>
      createMeasurement(config as never, d as never);
    const config = { declarations: DECLARATIONS };
    return [
      {
        name: "the measurement constructs from its declarations, reader and sink",
        holds: refusalOf(make(config, deps)) === "constructed",
      },
      {
        name: "a configuration without declarations refuses config_invalid",
        holds: refusalOf(make({}, deps)).startsWith("config_invalid config"),
      },
      {
        name: "deps without the reader refuse seam_missing at deps.reader",
        holds: refusalOf(make(config, { sink: deps.sink })) === "seam_missing deps.reader",
      },
      {
        name: "deps without the sink refuse seam_missing at deps.sink",
        holds: refusalOf(make(config, { reader: deps.reader })) === "seam_missing deps.sink",
      },
    ];
  },
};

/** Every cause re-runs nothing: the `re-run` policy switched off. */
const NO_RERUNS = Object.fromEntries(
  Object.entries(DEFAULT_TRIAL_POLICY).map(([cause, p]) => [cause, { ...p, retries: 0 }]),
) as TrialPolicy;
/** REQ-KRN-222: the runner's per-cause re-run policy, over one case that ends `infrastructure` then `answered`. */
const rerun: PolicyCase = {
  name: "re-run",
  async run(_ctx, enabled) {
    const id = BENCHMARK.cases[0]?.id ?? "";
    const w = await world({
      cases: 1,
      config: { replicates: 1, policy: enabled ? DEFAULT_TRIAL_POLICY : NO_RERUNS },
      scripts: { [id]: { ends: ["infrastructure", "answered"] } },
    });
    const report = await w.runner().run(w.version.version);
    return {
      attempts: report.trials.reduce((n, t) => n + t.attempts.length - 1, 0),
      observed: report.closure.trials
        .flatMap((t) => t.attempts)
        .filter((a) => a.rerunOf !== undefined).length,
    };
  },
};

/** What `make` shows with `key` set to `value` over a fresh one-case world at K = 1, or its refusal code. */
const observing =
  (
    make: Construct,
    key: keyof LocalTaskConfig,
    read: (w: World, r: LocalTaskReport) => JsonValue,
  ) =>
  async (_ctx: unknown, value: JsonValue): Promise<JsonValue> => {
    const w = await world({ cases: 1, config: { replicates: 1 } });
    let runner: { run: (v: typeof w.version.version) => Promise<LocalTaskReport> };
    try {
      runner = make({ ...w.config, [key]: value } as LocalTaskConfig, w.deps) as typeof runner;
    } catch (e) {
      return (e as { refusal?: { code?: string } }).refusal?.code ?? "threw";
    }
    return read(w, await runner.run(w.version.version));
  };
const trialIds = (_w: World, r: LocalTaskReport) => r.trials.map((t) => t.identity.trial);

/** S4: each configuration key takes effect, observed through `make`, the construction under test. */
export function knobsFor(make: Construct): readonly KnobCase[] {
  return [
    // REQ-ARCH-1501's one C0 runner: any other value refuses at construction.
    {
      name: "runner",
      values: ["local-task", "harbor"],
      observe: observing(make, "runner", (_w, r) => r.runner),
    },
    {
      name: "experiment",
      values: ["exp-a", "exp-b"],
      observe: observing(make, "experiment", trialIds),
    },
    { name: "cell", values: ["cell-a", "cell-b"], observe: observing(make, "cell", trialIds) },
    {
      name: "replicates",
      values: [1, 2],
      observe: observing(make, "replicates", (_w, r) => r.trials.length),
    },
    {
      name: "definition",
      values: [{ tag: "coding" }, { digest: H("d") }],
      observe: observing(make, "definition", (w) => w.starts.map((s) => s.definition as JsonValue)),
    },
    {
      name: "principal",
      values: ["principal-scorer", "principal-other"],
      observe: observing(make, "principal", (w) => w.opened.map((o) => o.header.principal)),
    },
  ];
}

/** Every event of `run`, each by its hash. */
async function snapshot(reader: LedgerReader, run: RunRef): Promise<string> {
  const out: string[] = [];
  for await (const e of reader.events(run)) {
    out.push(e.hash);
  }
  return out.join();
}
/** The binary gating declaration `scorer` is scored under, named by its own identity. */
export const declaredFor = (scorer: Pick<Scorer, "identity">): ScorerDeclaration => ({
  scorer: { id: scorer.identity.kind, version: scorer.identity.version },
  scale: { kind: "binary" },
  direction: "higher",
  gating: true,
  threshold: true,
});

/**
 * S6, bound to LV-01 (T101, then T121): each scenario reads only the hook's `KitContext`. The bare
 * loop runs `ctx.task` over `ctx.seams`; its terminal is scored through `ctx.seams.scorer` (the
 * sandboxed verifier, as T101's hook binds it) under `declaredFor`, with T86's measurement over
 * `ctx.seams.reader` and a scoring sink of the scenario's own, never `ctx.seams.sink`, the subject's.
 */
export const LIVE: readonly Scenario<KitContext>[] = [
  {
    id: "lv01.score-separately",
    async run(ctx) {
      const { reader, scorer } = ctx.seams;
      const result = await createBareLoop(ctx.config, ctx.seams).run(ctx.task, { maxSteps: 4 });
      const run = result.terminal.run;
      const before = await snapshot(reader, run);
      const scoring: EventDraft[] = [];
      const sink: EventSink = {
        append: async (group) => {
          scoring.push(...group);
          return { first: scoring.length, last: scoring.length } as unknown as AppendReceipt;
        },
      };
      const measurement = createMeasurement(
        { declarations: [declaredFor(scorer)] },
        { reader, sink },
      );
      const subject = {
        trial: { scope: run.scope, trial: "trial-lv01", subject: run, scoring: [] },
        case: ctx.config.case,
        subject: { run, terminal: result.terminal },
        evidence: [],
      } as unknown as ScoringSubject;
      const record = await measurement.score(scorer, subject);
      await measurement.record(record, result.terminal);
      const o = record.outcome;
      const replaced = o.kind === "errored" && o.reason.code === "outcome_invalid";
      return [
        { name: "the loop's run ended at a committed terminal", holds: before !== "" },
        {
          name: "the scorer's own result is one outcome@1, admitted under its declaration",
          holds: measurement.check(record).ok && !replaced,
        },
        {
          name: "a not-scorable result carries its source-qualified reason",
          holds: o.kind !== "not-scorable" || record.notScorable?.qualifier !== undefined,
        },
        {
          name: "the score is recorded in the scenario's own scoring sink, once",
          holds: scoring.map((d) => d.kind).join() === "evals.score.recorded",
        },
        {
          name: "every subject-run record reads the same before and after",
          holds: (await snapshot(reader, run)) === before,
        },
      ];
    },
  },
];

/** S3's owner scenarios, in order: T86's, T91's, then T92's. */
export const SCENARIOS = [...EVALS_CASES, ...VERIFIER_CASES, ...RUNNER_CASES, ...IDENTITY_CASES];

export const kit: StandaloneKit<LocalTaskConfig, LocalTaskDeps> = {
  part: "evals",
  tier: "C0",
  config: CONFIG,
  deps: () => BASE.deps,
  construct,
  required: {
    config: ["runner", "experiment", "cell", "replicates", "definition", "principal"],
    seams: ["engine", "credential", "reader", "wake", "datasets", "open", "verifier", "seams"],
  },
  adopt,
  policies: [rerun],
  scenarios: [measurementConstruction, ...SCENARIOS],
  knobs: knobsFor(construct),
  live: LIVE,
};
