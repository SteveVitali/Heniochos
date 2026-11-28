/**
 * The C0 identity closure (SD-163; ADR-291; REQ-EVAL-501's C0 slice; E4 §3.2, E4:560). It binds one
 * local-task run's canonical identities: the store (tenant and store), the runner, the experiment,
 * the cell, the dataset version and its cases by digest, each scorer with its declaration's digest,
 * each trial with its case and replicate, each attempt with its subject run and the run it re-runs,
 * and each scoring run with the subject terminal that caused it and its score's position. Every
 * source run gets one committed cut: its position and head hash, `closed` with its terminal, or a
 * declared `prefix` with none. It is E4 §3.2's identities section at C0; the rest of the bundle
 * (signing, the chain start, the resolved-execution, supply, model-path, accounting, promotion and
 * maturity sections) is the C1 capsule. It holds identities, digests and positions only: no content,
 * key or credential. Named a closure, after E4 §3.2's heading, because a bare "manifest" is a banned
 * glossary form.
 */
import {
  type CallOptions,
  type Digest,
  type EventRef,
  type Issue,
  type JsonSchema,
  RUN_OUTCOMES,
  type Refusal,
  RefusedError,
  type Result,
  type RunRef,
  type StoreScope,
  checkIJson,
  err,
  ok,
  refusal,
  unwrap,
  validator,
} from "@heniochos/contracts";
import type { ScorerDeclaration, ScorerRef } from "@heniochos/contracts/measurement";
import { RUN_CAUSES, type LedgerReader, type RunCause } from "@heniochos/contracts/run";
import { PART, declarationDigest } from "./declaration.js";
import { MAX_RETRIES } from "./trial.js";

export const IDENTITY_CLOSURE_SCHEMA_ID = "heniochos/evals/identity-closure@1";

/** A committed position of a source run. */
export interface Position {
  readonly seq: number;
  readonly hash: Digest;
}
/** One source run's committed cut: `closed` at its terminal, or a declared `prefix`. */
export interface SourceCut {
  /** A run of the closure's store. */
  readonly source: string;
  readonly class: "subject" | "scoring";
  readonly through: number;
  readonly head: Digest;
  readonly state: "closed" | "prefix";
  /** The terminal, for a closed cut only: the cut's last position. */
  readonly terminal?: Position;
}
export interface ClosureAttempt {
  readonly attempt: number;
  readonly run: string;
  readonly cause: RunCause;
  /** The subject run the attempt re-runs: the previous attempt's. */
  readonly rerunOf?: string;
}
export interface ClosureScoring {
  readonly run: string;
  readonly scorer: ScorerRef;
  /** The subject terminal whose scoring this run is. */
  readonly causedBy: Position & { readonly run: string };
  /** The result's identity: its score event in the scoring run. */
  readonly score: Position;
}
export interface IdentityClosure {
  readonly schema: typeof IDENTITY_CLOSURE_SCHEMA_ID;
  readonly runner: "local-task";
  readonly scope: StoreScope;
  readonly experiment: string;
  readonly cell: string;
  readonly dataset: {
    readonly dataset: string;
    readonly version: Digest;
    readonly cases: readonly { readonly case: string; readonly digest: Digest }[];
  };
  readonly scorers: readonly { readonly scorer: ScorerRef; readonly declaration: Digest }[];
  readonly trials: readonly {
    readonly trial: string;
    readonly case: string;
    readonly replicate: number;
    readonly attempts: readonly ClosureAttempt[];
    readonly scoring: readonly ClosureScoring[];
  }[];
  readonly cuts: readonly SourceCut[];
}
/** One trial as the runner hands it to `identityClosure`. */
export interface ClosureTrial {
  readonly trial: string;
  readonly case: string;
  readonly replicate: number;
  readonly attempts: readonly {
    readonly attempt: number;
    readonly run: RunRef;
    readonly cause: RunCause;
  }[];
  readonly scoring: readonly {
    readonly run: RunRef;
    readonly scorer: ScorerRef;
    readonly causedBy: EventRef;
    readonly score: EventRef;
  }[];
}
export interface ClosureInput {
  readonly scope: StoreScope;
  readonly experiment: string;
  readonly cell: string;
  readonly dataset: IdentityClosure["dataset"];
  readonly declarations: readonly ScorerDeclaration[];
  readonly trials: readonly ClosureTrial[];
}

const ID = { type: "string", pattern: "^[A-Za-z0-9][A-Za-z0-9._~:-]{0,127}$" };
const SHA = { type: "string", pattern: "^sha256:[0-9a-f]{64}$" };
const SEQ = { type: "integer", minimum: 1, maximum: Number.MAX_SAFE_INTEGER };
const CASE = { type: "string", minLength: 1, maxLength: 128 };
const shape = (required: readonly string[], properties: Record<string, unknown>) => ({
  type: "object",
  additionalProperties: false,
  required,
  properties,
});
const list = (items: unknown, max: number) => ({
  type: "array",
  minItems: 1,
  maxItems: max,
  items,
});
const POSITION = shape(["seq", "hash"], { seq: SEQ, hash: SHA });
const SCORER = shape(["id", "version"], {
  id: { type: "string", pattern: "^[^#\\s]+#[^#\\s]+$", maxLength: 256 },
  version: { type: "string", minLength: 1, maxLength: 64 },
});
/** The closure's schema, checked by `contracts`' one validator. */
export const IDENTITY_CLOSURE_SCHEMA: JsonSchema = {
  $id: IDENTITY_CLOSURE_SCHEMA_ID,
  ...shape(
    ["schema", "runner", "scope", "experiment", "cell", "dataset", "scorers", "trials", "cuts"],
    {
      schema: { const: IDENTITY_CLOSURE_SCHEMA_ID },
      runner: { const: "local-task" },
      scope: shape(["deployment", "tenant", "store", "storeEpoch"], {
        deployment: ID,
        tenant: ID,
        store: ID,
        storeEpoch: { type: "integer", minimum: 0 },
      }),
      experiment: ID,
      cell: ID,
      dataset: shape(["dataset", "version", "cases"], {
        dataset: ID,
        version: SHA,
        cases: list(shape(["case", "digest"], { case: CASE, digest: SHA }), 64),
      }),
      scorers: list(shape(["scorer", "declaration"], { scorer: SCORER, declaration: SHA }), 8),
      trials: list(
        shape(["trial", "case", "replicate", "attempts", "scoring"], {
          trial: ID,
          case: CASE,
          replicate: { type: "integer", minimum: 1, maximum: 64 },
          attempts: list(
            shape(["attempt", "run", "cause"], {
              attempt: { type: "integer", minimum: 1, maximum: 1 + MAX_RETRIES },
              run: ID,
              cause: { enum: [...RUN_CAUSES] },
              rerunOf: ID,
            }),
            1 + MAX_RETRIES,
          ),
          scoring: list(
            shape(["run", "scorer", "causedBy", "score"], {
              run: ID,
              scorer: SCORER,
              causedBy: shape(["run", "seq", "hash"], { run: ID, seq: SEQ, hash: SHA }),
              score: POSITION,
            }),
            64,
          ),
        }),
        4096,
      ),
      cuts: list(
        shape(["source", "class", "through", "head", "state"], {
          source: ID,
          class: { enum: ["subject", "scoring"] },
          through: { type: "integer", minimum: 0, maximum: Number.MAX_SAFE_INTEGER },
          head: SHA,
          state: { enum: ["closed", "prefix"] },
          terminal: POSITION,
        }),
        8192,
      ),
    },
  ),
} as unknown as JsonSchema;

const TERMINALS: readonly string[] = RUN_OUTCOMES.map((o) => `ledger.run.${o}`);
const no = (code: string, reason: string, path: readonly (string | number)[]) =>
  err(refusal(code, reason, path));
const scorerKey = (s: ScorerRef) => `${s.id}@${s.version}`;
/** Whether `a` and `b` name one store. */
const sameStore = (a: StoreScope, b: StoreScope): boolean =>
  a.deployment === b.deployment &&
  a.tenant === b.tenant &&
  a.store === b.store &&
  a.storeEpoch === b.storeEpoch;
const samePosition = (a: Position | undefined, b: Position) =>
  a?.seq === b.seq && a.hash === b.hash;

/** Why `cut` states its status wrongly, or null: a closed cut ends at its terminal, a prefix has none. */
function statusIssue(cut: SourceCut): string | null {
  if (cut.state === "prefix") {
    return cut.terminal === undefined ? null : "a prefix cut declares no terminal";
  }
  const endsAtTerminal = cut.terminal?.seq === cut.through && cut.terminal.hash === cut.head;
  return endsAtTerminal ? null : "a closed cut ends at its terminal";
}

/** The binding rules over one trial: its case, its attempts' chain, and each run's cut and cause. */
function trialIssue(
  closure: IdentityClosure,
  at: number,
  cuts: ReadonlyMap<string, SourceCut>,
): Result<null, Refusal> {
  const t = closure.trials[at] as IdentityClosure["trials"][number];
  const path = ["trials", at];
  if (!closure.dataset.cases.some((c) => c.case === t.case)) {
    return no("closure_incomplete", "a trial's case is a case of the version", [...path, "case"]);
  }
  for (const [j, a] of t.attempts.entries()) {
    const previous = j === 0 ? undefined : t.attempts[j - 1]?.run;
    if (a.attempt !== j + 1 || a.rerunOf !== previous || cuts.get(a.run)?.class !== "subject") {
      return no(
        "closure_incomplete",
        "attempts count from 1, each re-running the last, each with its subject cut",
        [...path, "attempts", j],
      );
    }
  }
  const scored = cuts.get(t.attempts.at(-1)?.run ?? "");
  for (const [k, s] of t.scoring.entries()) {
    const sealed = scored?.state === "closed" && s.causedBy.run === scored.source;
    if (!sealed || !samePosition(scored.terminal, s.causedBy)) {
      return no("closure_incomplete", "a scoring run is caused by its subject's sealed terminal", [
        ...path,
        "scoring",
        k,
        "causedBy",
      ]);
    }
    const bound = closure.scorers.some((x) => scorerKey(x.scorer) === scorerKey(s.scorer));
    if (!bound || cuts.get(s.run)?.class !== "scoring") {
      return no("closure_incomplete", "a scoring run has its cut and a bound scorer", [
        ...path,
        "scoring",
        k,
      ]);
    }
  }
  return ok(null);
}

let checkShape: ((v: unknown) => Result<unknown, Issue[]>) | undefined;
/**
 * Checks `value` as an identity closure: its schema (every C0 identity present, every cut with an
 * explicit status), then that each closed cut ends at its terminal and each prefix has none, that no
 * source, trial or (case, replicate) repeats, and that every trial's case, attempts, subject and
 * scoring runs, causes and scorers are bound.
 */
export function checkIdentityClosure(value: unknown): Result<IdentityClosure, Refusal> {
  checkShape ??= validator(IDENTITY_CLOSURE_SCHEMA);
  const json = checkIJson(value);
  const shaped = json.ok ? checkShape(value) : json;
  if (!shaped.ok) {
    return no(
      "closure_invalid",
      "the value is an identity closure with every C0 identity and cut status",
      shaped.error[0]?.path ?? [],
    );
  }
  const closure = value as IdentityClosure;
  const cuts = new Map<string, SourceCut>();
  for (const [i, cut] of closure.cuts.entries()) {
    const issue = statusIssue(cut);
    if (issue) {
      return no("cut_status_invalid", issue, ["cuts", i]);
    }
    if (cuts.has(cut.source)) {
      return no("closure_invalid", "a source run has one cut", ["cuts", i, "source"]);
    }
    cuts.set(cut.source, cut);
  }
  const seen = new Set<string>();
  for (const [i, t] of closure.trials.entries()) {
    const keys = [`trial:${t.trial}`, `case:${JSON.stringify([t.case, t.replicate])}`];
    if (keys.some((k) => seen.has(k))) {
      return no("trial_repeated", "a trial, and a case's replicate, occurs once", ["trials", i]);
    }
    keys.forEach((k) => seen.add(k));
    const issue = trialIssue(closure, i, cuts);
    if (!issue.ok) {
      return issue;
    }
  }
  return ok(closure);
}

/** `run`'s committed cut now: `closed` when its head is a terminal, else a `prefix`. */
async function cutOf(
  reader: LedgerReader,
  run: RunRef,
  kind: SourceCut["class"],
  options: CallOptions,
): Promise<SourceCut> {
  const head = await reader.head(run, options);
  const last =
    head.kind === "committed"
      ? await reader.get({ run, seq: head.seq, hash: head.hash } as EventRef, options)
      : undefined;
  const isClosed = last !== undefined && TERMINALS.includes(last.kind);
  return {
    source: run.run,
    class: kind,
    through: head.seq,
    head: head.hash,
    state: isClosed ? "closed" : "prefix",
    ...(isClosed ? { terminal: { seq: head.seq, hash: head.hash } } : {}),
  };
}

/** The closure of `input`, each source run's cut read from `reader` now; an unbound closure refuses with its check's code. */
export async function identityClosure(
  input: ClosureInput,
  reader: LedgerReader,
  options: CallOptions = {},
): Promise<IdentityClosure> {
  const cuts = new Map<string, SourceCut>();
  const cut = async (run: RunRef, kind: SourceCut["class"]) => {
    if (!sameStore(run.scope, input.scope)) {
      throw new RefusedError(
        PART,
        refusal("closure_incomplete", "every source run is a run of the closure's store", [
          "trials",
        ]),
      );
    }
    if (!cuts.has(run.run)) {
      cuts.set(run.run, await cutOf(reader, run, kind, options));
    }
  };
  const trials: IdentityClosure["trials"][number][] = [];
  for (const t of input.trials) {
    for (const a of t.attempts) {
      await cut(a.run, "subject");
    }
    for (const s of t.scoring) {
      await cut(s.run, "scoring");
    }
    trials.push({
      trial: t.trial,
      case: t.case,
      replicate: t.replicate,
      attempts: t.attempts.map((a, j): ClosureAttempt => {
        const previous = j > 0 ? t.attempts[j - 1]?.run.run : undefined;
        return {
          attempt: a.attempt,
          run: a.run.run,
          cause: a.cause,
          ...(previous ? { rerunOf: previous } : {}),
        };
      }),
      scoring: t.scoring.map((s) => ({
        run: s.run.run,
        scorer: s.scorer,
        causedBy: { run: s.causedBy.run.run, seq: s.causedBy.seq, hash: s.causedBy.hash },
        score: { seq: s.score.seq, hash: s.score.hash },
      })),
    });
  }
  const closure = {
    schema: IDENTITY_CLOSURE_SCHEMA_ID,
    runner: "local-task",
    scope: input.scope,
    experiment: input.experiment,
    cell: input.cell,
    dataset: {
      dataset: input.dataset.dataset,
      version: input.dataset.version,
      cases: input.dataset.cases.map((c) => ({ case: c.case, digest: c.digest })),
    },
    scorers: input.declarations.map((d) => ({
      scorer: d.scorer,
      declaration: unwrap(declarationDigest(d), PART),
    })),
    trials,
    cuts: [...cuts.values()],
  } as const;
  const checked = checkIdentityClosure(closure);
  if (!checked.ok) {
    throw new RefusedError(PART, checked.error);
  }
  return checked.value;
}
