// The evals kit's cases for T86's measurement records (deliverable 7; SD-159, SD-160; ADR-281),
// written so T92's `evals` kit runs them: AC1 to AC6, one scenario each or two, over testkit's
// fixture ledger. Each imports only public entry points and fixtures (S1).
import {
  type Digest,
  type ImmutableRef,
  type OutcomeRecord,
  type RunRef,
  digest,
  kindTable,
} from "@heniochos/contracts";
import {
  NOT_SCORABLE_HANDLING,
  NOT_SCORABLE_REASONS,
  type NotScorableReason,
  type ScoreRecord,
  type ScoreValue,
  type Scorer,
  type ScorerDeclaration,
  type ScoringSubject,
  type ValidatorDeclaration,
} from "@heniochos/contracts/measurement";
import { RUN_CAUSES, type RunCause } from "@heniochos/contracts/run";
import {
  DEFAULT_TRIAL_POLICY,
  MEASUREMENT_SCHEMAS,
  type TrialRecord,
  aggregate,
  appendOwned,
  checkBenchmarkFixture,
  checkDeclaration,
  checkScoreRecord,
  checkTrial,
  checkTrialPolicy,
  checkValidatorDeclaration,
  checkValue,
  createDatasetStore,
  createMeasurement,
  declarationDigest,
  fixtureDataset,
  passes,
  qualify,
  retryAllowed,
  scoreRecord,
  sealDataset,
} from "@heniochos/evals";
import type { LoopFixture, Scenario } from "@heniochos/testkit";
import { BENCHMARK } from "./fixtures/benchmark.fixture.js";

const H = (c: string) => `sha256:${c.repeat(64)}` as Digest;
const TARGET: ImmutableRef = { schema: { id: "heniochos/case@1", digest: H("c") }, digest: H("1") };
const scorer = (name: string) => ({ id: `@heniochos/evals#${name}` as const, version: "1.0.0" });
export const BINARY: ScorerDeclaration = {
  scorer: scorer("testCommand"),
  scale: { kind: "binary" },
  direction: "higher",
  gating: true,
  threshold: true,
};
const ORDINAL: ScorerDeclaration = {
  scorer: scorer("rubric"),
  scale: { kind: "ordinal", levels: ["poor", "fair", "good"] },
  direction: "higher",
  gating: true,
  threshold: "fair",
};
const NUMERIC: ScorerDeclaration = {
  scorer: scorer("coverage"),
  scale: { kind: "numeric", min: 0, max: 1 },
  direction: "higher",
  gating: true,
  threshold: 0.5,
};
const CATEGORICAL: ScorerDeclaration = {
  scorer: scorer("changeKind"),
  scale: { kind: "categorical", categories: ["feature", "fix", "refactor"] },
  direction: "unordered",
  gating: false,
};
export const DECLARATIONS = [BINARY, ORDINAL, NUMERIC, CATEGORICAL];
const address = (d: ScorerDeclaration): Digest => {
  const a = declarationDigest(d);
  return a.ok ? a.value : H("0");
};
const scored = (d: ScorerDeclaration, raw: ScoreValue): OutcomeRecord => ({
  kind: "scored",
  target: TARGET,
  scale: { schema: MEASUREMENT_SCHEMAS.declaration, digest: address(d) },
  raw,
  evidence: [],
});
const missing = (code: string, cause: "task" | "instrument" | "infrastructure"): OutcomeRecord => ({
  kind: "not-scorable",
  target: TARGET,
  cause,
  reason: { code, schema: MEASUREMENT_SCHEMAS.notScorable },
});
const record = (d: ScorerDeclaration, o: OutcomeRecord, q?: NotScorableReason["qualifier"]) =>
  scoreRecord(d, address(d), o, q);
const pass = { kind: "assertion", value: true } as const;
const fail = { kind: "assertion", value: false } as const;
const code = (r: { ok: boolean; error?: { code: string } }) => (r.ok ? "ok" : r.error?.code);
const at = (r: { ok: boolean; error?: { path?: readonly (string | number)[] } }) =>
  r.ok ? "" : (r.error?.path ?? []).join("/");
const admits = (r: ScoreRecord) => code(checkScoreRecord(r, DECLARATIONS));

/** A committed subject run on the fixture's run stream, as the bare loop writes one. */
async function subjectRun(f: LoopFixture): Promise<ScoringSubject> {
  const run = f.config.run;
  const receipt = await f.ledger.sink(run).append([
    {
      kind: "_app.model.completed",
      schema: { id: "heniochos/app/model-completed@1", digest: H("a") },
      payload: { text: "done" },
    },
    {
      kind: "_app.run.ended",
      schema: { id: "heniochos/app/run-ended@1", digest: H("a") },
      payload: { outcome: "completed", steps: 1 },
    },
  ]);
  const terminal = { run, seq: receipt.last, hash: receipt.head.hash };
  return {
    trial: { scope: run.scope, trial: "trial-1", subject: run, scoring: [] },
    case: TARGET,
    subject: { run, terminal },
    evidence: [],
  } as unknown as ScoringSubject;
}
const scorerOf = (d: ScorerDeclaration, score: Scorer["score"]): Scorer => ({
  identity: { kind: d.scorer.id, version: d.scorer.version },
  score,
});
const measurement = (f: LoopFixture, scoring: RunRef) =>
  createMeasurement(
    { declarations: DECLARATIONS },
    { reader: f.ledger, sink: f.ledger.sink(scoring) },
  );
const trial = (
  t: Partial<TrialRecord> & Pick<TrialRecord, "trial" | "cause" | "results">,
): TrialRecord => ({
  case: "case-1",
  replicate: 1,
  attempt: 1,
  answered: true,
  ...t,
});

const declarations: Scenario = {
  id: "declaration-scale-threshold",
  async run() {
    const bad = (d: Record<string, unknown>) =>
      code(checkDeclaration({ ...BINARY, ...d } as ScorerDeclaration));
    const unknown = { ...record(BINARY, scored(BINARY, pass)), scorer: scorer("undeclared") };
    const moved = { ...record(BINARY, scored(BINARY, pass)), declaration: H("9") };
    return [
      {
        name: "each scale's declaration admitted",
        holds: DECLARATIONS.every((d) => checkDeclaration(d).ok),
      },
      {
        name: "gating without a threshold refused",
        holds: bad({ threshold: undefined }) === "threshold_missing",
      },
      {
        name: "an ordinal threshold that is no level refused",
        holds: bad({ scale: ORDINAL.scale, threshold: "great" }) === "threshold_invalid",
      },
      {
        name: "a numeric scale without min below max refused",
        holds:
          bad({ scale: { kind: "numeric", min: 1, max: 1 }, threshold: 1 }) === "scale_invalid",
      },
      {
        name: "a categorical scale is unordered only",
        holds:
          bad({ scale: CATEGORICAL.scale, gating: false, threshold: undefined }) ===
          "direction_invalid",
      },
      {
        name: "a record without a resolvable declaration refused",
        holds: admits(unknown) === "declaration_unresolved",
      },
      {
        name: "a record with another declaration's digest refused",
        holds: admits(moved) === "declaration_mismatch",
      },
    ];
  },
};

const values: Scenario = {
  id: "score-values-per-scale",
  async run() {
    const v = (d: ScorerDeclaration, x: unknown) => code(checkValue(d, x as ScoreValue));
    const mapping = {
      kind: "mapping",
      values: { unit: { kind: "number", value: 0.9 }, lint: { kind: "number", value: 0.6 } },
    } as const;
    const reason = {
      ...pass,
      reason: {
        origin: { deployment: "d", tenant: "t", store: "s", storeEpoch: 0 },
        erasureScope: "e",
        epoch: 1,
        digest: `hmac-sha256:${"e".repeat(64)}`,
        digestDomain: "keyed-content@1",
        byteLength: 12,
      },
    };
    return [
      {
        name: "an assertion, a number and labels admitted on their scales",
        holds: [
          v(BINARY, pass),
          v(NUMERIC, { kind: "number", value: 0.25 }),
          v(ORDINAL, { kind: "label", value: "good" }),
          v(CATEGORICAL, { kind: "label", value: "fix" }),
        ].every((c) => c === "ok"),
      },
      { name: "an assertion with its reason admitted", holds: v(BINARY, reason) === "ok" },
      {
        name: "an ordinal value outside its levels refused",
        holds: v(ORDINAL, { kind: "label", value: "great" }) === "value_invalid",
      },
      {
        name: "a numeric value outside min and max refused",
        holds: v(NUMERIC, { kind: "number", value: 1.5 }) === "value_invalid",
      },
      {
        name: "a non-finite number refused",
        holds: v(NUMERIC, { kind: "number", value: Number.NaN }) === "value_invalid",
      },
      { name: "a named mapping admitted entry by entry", holds: v(NUMERIC, mapping) === "ok" },
      {
        name: "a mapping with one value off the scale refused at its name",
        holds:
          at(
            checkValue(NUMERIC, {
              kind: "mapping",
              values: { unit: { kind: "number", value: 2 } },
            }),
          ) === "values/unit",
      },
      {
        name: "each gating scale passes at its threshold, in its direction",
        holds:
          passes(BINARY, pass) &&
          !passes(BINARY, fail) &&
          passes(NUMERIC, { kind: "number", value: 0.5 }) &&
          !passes(NUMERIC, { kind: "number", value: 0.4 }) &&
          passes(ORDINAL, { kind: "label", value: "good" }) &&
          !passes(ORDINAL, { kind: "label", value: "poor" }),
      },
      {
        name: "a mapping passes only when every named value does",
        holds:
          passes(NUMERIC, mapping) &&
          !passes(NUMERIC, {
            ...mapping,
            values: { ...mapping.values, lint: { kind: "number", value: 0.1 } },
          }),
      },
      {
        name: "a non-gating declaration passes nothing",
        holds: !passes(CATEGORICAL, { kind: "label", value: "fix" }),
      },
    ];
  },
};

const outcomes: Scenario = {
  id: "one-outcome-per-result",
  async run(f) {
    const base = record(BINARY, scored(BINARY, pass));
    const zero = { scorer: base.scorer, declaration: base.declaration } as unknown as ScoreRecord;
    const two = {
      ...base,
      outcome: [base.outcome, missing("inconclusive", "task")],
    } as unknown as ScoreRecord;
    const other = missing("inconclusive", "task");
    const beside = { ...base, alsoOutcome: other } as unknown as ScoreRecord;
    const mixed = { ...base, outcome: { ...other, ...base.outcome } } as unknown as ScoreRecord;
    const subject = await subjectRun(f);
    const m = measurement(f, { scope: f.config.run.scope, run: "scoring-1" } as RunRef);
    const threw = await m.score(
      scorerOf(BINARY, () => Promise.reject(new Error("grader crashed"))),
      subject,
    );
    const syncThrew = await m.score(
      scorerOf(BINARY, () => {
        throw new Error("grader crashed before its promise");
      }),
      subject,
    );
    const cancel = new AbortController();
    const cancelled = await m
      .score(
        scorerOf(BINARY, async () => {
          cancel.abort();
          throw new Error("cancelled");
        }),
        subject,
        { signal: cancel.signal },
      )
      .then(
        () => "recorded",
        () => "rejected",
      );
    const unsealed = await m
      .score(
        scorerOf(BINARY, async () => scored(BINARY, pass)),
        {
          ...subject,
          subject: { ...subject.subject, terminal: { ...subject.subject.terminal, seq: 99 } },
        } as ScoringSubject,
      )
      .then(
        () => "scored",
        (e: unknown) => (e as { refusal?: { code: string } }).refusal?.code,
      );
    const garbage = await m.score(
      scorerOf(NUMERIC, async () => scored(NUMERIC, { kind: "number", value: 7 })),
      subject,
    );
    // A validator and a scorer: both go through the one record, admitted by the one check.
    const validator: ValidatorDeclaration = { declaration: BINARY, onNotScorable: "block" };
    const fromValidator = await m.score(
      scorerOf(validator.declaration, async () => scored(BINARY, fail)),
      subject,
    );
    const fromScorer = await m.score(
      scorerOf(ORDINAL, async () => scored(ORDINAL, { kind: "label", value: "good" })),
      subject,
    );
    const noRule = code(checkValidatorDeclaration({ ...validator, declaration: CATEGORICAL }));
    const noHandling = code(
      checkValidatorDeclaration({ declaration: BINARY } as ValidatorDeclaration),
    );
    return [
      { name: "a result with zero outcomes refused", holds: admits(zero) === "outcome_count" },
      { name: "a result with two outcomes refused", holds: admits(two) === "outcome_count" },
      {
        name: "a second outcome beside the first refused",
        holds: admits(beside) === "record_invalid",
      },
      {
        name: "an outcome carrying another kind's members refused",
        holds: admits(mixed) === "outcome_count",
      },
      {
        name: "a scorer that throws yields errored, never a pass or a fail",
        holds:
          threw.outcome.kind === "errored" &&
          threw.outcome.cause === "instrument" &&
          threw.outcome.reason.code === "scorer_threw",
      },
      {
        name: "a scorer that throws before its promise yields errored too",
        holds: syncThrew.outcome.kind === "errored",
      },
      { name: "a cancelled call is rejected, never recorded", holds: cancelled === "rejected" },
      {
        name: "a subject without its committed terminal is not scored",
        holds: unsealed === "subject_unsealed",
      },
      {
        name: "a value off the declared scale yields errored",
        holds:
          garbage.outcome.kind === "errored" && garbage.outcome.reason.code === "outcome_invalid",
      },
      {
        name: "a validator and a scorer emit the one record type",
        holds:
          admits(fromValidator) === "ok" &&
          admits(fromScorer) === "ok" &&
          Object.keys(fromValidator).join() === Object.keys(fromScorer).join(),
      },
      { name: "a validator without a pass rule refused", holds: noRule === "pass_rule_missing" },
      {
        name: "a validator without not-scorable handling refused",
        holds: noHandling === "handling_missing",
      },
      { name: "a validator with both admitted", holds: checkValidatorDeclaration(validator).ok },
      {
        name: "no not-scorable handling is a pass",
        holds: !NOT_SCORABLE_HANDLING.some((h) =>
          ["pass", "allow", "scored", "accept"].includes(h),
        ),
      },
    ];
  },
};

const reasons: Scenario = {
  id: "not-scorable-vocabulary",
  async run() {
    const each = NOT_SCORABLE_REASONS.map((e) =>
      admits(record(BINARY, missing(e.value, "cause" in e ? e.cause : "task"), e.qualifier)),
    );
    const k6 = record(BINARY, missing("verifier_timeout", "task"), "K6");
    const e3 = record(BINARY, missing("verifier_timeout", "instrument"), "E3");
    const unqualified = record(BINARY, missing("verifier_timeout", "instrument"));
    const [dk, de] = [digest(k6), digest(e3)];
    return [
      {
        name: "every value admitted with its note",
        holds: each.length === 18 && each.every((c) => c === "ok"),
      },
      {
        name: "a reason outside the domain refused",
        holds: admits(record(BINARY, missing("unknown_cause", "task"))) === "reason_unregistered",
      },
      {
        name: "a spelling two notes declare is not qualified by guess",
        holds:
          qualify(unqualified.outcome) === undefined &&
          admits(unqualified) === "reason_unregistered",
      },
      {
        name: "the K6 and E3 verifier_timeout stay distinct records",
        holds:
          k6.notScorable?.qualifier === "K6" &&
          e3.notScorable?.qualifier === "E3" &&
          dk.ok &&
          de.ok &&
          dk.value !== de.value,
      },
      {
        name: "an E3 reason under another cause refused",
        holds:
          admits(record(BINARY, missing("reward_missing", "infrastructure"))) === "cause_mismatch",
      },
      {
        name: "an outcome reason that is not the qualified reason refused",
        holds:
          admits({ ...k6, notScorable: { value: "inconclusive", qualifier: "K6" } }) ===
          "reason_mismatch",
      },
      {
        name: "a scored outcome with a not-scorable reason refused",
        holds:
          admits({
            ...record(BINARY, scored(BINARY, pass)),
            notScorable: { value: "inconclusive", qualifier: "K6" },
          }) === "reason_unexpected",
      },
    ];
  },
};

const aggregates: Scenario = {
  id: "aggregate-denominators",
  async run() {
    const ok = (d: ScorerDeclaration, v: ScoreValue) => record(d, scored(d, v));
    const trials = [
      trial({
        trial: "t1",
        cause: "subject",
        results: [ok(BINARY, pass), ok(NUMERIC, { kind: "number", value: 0.8 })],
      }),
      trial({
        trial: "t2",
        cause: "subject",
        answered: false,
        results: [ok(BINARY, fail), ok(NUMERIC, { kind: "number", value: 0.2 })],
      }),
      trial({
        trial: "t3",
        cause: "subject",
        results: [
          record(BINARY, missing("reward_missing", "instrument"), "E3"),
          record(NUMERIC, missing("reward_missing", "instrument"), "E3"),
        ],
      }),
      trial({
        trial: "t4",
        cause: "infrastructure",
        attempt: 3,
        results: [ok(BINARY, pass), ok(NUMERIC, { kind: "number", value: 1 })],
      }),
      trial({ trial: "t5", cause: "operator", results: [ok(BINARY, pass)] }),
      trial({
        trial: "t6",
        cause: "subject",
        results: [
          record(BINARY, {
            kind: "errored",
            target: TARGET,
            cause: "instrument",
            reason: { code: "scorer_threw", schema: MEASUREMENT_SCHEMAS.declaration },
          }),
        ],
      }),
      // t7's first attempt ended in infrastructure; only its last attempt counts.
      trial({ trial: "t7", cause: "infrastructure", results: [ok(BINARY, fail)] }),
      trial({ trial: "t7", cause: "subject", attempt: 2, results: [ok(BINARY, pass)] }),
    ];
    const [binary, numeric] = aggregate(trials, DECLARATIONS);
    const none = aggregate([trials[2] as TrialRecord, trials[3] as TrialRecord], DECLARATIONS)[0];
    return [
      {
        name: "per-scorer scored, not-scorable, errored and excluded counts",
        holds:
          [binary?.scored, binary?.notScorable, binary?.errored, binary?.excluded].join() ===
          "3,2,1,1",
      },
      {
        name: "the denominator is the scored results only",
        holds: binary?.denominator === 3 && binary.passed === 2 && binary.passRate === 2 / 3,
      },
      {
        name: "no-answer is counted explicitly, as a scored failure",
        holds: binary?.noAnswer === 1 && numeric?.noAnswer === 1,
      },
      {
        name: "a mean over scored values only, never zero-filled",
        holds: numeric?.scored === 2 && numeric.notScorable === 2 && numeric.mean === 0.5,
      },
      {
        name: "nothing scored gives null statistics, never zero",
        holds:
          none?.scored === 0 &&
          none.denominator === 0 &&
          none.passRate === null &&
          none.mean === null,
      },
    ];
  },
};

const causes: Scenario = {
  id: "trial-cause-policy",
  async run() {
    // One fixture per cause class: its re-runs, then how its trial is graded.
    const reruns = (cause: RunCause) =>
      [1, 2, 3, 4].filter((a) => retryAllowed(DEFAULT_TRIAL_POLICY, cause, a)).length;
    const graded = (cause: RunCause) => {
      const [a] = aggregate(
        [trial({ trial: cause, cause, results: [record(BINARY, scored(BINARY, pass))] })],
        DECLARATIONS,
      );
      return a?.scored ? "score" : a?.excluded ? "excluded" : "not-scorable";
    };
    const shown = RUN_CAUSES.map((c) => `${c}:${reruns(c)}:${graded(c)}`);
    const expected = RUN_CAUSES.map(
      (c) => `${c}:${DEFAULT_TRIAL_POLICY[c].retries}:${DEFAULT_TRIAL_POLICY[c].grade}`,
    );
    const dup = record(BINARY, scored(BINARY, pass));
    return [
      {
        name: "each cause's re-runs and grade applied as declared",
        holds: shown.join() === expected.join(),
      },
      {
        name: "only subject endings are scored, and never re-run",
        holds: shown.filter((s) => s.endsWith(":score")).join() === "subject:0:score",
      },
      {
        name: "a trial with no run.cause@1 cause refused",
        holds:
          code(checkTrial(trial({ trial: "x", cause: "flaky" as RunCause, results: [] }))) ===
          "cause_invalid",
      },
      {
        name: "two results from one scorer refused",
        holds:
          code(checkTrial(trial({ trial: "x", cause: "subject", results: [dup, dup] }))) ===
          "outcome_count",
      },
      {
        name: "an attempt past the re-run cap refused",
        holds:
          code(
            checkTrial(trial({ trial: "x", cause: "infrastructure", attempt: 4, results: [] })),
          ) === "attempt_over_cap",
      },
      { name: "the default policy admitted", holds: checkTrialPolicy(DEFAULT_TRIAL_POLICY).ok },
      {
        name: "a policy that re-runs subject endings refused",
        holds:
          code(
            checkTrialPolicy({ ...DEFAULT_TRIAL_POLICY, subject: { retries: 1, grade: "score" } }),
          ) === "retry_selects",
      },
      {
        name: "a policy missing a cause refused",
        holds:
          code(
            checkTrialPolicy({
              subject: DEFAULT_TRIAL_POLICY.subject,
            } as typeof DEFAULT_TRIAL_POLICY),
          ) === "policy_invalid",
      },
    ];
  },
};

const datasets: Scenario = {
  id: "dataset-versions",
  async run() {
    const seal = (cases: Parameters<typeof sealDataset>[1]) => sealDataset("synthetic", cases);
    const a = seal([
      { source: "case-a", data: { prompt: "add", n: 1 } },
      { data: { prompt: "sub", n: 2 } },
    ]);
    const reordered = seal([
      { source: "case-a", data: { n: 1, prompt: "add" } },
      { data: { n: 2, prompt: "sub" } },
    ]);
    const byte = seal([
      { source: "case-a", data: { prompt: "add", n: 1 } },
      { data: { prompt: "sub", n: 3 } },
    ]);
    if (!a.ok || !reordered.ok || !byte.ok) {
      return [{ name: "the versions seal", holds: false }];
    }
    const [sourced, hashed] = a.value.cases;
    const edited = byte.value.cases;
    const store = createDatasetStore();
    const stored = store.put(a.value);
    const held = store.get(a.value.version);
    let frozen = false;
    try {
      (held?.cases[0]?.data as { n: number }).n = 9;
    } catch {
      frozen = true;
    }
    const tampered = {
      ...a.value,
      cases: [
        { ...(sourced as NonNullable<typeof sourced>), data: { prompt: "add", n: 9 } },
        hashed,
      ],
    };
    const contentHash = digest({ prompt: "sub", n: 2 });
    return [
      {
        name: "one changed byte changes the address",
        holds: byte.value.version !== a.value.version,
      },
      { name: "key order does not", holds: reordered.value.version === a.value.version },
      {
        name: "a durable source id is kept across content edits",
        holds:
          sourced?.case === "case-a" && edited[0]?.case === "case-a" && sourced.basis === "source",
      },
      {
        name: "a case without one takes its content hash",
        holds:
          contentHash.ok &&
          hashed?.case === contentHash.value &&
          hashed.basis === "content" &&
          edited[1]?.case !== hashed.case,
      },
      {
        name: "a stored version is frozen",
        holds:
          stored.ok &&
          frozen &&
          (store.get(a.value.version)?.cases[0]?.data as { n: number }).n === 1,
      },
      {
        name: "a mutation put back under its address refused",
        holds:
          code(store.put(tampered as typeof a.value)) === "version_mismatch" &&
          store.get(a.value.version)?.version === a.value.version,
      },
      {
        name: "a repeated case id refused",
        holds:
          code(
            seal([
              { source: "x", data: 1 },
              { source: "x", data: 2 },
            ]),
          ) === "case_repeated",
      },
      {
        name: "a case whose data is not I-JSON refused, never thrown",
        holds: code(seal([{ data: { run: () => 1 } as never }])) === "case_invalid",
      },
    ];
  },
};

const fixtures: Scenario = {
  id: "benchmark-fixture-format",
  async run() {
    const [first, second] = BENCHMARK.cases;
    const copy = (cases: unknown[]) => ({ ...BENCHMARK, cases });
    const dataset = fixtureDataset(BENCHMARK);
    return [
      {
        name: "the 12 public cases validate against the format",
        holds: BENCHMARK.cases.length === 12 && checkBenchmarkFixture(BENCHMARK).ok,
      },
      {
        name: "they seal as a dataset under their durable source ids",
        holds:
          dataset.ok &&
          dataset.value.cases.map((c) => c.case).join() === BENCHMARK.cases.map((c) => c.id).join(),
      },
      {
        name: "a seeded tamper case validates",
        holds: checkBenchmarkFixture(copy([{ ...first, id: "seeded-tamper", seeded: "tamper" }]))
          .ok,
      },
      {
        name: "a repeated case id refused",
        holds: code(checkBenchmarkFixture(copy([first, first]))) === "case_repeated",
      },
      {
        name: "a protected test file shared with the workspace refused",
        holds:
          code(
            checkBenchmarkFixture(
              copy([{ ...first, files: { ...first?.files, ...first?.tests.files } }]),
            ),
          ) === "protected_file_shared",
      },
      {
        name: "a case without its receipt key refused",
        holds:
          code(
            checkBenchmarkFixture(
              copy([{ ...second, tests: { ...second?.tests, receiptKey: undefined } }]),
            ),
          ) === "fixture_invalid",
      },
      {
        name: "a path leaving the workspace refused",
        holds:
          code(checkBenchmarkFixture(copy([{ ...second, files: { "../escape.ts": "" } }]))) ===
          "fixture_invalid",
      },
    ];
  },
};

const readOnly: Scenario = {
  id: "read-only-measurement",
  async run(f) {
    const snapshot = async (run: RunRef) => {
      const out: string[] = [];
      for await (const e of f.ledger.events(run)) {
        const d = digest(e);
        out.push(d.ok ? d.value : "unhashable");
      }
      return out.join();
    };
    const subject = await subjectRun(f);
    const scoring = { scope: f.config.run.scope, run: "scoring-1" } as RunRef;
    const before = await snapshot(f.config.run);
    const m = measurement(f, scoring);
    const r = await m.score(
      scorerOf(BINARY, async () => scored(BINARY, pass)),
      subject,
    );
    await m.record(r, subject.subject.terminal);
    const appended: string[] = [];
    for await (const e of f.ledger.events(scoring)) {
      appended.push(e.kind);
    }
    let refused = "";
    await appendOwned(f.ledger.sink(scoring), [
      {
        kind: "ledger.run.started",
        schema: { id: "heniochos/ledger/run-started@1", digest: H("a") },
        payload: {},
      },
    ]).catch((e: unknown) => {
      refused = (e as { refusal?: { code: string } }).refusal?.code ?? "";
    });
    let after = 0;
    for await (const _ of f.ledger.events(scoring)) {
      after++;
    }
    const owners = appended.map((k) => kindTable.find((x) => x.kind === k)?.owner);
    return [
      {
        name: "every subject-run record byte-identical after scoring",
        holds: before !== "" && (await snapshot(f.config.run)) === before,
      },
      {
        name: "the score appended to the scoring run only",
        holds: appended.join() === "evals.score.recorded",
      },
      {
        name: "only evals-owned kinds appended",
        holds: owners.length > 0 && owners.every((o) => o === "evals"),
      },
      {
        name: "a run-owned kind from the measurement plane refused",
        holds: refused === "kind_not_owned" && after === 1,
      },
    ];
  },
};

export const EVALS_CASES: readonly Scenario[] = [
  declarations,
  values,
  outcomes,
  reasons,
  aggregates,
  causes,
  datasets,
  fixtures,
  readOnly,
];
