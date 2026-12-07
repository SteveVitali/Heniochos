/**
 * `decide`, the reference monitor's C0 procedure (SD-114; REQ-SEC-203, -204, -210, -239, -620,
 * REQ-SCOPE-323; S3 §4.4–§4.5, §4.7; ADR-203). It is a pure, total, deterministic function of four
 * inputs: the proposed effect, the grant-set version (with the floor it was bound over) and the
 * recorded context facts. It reads no clock but `context.evaluatedAt`, does no I/O, calls no model and
 * runs no user code; a fault inside it is a deny with basis `monitor-fault`.
 *
 * Steps 0–9: guard, normalise, empty, floor, budget, fidelity, match, combine, class rules (with a
 * `repeatOf` proposal's fence and fresh review, T63), emit. The
 * requirements are evaluated in canonical order, so neither rule order nor requirement order changes a
 * decision. The integrity facts (REQ-SEC-239) and an advisory risk input (REQ-SCOPE-323) are recorded
 * with every decision; no C0 rule reads the integrity facts, and the advisory input only raises the
 * required approval.
 */
import { type Digest, type RecordRef, canonicalize, digest } from "@heniochos/contracts";
import {
  APPROVAL_CLASSES,
  type CapabilityKind,
  type CapabilityRequirement,
  type DECISION_BASES,
  DECISION_GRANT_LIMIT,
  type DecisionContext,
  type ExposureFact,
  FLOW_INTEGRITY,
  type FlowIntegrity,
  PRESENCE_VERIFIER_NOT_ADMITTED,
  type ProposedEffect,
  joinIntegrity,
  untrustedSinceTrustedInput,
} from "@heniochos/contracts/authority";
import { EFFECT_CLASSES, type EffectClass } from "@heniochos/contracts/run";
import { decomposeArgv, decomposeCommand } from "./exec.js";
import { matchFloor } from "./floor.js";
import type { Grant, GrantSetView } from "./grants.js";
import { matchExecRules } from "./literals.js";
import type { ApprovalClass } from "./policy.js";
import { contains, normalizeCapability } from "./scopes.js";

export type Basis = (typeof DECISION_BASES)[number];
export type OfferedScope = "once" | "run" | "standing";
type Verdict = "permit" | "ask" | "deny";

/** The recorded context facts `decide` takes beside the `DecisionContext`, each supplied by the composition and recorded with the decision. */
export interface DecideFacts {
  /** The execution guard's exhausted dimension, or null (K1 §5.3); only `budget.extend` passes an exhausted budget. */
  readonly budgetExhausted?: string | null;
  /** The run's exposure history from tool-result trust labels (K3 `outputTrust`), in order. Recorded; no C0 rule reads it. */
  readonly exposure?: readonly ExposureFact[];
  /** A model's self-assessed risk or a judge's: advisory, so it can raise and never lower the required approval. */
  readonly advisory?: {
    readonly risk: "low" | "medium" | "high";
    readonly source: "model" | "judge";
  };
  /** A `compensable` call's declared compensation requirements; without a permitted compensation the call is decided as `irreversible`. */
  readonly compensation?: readonly CapabilityRequirement[];
  /** An `exec` call's command as given, which the floor and forbids read through opacity (S3 §4.6 rule 3). */
  readonly command?: string | readonly string[];
  /** A `repeatOf` proposal's fence (REQ-SEC-635; spec §5.2): the committed stop evidence for the repeated `unknown` effect's last attempt. */
  readonly repeatFence?: RecordRef;
}
export interface DecideInput {
  readonly effect: ProposedEffect;
  readonly context: DecisionContext;
  readonly grants: GrantSetView;
  readonly facts?: DecideFacts;
}
/** The integrity facts a decision records (REQ-SEC-239): S5's indicator and a summary of the tool-result labels. */
export interface IntegrityFacts {
  readonly untrustedSinceTrustedInput: boolean;
  readonly labels: {
    readonly joined?: FlowIntegrity;
    readonly endorsed: number;
    readonly untrusted: number;
    readonly unknown: number;
  };
}
/** What `decide` decided: the verdict and why, the class it was decided under, and every fact its record holds. */
export interface DecisionOutcome {
  readonly verdict: Verdict;
  readonly basis: Basis;
  readonly effectClass: EffectClass;
  readonly kinds: readonly CapabilityKind[];
  readonly requirementDigest: Digest;
  readonly grantIds: readonly string[];
  readonly consumed: readonly string[];
  readonly ruleIds: readonly string[];
  readonly singleUse: boolean;
  /** A deny's typed reason code. */
  readonly code?: string;
  /** An ask's approval class and the scopes offered for its answer. */
  readonly approval?: {
    readonly class: ApprovalClass;
    readonly offeredScopes: readonly OfferedScope[];
  };
  readonly integrity: IntegrityFacts;
  /** The digest of the decision's inputs, by which a recomputation knows it re-ran the recorded decision. */
  readonly inputDigest: Digest;
}

const ZERO = `sha256:${"0".repeat(64)}` as Digest;
const CLASS_RANK: readonly ApprovalClass[] = APPROVAL_CLASSES;
const higher = (a: ApprovalClass, b: ApprovalClass): ApprovalClass =>
  CLASS_RANK.indexOf(a) >= CLASS_RANK.indexOf(b) ? a : b;
const ADVISORY: Readonly<Record<"low" | "medium" | "high", ApprovalClass | undefined>> = {
  low: undefined,
  medium: "routine",
  high: "principal",
};
const RANK: Readonly<Record<Verdict, number>> = { permit: 0, ask: 1, deny: 2 };
const codeOf = (b: Basis) => b.replaceAll("-", "_");
const sure = (v: unknown): Digest => {
  const d = digest(v);
  if (!d.ok) {
    throw new Error("monitor input is not canonical");
  }
  return d.value;
};
const text = (v: unknown): string => {
  const c = canonicalize(v);
  if (!c.ok) {
    throw new Error("monitor input is not canonical");
  }
  return c.value;
};

/** S5's indicator and the label summary over the tool-result exposure facts; a malformed fact is a monitor fault. */
export function integrityOf(exposure: readonly ExposureFact[]): IntegrityFacts {
  const levels = exposure.flatMap((f) => (f.kind === "input" ? [f.integrity] : []));
  for (const l of levels) {
    if (!FLOW_INTEGRITY.includes(l)) {
      throw new Error("an integrity level is endorsed, untrusted or unknown");
    }
  }
  const count = (l: FlowIntegrity) => levels.filter((x) => x === l).length;
  const joined = levels.length > 0 ? levels.reduce(joinIntegrity) : undefined;
  return {
    untrustedSinceTrustedInput: untrustedSinceTrustedInput(exposure),
    labels: {
      ...(joined ? { joined } : {}),
      endorsed: count("endorsed"),
      untrusted: count("untrusted"),
      unknown: count("unknown"),
    },
  };
}

/** The normalised requirements in canonical order, duplicates removed, and their digest; null when one is outside `capability@2` (with its refusal code). */
export function normalizeRequirements(
  requirements: readonly unknown[],
):
  | { readonly list: readonly CapabilityRequirement[]; readonly digest: Digest }
  | { readonly code: string } {
  const out = new Map<string, CapabilityRequirement>();
  for (const r of requirements) {
    const n = normalizeCapability(r);
    if (!n.ok) {
      return { code: n.error.code };
    }
    out.set(text(n.value), n.value);
  }
  const list = [...out.entries()]
    .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))
    .map(([, r]) => r);
  return { list, digest: sure(list) };
}

interface Judged {
  readonly verdict: Verdict;
  readonly basis: Basis;
  readonly code?: string;
  readonly rule?: string;
  readonly grants: readonly Grant[];
  readonly class?: ApprovalClass;
}
interface Run {
  readonly view: GrantSetView;
  readonly context: DecisionContext;
  readonly facts: DecideFacts;
  readonly channel: boolean;
  readonly interactive: boolean;
}

/** Step 3 for one requirement: the floor rule it breaks, if any, reading an exec command as given. */
const floorRule = (
  r: CapabilityRequirement,
  run: Pick<Run, "view" | "facts">,
): string | undefined => {
  const command = r.kind === "exec" ? run.facts.command : undefined;
  return matchFloor(run.view.floor, {
    requirement: r,
    ...(command !== undefined ? { command } : {}),
  })?.rule;
};
/** Steps 3 (floor), 6 (match) and the no-approver rule for one requirement. */
function judge(r: CapabilityRequirement, run: Run): Judged {
  const command = r.kind === "exec" ? run.facts.command : undefined;
  const floor = floorRule(r, run);
  if (floor) {
    return { verdict: "deny", basis: "floor", rule: floor, grants: [] };
  }
  for (const f of run.view.forbids()) {
    if (f.floor || f.capability?.kind !== r.kind) {
      continue;
    }
    if (
      contains(f.capability, r) ||
      (command !== undefined && throughOpacity(f.capability, command))
    ) {
      return { verdict: "deny", basis: "forbid", rule: f.id, grants: [] };
    }
  }
  const matched = run.view.matching(r, run.context.evaluatedAt);
  if (matched.length === 0) {
    const asks = run.view.unmatched === "ask" && run.channel && run.interactive;
    return asks
      ? { verdict: "ask", basis: "default-ask", grants: [], class: "routine" }
      : { verdict: "deny", basis: "default-deny", grants: [] };
  }
  const ask = matched.filter((g) => g.mode === "ask");
  if (ask.length === 0) {
    return { verdict: "permit", basis: "grant", grants: matched };
  }
  if (!run.channel || !run.interactive) {
    return { verdict: "deny", basis: "no-approver", grants: [] };
  }
  return {
    verdict: "ask",
    basis: "grant",
    grants: ask,
    class: ask.map((g) => g.approvalClass ?? "routine").reduce(higher),
  };
}
/** An exec forbid's patterns read through an opaque command: a denial needs no proof of safety (S3 §4.6 rule 3). */
function throughOpacity(
  forbid: CapabilityRequirement,
  command: string | readonly string[],
): boolean {
  const commands = (forbid.scope as { commands?: unknown }).commands;
  if (forbid.kind !== "exec" || commands === "opaque" || !Array.isArray(commands)) {
    return false;
  }
  const m = matchExecRules(
    typeof command === "string" ? decomposeCommand(command) : decomposeArgv(command),
    [{ commands: commands as never, verdict: "deny" }],
  );
  return m.ok && m.value.kind === "matched" && m.value.verdict === "deny";
}
/** Step 7: the most restrictive verdict over every requirement; basis, rule and class from the deciding requirement, the first in canonical order. */
function combine(list: readonly CapabilityRequirement[], run: Run): Judged {
  const judged = list.map((r) => judge(r, run));
  const top = Math.max(...judged.map((j) => RANK[j.verdict]));
  const deciding = judged.find((j) => RANK[j.verdict] === top) as Judged;
  const same = judged.filter((j) => j.verdict === deciding.verdict);
  const ids = new Map(same.flatMap((j) => j.grants).map((g) => [g.id.id, g] as const));
  const cls = same.flatMap((j) => (j.class ? [j.class] : []));
  return {
    ...deciding,
    grants: [...ids.values()].sort((a, b) => (a.id.id < b.id.id ? -1 : 1)),
    ...(cls.length ? { class: cls.reduce(higher) } : {}),
  };
}

function evaluate(
  input: DecideInput,
  integrity: IntegrityFacts,
  inputDigest: Digest,
): DecisionOutcome {
  const { effect, context, grants: view } = input;
  const facts = input.facts ?? {};
  const declared = (EFFECT_CLASSES as readonly unknown[]).includes(effect.effectClass)
    ? (effect.effectClass as EffectClass)
    : "irreversible";
  const base = {
    integrity,
    inputDigest,
    consumed: [] as string[],
    ruleIds: [] as string[],
    grantIds: [] as string[],
  };
  const deny = (
    basis: Basis,
    cls: EffectClass,
    req: { list: readonly CapabilityRequirement[]; digest: Digest },
    extra: { code?: string; rule?: string } = {},
  ): DecisionOutcome => ({
    ...base,
    verdict: "deny",
    basis,
    effectClass: cls,
    kinds: kindsOf(req.list),
    requirementDigest: req.digest,
    singleUse: false,
    code: extra.code ?? codeOf(basis),
    ruleIds: extra.rule ? [extra.rule] : [],
  });
  // 1. Normalise: an unknown kind or a scope outside the closed forms is denied; an unknown class is irreversible.
  const req = normalizeRequirements(
    Array.isArray(effect.requirements) ? effect.requirements : [null],
  );
  if ("code" in req) {
    return deny("unknown-kind", declared, { list: [], digest: ZERO }, { code: req.code });
  }
  // 2. Empty: only a pure call has no requirements (K3 §3.5 rule 2); it is permitted without a grant lookup, and recorded.
  if (req.list.length === 0) {
    return declared === "pure"
      ? {
          ...base,
          verdict: "permit",
          basis: "no-requirement",
          effectClass: "pure",
          kinds: [],
          requirementDigest: req.digest,
          singleUse: false,
        }
      : deny("default-deny", declared, req);
  }
  const channel = context.approverEligibility !== "unattended-deny";
  const run: Run = { view, context, facts, channel, interactive: context.residency === "attached" };
  // 3, 4, 5. The floor first (no approval lifts it), then an exhausted budget, then a reported (not pre-execution) mediation.
  for (const r of req.list) {
    const rule = floorRule(r, run);
    if (rule) {
      return deny("floor", declared, req, { rule });
    }
  }
  if (
    typeof facts.budgetExhausted === "string" &&
    !req.list.every((r) => r.kind === "budget.extend")
  ) {
    return deny("budget-exhausted", declared, req);
  }
  if (effect.mediation?.origin === "reported") {
    return deny("fidelity", declared, req);
  }
  // 6, 7. Match each requirement, then combine.
  let j = combine(req.list, run);
  // 8. Class rules: a compensable call whose compensation is not permitted is decided as irreversible.
  let cls = declared;
  if (cls === "compensable") {
    const comp = normalizeRequirements(facts.compensation ?? [null]);
    const permitted =
      !("code" in comp) && comp.list.length > 0 && combine(comp.list, run).verdict === "permit";
    if (!permitted) {
      cls = "irreversible";
    }
  }
  if (j.verdict === "deny") {
    return deny(j.basis, cls, req, {
      ...(j.code ? { code: j.code } : {}),
      ...(j.rule ? { rule: j.rule } : {}),
    });
  }
  // 8b. A repeat of an unresolved unknown effect (REQ-SEC-635): denied until its last attempt is fenced, and a compensable or irreversible one needs fresh principal review.
  if (effect.repeatOf !== undefined) {
    if (typeof facts.repeatFence?.hash !== "string") {
      return deny("revalidation-failed", cls, req, { code: "stop_evidence_unrecorded" });
    }
    if ((cls === "compensable" || cls === "irreversible") && j.verdict === "permit") {
      j = { ...j, verdict: "ask", class: "principal" };
    }
  }
  const weaken = req.list.some((r) => r.kind === "sandbox.weaken");
  const raise = facts.advisory ? ADVISORY[facts.advisory.risk] : undefined;
  if (j.verdict === "permit" && raise) {
    j = { ...j, verdict: "ask", class: raise };
  }
  if (j.verdict === "ask") {
    let approval: ApprovalClass = j.class ?? "routine";
    if (raise) {
      approval = higher(approval, raise);
    }
    if (cls === "irreversible") {
      approval = higher(approval, "principal");
    }
    if (weaken) {
      approval = "human-interactive";
    }
    // C0 admits no presence verifier (SD-111), and an automated reviewer approves the routine class only (S3 §4.7 rule 1).
    if (approval === "human-interactive") {
      return deny("no-approver", cls, req, { code: PRESENCE_VERIFIER_NOT_ADMITTED });
    }
    if (
      !channel ||
      !run.interactive ||
      (context.approverEligibility === "routine-reviewer" && approval !== "routine")
    ) {
      return deny("no-approver", cls, req);
    }
    // REQ-SEC-620's C0 branch: no durable single-use retry and origin binding exists, so an egress ask never offers `once`.
    const offered: OfferedScope[] =
      effect.origin === "egress" ? ["run", "standing"] : ["once", "run", "standing"];
    return {
      ...base,
      verdict: "ask",
      basis: j.basis,
      effectClass: cls,
      kinds: kindsOf(req.list),
      requirementDigest: req.digest,
      singleUse: false,
      grantIds: limited(j.grants),
      approval: { class: approval, offeredScopes: offered },
    };
  }
  // 9. Emit a permit: single-use for an irreversible call or a weakening; one use of each finite grant matched is consumed.
  const ids = limited(j.grants);
  return {
    ...base,
    verdict: "permit",
    basis: j.basis,
    effectClass: cls,
    kinds: kindsOf(req.list),
    requirementDigest: req.digest,
    singleUse: cls === "irreversible" || weaken,
    grantIds: ids,
    consumed: limited(j.grants.filter((g) => g.uses !== undefined)),
  };
}
const kindsOf = (list: readonly CapabilityRequirement[]) =>
  [...new Set(list.map((r) => r.kind))].sort();
/** The grant ids a record names; more than `DECISION_GRANT_LIMIT` is a broken invariant, so a monitor fault, never a truncation. */
function limited(grants: readonly Grant[]): string[] {
  if (grants.length > DECISION_GRANT_LIMIT) {
    throw new Error("a decision names at most DECISION_GRANT_LIMIT grants");
  }
  return grants.map((g) => g.id.id);
}

/** The digest of what a decision was computed from: the effect, the context, the grant-set version, the floor and the facts. */
export function inputDigestOf(input: DecideInput): Digest {
  const f = input.facts ?? {};
  const facts = Object.fromEntries(Object.entries(f).filter(([, v]) => v !== undefined));
  return sure({
    effect: input.effect,
    context: input.context,
    grantSet: { version: input.grants.version, digest: input.grants.digest },
    floor: input.grants.floor.digest,
    facts,
  });
}

/** Steps 0–9 over the four inputs. Total: a fault anywhere inside is a deny with basis `monitor-fault`, which is recorded like any decision. */
export function decideEffect(input: DecideInput): DecisionOutcome {
  let integrity: IntegrityFacts = {
    untrustedSinceTrustedInput: true,
    labels: { endorsed: 0, untrusted: 0, unknown: 0 },
  };
  let inputDigest = ZERO;
  try {
    integrity = integrityOf(input.facts?.exposure ?? []);
    inputDigest = inputDigestOf(input);
    return evaluate(input, integrity, inputDigest);
  } catch {
    return monitorFault(input?.effect, integrity, inputDigest);
  }
}
/** Step 0's deny: a fault inside the monitor, or in a fact it was given, fails closed and is recorded. */
export function monitorFault(
  effect: ProposedEffect | undefined,
  integrity: IntegrityFacts = {
    untrustedSinceTrustedInput: true,
    labels: { endorsed: 0, untrusted: 0, unknown: 0 },
  },
  inputDigest: Digest = ZERO,
): DecisionOutcome {
  const cls = (EFFECT_CLASSES as readonly unknown[]).includes(effect?.effectClass)
    ? (effect?.effectClass as EffectClass)
    : "irreversible";
  return {
    verdict: "deny",
    basis: "monitor-fault",
    code: "monitor_fault",
    effectClass: cls,
    kinds: [],
    requirementDigest: ZERO,
    grantIds: [],
    consumed: [],
    ruleIds: [],
    singleUse: false,
    integrity,
    inputDigest,
  };
}

/** What a model request is judged over (T94n.4b; ADR-349): its one requirement, the run's context and grant view, and the request as its record names it. */
export interface RequestInput {
  readonly requirement: unknown;
  readonly context: DecisionContext;
  readonly grants: GrantSetView;
  /** The call, attempt and binding, and the stored body's keyed digest; never the sent body's plain digest. */
  readonly request: {
    readonly call: number;
    readonly attempt: number;
    readonly body: string;
    readonly binding: string;
  };
}
/** A model request's judgment: a permit or a deny, and every fact its record holds. */
export interface RequestJudgment {
  readonly verdict: "permit" | "deny";
  readonly basis: Basis;
  readonly kinds: readonly CapabilityKind[];
  readonly requirementDigest: Digest;
  readonly grantIds: readonly string[];
  readonly ruleIds: readonly string[];
  readonly code?: string;
  readonly inputDigest: Digest;
}
/**
 * A model request's decision (T94n.4b; ADR-349): its one `secret.use` requirement normalised, then the
 * floor, the forbids and the match (steps 1, 3, 6 and 7). The budget, fidelity and class steps are not
 * applied, since the lease gate meters a model request. It never asks: a model request has no approval
 * path, so an ask is recorded as a deny no approver can answer. Total: a fault is a `monitor-fault` deny.
 */
export function judgeRequest(input: RequestInput): RequestJudgment {
  let inputDigest = ZERO;
  const deny = (basis: Basis, extra: Partial<RequestJudgment> = {}): RequestJudgment => ({
    verdict: "deny",
    basis,
    kinds: [],
    requirementDigest: ZERO,
    grantIds: [],
    ruleIds: [],
    code: codeOf(basis),
    inputDigest,
    ...extra,
  });
  try {
    const { context, grants: view } = input;
    inputDigest = sure({
      request: input.request,
      requirement: input.requirement,
      context,
      grantSet: { version: view.version, digest: view.digest },
      floor: view.floor.digest,
    });
    const req = normalizeRequirements([input.requirement]);
    if ("code" in req) {
      return deny("unknown-kind", { code: req.code });
    }
    if (req.list.length !== 1 || req.list[0]?.kind !== "secret.use") {
      throw new Error("a model request is judged on its one secret.use requirement");
    }
    const facts = { kinds: kindsOf(req.list), requirementDigest: req.digest };
    const channel = context.approverEligibility !== "unattended-deny";
    const interactive = context.residency === "attached";
    const j = combine(req.list, { view, context, facts: {}, channel, interactive });
    if (j.verdict === "ask") {
      return deny("no-approver", facts);
    }
    if (j.verdict === "deny") {
      return deny(j.basis, {
        ...facts,
        ...(j.code ? { code: j.code } : {}),
        ...(j.rule ? { ruleIds: [j.rule] } : {}),
      });
    }
    return {
      verdict: "permit",
      basis: j.basis,
      ...facts,
      grantIds: limited(j.grants),
      ruleIds: [],
      inputDigest,
    };
  } catch {
    return deny("monitor-fault");
  }
}
