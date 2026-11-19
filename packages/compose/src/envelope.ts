/**
 * The execution envelope's binding (REQ-DX-140; ADR-122; U1 §5.1 rules 1–3 and 6). `RunSettings`
 * carries the envelope as a profile plus overrides; compiling a plan resolves it, through an injected
 * resolver, into `ResolvedPlan.bindings.envelope` with every budget dimension a number or
 * `'not-enforced'`. The resolver is `budget`'s `resolveEnvelope(profile, set?)` (T43), passed in and
 * never imported (spec §2.4 invariant 2). A top-level run's recorded effective envelope must equal
 * its plan's, else it is refused `definition_invalid`; a child's is the per-dimension minimum of its
 * plan's envelope and its carve. All pure.
 */
import { type Issue, type Result, canonicalize, err, ok } from "@heniochos/contracts";
import type { RunSettings } from "@heniochos/contracts/compose";
import {
  BUDGET_DIMENSIONS,
  type BudgetVector,
  type ExecutionEnvelopeOverrides,
  type ExecutionEnvelopePolicy,
  type TerminalOutcome,
} from "@heniochos/contracts/run";
import { type Path, issue } from "./issues.js";

/** The injected resolver: a profile and its overrides to the complete envelope (T43's `resolveEnvelope`). */
export type ExecutionEnvelopeResolver = (
  profile: string,
  set?: ExecutionEnvelopeOverrides,
) => ExecutionEnvelopePolicy;
type Budget = ExecutionEnvelopePolicy["budget"];
type Bound = Budget[keyof Budget];
type DecimalBound = Extract<Bound, object>;
const MEMBERS = [
  "profile",
  "budget",
  "onExhausted",
  "guards",
  "timeouts",
  "retry",
  "validation",
  "steering",
  "streamRecovery",
] as const satisfies readonly (keyof ExecutionEnvelopePolicy)[];
// Every member of the policy is listed: a member T13 adds fails this line until it is.
const _EVERY_MEMBER: Exclude<keyof ExecutionEnvelopePolicy, (typeof MEMBERS)[number]> extends never
  ? true
  : never = true;

const isDecimal = (v: unknown): v is DecimalBound =>
  typeof v === "object" &&
  v !== null &&
  typeof (v as DecimalBound).coefficient === "string" &&
  /^(?:0|[1-9][0-9]{0,127})$/u.test((v as DecimalBound).coefficient) &&
  Number.isInteger((v as DecimalBound).scale) &&
  (v as DecimalBound).scale >= 0 &&
  (v as DecimalBound).scale <= 18;
/** A dimension's bound: a safe non-negative integer, `cost_usd` as a non-negative exact decimal, or `not-enforced`. */
const isBound = (dimension: string, v: unknown): boolean =>
  v === "not-enforced" ||
  (dimension === "cost_usd" ? isDecimal(v) : Number.isSafeInteger(v) && (v as number) >= 0);

/** The issues of a resolved envelope at `at`: a missing member, or a dimension that is neither a value nor `not-enforced`. */
function envelopeIssues(policy: unknown, at: Path): Issue[] {
  if (typeof policy !== "object" || policy === null) {
    return [issue("envelope_unresolved", at, "the resolver returns an execution envelope")];
  }
  const p = policy as Record<string, unknown>;
  const missing = MEMBERS.filter((m) => !Object.hasOwn(p, m)).map((m) =>
    issue("envelope_incomplete", [...at, m], "every member of the execution envelope is resolved"),
  );
  const budget = (p.budget ?? {}) as Record<string, unknown>;
  const bad = BUDGET_DIMENSIONS.filter((d) => !isBound(d, budget[d])).map((d) =>
    issue(
      "envelope_incomplete",
      [...at, "budget", d],
      "every budget dimension is a number or not-enforced",
    ),
  );
  return [...missing, ...(Object.hasOwn(p, "budget") ? bad : [])];
}

/** `RunSettings`' envelope resolved through `resolve` (U1 §5.1 rule 1): complete, I-JSON, and resolved from the profile it names. */
export function bindExecutionEnvelope(
  envelope: RunSettings["envelope"],
  resolve: ExecutionEnvelopeResolver,
  at: Path = ["bindings", "envelope"],
): Result<ExecutionEnvelopePolicy, readonly Issue[]> {
  let policy: unknown;
  try {
    policy =
      envelope.set === undefined
        ? resolve(envelope.profile)
        : resolve(envelope.profile, envelope.set);
  } catch {
    return err([
      issue(
        "envelope_unresolved",
        [...at, "profile"],
        "the injected resolver resolves the profile",
      ),
    ]);
  }
  const issues = envelopeIssues(policy, at);
  if (issues.length === 0 && (policy as ExecutionEnvelopePolicy).profile !== envelope.profile) {
    issues.push(
      issue(
        "envelope_unresolved",
        [...at, "profile"],
        "the envelope names the profile it was resolved from",
      ),
    );
  }
  const text = issues.length === 0 ? canonicalize(policy) : null;
  if (text && !text.ok) {
    issues.push(issue("envelope_unresolved", at, "the resolved envelope is I-JSON"));
  }
  return issues.length > 0 || !text?.ok
    ? err(issues)
    : ok(JSON.parse(text.value) as ExecutionEnvelopePolicy);
}

/** -1, 0 or 1 as decimal `a` is below, equal to or above `b`. */
function compareDecimal(a: DecimalBound, b: DecimalBound): number {
  const scale = Math.max(a.scale, b.scale);
  const x = BigInt(a.coefficient) * 10n ** BigInt(scale - a.scale);
  const y = BigInt(b.coefficient) * 10n ** BigInt(scale - b.scale);
  return x < y ? -1 : x > y ? 1 : 0;
}
/** The tighter of a plan's bound and a carve's value; `not-enforced` is no bound, and an absent carve value carves nothing. */
function tighter(plan: Bound, carve: number | DecimalBound | undefined): Bound {
  if (carve === undefined) {
    return plan;
  }
  if (plan === "not-enforced") {
    return carve as Bound;
  }
  if (typeof plan === "number" && typeof carve === "number") {
    return Math.min(plan, carve);
  }
  return compareDecimal(plan as DecimalBound, carve as DecimalBound) <= 0 ? plan : (carve as Bound);
}

/** A child run's effective envelope (U1 §5.1 rule 3): its plan's envelope with each budget dimension the per-dimension minimum of the plan's bound and the carve. */
export function childExecutionEnvelope(
  planEnvelope: ExecutionEnvelopePolicy,
  carve: BudgetVector,
): ExecutionEnvelopePolicy {
  const budget = Object.fromEntries(
    BUDGET_DIMENSIONS.map((d) => [d, tighter(planEnvelope.budget[d], carve[d])]),
  ) as Budget;
  return { ...planEnvelope, budget };
}

const REFUSED: TerminalOutcome = Object.freeze({
  kind: "refused",
  by: "kernel",
  reason: "definition_invalid",
  cause: "subject",
});

/**
 * Admission's envelope check (U1 §5.1 rules 2 and 3): the run's recorded effective envelope equals its
 * plan's envelope (a top-level run) or the child envelope of its plan and carve; otherwise the run is
 * refused `definition_invalid`.
 */
export function checkEffectiveExecutionEnvelope(
  planEnvelope: ExecutionEnvelopePolicy,
  recorded: ExecutionEnvelopePolicy,
  carve?: BudgetVector,
): Result<ExecutionEnvelopePolicy, TerminalOutcome> {
  const expected = carve === undefined ? planEnvelope : childExecutionEnvelope(planEnvelope, carve);
  const [a, b] = [canonicalize(expected), canonicalize(recorded)];
  return a.ok && b.ok && a.value === b.value ? ok(recorded) : err(REFUSED);
}
