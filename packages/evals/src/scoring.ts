/**
 * Scoring runs (SD-161; ADR-290; REQ-EVAL-306, REQ-EVAL-532, REQ-ARCH-108; E3:484; X1 §9). One
 * scoring run per scoring attempt: a separate top-level run whose header is caused, on every header
 * event's envelope, by the subject run's terminal event, and whose header `correlate` carries the
 * trial's correlate keys. Its first event is `evals.verifier.started`, which states the run class
 * `scoring`, the scorer, the verifier's validated tuple and its own placement; then the verifier's
 * one effect; then exactly one `evals.score.recorded`, judging the subject's terminal, committed in
 * one group with the run's terminal. A subject is scored only once it is sealed, and no score is ever
 * appended to a subject run or to the system stream: `evals` appends only through the scoring run's
 * writer, and the stores refuse the rest (`closed`, `system_kind_required`). The run is opened through
 * the injected `OpenScoringRun`, which a composition binds to the ledger's run creation with its
 * header causes; `evals` imports no `ledger`.
 */
import {
  type CallOptions,
  type EventCorrelation,
  type EventRef,
  type EventSeq,
  type ProducerRef,
  type RecordRef,
  type Refusal,
  RefusedError,
  type Result,
  type RunRef,
  type SchemaRef,
  refusal,
} from "@heniochos/contracts";
import type {
  EvalsVerifierStarted,
  ScoreRecord,
  ScoringSubject,
} from "@heniochos/contracts/measurement";
import type {
  AppendError,
  EventDraft,
  LedgerReader,
  RunHeader,
  RunWriter,
} from "@heniochos/contracts/run";
import { PART } from "./declaration.js";
import { scoreRecordedBody } from "./measure.js";
import { MEASUREMENT_SCHEMAS, checkScoreRecord, instrumentError, scoreRecord } from "./record.js";
import {
  type ExecuteSeams,
  type PrepareSeams,
  type Prepared,
  type RewardFileVerifier,
  type VerifierRun,
  notScorable,
  sealed,
} from "./verifier.js";

/** A scoring run's producers: the ledger's header and terminal, `evals`' records, the verifier's effect and its decision. */
export const SCORING_PRODUCERS: readonly ProducerRef[] = Object.freeze([
  { part: "ledger" },
  { part: "evals" },
  { part: "effects" },
  { part: "authority" },
] as ProducerRef[]);
/** The committed schemas a scoring run's own drafts reference; a test holds each digest equal to its file. */
export const SCORING_SCHEMAS = {
  verifierStarted: {
    id: "heniochos/evals/verifier-started@1",
    digest: "sha256:fa4fcb662938dbd263518f034940da781eb6f8ff87ef601f889d753db497bdd0",
  },
  terminal: {
    id: "heniochos/terminal-outcome@1",
    digest: "sha256:8fc73e879affd1d32c43c5c8a9689f74f36a5a134d66492db545da6d8087f9b4",
  },
} as const satisfies Record<string, SchemaRef>;
/** The most scoring attempts one trial records (`evals.verifier.started`'s `attempt` bound). */
export const MAX_SCORING_ATTEMPTS = 64;

/** Opens a run whose header events carry `causes` as their envelope causes: the ledger's run creation with header causes. */
export type OpenScoringRun = (
  header: RunHeader,
  producers: readonly ProducerRef[],
  causes: readonly RecordRef[],
) => Promise<Result<RunWriter, AppendError>>;
export interface ScoringRunsConfig {
  /** The principal the scoring runs are opened for: the evaluation's, never the subject's. */
  readonly principal: string;
}
export interface ScoringRunsDeps {
  /** Reads the subject's run; nothing is written through it. */
  readonly reader: LedgerReader;
  readonly open: OpenScoringRun;
}
/** The verifier's placement as its admission answers it: its own handle and the two views. */
export type VerifierPlacement = Pick<PrepareSeams, "exec" | "placements">;
/** One attempt's seams: the verifier's reads, and its effect's seams bound to the new scoring run's writer. */
export interface AttemptSeams {
  /** The verifier's reads; with `admit`, its handle and views are the admission's, so they may be left out here. */
  readonly prepare: Omit<PrepareSeams, keyof VerifierPlacement> & Partial<VerifierPlacement>;
  readonly bind: (writer: RunWriter) => ExecuteSeams;
  /**
   * Admits the verifier under the opened scoring run (T94i, form (a)): given, the scoring run is opened
   * before `prepare`, and this answers the verifier's handle and both views from that run's writer; a
   * refusal is not-scorable `sandbox_unavailable` on the opened run. Without it, the order is T91's.
   */
  readonly admit?: (
    writer: RunWriter,
    options?: CallOptions,
  ) => Promise<Result<VerifierPlacement, Refusal>>;
}
/** One scoring attempt as recorded: its scoring run, its number, the score and the trial's new entry. */
export interface ScoringAttempt {
  readonly run: RunRef;
  readonly attempt: number;
  readonly record: ScoreRecord;
  readonly verifier: VerifierRun;
  /** `evals.verifier.started`, absent when the verifier was settled before it started. */
  readonly started?: EventRef;
  readonly score: EventRef;
  /** The trial's `scoring` entry for this run (REQ-ARCH-108). */
  readonly scoring: { readonly run: RunRef; readonly causedBy: EventRef };
}
export interface ScoringRuns {
  /** One scoring attempt over a sealed subject: a new scoring run, the verifier, its score and the run's terminal. */
  attempt(
    subject: ScoringSubject,
    verifier: RewardFileVerifier,
    seams: AttemptSeams,
    options?: CallOptions,
  ): Promise<ScoringAttempt>;
}

const refuse = (code: string, reason: string, path: readonly (string | number)[]): never => {
  throw new RefusedError(PART, refusal(code, reason, path));
};
const refOf = (run: RunRef, seq: number, hash: EventRef["hash"]): EventRef =>
  ({ run, seq, hash }) as EventRef;

/** `createScoringRuns`: a missing seam refuses `seam_missing`; a configuration without a principal refuses `config_invalid`. */
export function createScoringRuns(config: ScoringRunsConfig, deps: ScoringRunsDeps): ScoringRuns {
  if (typeof config?.principal !== "string" || config.principal.length === 0) {
    refuse("config_invalid", "a scoring run is opened for a principal", ["principal"]);
  }
  for (const seam of ["reader", "open"] as const) {
    if (typeof deps?.[seam] !== (seam === "open" ? "function" : "object")) {
      refuse("seam_missing", `the ${seam} seam is required`, ["deps", seam]);
    }
  }
  return {
    async attempt(subject, verifier, seams, options = {}) {
      const terminal = subject.subject.terminal;
      // REQ-EVAL-532: only a sealed subject is scored, and nothing is opened before it is.
      if (!(await sealed(deps.reader, terminal, options))) {
        refuse("subject_unsealed", "a scoring run starts only after the subject is sealed", [
          "subject",
          "terminal",
        ]);
      }
      if (
        subject.trial.subject.run !== terminal.run.run ||
        subject.subject.run.run !== terminal.run.run
      ) {
        refuse("trial_mismatch", "the trial's subject run is the run whose terminal is judged", [
          "trial",
          "subject",
        ]);
      }
      const attempt = subject.trial.scoring.length + 1;
      if (attempt > MAX_SCORING_ATTEMPTS) {
        refuse("bounds_exceeded", "a trial records at most 64 scoring attempts", [
          "trial",
          "scoring",
        ]);
      }
      // T91's order prepares the verifier before its run opens. With `admit`, the run opens first, and
      // its admission answers the verifier's handle and views; a refusal settles `sandbox_unavailable`.
      const { admit, prepare: given } = seams;
      if (!admit && !(given.exec && given.placements)) {
        refuse("seam_missing", "the verifier's handle and views, or its admission", [
          "seams",
          "admit",
        ]);
      }
      const readied = async (s: PrepareSeams) => ({
        prepare: s,
        prepared: await verifier.prepare(subject, s, options),
      });
      const admitted = async (
        writer: RunWriter,
      ): Promise<{ prepare?: PrepareSeams; prepared: Prepared }> => {
        const a = await (admit as NonNullable<AttemptSeams["admit"]>)(writer, options);
        if (a.ok) {
          return readied({ ...given, ...a.value });
        }
        const none = notScorable(subject, "sandbox_unavailable", "E3");
        return { prepared: { kind: "settled", run: { executed: false, staged: [], ...none } } };
      };
      const early = admit ? undefined : await readied(given as PrepareSeams);
      let created: { conversation?: unknown } | undefined;
      let correlate: EventCorrelation | undefined;
      for await (const e of deps.reader.events(terminal.run, {
        ...options,
        until: 1 as EventSeq,
      })) {
        created = e.payload as { conversation?: unknown };
        correlate = e.correlate;
      }
      if (typeof created?.conversation !== "string") {
        return refuse("subject_unsealed", "the subject run's header is readable", [
          "subject",
          "run",
        ]);
      }
      // REQ-EVAL-306: the header is caused by the subject's terminal and carries the trial's correlate keys.
      const cause: RecordRef = {
        stream: { kind: "run", ref: terminal.run },
        seq: terminal.seq,
        hash: terminal.hash,
      };
      const header = {
        conversation: created.conversation,
        principal: config.principal,
        participantClass: "native",
        correlate: { ...correlate, trial: subject.trial.trial },
        start: "started",
      } as RunHeader;
      const opened = await deps.open(header, SCORING_PRODUCERS, [cause]);
      if (!opened.ok) {
        return refuse(
          "scoring_run_refused",
          `the scoring run was not opened: ${opened.error.code}`,
          ["open"],
        );
      }
      const writer = opened.value;
      const { prepare, prepared } = early ?? (await admitted(writer));
      let started: EventRef | undefined;
      let run: VerifierRun;
      if (prepared.kind === "ready" && prepare) {
        const { placement, profile } = prepare.placements.verifier;
        const body: EvalsVerifierStarted = {
          subject: terminal,
          trial: subject.trial.trial,
          attempt,
          runClass: "scoring",
          scorer: verifier.config.declaration.scorer,
          declaration: verifier.address,
          verifier: {
            contract: verifier.config.spec.contract,
            kind: verifier.config.spec.kind,
            instrument: verifier.config.instrument,
          },
          mode: "separate",
          placement: placement as EvalsVerifierStarted["placement"],
          profile,
          network: "none",
          artifacts: prepared.staged.map((f) => ({ index: f.index, digest: f.digest })),
        };
        const r = await writer.append(
          [
            {
              kind: "evals.verifier.started",
              schema: SCORING_SCHEMAS.verifierStarted,
              causes: [cause],
              payload: body,
            } as EventDraft,
          ],
          options,
        );
        started = refOf(writer.run, r.last, r.head.hash);
        run = await verifier.execute(prepared, { ...prepare, ...seams.bind(writer) }, options);
      } else {
        // Settled before it started: `prepare`'s answer, or the refused admission's (which has no seams).
        run = (prepared as Extract<Prepared, { kind: "settled" }>).run;
      }
      // REQ-EVAL-117: the record is admitted before it is appended; an inadmissible one is an instrument error.
      const declaration = verifier.config.declaration;
      const candidate = scoreRecord(declaration, verifier.address, run.outcome, run.qualifier);
      const record = checkScoreRecord(candidate, [declaration]).ok
        ? candidate
        : scoreRecord(
            declaration,
            verifier.address,
            instrumentError(subject.case, "outcome_invalid"),
          );
      const scored = scoreRecordedBody(record, terminal);
      if (!scored.ok) {
        throw new RefusedError(PART, scored.error);
      }
      const r = await writer.append(
        [
          {
            kind: "evals.score.recorded",
            schema: MEASUREMENT_SCHEMAS.scoreRecorded,
            causes: [cause],
            payload: scored.value,
          } as EventDraft,
          {
            kind: "ledger.run.completed",
            schema: SCORING_SCHEMAS.terminal,
            payload: {
              kind: "completed",
              reason: "submitted",
              cause: "subject",
              verification: { required: false, status: "not-run" },
            },
          } as EventDraft,
        ],
        options,
      );
      let score: EventRef | undefined;
      for await (const e of deps.reader.events(writer.run, {
        after: (r.first - 1) as EventSeq,
        until: r.first,
      })) {
        score = refOf(writer.run, e.seq, e.hash);
      }
      return {
        run: writer.run,
        attempt,
        record,
        verifier: run,
        ...(started ? { started } : {}),
        score:
          score ?? refuse("scoring_run_refused", "the score is read back from its run", ["score"]),
        scoring: { run: writer.run, causedBy: terminal },
      };
    },
  };
}
