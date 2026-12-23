/**
 * The C0 eval runner, `local-task` (SD-163; ADR-291; REQ-ARCH-1501's runner, REQ-EVAL-506; spec
 * §11.2). The C0 slice of REQ-EVAL-310, with no imported environments: it walks one
 * content-addressed dataset version over K replicates, and gives each trial its identity (case,
 * replicate, cell). Each attempt's subject runs through the injected in-process `Engine`, with the
 * case's instruction only; the runner then reads the subject's terminal from the committed records,
 * waking on the injected hint and never sleeping. A subject ending whose cause the trial policy
 * re-runs starts the next attempt; the final attempt is scored by T91's `createScoringRuns` in a
 * separate scoring run once it is sealed. Each trial's score is read back from its scoring run, and
 * the aggregate is computed from those records by T86's denominator rule, never from P-eval rows.
 * Dataset content reaches the store only as the subject's task, captured and keyed in the subject's
 * erasure scope at its first write (a task that is not is refused), and as the verifier's own
 * captures; the protected tests go to the verifier's instrument seam only. The report carries
 * identities, digests and positions, never content. `evals` imports no kernel.
 */
import {
  type CallOptions,
  type ContentRef,
  type Digest,
  type EventRef,
  type EventSeq,
  type ImmutableRef,
  type JsonSchema,
  RUN_OUTCOMES,
  RefusedError,
  type RunRef,
  digest,
  refusal,
  requireSeams,
  unwrap,
  validateConfig,
} from "@heniochos/contracts";
import { type Engine, type EngineClient, engineClient } from "@heniochos/contracts/engine";
import type {
  EvalsScoreRecorded,
  EvalsVerifierStarted,
  ScoreRecord,
  ScorerDeclaration,
  ScoringSubject,
} from "@heniochos/contracts/measurement";
import { RUN_CAUSES, type LedgerReader, type RunCause } from "@heniochos/contracts/run";
import { type ScorerAggregate, aggregate } from "./aggregate.js";
import {
  BENCHMARK_FIXTURE_SCHEMA,
  BENCHMARK_FIXTURE_SCHEMA_ID,
  type CaseRecord,
  type DatasetStore,
} from "./dataset.js";
import { PART, declares } from "./declaration.js";
import { type ClosureTrial, type IdentityClosure, identityClosure } from "./identity.js";
import { MEASUREMENT_SCHEMAS } from "./record.js";
import {
  type AttemptSeams,
  type OpenScoringRun,
  type ScoringAttempt,
  createScoringRuns,
} from "./scoring.js";
import {
  DEFAULT_TRIAL_POLICY,
  type TrialPolicy,
  type TrialRecord,
  checkTrialPolicy,
  retryAllowed,
} from "./trial.js";
import type { RewardFileVerifier } from "./verifier.js";

/** The one C0 runner (REQ-ARCH-1501's `runner: 'local-task'`); imported environments are C1. */
export const LOCAL_TASK_RUNNER = "local-task" as const;
/** C0 bounds: the most replicates one run walks. */
export const RUNNER_LIMITS = Object.freeze({ replicates: 64 });

export interface LocalTaskConfig {
  readonly runner: typeof LOCAL_TASK_RUNNER;
  /** The experiment and cell every trial of the run belongs to. */
  readonly experiment: string;
  readonly cell: string;
  /** K: each case runs this many times, from replicate 1. */
  readonly replicates: number;
  /** The subject's definition, as `runs/start` names it. */
  readonly definition: { readonly digest: Digest } | { readonly tag: string };
  /** The principal the scoring runs are opened for: the evaluation's, never the subject's. */
  readonly principal: string;
  /** The per-cause re-run and grade policy (default T86's `DEFAULT_TRIAL_POLICY`). */
  readonly policy?: TrialPolicy;
}
/** A trial's identity: its case, replicate and cell, and the id derived from them. */
export interface TrialIdentity {
  readonly trial: string;
  readonly experiment: string;
  readonly cell: string;
  readonly case: string;
  readonly replicate: number;
}
export interface LocalTaskDeps {
  /** The in-process engine every subject runs through; the runner holds no kernel. */
  readonly engine: Engine;
  /**
   * Yields the evaluation's credential when the runner binds the engine, at its first subject start:
   * a function, so the factory looks nothing up and holds no bare value.
   */
  readonly credential: () => unknown;
  /** Reads the subject and scoring runs; nothing is written through it. */
  readonly reader: LedgerReader;
  /** A hint that resolves once `run`'s committed head may have passed `after`; never an answer. */
  readonly wake: (run: RunRef, after: number, options?: CallOptions) => Promise<void>;
  readonly datasets: Pick<DatasetStore, "get">;
  /** Opens each scoring run with its header causes (T91's seam). */
  readonly open: OpenScoringRun;
  /** The case's verifier: its validated instrument tuple and its scorer's declaration. */
  readonly verifier: (record: CaseRecord) => RewardFileVerifier;
  /** One scored attempt's seams, bound by the composition to the trial's placements. */
  readonly seams: (trial: TrialIdentity, subject: ScoringSubject) => AttemptSeams;
  /**
   * The scoring run the store already holds for the subject's terminal and trial, asked before a
   * new one is opened (FIX.18; ADR-433): answered, the trial is not scored again and its score is
   * read back from that run, whose header the terminal caused and whose score judges it, else
   * `score_unreadable`. Absent, or answering none, the trial is scored in a new scoring run.
   */
  readonly scored?: (subject: ScoringSubject, options?: CallOptions) => Promise<RunRef | undefined>;
}
/** One subject attempt: its run, its committed terminal and that terminal's cause. */
export interface SubjectAttempt {
  readonly attempt: number;
  readonly run: RunRef;
  readonly terminal: EventRef;
  readonly cause: RunCause;
  /** Whether the subject gave an answer: its run completed. */
  readonly answered: boolean;
}
export interface LocalTrial {
  readonly identity: TrialIdentity;
  readonly caseDigest: Digest;
  /** Every subject attempt in order; the last one is scored. */
  readonly attempts: readonly SubjectAttempt[];
  readonly scoring: ScoringAttempt;
  /** The trial as T86 aggregates it, its one result read back from the scoring run. */
  readonly record: TrialRecord;
}
export interface LocalTaskReport {
  readonly runner: typeof LOCAL_TASK_RUNNER;
  readonly dataset: { readonly dataset: string; readonly version: Digest };
  readonly trials: readonly LocalTrial[];
  /** Per scorer, computed from the stored score records. */
  readonly aggregate: readonly ScorerAggregate[];
  readonly closure: IdentityClosure;
}
export interface LocalTaskRunner {
  readonly config: LocalTaskConfig;
  /** Runs every case of `version` K times and scores each trial's final attempt. */
  run(version: Digest, options?: CallOptions): Promise<LocalTaskReport>;
}

const ID = { type: "string", pattern: "^[A-Za-z0-9][A-Za-z0-9._~:-]{0,63}$" };
/** An object of exactly one member, `key`. */
const only = (key: string, schema: JsonSchema): JsonSchema => ({
  type: "object",
  additionalProperties: false,
  required: [key],
  properties: { [key]: schema },
});
const CONFIG_SCHEMA: JsonSchema = {
  type: "object",
  additionalProperties: false,
  required: ["runner", "experiment", "cell", "replicates", "definition", "principal"],
  properties: {
    runner: { const: LOCAL_TASK_RUNNER },
    experiment: ID,
    cell: ID,
    replicates: { type: "integer", minimum: 1, maximum: RUNNER_LIMITS.replicates },
    definition: {
      oneOf: [
        only("digest", { type: "string", pattern: "^sha256:[0-9a-f]{64}$" }),
        only("tag", { type: "string", minLength: 1, maxLength: 128 }),
      ],
    },
    principal: ID,
    policy: { type: "object" },
  },
};
const SEAMS = [
  "engine",
  "credential",
  "reader",
  "wake",
  "datasets",
  "open",
  "verifier",
  "seams",
] as const;
const TERMINALS: readonly string[] = RUN_OUTCOMES.map((o) => `ledger.run.${o}`);

const refuse = (code: string, reason: string, path: readonly (string | number)[]): never => {
  throw new RefusedError(PART, refusal(code, reason, path));
};
const isCause = (v: unknown): v is RunCause => (RUN_CAUSES as readonly unknown[]).includes(v);
/** Whether `a` and `b` name one store. */
const sameStore = (a: RunRef["scope"] | undefined, b: RunRef["scope"]): boolean =>
  a?.deployment === b.deployment &&
  a.tenant === b.tenant &&
  a.store === b.store &&
  a.storeEpoch === b.storeEpoch;
/** Whether `ref` is keyed content of `run`'s store: captured and sealed, never inline or structural. */
const isKeyed = (ref: ContentRef | undefined, run: RunRef): boolean =>
  ref?.digestDomain === "keyed-content@1" &&
  typeof ref.digest === "string" &&
  ref.digest.startsWith("hmac-sha256:") &&
  sameStore(ref.origin, run.scope);

/** A trial's id: a digest of its experiment, cell, case and replicate, so one trial keeps one id. */
export function trialId(identity: Omit<TrialIdentity, "trial">): string {
  const { experiment, cell, replicate } = identity;
  const address = unwrap(digest({ experiment, cell, case: identity.case, replicate }), PART);
  return `trial-${address.slice("sha256:".length, "sha256:".length + 32)}`;
}

let caseSchema: ImmutableRef["schema"] | undefined;
/** A case as a score's target: its digest, under the benchmark-fixture format it was sealed from. */
function caseRef(record: CaseRecord): ImmutableRef {
  caseSchema ??= {
    id: BENCHMARK_FIXTURE_SCHEMA_ID,
    digest: unwrap(digest(BENCHMARK_FIXTURE_SCHEMA), PART),
  };
  return { schema: caseSchema, digest: record.digest };
}

/** The subject's task: the case's instruction alone, never its protected tests. */
function taskOf(record: CaseRecord, at: number): string {
  const data = record.data as { readonly instruction?: unknown } | null;
  const instruction = typeof data === "object" ? data?.instruction : undefined;
  return typeof instruction === "string" && instruction.length > 0
    ? instruction
    : refuse("case_invalid", "a case gives its subject an instruction", ["cases", at, "data"]);
}

/** A stored `evals.score.recorded` body as T86's record, targeting `target`. */
function recordOf(body: EvalsScoreRecorded, target: ImmutableRef): ScoreRecord {
  const { scorer, declaration } = body;
  if (body.outcome === "scored") {
    const { scale, value: raw, evidence } = body;
    const outcome = { kind: "scored", target, scale, raw, evidence };
    return { scorer, declaration, outcome: outcome as ScoreRecord["outcome"] };
  }
  const reason = body.notScorable
    ? { code: body.notScorable.value, schema: MEASUREMENT_SCHEMAS.notScorable }
    : body.error;
  const outcome = { kind: body.outcome, target, cause: body.cause, reason };
  return {
    scorer,
    declaration,
    ...(body.notScorable ? { notScorable: body.notScorable } : {}),
    outcome: outcome as ScoreRecord["outcome"],
  };
}

/** `createLocalTaskRunner`: an invalid configuration refuses `config_invalid`, a missing seam `seam_missing`. */
export function createLocalTaskRunner(
  config: LocalTaskConfig,
  deps: LocalTaskDeps,
): LocalTaskRunner {
  const c = validateConfig<LocalTaskConfig>(PART, CONFIG_SCHEMA, config);
  requireSeams(PART, deps, [...SEAMS]);
  const policy = c.policy ?? DEFAULT_TRIAL_POLICY;
  const checked = checkTrialPolicy(policy);
  if (!checked.ok) {
    throw new RefusedError(PART, {
      ...checked.error,
      path: ["config", "policy", ...(checked.error.path ?? [])],
    });
  }
  // The engine is bound at the first subject start, never while the factory runs (T92 ruling 2).
  let client: EngineClient | undefined;
  const bound = () => (client ??= engineClient(deps.engine.bind(deps.credential())));
  const scoring = createScoringRuns({ principal: c.principal }, deps);
  const { reader } = deps;

  /** Starts one attempt's subject through the engine and answers its run. */
  async function start(identity: TrialIdentity, task: string, attempt: number, o: CallOptions) {
    const params = {
      operationId: `${identity.trial}.${attempt}`,
      definition: c.definition,
      task: { parts: [{ kind: "text" as const, text: task }] },
    };
    const reply = await bound().runs.start(params, o);
    if (reply.kind === "error") {
      return refuse("subject_not_started", `the engine answered ${reply.error.code}`, ["engine"]);
    }
    const answer = reply.value;
    if (answer.class !== "success") {
      const why = `the engine answered ${answer.class}: ${answer.refusal.code}`;
      return refuse("subject_not_started", why, ["engine"]);
    }
    const run = (answer.receipt.result as { readonly run?: RunRef }).run;
    return run && typeof run.run === "string" && sameStore(run.scope, reader.scope)
      ? run
      : refuse("subject_not_started", "the engine's receipt names no run of this store", ["run"]);
  }

  /** Refuses a subject whose header did not capture its task as keyed content (REQ-EVAL-506). */
  async function checkCustody(run: RunRef, o: CallOptions): Promise<void> {
    for await (const e of reader.events(run, { ...o, until: 1 as EventSeq })) {
      const task = (e.payload as { readonly task?: ContentRef } | null)?.task;
      if (e.kind === "ledger.run.created" && isKeyed(task, run)) {
        return;
      }
    }
    refuse("task_not_in_custody", "the subject's task is captured as keyed content", ["task"]);
  }

  /** Attempt `attempt`'s subject, once its terminal is committed: read from the records after each wake-up. */
  async function ended(run: RunRef, attempt: number, o: CallOptions): Promise<SubjectAttempt> {
    let read = 0;
    for (;;) {
      o.signal?.throwIfAborted();
      const head = await reader.head(run, o);
      const range = {
        ...o,
        after: read as EventSeq,
        until: head.seq as EventSeq,
        kinds: TERMINALS,
      };
      for await (const e of reader.events(run, range)) {
        const cause = (e.payload as { readonly cause?: unknown } | null)?.cause;
        return {
          attempt,
          run,
          terminal: { run, seq: e.seq, hash: e.hash } as EventRef,
          cause: isCause(cause) ? cause : "unknown",
          answered: e.kind === "ledger.run.completed",
        };
      }
      read = head.seq;
      await deps.wake(run, read, o);
    }
  }

  /**
   * An earlier engine's scoring attempt of `subject`, read from its run (FIX.18; ADR-433): its
   * header caused by the subject's terminal, and its one score judging that terminal. The
   * verifier's run is what the records hold: its staged artifacts, and executed once it started.
   */
  async function recorded(run: RunRef, subject: ScoringSubject, o: CallOptions) {
    const { terminal } = subject.subject;
    const judges = (at: RunRef | undefined, r: { readonly seq: number; readonly hash: unknown }) =>
      at?.run === terminal.run.run && r.seq === terminal.seq && r.hash === terminal.hash;
    let caused = false;
    let started: { readonly ref: EventRef; readonly body: EvalsVerifierStarted } | undefined;
    let score: { readonly ref: EventRef; readonly body: EvalsScoreRecorded } | undefined;
    for await (const e of reader.events(run, o)) {
      const ref = { run, seq: e.seq, hash: e.hash } as EventRef;
      if (e.kind === "ledger.run.created") {
        caused = (e.causes ?? []).some((c) => judges(c.stream.ref as RunRef, c));
      } else if (e.kind === "evals.verifier.started") {
        started = { ref, body: e.payload as EvalsVerifierStarted };
      } else if (e.kind === "evals.score.recorded") {
        score = { ref, body: e.payload as EvalsScoreRecorded };
      }
    }
    if (!caused || !score || !judges(score.body.target.run, score.body.target)) {
      return refuse("score_unreadable", "an earlier score judges the trial's terminal in its run", [
        "scoring",
      ]);
    }
    const record = recordOf(score.body, subject.case);
    const qualifier = record.notScorable?.qualifier;
    const attempt: ScoringAttempt = {
      run,
      attempt: started?.body.attempt ?? 1,
      record,
      verifier: {
        outcome: record.outcome,
        ...(qualifier ? { qualifier } : {}),
        executed: started !== undefined,
        staged: started?.body.artifacts ?? [],
      },
      ...(started ? { started: started.ref } : {}),
      score: score.ref,
      scoring: { run, causedBy: terminal },
    };
    return attempt;
  }

  /** One trial: its attempts, re-run while the policy allows, then the last one scored. */
  async function trial(identity: TrialIdentity, record: CaseRecord, at: number, o: CallOptions) {
    const task = taskOf(record, at);
    const attempts: SubjectAttempt[] = [];
    let last: SubjectAttempt | undefined;
    while (!last || retryAllowed(policy, last.cause, last.attempt)) {
      const run = await start(identity, task, attempts.length + 1, o);
      await checkCustody(run, o);
      last = await ended(run, attempts.length + 1, o);
      attempts.push(last);
    }
    // The subject was ended before it is judged; `attempt` refuses an unsealed one.
    const subject = {
      trial: { scope: reader.scope, trial: identity.trial, subject: last.run, scoring: [] },
      case: caseRef(record),
      subject: { run: last.run, terminal: last.terminal },
      evidence: [],
    } as unknown as ScoringSubject;
    const verifier = deps.verifier(record);
    const earlier = await deps.scored?.(subject, o);
    const scored = earlier
      ? await recorded(earlier, subject, o)
      : await scoring.attempt(subject, verifier, deps.seams(identity, subject), o);
    const stored = await reader.get(scored.score, o);
    if (stored?.kind !== "evals.score.recorded") {
      return refuse("score_unreadable", "a trial's score is read back from its scoring run", [
        "scoring",
      ]);
    }
    const result = recordOf(stored.payload as EvalsScoreRecorded, subject.case);
    const trialRecord: TrialRecord = {
      trial: identity.trial,
      case: identity.case,
      replicate: identity.replicate,
      attempt: last.attempt,
      cause: last.cause,
      answered: last.answered,
      results: [result],
    };
    return {
      local: {
        identity,
        caseDigest: record.digest,
        attempts,
        scoring: scored,
        record: trialRecord,
      },
      declaration: verifier.config.declaration,
    };
  }

  return {
    config: c,
    async run(version, options = {}) {
      const dataset = deps.datasets.get(version);
      if (!dataset) {
        return refuse("version_unknown", "the runner walks a stored dataset version", ["version"]);
      }
      const trials: LocalTrial[] = [];
      const declarations: ScorerDeclaration[] = [];
      for (const [at, record] of dataset.cases.entries()) {
        for (let replicate = 1; replicate <= c.replicates; replicate++) {
          const base = { experiment: c.experiment, cell: c.cell, case: record.case, replicate };
          const done = await trial({ ...base, trial: trialId(base) }, record, at, options);
          trials.push(done.local);
          if (!declarations.some((d) => declares(d, done.declaration.scorer))) {
            declarations.push(done.declaration);
          }
        }
      }
      const closureTrials: ClosureTrial[] = trials.map((t) => ({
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
      }));
      const closure = await identityClosure(
        {
          scope: reader.scope,
          experiment: c.experiment,
          cell: c.cell,
          dataset: { dataset: dataset.dataset, version: dataset.version, cases: dataset.cases },
          declarations,
          trials: closureTrials,
        },
        reader,
        options,
      );
      return {
        runner: LOCAL_TASK_RUNNER,
        dataset: { dataset: dataset.dataset, version: dataset.version },
        trials,
        aggregate: aggregate(
          trials.map((t) => t.record),
          declarations,
          policy,
        ),
        closure,
      };
    },
  };
}
