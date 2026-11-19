/**
 * After subject terminality (REQ-ARCH-802; X1 §5, X1:306; X2 F1; ADR-160): a terminal run takes no
 * later fact on its run stream. A reconciliation fact about it goes to its recovery stream only, and
 * a new external probe or compensation of one of its effects runs in a separately admitted
 * recovery-work run, with new effect identities, current authority and the subject's protected work
 * account transferred to it as its funding. Nothing here reopens the subject, re-dispatches the
 * original effect or replenishes funding. The gate refuses every new action on a terminal subject
 * (`subject_terminal`) and writes a late result or a principal's word to the recovery stream; this
 * module admits the recovery-work run and records what its probe or compensation found.
 */
import {
  type AccountRef,
  type CallOptions,
  type EventRef,
  type Refusal,
  type Result,
  type RunRef,
  err,
  ok,
  refusal,
} from "@heniochos/contracts";
import type {
  ClosureProfile,
  EffectResolution,
  EventSink,
  LedgerReader,
} from "@heniochos/contracts/run";
import { SETTLED_KIND, resolvedDraft } from "./drafts.js";
import { type EffectTable, FOLD_KINDS, TERMINAL_KINDS, foldEvent } from "./fold.js";

/** Every reason the recovery-work admission or its reconciliation refuses. */
export const RECOVERY_WORK_REFUSALS = [
  "subject_open",
  "terminal_mismatch",
  "effect_unknown",
  "effect_not_unresolved",
  "work_undeclared",
  "recovery_work_not_separate",
  "evidence_invalid",
  "recovery_stream_missing",
  "append_refused",
] as const;
type WorkRefusal = (typeof RECOVERY_WORK_REFUSALS)[number];
const no = (code: WorkRefusal, reason: string): Result<never, Refusal> =>
  err(refusal(code, reason));
const sameScope = (a: object, b: object) => JSON.stringify(a) === JSON.stringify(b);

/** A request for a new external probe or compensation of a terminal subject's effect. */
export interface RecoveryWorkRequest {
  /** The terminal subject and its exact terminal event. */
  readonly subject: RunRef;
  readonly terminal: EventRef;
  /** The subject's effect: one it left `unknown` or `unresolved`. */
  readonly effect: number;
  /** The recovery action, declared by the effect's recorded plan. */
  readonly work: "probe" | "compensation";
  /** The separate run the work executes in, with its own effect identities and current authority. */
  readonly run: RunRef;
}
/** An admitted recovery-work run: the request, and the protected account transferred to it. */
export interface RecoveryWork extends RecoveryWorkRequest {
  readonly account: AccountRef;
}
export interface RecoveryWorkDeps {
  readonly reader: LedgerReader;
  /** The subject's closure profile: its protected work account funds recovery work (X1 §13.1). */
  readonly closure: Pick<ClosureProfile, "protected">;
}

/**
 * Admits a separate recovery-work run for `request`: the subject is terminal at exactly
 * `request.terminal`, the effect is one it left uncertain, its recorded plan declares the work, and
 * the work runs in another run of the subject's scope. The admitted run receives the subject's
 * protected work account; it never opens a new one.
 */
export async function admitRecoveryWork(
  request: RecoveryWorkRequest,
  deps: RecoveryWorkDeps,
  options?: CallOptions,
): Promise<Result<RecoveryWork, Refusal>> {
  const { subject, terminal, effect, work, run } = request ?? ({} as RecoveryWorkRequest);
  if (!subject || !run || !sameScope(run.scope, subject.scope) || run.run === subject.run) {
    return no(
      "recovery_work_not_separate",
      "the work runs in a separate run of the subject's scope, never in the subject itself",
    );
  }
  const head = await deps.reader.head(subject, options);
  const last =
    head.kind === "committed"
      ? await deps.reader.get({ run: subject, seq: head.seq, hash: head.hash }, options)
      : undefined;
  if (!last || !TERMINAL_KINDS.includes(last.kind)) {
    return no(
      "subject_open",
      "a subject that is not terminal recovers through its own run, not a recovery-work run",
    );
  }
  if (
    terminal?.run?.run !== subject.run ||
    terminal.seq !== last.seq ||
    terminal.hash !== last.hash
  ) {
    return no(
      "terminal_mismatch",
      "the request names another event than the subject's terminal one",
    );
  }
  const table: EffectTable = new Map();
  for await (const e of deps.reader.events(subject, { ...options, kinds: FOLD_KINDS })) {
    foldEvent(table, e);
  }
  const r = table.get(effect);
  if (!r?.intent) {
    return no("effect_unknown", "no committed intent of the subject has that ordinal");
  }
  if (
    r.settled?.outcome.kind !== "unknown" ||
    (r.resolved !== undefined && r.resolved.resolution !== "unresolved")
  ) {
    return no(
      "effect_not_unresolved",
      "recovery work serves an effect its subject left unknown or unresolved",
    );
  }
  const plan = r.intent.delivery.recovery;
  if (
    !(work === "probe"
      ? plan.onDoubt === "probe"
      : plan.onDoubt === "compensate" || plan.fallback === "compensate")
  ) {
    return no(
      "work_undeclared",
      "the effect's recorded plan declares no such probe or compensation",
    );
  }
  return ok(
    Object.freeze({ subject, terminal, effect, work, run, account: deps.closure.protected.work }),
  );
}

/**
 * Records what an admitted recovery-work run's probe or compensation found as the subject's
 * reconciliation fact, on the subject's recovery stream only (`recovery`, bound by the composer to
 * the subject's terminal event). The admission is checked again, and the evidence must be a
 * committed settle of the work run itself.
 */
export async function reconcileWork(
  work: RecoveryWork,
  resolution: EffectResolution,
  deps: RecoveryWorkDeps & { readonly recovery?: EventSink },
  options?: CallOptions,
): Promise<Result<void, Refusal>> {
  const admitted = await admitRecoveryWork(work, deps, options);
  if (!admitted.ok) {
    return admitted;
  }
  const ev = resolution?.evidence;
  const settle =
    resolution?.by === work.work &&
    ev?.stream.kind === "run" &&
    ev.stream.ref.run === work.run.run &&
    sameScope(ev.stream.ref.scope, work.run.scope)
      ? await deps.reader.get({ run: work.run, seq: ev.seq, hash: ev.hash }, options)
      : undefined;
  if (settle?.kind !== SETTLED_KIND || settle.hash !== ev?.hash) {
    return no(
      "evidence_invalid",
      "the reconciliation is by the admitted work, evidenced by a committed settle of the recovery-work run",
    );
  }
  if (!deps.recovery) {
    return no(
      "recovery_stream_missing",
      "a terminal subject's reconciliation facts go to its recovery stream",
    );
  }
  try {
    await deps.recovery.append([resolvedDraft(work.effect, resolution)], options);
  } catch (e) {
    return no(
      "append_refused",
      `the reconciliation wrote nothing: ${(e as { code?: string }).code ?? "append failed"}`,
    );
  }
  return ok(undefined);
}
