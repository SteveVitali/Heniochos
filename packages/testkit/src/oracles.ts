/**
 * Oracles and the mutant harness (SD-049; REQ-PLAT-405; L7 §4.1–§4.2, L7:799).
 *
 * Each oracle drives a subject through named barriers or reads its observations, and returns
 * `KitAssertion`s in T17's vocabulary, so a kit can report them:
 * - `crashOracle` kills the subject at each named barrier, runs its public recovery path, and checks
 *   the outcome. A barrier never reached, or a kill the subject caught, fails.
 * - `raceOracle` parks two contenders at their barrier, then releases them in both orders and
 *   together. No sleep-based race counts as an ordering test.
 * - `modeOracle` refuses an observation forbidden in the mode a cell claims. For example, a recorded
 *   mode cannot make a provider call, and a live mode cannot run on fake time or a mocked sandbox.
 * - `classOracle` holds each effect class to its world bound: `pure` and `observe` change nothing, and
 *   an `irreversible` effect is applied at most once.
 * - `ledgerFacts` folds what the ledger claims. `crossCheck` compares it with what the world shows,
 *   counted independently of the ledger. A disagreement fails.
 * `runMutants` runs a kit's oracle on the original subject and on each required mutant. Every
 * mutant must be killed, and a surviving one fails the kit: it does not just lower a score.
 */
import { type EventEnvelope, HeniochosError, type RunRef } from "@heniochos/contracts";
import type { EffectClass, LedgerReader } from "@heniochos/contracts/run";
import type { KitAssertion } from "./conformance.js";
import type { Mode } from "./evidence.js";

/** One independent check on a subject's outcome, as a kit scenario states it. */
export interface OracleCheck {
  readonly name: string;
  readonly holds: boolean;
}
const passed = (name: string): KitAssertion => ({ name, outcome: "passed" });
const failed = (name: string, reason: string): KitAssertion => ({
  name,
  outcome: "failed",
  reason,
});
const verdict = (name: string, checks: readonly OracleCheck[], reason: string): KitAssertion =>
  checks.length === 0
    ? failed(name, "oracle-without-check")
    : checks.every((c) => c.holds)
      ? passed(name)
      : failed(name, reason);
const settle = async (
  p: Promise<unknown>,
): Promise<{ readonly ok: boolean; readonly error?: unknown }> =>
  p.then(
    () => ({ ok: true }),
    (error: unknown) => ({ ok: false, error }),
  );

/** The kill a crash oracle injects at a barrier. A subject never catches it: a killed process runs nothing more. */
export class InjectedCrash extends HeniochosError {
  constructor(readonly barrier: string) {
    super("testkit/injected_crash", `crash injected at ${barrier}`);
  }
}
/** One fresh subject over its own durable state: the operation through its barriers, its public recovery path, and the checks after. */
export interface CrashSubject {
  run(at: (barrier: string) => Promise<void>): Promise<unknown>;
  recover(): Promise<unknown>;
  check(): Promise<readonly OracleCheck[]>;
}
export interface CrashCase {
  /** The required crash points, in the order the operation passes them. */
  readonly barriers: readonly string[];
  fresh(): CrashSubject | Promise<CrashSubject>;
}

/** Runs the operation once without a crash and once per barrier killed there, each followed by recovery and the checks. */
export async function crashOracle(c: CrashCase): Promise<readonly KitAssertion[]> {
  const out: KitAssertion[] = [];
  for (const barrier of [null, ...c.barriers]) {
    const name = `crash ${barrier ?? "none"}`;
    try {
      const s = await c.fresh();
      let injected: InjectedCrash | null = null;
      const r = await settle(
        s.run(async (b) => {
          if (b === barrier && !injected) {
            throw (injected = new InjectedCrash(b));
          }
        }),
      );
      if (barrier === null && !r.ok) {
        out.push(failed(name, "subject-threw"));
      } else if (barrier !== null && !injected) {
        out.push(failed(name, "crash-point-unreached"));
      } else if (barrier !== null && r.error !== injected) {
        out.push(failed(name, "crash-swallowed"));
      } else if (barrier !== null && !(await settle(s.recover())).ok) {
        out.push(failed(name, "recovery-threw"));
      } else {
        out.push(verdict(name, await s.check(), "crash-invariant-broken"));
      }
    } catch {
      out.push(failed(name, "oracle-case-threw"));
    }
  }
  return out;
}

export const RACE_ORDERS = ["first-then-second", "second-then-first", "together"] as const;
export type RaceOrder = (typeof RACE_ORDERS)[number];
/** Two contenders over one fresh shared state. Each waits at `gate()` until the oracle releases it. */
export interface RaceSubject {
  readonly contenders: readonly [
    (gate: () => Promise<void>) => Promise<unknown>,
    (gate: () => Promise<void>) => Promise<unknown>,
  ];
  check(): Promise<readonly OracleCheck[]>;
}
export interface RaceCase {
  fresh(): RaceSubject | Promise<RaceSubject>;
}

function latch(): { readonly promise: Promise<void>; readonly open: () => void } {
  let open = (): void => undefined;
  const promise = new Promise<void>((resolve) => (open = resolve));
  return { promise, open };
}

/** Starts one contender: it runs until it reaches its gate, and waits there until released. */
function contend(run: (gate: () => Promise<void>) => Promise<unknown>) {
  const arrived = latch();
  const release = latch();
  const c = {
    reached: false,
    arrived: arrived.promise,
    release: release.open,
    done: Promise.resolve({ ok: true }) as Promise<{ readonly ok: boolean }>,
  };
  c.done = settle(
    Promise.resolve().then(() => run(() => ((c.reached = true), arrived.open(), release.promise))),
  );
  return c;
}

/** Parks both contenders at their gate, releases them in each order of `RACE_ORDERS`, and checks the result. */
export async function raceOracle(c: RaceCase): Promise<readonly KitAssertion[]> {
  const out: KitAssertion[] = [];
  for (const order of RACE_ORDERS) {
    const name = `race ${order}`;
    try {
      const s = await c.fresh();
      const a = contend(s.contenders[0]);
      const b = contend(s.contenders[1]);
      await Promise.all([a, b].map((x) => Promise.race([x.arrived, x.done])));
      if (!(a.reached && b.reached)) {
        a.release();
        b.release();
        await Promise.all([a.done, b.done]);
        out.push(failed(name, "race-gate-unreached"));
        continue;
      }
      const [x, y] = order === "second-then-first" ? [b, a] : [a, b];
      x.release();
      if (order !== "together") {
        await x.done;
      }
      y.release();
      await Promise.all([a.done, b.done]);
      out.push(verdict(name, await s.check(), "race-invariant-broken"));
    } catch {
      out.push(failed(name, "oracle-case-threw"));
    }
  }
  return out;
}

/** What a run was seen to use: a provider call, network egress, a recorded transport, fake time, an emulated sandbox. */
export const OBSERVED_FACTS = [
  "provider-call",
  "network-egress",
  "recorded-transport",
  "fake-clock",
  "emulated-sandbox",
] as const;
export type ObservedFact = (typeof OBSERVED_FACTS)[number];
/** The facts each of T17's modes forbids: recorded and synthetic modes reach nothing real, and live modes run on nothing fake. */
export const MODE_FORBIDS: Readonly<Record<Mode, readonly ObservedFact[]>> = {
  pure: ["provider-call", "network-egress"],
  simulated: ["provider-call", "network-egress"],
  "transport-replay": ["provider-call", "network-egress"],
  "real-local": ["fake-clock", "emulated-sandbox"],
  "real-provider": ["fake-clock", "recorded-transport"],
  "public-install": ["fake-clock", "emulated-sandbox"],
};
export interface ModeObservation {
  readonly name: string;
  readonly mode: Mode;
  readonly facts: readonly ObservedFact[];
}

/** One assertion per observation: failed `mode-violation` when it shows a fact its mode forbids, or claims a mode the table does not know. */
export function modeOracle(
  observations: readonly ModeObservation[],
  forbids: Readonly<Record<Mode, readonly ObservedFact[]>> = MODE_FORBIDS,
): readonly KitAssertion[] {
  return observations.map((o) => {
    const forbidden = Object.hasOwn(forbids, o.mode) ? forbids[o.mode] : undefined;
    return !forbidden || o.facts.some((f) => forbidden.includes(f))
      ? failed(`mode ${o.name}`, "mode-violation")
      : passed(`mode ${o.name}`);
  });
}

/** What the world shows of one effect: how often the target applied it, how often it was compensated, and how many distinct end states it reached. */
export interface EffectWorld {
  readonly applied: number;
  readonly compensated: number;
  readonly outcomes: number;
}
export interface ClassObservation {
  readonly name: string;
  readonly effectClass: EffectClass;
  readonly world: EffectWorld;
}
/** Each effect class's world bound after any crash, retry or recovery (R3 §4.1's classes). */
export const CLASS_BOUNDS: Readonly<Record<EffectClass, (w: EffectWorld) => boolean>> = {
  pure: (w) => w.applied === 0 && w.compensated === 0,
  observe: (w) => w.applied === 0 && w.compensated === 0,
  idempotent: (w) => w.outcomes <= 1 && w.compensated === 0,
  compensable: (w) => w.compensated <= w.applied && w.applied - w.compensated <= 1,
  irreversible: (w) => w.applied <= 1 && w.compensated === 0,
};

/** One assertion per observation: failed `class-violation` when the world exceeds its class's bound. */
export function classOracle(observations: readonly ClassObservation[]): readonly KitAssertion[] {
  return observations.map((o) =>
    CLASS_BOUNDS[o.effectClass]?.(o.world)
      ? passed(`class ${o.name}`)
      : failed(`class ${o.name}`, "class-violation"),
  );
}

/** Counts of named facts. */
export type Facts = Readonly<Record<string, number>>;

/** What the ledger claims: each event of `run` that `classify` names counts once under that name. It reads only the ledger. */
export async function ledgerFacts(
  reader: LedgerReader,
  run: RunRef,
  classify: (event: EventEnvelope) => string | null,
): Promise<Facts> {
  const out: Record<string, number> = {};
  for await (const e of reader.events(run)) {
    const k = classify(e);
    if (k !== null) {
      out[k] = (out[k] ?? 0) + 1;
    }
  }
  return out;
}

/** One assertion per fact either side names: failed `world-ledger-divergence` where the world and the ledger disagree. */
export function crossCheck(world: Facts, ledger: Facts): readonly KitAssertion[] {
  const keys = [...new Set([...Object.keys(world), ...Object.keys(ledger)])].sort();
  if (keys.length === 0) {
    return [{ name: "world-ledger", outcome: "not-run", notRun: "blocked", reason: "no-facts" }];
  }
  return keys.map((k) =>
    (world[k] ?? 0) === (ledger[k] ?? 0)
      ? passed(`world-ledger ${k}`)
      : failed(`world-ledger ${k}`, "world-ledger-divergence"),
  );
}

/** A required mutant: the subject with one seeded fault. */
export interface Mutant<S> {
  readonly id: string;
  make(): S | Promise<S>;
}
/** A kit's required mutants of one subject, and the oracle that must pass the original and kill each mutant. */
export interface MutantSuite<S = unknown> {
  original(): S | Promise<S>;
  readonly mutants: readonly Mutant<S>[];
  oracle(subject: S): Promise<readonly (KitAssertion | OracleCheck)[]>;
}

const failing = (results: readonly (KitAssertion | OracleCheck)[]): boolean =>
  results.some((r) => ("holds" in r ? !r.holds : r.outcome === "failed"));
const clean = (results: readonly (KitAssertion | OracleCheck)[]): boolean =>
  results.length > 0 && results.every((r) => ("holds" in r ? r.holds : r.outcome === "passed"));

/**
 * Runs the oracle on the original, which must pass every check, and on each mutant, which must be
 * killed: some check fails, or the oracle throws on it. A mutant the oracle only passes or cannot run
 * survives, and fails with `required-mutant-survived`.
 */
export async function runMutants<S>(suite: MutantSuite<S>): Promise<readonly KitAssertion[]> {
  const out: KitAssertion[] = [];
  try {
    out.push(
      clean(await suite.oracle(await suite.original()))
        ? passed("mutant original")
        : failed("mutant original", "oracle-rejects-original"),
    );
  } catch {
    out.push(failed("mutant original", "oracle-rejects-original"));
  }
  const seen = new Set<string>();
  for (const m of suite.mutants) {
    const name = `mutant ${m.id}`;
    if (seen.has(m.id)) {
      out.push(failed(name, "mutant-id-duplicate"));
      continue;
    }
    seen.add(m.id);
    const killed = await Promise.resolve()
      .then(async () => failing(await suite.oracle(await m.make())))
      .catch(() => true);
    out.push(killed ? passed(name) : failed(name, "required-mutant-survived"));
  }
  return out;
}
