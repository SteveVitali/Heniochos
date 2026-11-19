/**
 * The (class × state) action table and the stop-evidence requirement (SD-072; ADR-159; R3 §4.2,
 * §6.2–§6.3; REQ-RUN-313, -314, -333, -340, REQ-ARCH-919, REQ-RUN-607), C0 slice: the pure rules the
 * gate's `recover` acts on. An effect's action comes from its folded state and its recorded plan,
 * never from today's tool definition; an at-most-once effect is never re-executed on a plan's word
 * alone, and its probe, compensation or re-dispatch waits for observed stop evidence.
 */
import type {
  EffectClass,
  EffectState,
  RecoveryPlan,
  RECOVERY_ACTIONS,
  StopEvidence,
} from "@heniochos/contracts/run";
import type { HolderGeneration } from "@heniochos/contracts/compute";
import { STOP_MECHANISMS } from "@heniochos/contracts/run";

export type RecoveryAction = (typeof RECOVERY_ACTIONS)[number];
type Doubt = RecoveryPlan["onDoubt"];
type Row = RecoveryAction | Readonly<Record<Doubt, RecoveryAction>>;

/**
 * The action per folded state. An in-doubt effect acts on its plan's doubt action (R3 §6.2 step 4,
 * REQ-RUN-313's order as `derivePlan` recorded it); a settled `unknown` nobody resolved (R3 §6.3 B8)
 * is re-executed, probed or compensated, and otherwise stays surfaced. Every other state is `none`:
 * a committed outcome is never executed again (REQ-POS-901).
 */
export const RECOVERY_TABLE: Readonly<Partial<Record<EffectState, Row>>> = Object.freeze({
  pending_approval: "leave_pending",
  permitted: "dispatch",
  in_doubt: Object.freeze({
    recompute: "recompute",
    reexecute: "reexecute",
    reexecute_keyed: "reexecute",
    reexecute_precondition: "reexecute",
    probe: "probe",
    compensate: "compensate",
    surface: "surface",
  }),
  settled_unknown: Object.freeze({
    recompute: "none",
    reexecute: "reexecute",
    reexecute_keyed: "reexecute",
    reexecute_precondition: "reexecute",
    probe: "probe",
    compensate: "compensate",
    surface: "none",
  }),
});

const REEXECUTABLE: readonly string[] = ["pure", "observe", "idempotent"];
/** Whether `c` is delivered at most once: `compensable`, `irreversible`, or a class this vocabulary does not know. */
// eslint-disable-next-line @typescript-eslint/no-redundant-type-constituents -- the public signature names the vocabulary beside any other class
export const atMostOnce = (c: EffectClass | string): boolean => !REEXECUTABLE.includes(c);

/** One effect's action. An at-most-once effect whose plan says recompute or re-execute (no derived plan does) is read as surfaced. */
export function recoveryAction(
  state: EffectState,
  c: EffectClass,
  plan: Pick<RecoveryPlan, "onDoubt">,
): RecoveryAction {
  const row = RECOVERY_TABLE[state];
  if (row === undefined || typeof row === "string") {
    return row ?? "none";
  }
  const action = row[plan.onDoubt] ?? row.surface;
  return atMostOnce(c) && (action === "recompute" || action === "reexecute") ? row.surface : action;
}

/** Whether `action` on a `c` effect needs recorded stop evidence first: any probe, compensation or re-execution of an at-most-once effect. */
export const needsStop = (action: RecoveryAction, c: EffectClass): boolean =>
  atMostOnce(c) && ["probe", "compensate", "recompute", "reexecute"].includes(action);

/** The compute fence's verdict as recovery reads it: confirmed with its evidence, or unproven with why. */
export type StopState =
  | { readonly kind: "confirmed"; readonly evidence: StopEvidence }
  | { readonly kind: "unproven"; readonly reason: string };
const unproven = (reason: string): StopState => ({ kind: "unproven", reason });
const list = (v: unknown): readonly unknown[] | undefined => (Array.isArray(v) ? v : undefined);

/**
 * The stop-evidence requirement over one `ComputeFence.stop` result (ADR-08): `confirmed`, by one of
 * the stop mechanisms, with proof, no residual holder and any released key holder's release proof,
 * about the previous holder generation on one of the run's placements. Anything else (a held or
 * unsupported stop, a cooperative cancel, a timeout) is no stop. That its proof is recorded is the
 * gate's check, against the ledger.
 */
export function stopOf(
  result: unknown,
  previous: HolderGeneration,
  placements: readonly string[],
): StopState {
  const r = result as { kind?: unknown; evidence?: StopEvidence } | null;
  if (r?.kind === "held") {
    return unproven("stop_held");
  }
  if (r?.kind === "unsupported") {
    return unproven("stop_unsupported");
  }
  const ev = r?.kind === "confirmed" ? r.evidence : undefined;
  const proof = list(ev?.proof);
  const keys = list(ev?.keyHolders);
  if (
    !ev ||
    !(STOP_MECHANISMS as readonly unknown[]).includes(ev.mechanism) ||
    !proof?.length ||
    list(ev.residual)?.length !== 0 ||
    !keys ||
    (keys.length > 0 && !list(ev.keyReleaseProof)?.length)
  ) {
    return unproven("stop_evidence_invalid");
  }
  if (
    ev.subject?.holder !== previous.holder ||
    ev.subject.generation !== previous.generation ||
    !placements.includes(ev.subject.placement)
  ) {
    return unproven("stop_evidence_mismatch");
  }
  return { kind: "confirmed", evidence: ev };
}
