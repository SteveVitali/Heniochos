// The local-task runner's kit-ready cases (T92 AC1; SD-163; ADR-291; REQ-ARCH-1501's runner), run in
// S3 of the evals kit over runner-support.ts's stand-ins: K replicates over a fixture dataset version
// with each trial's identity, the subject through the engine with its instruction only, the seal
// before the scoring run and a refused write to the sealed subject, one separate scoring run per
// trial, a typed not-scorable outcome with its source-qualified reason, re-runs by cause, the
// aggregate equal to the counts recomputed from the stored score records, and the refusals.
// Imports only public entry points and fixtures (S1), and reads no file.
import type { EvalsScoreRecorded } from "@heniochos/contracts/measurement";
import {
  DEFAULT_TRIAL_POLICY,
  type LocalTaskConfig,
  type LocalTaskDeps,
  type LocalTaskReport,
  createLocalTaskRunner,
  trialId,
} from "@heniochos/evals";
import { type Scenario, checkPlainLibrary } from "@heniochos/testkit";
import { CONFIG, FAIL, H, KEY_MISSING, world } from "./runner-support.js";

/** The refusal code `f` throws, `ok` when it does not throw, or `threw` for another error. */
export async function codeOf(f: () => unknown): Promise<string> {
  try {
    await f();
    return "ok";
  } catch (e) {
    return (e as { refusal?: { code?: string } }).refusal?.code ?? "threw";
  }
}
const ids = (report: LocalTaskReport) => report.trials.map((t) => t.identity.trial);
type World = Awaited<ReturnType<typeof world>>;
/** Every stored `evals.score.recorded` body of the report's scoring runs. */
async function scoreBodies(w: World, report: LocalTaskReport) {
  const out: EvalsScoreRecorded[] = [];
  for (const t of report.trials) {
    for (const e of await w.events(t.scoring.run)) {
      if (e.kind === "evals.score.recorded") {
        out.push(e.payload as EvalsScoreRecorded);
      }
    }
  }
  return out;
}

export const RUNNER_CASES: readonly Scenario[] = [
  {
    id: "evals.runner.trials",
    async run() {
      const w = await world();
      const report = await w.runner().run(w.version.version);
      const again = await (await world()).runner().run(w.version.version);
      const other = await world({ config: { cell: "cell-b" } });
      const elsewhere = await other.runner().run(other.version.version);
      const expected = w.fixture.cases.flatMap((c) => [1, 2, 3].map((r) => `${c.id}#${r}`));
      const tests = w.fixture.cases.flatMap((c) => Object.values(c.tests.files));
      const sent = JSON.stringify(w.starts);
      return [
        {
          name: "one trial per case and replicate: K = 3 over three cases",
          holds:
            JSON.stringify(
              report.trials.map((t) => `${t.identity.case}#${t.identity.replicate}`),
            ) === JSON.stringify(expected),
        },
        {
          name: "each trial's id derives from its experiment, cell, case and replicate, once each",
          holds:
            report.trials.every(
              ({ identity: { trial, ...rest } }) =>
                rest.experiment === CONFIG.experiment &&
                rest.cell === CONFIG.cell &&
                trial === trialId(rest),
            ) && new Set(ids(report)).size === 9,
        },
        {
          name: "a trial keeps its id across runs, and another cell gives every trial another id",
          holds:
            JSON.stringify(ids(again)) === JSON.stringify(ids(report)) &&
            ids(elsewhere).every((id) => !ids(report).includes(id)),
        },
        {
          name: "each subject is its own run, started through the engine with the case's instruction only",
          holds:
            new Set(w.subjects.map((r) => r.run)).size === 9 &&
            w.starts.every(
              (s, i) =>
                JSON.stringify(s.definition) === JSON.stringify(CONFIG.definition) &&
                s.task?.parts[0]?.kind === "text" &&
                s.task.parts[0].text === w.fixture.cases[Math.floor(i / 3)]?.instruction,
            ) &&
            tests.every((t) => !sent.includes(JSON.stringify(t).slice(1, -1))),
        },
      ];
    },
  },
  {
    id: "evals.runner.sealed-then-scored",
    async run() {
      const w = await world({ hold: true, config: { replicates: 1 } });
      const report = await w.runner().run(w.version.version);
      const [first] = report.trials;
      const subject = first?.attempts.at(-1);
      const written = await codeOf(() =>
        w.ledger.sink(subject?.run ?? w.subjects[0]!).append([
          {
            kind: "evals.score.recorded",
            schema: { id: "heniochos/evals/score-recorded@1", digest: H("1") },
            payload: {},
          } as never,
        ]),
      );
      const subjectKinds = (await Promise.all(w.subjects.map((r) => w.events(r))))
        .flat()
        .map((e) => e.kind);
      const causes = w.opened.map((x) => x.causes[0]);
      return [
        {
          name: "the runner reads each subject's terminal from its records after waking on it",
          holds: w.wakes() === 3 && report.trials.every((t) => t.scoring.verifier.executed),
        },
        {
          name: "each scoring run is opened after, and caused by, its subject's sealed terminal",
          holds: report.trials.every((t, i) => {
            const end = t.attempts.at(-1)?.terminal;
            const cause = causes[i];
            return (
              cause?.stream.kind === "run" &&
              cause.stream.ref.run === end?.run.run &&
              cause.seq === end.seq &&
              cause.hash === end.hash
            );
          }),
        },
        { name: "a write to a sealed subject run is refused closed", holds: written === "closed" },
        {
          name: "each scoring run is separate from its subject, and no score lands on a subject",
          holds:
            report.trials.every((t) => !w.subjects.some((r) => r.run === t.scoring.run.run)) &&
            new Set(report.trials.map((t) => t.scoring.run.run)).size === 3 &&
            !subjectKinds.some((k) => k.startsWith("evals.")),
        },
      ];
    },
  },
  {
    id: "evals.runner.not-scorable",
    async run() {
      const w0 = await world();
      const missing = w0.fixture.cases[1]?.id ?? "";
      const w = await world({ scripts: { [missing]: { reward: KEY_MISSING } } });
      const report = await w.runner().run(w.version.version);
      const trial = report.trials.find((t) => t.identity.case === missing);
      const result = trial?.record.results[0];
      const [counts] = report.aggregate;
      const bodies = await scoreBodies(w, report);
      const ns = bodies.filter((b) => b.outcome === "not-scorable");
      return [
        {
          name: "a case whose verifier cannot score records not-scorable reward_key_missing (E3), cause instrument",
          holds:
            result?.notScorable?.value === "reward_key_missing" &&
            result.notScorable.qualifier === "E3" &&
            result.outcome.kind === "not-scorable" &&
            result.outcome.cause === "instrument",
        },
        {
          name: "its trials are counted not-scorable, outside the denominator, never a zero",
          holds:
            counts?.notScorable === 3 &&
            counts.scored === 6 &&
            counts.denominator === 6 &&
            counts.passRate === 1,
        },
        {
          name: "its stored score records carry the reason and no value",
          holds: ns.length === 3 && ns.every((b) => b.value === undefined && b.notScorable),
        },
      ];
    },
  },
  {
    id: "evals.runner.aggregate-from-records",
    async run() {
      const w0 = await world();
      const [a, b] = w0.fixture.cases.map((c) => c.id);
      const scripts = { [a ?? ""]: { reward: FAIL }, [b ?? ""]: { reward: KEY_MISSING } };
      const w = await world({ scripts });
      const report = await w.runner().run(w.version.version);
      const bodies = await scoreBodies(w, report);
      const count = (o: string) => bodies.filter((x) => x.outcome === o).length;
      const passed = bodies.filter(
        (x) => x.outcome === "scored" && x.value?.kind === "assertion" && x.value.value,
      ).length;
      const [counts] = report.aggregate;
      const recomputed = {
        scored: count("scored"),
        notScorable: count("not-scorable"),
        errored: count("errored"),
        denominator: count("scored"),
        passed,
        passRate: passed / count("scored"),
      };
      return [
        {
          name: "one score record per trial, each in its trial's scoring run",
          holds: bodies.length === 9 && report.aggregate.length === 1,
        },
        {
          name: "the aggregate equals the counts recomputed from the stored score records",
          holds:
            JSON.stringify(recomputed) ===
              JSON.stringify({
                scored: counts?.scored,
                notScorable: counts?.notScorable,
                errored: counts?.errored,
                denominator: counts?.denominator,
                passed: counts?.passed,
                passRate: counts?.passRate,
              }) && recomputed.scored === 6,
        },
      ];
    },
  },
  {
    id: "evals.runner.re-runs-by-cause",
    async run() {
      const w0 = await world();
      const [a, b, c] = w0.fixture.cases.map((x) => x.id);
      const scripts = {
        [a ?? ""]: { ends: ["infrastructure", "answered"] as const },
        [b ?? ""]: { ends: ["operator"] as const },
        [c ?? ""]: { ends: ["gave-up"] as const },
      };
      const w = await world({ scripts, config: { replicates: 1 } });
      const report = await w.runner().run(w.version.version);
      const [first, second, third] = report.trials;
      const capped = await world({ scripts: { [a ?? ""]: { ends: ["infrastructure"] } } });
      const cappedReport = await capped.runner().run(capped.version.version, {});
      // The configured policy, not the default: no infrastructure re-run, and such a trial excluded.
      const policy = {
        ...DEFAULT_TRIAL_POLICY,
        infrastructure: { retries: 0, grade: "excluded" as const },
      };
      const own = await world({
        scripts: { [a ?? ""]: { ends: ["infrastructure"] } },
        config: { replicates: 1, policy },
      });
      const ownReport = await own.runner().run(own.version.version);
      const [counts] = report.aggregate;
      const cappedFirst = cappedReport.trials[0];
      const scoredEnd = first?.attempts.at(-1)?.terminal;
      return [
        {
          name: "an infrastructure ending is re-run, and only the final attempt is scored",
          holds:
            first?.attempts.map((x) => x.cause).join() === "infrastructure,subject" &&
            w.opened.length === 3 &&
            w.opened[0]?.causes[0]?.seq === scoredEnd?.seq &&
            (w.opened[0]?.causes[0]?.stream.ref as { run?: string } | undefined)?.run ===
              scoredEnd?.run.run,
        },
        {
          name: "re-runs stop at the policy's cap, and that trial is not-scorable",
          holds:
            cappedFirst?.attempts.length === 3 &&
            cappedFirst.attempts.every((x) => x.cause === "infrastructure") &&
            cappedReport.aggregate[0]?.notScorable === 3,
        },
        {
          name: "the configured policy governs both the re-runs and the grade",
          holds:
            ownReport.trials[0]?.attempts.length === 1 &&
            ownReport.aggregate[0]?.excluded === 1 &&
            ownReport.aggregate[0].notScorable === 0,
        },
        {
          name: "an operator ending is excluded, and a subject that gave up is a scored no-answer",
          holds:
            second?.record.cause === "operator" &&
            third?.record.answered === false &&
            counts?.excluded === 1 &&
            counts.noAnswer === 1 &&
            counts.scored === 2,
        },
      ];
    },
  },
  {
    id: "evals.runner.plain-library",
    async run() {
      const w = await world({ cases: 1, config: { replicates: 1 } });
      const adoption = await checkPlainLibrary(createLocalTaskRunner, w.config, w.deps);
      const runner = w.runner();
      const before = w.binds.length;
      await runner.run(w.version.version);
      return [
        {
          name: "the factory passes T19's plain-library adoption check: data, seams and no lookup",
          holds: adoption.outcome === "passed" && adoption.findings.length === 0,
        },
        {
          name: "the engine is bound at the first subject start, once, with the credential the seam yields",
          holds: before === 0 && w.binds.length === 1 && w.binds[0] === "as-evaluation",
        },
      ];
    },
  },
  {
    id: "evals.runner.refusals",
    async run() {
      const w = await world();
      const make =
        (config: object, deps: object = w.deps) =>
        () =>
          createLocalTaskRunner(config as LocalTaskConfig, deps as LocalTaskDeps);
      const without = (key: string) => {
        const { [key]: _, ...rest } = w.deps as unknown as Record<string, unknown>;
        return rest;
      };
      const configs = [
        { ...CONFIG, runner: "harbor" },
        { ...CONFIG, replicates: 0 },
        { ...CONFIG, replicates: 65 },
        (({ cell: _, ...rest }) => rest)(CONFIG),
      ];
      const seams = ["engine", "reader", "wake", "datasets", "open", "verifier", "seams"];
      const policy = {
        ...CONFIG,
        policy: { ...DEFAULT_TRIAL_POLICY, subject: { retries: 1, grade: "score" } },
      };
      const unknown = await codeOf(() => w.runner().run(H("9")));
      const refusedStart = await world({ refuseStart: true });
      const notStarted = await codeOf(() =>
        refusedStart.runner().run(refusedStart.version.version),
      );
      // A reader that cannot read the scores back: the aggregate is never taken from memory.
      const unread = await world({ cases: 1, config: { replicates: 1 } });
      const blind = {
        ...unread.ledger,
        get: async (ref: Parameters<typeof unread.ledger.get>[0]) =>
          ref.run.run.startsWith("run-scoring") ? undefined : unread.ledger.get(ref),
      };
      const unreadable = await codeOf(() =>
        createLocalTaskRunner(unread.config, { ...unread.deps, reader: blind }).run(
          unread.version.version,
        ),
      );
      const inline = await world({ inlineTask: true });
      const uncaptured = await codeOf(() => inline.runner().run(inline.version.version));
      return [
        {
          name: "a configuration of another runner, K outside 1..64 or no cell refuses config_invalid",
          holds: (await Promise.all(configs.map((c) => codeOf(make(c))))).every(
            (x) => x === "config_invalid",
          ),
        },
        {
          name: "each missing seam refuses seam_missing, and a policy re-running subject endings retry_selects",
          holds:
            (await Promise.all(seams.map((s) => codeOf(make(CONFIG, without(s)))))).every(
              (x) => x === "seam_missing",
            ) && (await codeOf(make(policy))) === "retry_selects",
        },
        {
          name: "a version the store does not hold refuses version_unknown, starting nothing",
          holds: unknown === "version_unknown" && w.starts.length === 0,
        },
        {
          name: "a start the engine refuses is subject_not_started, opening no scoring run",
          holds: notStarted === "subject_not_started" && refusedStart.opened.length === 0,
        },
        {
          name: "a score that cannot be read back from its scoring run refuses score_unreadable",
          holds: unreadable === "score_unreadable",
        },
        {
          name: "a subject whose task is not captured as keyed content is refused before it is scored",
          holds: uncaptured === "task_not_in_custody" && inline.opened.length === 0,
        },
      ];
    },
  },
];
