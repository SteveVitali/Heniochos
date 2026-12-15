/**
 * Live-job control (SD-054; spec §3.8; L7 §6.1). Every paid or credentialed job of round 1 runs
 * through here, and nothing here calls a provider: each paid step is the caller's.
 * - `admitJob` admits a `JobPlan` only when it is one of `ROUND_ONE_JOBS` at one of its gates and,
 *   for a paid job, when STOP-PAID is absent, the operator's release of the job's gate is the one the
 *   plan names, the model route's credential is among the named credentials and each named one is
 *   present (recorded `provided: yes/no`, never a value), the worst case is priced under hard limits,
 *   and that worst case fits what the gate's release still holds. The worst case is then reserved.
 * - `runJob` runs the trials one step at a time. Before every paid step it reads STOP-PAID, and the
 *   step's worst case must fit the per-call, per-trial, per-job and aggregate limits; a step whose
 *   cost the price table cannot settle holds the job and its reservation, never counted as zero,
 *   until `JobBook.reconcile` records the cost. There is no retry and no fallback.
 * Every refusal, stop and hold carries a code another part already spells (`JOB_REFUSALS`; ADR-384).
 */
import {
  type Decimal,
  type Money,
  type Refusal,
  RefusedError,
  addMoney,
  checkMoney,
  compareMoney,
  multiplyDecimal,
  refusal,
  subtractMoney,
} from "@heniochos/contracts";

/** Each code a job or a job's child is refused, stopped or held with, and what it means here. */
export const JOB_REFUSALS = Object.freeze({
  invalid_params: "a malformed plan, price, limit, release or child request",
  not_admitted: "not one of the round's jobs at that gate",
  unauthorized: "no release of the job's gate carries the plan's authorization",
  secret_unbound: "the model route's credential is not among the job's named credentials",
  secret_unavailable: "a named credential is not present",
  budget_unpriced: "the worst case has no price, or the plan sets no hard limit",
  budget_insufficient: "the worst case passes what the gate's release holds, or a release the cap",
  forbidden: "STOP-PAID is present (the refusal's path names it)",
  budget_exhausted: "a limit (call, trial, job or aggregate, named in the path) stops the job",
  reservation_held: "a cost the price table cannot settle holds the job and its reservation",
  secret_in_environment: "a child's variable holds one of the job's credentials",
  credential_pattern_in_environment: "a child's variable holds a credential-shaped value",
  env_name_conflict: "the allowlist and the broker's environment both name a variable",
  credential_in_argv: "a child's argument holds a credential",
} as const);
export type JobCode = keyof typeof JOB_REFUSALS;

/** The limits a paid job is held to, in their order of checking. */
export const JOB_LIMITS = ["call", "trial", "job", "aggregate"] as const;
export type JobLimit = (typeof JOB_LIMITS)[number];
export type LiveGate = "GATE-LIVE-0" | "GATE-LIVE-1";

/** One job of the round: its live gates, and whether it spends money (model calls or runner time). */
export interface RoundOneJob {
  readonly id: string;
  readonly gates: readonly LiveGate[];
  readonly paid: boolean;
}
/** The round's finite list of jobs, the live core they run over, and its two witnesses. */
export interface RoundOneJobs {
  readonly core: readonly ["model", "sandbox", "ledger", "evals"];
  readonly witnesses: { readonly standalone: "S-HR1"; readonly composed: "reference-agent" };
  readonly jobs: readonly RoundOneJob[];
}
const G0: LiveGate = "GATE-LIVE-0";
const G1: LiveGate = "GATE-LIVE-1";
/**
 * Round 1's live legs as jobs (REQ-PLAT-413): the gates of X4's `live-legs.csv`, with LV-08 also at
 * GATE-LIVE-0, where spec §3.3 places its model-free cells over the gate's stores (ADR-396), and the
 * legs that spend money per spec §3.8. LV-08 and LV-11 are model-free; LV-12 spends runner time.
 * LV-14 is optional and outside round-1 exit (Q-42), so it is not on the list.
 */
export const ROUND_ONE_JOBS: RoundOneJobs = Object.freeze({
  core: Object.freeze(["model", "sandbox", "ledger", "evals"] as const),
  witnesses: Object.freeze({ standalone: "S-HR1", composed: "reference-agent" } as const),
  jobs: Object.freeze(
    [
      { id: "LV-01", gates: [G0, G1], paid: true },
      { id: "LV-02", gates: [G0, G1], paid: true },
      { id: "LV-03", gates: [G0, G1], paid: true },
      { id: "LV-04", gates: [G1], paid: true },
      { id: "LV-05", gates: [G0, G1], paid: true },
      { id: "LV-06", gates: [G1], paid: true },
      { id: "LV-07", gates: [G1], paid: true },
      { id: "LV-08", gates: [G0, G1], paid: false },
      { id: "LV-09", gates: [G1], paid: true },
      { id: "LV-10", gates: [G0, G1], paid: true },
      { id: "LV-11", gates: [G0, G1], paid: false },
      { id: "LV-12", gates: [G1], paid: true },
      { id: "LV-13", gates: [G1], paid: true },
    ].map((job) => Object.freeze({ ...job, gates: Object.freeze(job.gates) })),
  ),
});

/** USD per million tokens; past `tier.inputTokens` prompt tokens a call takes the tier's rates (spec §3.8). A missing rate is unpriced, never zero. */
export interface JobPrice {
  readonly inputPerMTok?: Money;
  readonly outputPerMTok?: Money;
  readonly tier?: {
    readonly inputTokens: number;
    readonly inputPerMTok?: Money;
    readonly outputPerMTok?: Money;
  };
}
/** The hard USD limits of one call, one trial and the whole job; the aggregate limit is the book's. */
export interface JobLimits {
  readonly call: Money;
  readonly trial: Money;
  readonly job: Money;
}
export interface JobPlan {
  /** One of `ROUND_ONE_JOBS`. */
  readonly id: string;
  readonly gate: LiveGate;
  /** The reference of the operator's release of `gate` (a HUMAN-row release). */
  readonly authorization?: string;
  /** Every credential the job uses, by its variable's name. */
  readonly credentials: readonly string[];
  /** The credential the model route's broker presents: one of `credentials`. */
  readonly routeCredential?: string;
  readonly trials: number;
  readonly callsPerTrial: number;
  /** Each call's hard token bounds, which price its worst case. */
  readonly callBounds: { readonly inputTokens: number; readonly outputTokens: number };
  readonly price?: JobPrice;
  readonly limits?: JobLimits;
  /** The variables a child of the job receives besides `HOME` and `TMPDIR` (`openJobChildren`). */
  readonly childEnvNames: readonly string[];
}
/** A credential as the records hold it: its name and whether it was present, never its value. */
export interface JobCredential {
  readonly name: string;
  readonly provided: "yes" | "no";
}
export interface JobAdmission {
  readonly plan: JobPlan;
  /** `<id>/<attempt>`: every attempt, a manual re-run included, is its own entry in the book. */
  readonly ref: string;
  readonly paid: boolean;
  readonly credentials: readonly JobCredential[];
  /** The priced worst case reserved for the job; null for a job that spends nothing. */
  readonly reserved: Money | null;
}
export interface JobEntry {
  readonly gate: LiveGate;
  readonly reserved: Money;
  readonly spent: Money;
  readonly isHeld: boolean;
  readonly hasEnded: boolean;
}
/** The book as its journal holds it: each gate's release, and each attempt's entry, in order. */
export interface JobJournal {
  readonly releases: readonly {
    readonly gate: LiveGate;
    readonly amount: Money;
    readonly reference: string;
  }[];
  readonly entries: readonly (JobEntry & { readonly ref: string })[];
}
/** The round's reservations against its cap, released per gate. */
export interface JobBook {
  /** A frozen copy of the book's releases and entries, from which `createJobBook` restores it. */
  journal(): JobJournal;
  /** Releases `amount` of the cap to `gate` under the operator's release `reference`. */
  release(gate: LiveGate, amount: Money, reference: string): Refusal | null;
  /** Records a held job's unsettled cost, which ends the hold and frees the rest of its reservation. */
  reconcile(ref: string, cost: Money): Refusal | null;
  entry(ref: string): JobEntry | undefined;
  /** What `gate`'s release still holds after every job's claim, or null before its release. */
  remaining(gate: LiveGate): Money | null;
}
export interface JobAdmissionDeps {
  readonly book: JobBook;
  /** Whether a credential is present, by name; its value is never read here. */
  readonly present: (name: string) => boolean;
  /** Whether STOP-PAID is present now. */
  readonly stopPaid: () => boolean;
}
export interface JobStep {
  readonly trial: number;
  readonly call: number;
}
/** What one step used; a count left out is unknown. */
export interface JobUsage {
  readonly inputTokens?: number;
  readonly outputTokens?: number;
}
export interface JobRunDeps {
  readonly book: JobBook;
  readonly stopPaid: () => boolean;
  /** One step: a paid job's model call. A throw leaves its cost unknown, so it holds the job. */
  readonly step: (at: JobStep) => Promise<JobUsage>;
}
export interface JobRecord {
  readonly ref: string;
  readonly gate: LiveGate;
  readonly credentials: readonly JobCredential[];
  readonly reserved: Money | null;
  readonly spent: Money;
  readonly steps: number;
  readonly outcome: "completed" | "stopped" | "held";
  /** The stop's or the hold's code and path. */
  readonly reason?: Refusal;
}

interface Entry {
  gate: LiveGate;
  reserved: Money;
  spent: Money;
  isHeld: boolean;
  hasEnded: boolean;
}
interface BookState {
  readonly cap: Money;
  readonly releases: Map<LiveGate, { readonly amount: Money; readonly reference: string }>;
  readonly entries: Map<string, Entry>;
}
const BOOKS = new WeakMap<JobBook, BookState>();
const ZERO: Money = { currency: "USD", amount: { coefficient: "0", scale: 0 } };
const MILLIONTH: Decimal = { coefficient: "1", scale: 6 };
const isUsd = (m: unknown): m is Money => checkMoney(m, ["USD"]).ok;
const isCount = (n: unknown): n is number => Number.isSafeInteger(n) && (n as number) >= 0;
const exceeds = (a: Money, b: Money): boolean => compareMoney(a, b) === "greater";
const larger = (a: Money, b: Money): Money => (exceeds(a, b) ? a : b);
/** A job's claim on its gate: its reservation while it runs or is held, else what it spent. */
const claimOf = (e: Entry): Money =>
  e.hasEnded && !e.isHeld ? e.spent : larger(e.reserved, e.spent);

/** A frozen deep copy of plain data. */
const frozen = <T>(value: T): T => {
  const copy = structuredClone(value);
  const freeze = (v: unknown): void => {
    if (typeof v === "object" && v !== null) {
      Object.values(v).forEach(freeze);
      Object.freeze(v);
    }
  };
  freeze(copy);
  return copy;
};

/** Replays `journal` into a fresh book: each release as `release` takes it, then each entry in order. */
function replay(book: JobBook, state: BookState, journal: JobJournal): Refusal | null {
  const bad = (reason: string, ...at: (string | number)[]) =>
    refusal("invalid_params", reason, ["journal", ...at]);
  // A plain boolean, so the lists keep their declared element types below.
  const isList = (x: unknown): boolean => Array.isArray(x);
  if (!isList(journal?.releases) || !isList(journal.entries)) {
    return bad("a journal lists its releases and its entries");
  }
  for (const [i, r] of journal.releases.entries()) {
    const isGate = r?.gate === G0 || r?.gate === G1;
    if (!isGate || book.release(r.gate, r.amount, r.reference) !== null) {
      return bad(
        "each release names a gate once, in USD, under a reference, within the cap",
        "releases",
        i,
      );
    }
  }
  for (const [i, e] of journal.entries.entries()) {
    const [, id = "", attempt = ""] = /^(.+)\/([1-9]\d*)$/u.exec(String(e?.ref)) ?? [];
    const before = [...state.entries.keys()].filter((r) => r.startsWith(`${id}/`)).length;
    const isEntry =
      Number(attempt) === before + 1 &&
      state.releases.has(e.gate) &&
      isUsd(e.reserved) &&
      isUsd(e.spent) &&
      typeof e.hasEnded === "boolean" &&
      typeof e.isHeld === "boolean" &&
      (e.hasEnded || !e.isHeld);
    if (!isEntry) {
      return bad(
        "each entry is its job's next attempt, under its gate's release, in USD",
        "entries",
        i,
      );
    }
    const { gate, reserved, spent, isHeld, hasEnded } = e;
    state.entries.set(e.ref, { gate, reserved, spent, isHeld, hasEnded });
  }
  return null;
}

/**
 * Makes the round's book: nothing is released until `release` names each gate's share. Given a
 * `journal` (`JobBook.journal`), it is restored from it, and an inconsistent one is refused.
 */
export function createJobBook(config: {
  readonly cap: Money;
  readonly journal?: JobJournal;
}): JobBook {
  if (!isUsd(config?.cap)) {
    throw new RefusedError(
      "testkit",
      refusal("invalid_params", "a job book's cap is USD money", ["cap"]),
    );
  }
  const state: BookState = { cap: config.cap, releases: new Map(), entries: new Map() };
  const book: JobBook = {
    journal: () =>
      frozen({
        releases: [...state.releases].map(([gate, r]) => ({ gate, ...r })),
        entries: [...state.entries].map(([ref, e]) => ({ ref, ...e })),
      }),
    release(gate, amount, reference) {
      const isMalformed = !isUsd(amount) || typeof reference !== "string" || reference === "";
      if (isMalformed || state.releases.has(gate)) {
        return refusal("invalid_params", "a gate is released once, in USD, under a reference", [
          "release",
          gate,
        ]);
      }
      const total = [...state.releases.values()].reduce((s, r) => addMoney(s, r.amount), amount);
      if (exceeds(total, state.cap)) {
        return refusal("budget_insufficient", "the releases would pass the round's cap", ["cap"]);
      }
      state.releases.set(gate, { amount, reference });
      return null;
    },
    reconcile(ref, cost) {
      const e = state.entries.get(ref);
      if (!e?.isHeld || !isUsd(cost)) {
        return refusal("invalid_params", "only a held job is reconciled, with its USD cost", [ref]);
      }
      e.spent = addMoney(e.spent, cost);
      e.isHeld = false;
      return null;
    },
    entry: (ref) => (state.entries.has(ref) ? { ...(state.entries.get(ref) as Entry) } : undefined),
    remaining: (gate) => remainingOf(state, gate),
  };
  const restored = config.journal === undefined ? null : replay(book, state, config.journal);
  if (restored) {
    throw new RefusedError("testkit", restored);
  }
  BOOKS.set(book, state);
  return book;
}

/** What `gate`'s release holds after every claim but `except`'s, or null before its release. */
function remainingOf(state: BookState, gate: LiveGate, except?: string): Money | null {
  const release = state.releases.get(gate);
  if (!release) {
    return null;
  }
  let left = release.amount;
  for (const [ref, e] of state.entries) {
    if (e.gate === gate && ref !== except) {
      left = subtractMoney(left, claimOf(e));
    }
  }
  return left;
}

/** One call's priced cost from its token counts, or null when the table cannot settle it. */
function priceOf(price: JobPrice | undefined, input?: number, output?: number): Money | null {
  if (!price || !isCount(input) || !isCount(output)) {
    return null;
  }
  const rates = price.tier && input > price.tier.inputTokens ? price.tier : price;
  const parts = [
    [rates.inputPerMTok, input],
    [rates.outputPerMTok, output],
  ] as const;
  let total = ZERO;
  for (const [rate, tokens] of parts) {
    if (!isUsd(rate)) {
      return null;
    }
    const scaled = multiplyDecimal(rate.amount, { coefficient: String(tokens), scale: 0 });
    const amount = scaled.ok ? multiplyDecimal(scaled.value, MILLIONTH) : scaled;
    if (!amount.ok) {
      return null;
    }
    total = addMoney(total, { currency: "USD", amount: amount.value });
  }
  return total;
}

const times = (m: Money, n: number): Money | null => {
  const product = multiplyDecimal(m.amount, { coefficient: String(n), scale: 0 });
  return product.ok ? { currency: "USD", amount: product.value } : null;
};

/** The plan's shape problem, as an `invalid_params` refusal, or null. */
function malformed(plan: JobPlan): Refusal | null {
  const bad = (path: string, reason: string) => refusal("invalid_params", reason, ["plan", path]);
  if (typeof plan?.id !== "string" || !Array.isArray(plan.credentials)) {
    return bad("id", "a plan names its job and its credentials");
  }
  if (![plan.trials, plan.callsPerTrial].every((n) => isCount(n) && n > 0)) {
    return bad("trials", "a plan runs at least one trial of at least one call");
  }
  const bounds = plan.callBounds;
  if (!isCount(bounds?.inputTokens) || !isCount(bounds.outputTokens)) {
    return bad("callBounds", "each call has hard token bounds");
  }
  return Array.isArray(plan.childEnvNames)
    ? null
    : bad("childEnvNames", "a plan lists its children's variable names");
}

/** A paid plan's money checks, in order: release, credentials, price and limits; or its worst case. */
function paidChecks(
  plan: JobPlan,
  state: BookState,
  credentials: readonly JobCredential[],
): Refusal | Money {
  const release = state.releases.get(plan.gate);
  if (!release || plan.authorization === undefined || release.reference !== plan.authorization) {
    return refusal("unauthorized", "a paid job runs only under its gate's release", [
      "plan",
      "authorization",
    ]);
  }
  if (plan.routeCredential === undefined || !plan.credentials.includes(plan.routeCredential)) {
    return refusal("secret_unbound", "the model route's credential is a named one", [
      "plan",
      "routeCredential",
    ]);
  }
  const absent = credentials.find((c) => c.provided === "no");
  if (absent) {
    return refusal("secret_unavailable", "every named credential is present", [
      "credentials",
      absent.name,
    ]);
  }
  const callWorst = priceOf(plan.price, plan.callBounds.inputTokens, plan.callBounds.outputTokens);
  const worst = callWorst && times(callWorst, plan.trials * plan.callsPerTrial);
  const limits = plan.limits;
  const isLimited = [limits?.call, limits?.trial, limits?.job].every(isUsd);
  if (!worst || !isLimited) {
    return refusal("budget_unpriced", "a paid job's worst case is priced under hard limits", [
      "plan",
      worst ? "limits" : "price",
    ]);
  }
  return worst;
}

/** Admits `plan` and reserves its worst case, or refuses it with a code of `JOB_REFUSALS`. */
export function admitJob(plan: JobPlan, deps: JobAdmissionDeps): JobAdmission | Refusal {
  const state = BOOKS.get(deps?.book);
  const shape = malformed(plan);
  if (!state || shape) {
    return shape ?? refusal("invalid_params", "a job is admitted against a job book", ["book"]);
  }
  const job = ROUND_ONE_JOBS.jobs.find((j) => j.id === plan.id);
  if (!job?.gates.includes(plan.gate)) {
    return refusal("not_admitted", "the job is not one of the round's at this gate", [
      "plan",
      "id",
    ]);
  }
  const credentials = plan.credentials.map((name): JobCredential => ({
    name,
    provided: deps.present(name) ? "yes" : "no",
  }));
  const attempt = [...state.entries.keys()].filter((r) => r.startsWith(`${plan.id}/`)).length + 1;
  const base = { plan, ref: `${plan.id}/${attempt}`, paid: job.paid, credentials };
  if (!job.paid) {
    return { ...base, reserved: null };
  }
  if (deps.stopPaid()) {
    return refusal("forbidden", "STOP-PAID is present, so no paid job is admitted", ["STOP-PAID"]);
  }
  const worst = paidChecks(plan, state, credentials);
  if ("kind" in worst) {
    return worst;
  }
  const left = remainingOf(state, plan.gate) as Money;
  if (exceeds(worst, left)) {
    return refusal("budget_insufficient", "the worst case passes what the gate's release holds", [
      "aggregate",
      plan.gate,
    ]);
  }
  state.entries.set(base.ref, {
    gate: plan.gate,
    reserved: worst,
    spent: ZERO,
    isHeld: false,
    hasEnded: false,
  });
  return { ...base, reserved: worst };
}

/** The first limit the next call's worst case would pass, or null. */
function limitPassed(
  admission: JobAdmission,
  state: BookState,
  spent: { readonly trial: Money; readonly job: Money },
): JobLimit | null {
  const { plan } = admission;
  const limits = plan.limits as JobLimits;
  const worst = priceOf(plan.price, plan.callBounds.inputTokens, plan.callBounds.outputTokens);
  const aggregate = subtractMoney(remainingOf(state, plan.gate, admission.ref) ?? ZERO, spent.job);
  const left: Record<JobLimit, Money> = {
    call: limits.call,
    trial: subtractMoney(limits.trial, spent.trial),
    job: subtractMoney(limits.job, spent.job),
    aggregate,
  };
  return JOB_LIMITS.find((limit) => exceeds(worst as Money, left[limit])) ?? null;
}

/** Runs an admitted job's trials, one step at a time, and returns its record. */
export async function runJob(admission: JobAdmission, deps: JobRunDeps): Promise<JobRecord> {
  const state = BOOKS.get(deps.book);
  const entry = state?.entries.get(admission.ref);
  const { plan } = admission;
  let steps = 0;
  let spent = ZERO;
  const isOpen = !admission.paid || (entry !== undefined && !entry.hasEnded);
  const end = (outcome: JobRecord["outcome"], reason?: Refusal): JobRecord => {
    if (entry && isOpen) {
      entry.hasEnded = true;
      entry.isHeld = outcome === "held";
    }
    return {
      ref: admission.ref,
      gate: plan.gate,
      credentials: admission.credentials,
      reserved: admission.reserved,
      spent,
      steps,
      outcome,
      ...(reason ? { reason } : {}),
    };
  };
  if (!isOpen) {
    return end(
      "stopped",
      refusal("not_admitted", "an admission runs once, on its open reservation", ["ref"]),
    );
  }
  for (let trial = 1; trial <= plan.trials; trial++) {
    let trialSpent = ZERO;
    for (let call = 1; call <= plan.callsPerTrial; call++) {
      if (admission.paid) {
        if (deps.stopPaid()) {
          return end("stopped", refusal("forbidden", "STOP-PAID is present", ["STOP-PAID"]));
        }
        const limit = limitPassed(admission, state as BookState, { trial: trialSpent, job: spent });
        if (limit) {
          return end("stopped", stop(limit));
        }
      }
      let usage: JobUsage | null;
      try {
        usage = await deps.step({ trial, call });
      } catch {
        // The step's error is the caller's; what it cost is unknown, so the job is held below.
        usage = null;
      }
      steps += 1;
      if (!admission.paid) {
        continue;
      }
      const cost = priceOf(plan.price, usage?.inputTokens, usage?.outputTokens);
      if (cost === null) {
        return end(
          "held",
          refusal("reservation_held", "the price table cannot settle a step's cost", [
            "trial",
            trial,
            "call",
            call,
          ]),
        );
      }
      spent = addMoney(spent, cost);
      trialSpent = addMoney(trialSpent, cost);
      (entry as Entry).spent = spent;
      if (exceeds(cost, (plan.limits as JobLimits).call)) {
        return end("stopped", stop("call"));
      }
    }
  }
  return end("completed");
}

const stop = (limit: JobLimit): Refusal =>
  refusal("budget_exhausted", `the ${limit} limit stops the job`, ["limits", limit]);
