/**
 * Read-only measurement (SD-159; ADR-281; REQ-ARCH-116; A3:762). The measurement plane reads run
 * events through `LedgerReader`, never modifies one, and appends only kinds whose registered owner
 * is `evals` (T5's kind table; T21's registry refuses the rest at append under the `evals`
 * producer). `score` resolves the scorer's declaration, confirms the subject's terminal event,
 * runs the scorer once and records its result, an instrument that throws or returns no outcome
 * being `errored`; `record` appends the score record as `evals.score.recorded` through the
 * scoring run's sink.
 */
import {
  type CallOptions,
  type Digest,
  type EventRef,
  type Refusal,
  RefusedError,
  type Result,
  err,
  kindTable,
  ok,
  refusal,
  requireSeams,
  unwrap,
  validateConfig,
} from "@heniochos/contracts";
import type {
  EvalsScoreRecorded,
  NotScorableReason,
  ScoreRecord,
  ScoreValue,
  Scorer,
  ScorerDeclaration,
  ScoringSubject,
} from "@heniochos/contracts/measurement";
import type { AppendReceipt, EventDraft, EventSink, LedgerReader } from "@heniochos/contracts/run";
import { PART, checkDeclaration, declarationDigest, declares } from "./declaration.js";
import { MEASUREMENT_SCHEMAS, checkScoreRecord, instrumentError, scoreRecord } from "./record.js";

export interface MeasurementConfig {
  /** The declarations the scorers' records reference. */
  readonly declarations: readonly ScorerDeclaration[];
}
export interface MeasurementDeps {
  /** Reads the subject's run; the measurement never writes through it. */
  readonly reader: LedgerReader;
  /** The scoring run's sink, the only place a score is appended. */
  readonly sink: EventSink;
}
export interface Measurement {
  /** Scores a frozen subject with `scorer`; `qualifier` names the note of a reason two notes spell. */
  score(
    scorer: Scorer,
    subject: ScoringSubject,
    options?: CallOptions & { readonly qualifier?: NotScorableReason["qualifier"] },
  ): Promise<ScoreRecord>;
  /** Admits `record` against the configured declarations. */
  check(record: ScoreRecord): Result<ScoreRecord, Refusal>;
  /** Appends `record`, as the judgement of the subject terminal `target`, as `evals.score.recorded`. */
  record(record: ScoreRecord, target: EventRef, options?: CallOptions): Promise<AppendReceipt>;
}

const SCORE_RECORDED = "evals.score.recorded";
const CONFIG_SCHEMA = {
  type: "object",
  required: ["declarations"],
  additionalProperties: false,
  properties: { declarations: { type: "array", minItems: 1, items: { type: "object" } } },
} as const;

/** Whether `kind` is a registered kind whose owner is `evals`. */
const owned = (kind: string): boolean => kindTable.some((k) => k.kind === kind && k.owner === PART);

/** Appends `group` through `sink` only when every draft's kind is a registered `evals` kind. */
export async function appendOwned(
  sink: EventSink,
  group: readonly EventDraft[],
  options?: CallOptions,
): Promise<AppendReceipt> {
  const foreign = group.findIndex((d) => !owned(d.kind));
  if (foreign >= 0) {
    throw new RefusedError(
      PART,
      refusal("kind_not_owned", "the measurement plane appends only its own kinds", [
        "group",
        foreign,
        "kind",
      ]),
    );
  }
  return sink.append(group, options);
}

/** `record`'s `evals.score.recorded` body, judging `target`. */
export function scoreRecordedBody(
  record: ScoreRecord,
  target: EventRef,
): Result<EvalsScoreRecorded, Refusal> {
  const head = { target, scorer: record.scorer, declaration: record.declaration };
  const o = record.outcome;
  if (o.kind === "scored") {
    return o.evidence.length > 8
      ? err(
          refusal("evidence_over_cap", "a score event references at most 8 evidence records", [
            "outcome",
            "evidence",
          ]),
        )
      : ok({
          ...head,
          outcome: "scored",
          value: o.raw as ScoreValue,
          scale: o.scale,
          evidence: [...o.evidence],
        });
  }
  const { detailsRef, ...error } = o.reason;
  return ok({
    ...head,
    outcome: o.kind,
    cause: o.cause,
    ...(o.kind === "not-scorable" && record.notScorable
      ? { notScorable: record.notScorable }
      : { error }),
    ...(detailsRef ? { details: detailsRef } : {}),
    evidence: [],
  });
}

/** The read-only measurement over the subject's reader and the scoring run's sink. */
export function createMeasurement(config: MeasurementConfig, deps: MeasurementDeps): Measurement {
  const c = validateConfig<MeasurementConfig>(PART, CONFIG_SCHEMA, config);
  requireSeams(PART, deps, ["reader", "sink"]);
  const declared: { readonly declaration: ScorerDeclaration; readonly address: Digest }[] = [];
  for (const [i, d] of c.declarations.entries()) {
    const checked = checkDeclaration(d);
    if (!checked.ok) {
      throw new RefusedError(PART, {
        ...checked.error,
        path: ["declarations", i, ...(checked.error.path ?? [])],
      });
    }
    declared.push({ declaration: d, address: unwrap(declarationDigest(d), PART) });
  }
  const declarations = declared.map((d) => d.declaration);
  const check = (record: ScoreRecord) => checkScoreRecord(record, declarations);
  return {
    check,
    async score(scorer, subject, options = {}) {
      const ref = { id: scorer.identity.kind, version: scorer.identity.version };
      const entry = declared.find((d) => declares(d.declaration, ref));
      if (!entry) {
        throw new RefusedError(
          PART,
          refusal("declaration_unresolved", "a scorer is scored only under its declaration", [
            "scorer",
          ]),
        );
      }
      const { qualifier, ...call } = options;
      if (!(await deps.reader.get(subject.subject.terminal, call))) {
        throw new RefusedError(
          PART,
          refusal("subject_unsealed", "only a subject with a committed terminal event is scored", [
            "subject",
            "terminal",
          ]),
        );
      }
      // A scorer that throws is an instrument error; a cancelled call stays the caller's.
      const outcome = await Promise.resolve()
        .then(() => scorer.score(subject, call))
        .catch((e: unknown) => {
          if (call.signal?.aborted) {
            throw e;
          }
          return instrumentError(subject.case, "scorer_threw");
        });
      const record = scoreRecord(entry.declaration, entry.address, outcome, qualifier);
      return check(record).ok
        ? record
        : scoreRecord(
            entry.declaration,
            entry.address,
            instrumentError(subject.case, "outcome_invalid"),
          );
    },
    async record(record, target, options) {
      const admitted = check(record);
      const body = admitted.ok ? scoreRecordedBody(record, target) : admitted;
      if (!body.ok) {
        throw new RefusedError(PART, body.error);
      }
      const cause = {
        stream: { kind: "run", ref: target.run },
        seq: target.seq,
        hash: target.hash,
      } as const;
      const draft: EventDraft = {
        kind: SCORE_RECORDED,
        schema: MEASUREMENT_SCHEMAS.scoreRecorded,
        causes: [cause],
        payload: body.value,
      };
      return appendOwned(deps.sink, [draft], options);
    },
  };
}
