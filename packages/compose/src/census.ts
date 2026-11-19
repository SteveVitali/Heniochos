/**
 * The composition census (SD-046; ADR-123; REQ-KRN-224, REQ-ARCH-917, REQ-PLAT-408, REQ-SCOPE-301; K7
 * §6.5, L7 §5.3, X3 §5.3). Over one fixture run of a composition it joins each bound slot's instance
 * to its exercised calls, to the first committed event naming its instance id as `producer` (or its
 * declared `silent` reason, which excuses only the event, never an unused binding) and to its semantic
 * oracle; it checks that every bound run seam received a call, that every registered part, tool, hook
 * or surface entry has a production call site, and that on the same run each model call was preceded
 * by a budget call, and the first exec call by a decision and a durable append. Then, per bound slot and
 * per bound seam, it re-runs the composition with that binder missing, and each mutant must fail. The
 * instrumentation is test-only, at the public boundary: the seams are wrapped before the run gets them.
 */
import type { Digest, EventEnvelope } from "@heniochos/contracts";
import type {
  Assembly,
  Component,
  ComponentDeclaration,
  SlotKey,
} from "@heniochos/contracts/compose";
import type { RunEnv } from "@heniochos/contracts/harness";
import { type AssemblySinks, type RunAssembly, assemble } from "./assemble.js";
import type { BoundPlan } from "./bind.js";
import { intercept, isThenable } from "./intercept.js";
import { CATALOGUE } from "./slots.js";

type Event = Pick<EventEnvelope, "kind" | "seq" | "producer">;
/** One instance's census row: its slot, its calls, its first event under its instance id, its silent reason and its oracle. */
export interface CensusRow {
  readonly instance: string;
  readonly kind: ComponentDeclaration["kind"];
  readonly slot: SlotKey;
  readonly calls: number;
  readonly firstEvent?: number;
  readonly silent?: string;
  readonly oracle: "passed" | "failed" | "missing";
  readonly verdict: "passed" | "unexercised" | "no-event" | "oracle-failed" | "oracle-missing";
}
/** A registered part, tool, hook or surface entry and the production call sites found for it (REQ-SCOPE-301). */
export interface CensusEntry {
  readonly entry: string;
  readonly class: "part" | "tool" | "hook" | "surface";
  readonly callSites: readonly string[];
}
export type Invariant = "budget" | "decision" | "checkpoint";
/** What one fixture run of a composition showed. */
export interface CensusEvidence {
  readonly composition: string;
  readonly planDigest: Digest;
  readonly instances: readonly {
    readonly id: string;
    readonly kind: ComponentDeclaration["kind"];
    readonly slot: SlotKey;
    readonly calls: number;
    readonly silent?: string;
    readonly oracle?: boolean;
  }[];
  /** Each bound run seam and the calls it received. */
  readonly seams: readonly { readonly seam: string; readonly calls: number }[];
  /** Every seam call in order, as `<seam>.<method>`, with `sink.durable` once an append has resolved. */
  readonly log: readonly string[];
  readonly events: readonly Event[];
  readonly entries?: readonly CensusEntry[];
  /** Why the run gave no evidence (its assembly refused, or the run threw). */
  readonly error?: "assembly-refused" | "run-threw";
}
export interface CensusReport {
  readonly composition: string;
  readonly planDigest: Digest;
  readonly passed: boolean;
  readonly rows: readonly CensusRow[];
  readonly seams: readonly {
    readonly seam: string;
    readonly calls: number;
    readonly verdict: "passed" | "unexercised";
  }[];
  readonly entries: readonly (CensusEntry & { readonly verdict: "passed" | "no-call-site" })[];
  readonly invariants: readonly { readonly name: Invariant; readonly holds: boolean }[];
  readonly error?: CensusEvidence["error"];
}

/** Each model call preceded by a budget call since the last one; the first exec call preceded by a decision and a durable append. */
function invariants(log: readonly string[]): CensusReport["invariants"] {
  const seam = (e: string): string => e.slice(0, e.indexOf("."));
  let budgeted = false;
  let budget = true;
  for (const e of log) {
    if (seam(e) === "budget") {
      budgeted = true;
    }
    if (seam(e) === "model") {
      [budget, budgeted] = [budget && budgeted, false];
    }
  }
  const firstExec = log.findIndex((e) => seam(e) === "exec");
  const before = firstExec < 0 ? log : log.slice(0, firstExec);
  return [
    { name: "budget", holds: budget },
    { name: "decision", holds: firstExec < 0 || before.some((e) => seam(e) === "decide") },
    {
      name: "checkpoint",
      holds:
        firstExec < 0 ||
        before.includes("sink.durable") ||
        before.some((e) => seam(e) === "effects"),
    },
  ];
}

/** The census of one run's evidence (REQ-KRN-224): pure. */
export function checkCensus(evidence: CensusEvidence): CensusReport {
  const rows: CensusRow[] = evidence.instances.map((i) => {
    const firstEvent = evidence.events.find((e) => e.producer.instance === i.id)?.seq;
    const oracle = i.oracle === undefined ? "missing" : i.oracle ? "passed" : "failed";
    const verdict =
      i.calls === 0
        ? "unexercised"
        : firstEvent === undefined && i.silent === undefined
          ? "no-event"
          : oracle === "missing"
            ? "oracle-missing"
            : oracle === "failed"
              ? "oracle-failed"
              : "passed";
    return {
      instance: i.id,
      kind: i.kind,
      slot: i.slot,
      calls: i.calls,
      ...(firstEvent === undefined ? {} : { firstEvent }),
      ...(i.silent === undefined ? {} : { silent: i.silent }),
      oracle,
      verdict,
    };
  });
  const seams = evidence.seams.map((s) => ({
    ...s,
    verdict: s.calls > 0 ? ("passed" as const) : ("unexercised" as const),
  }));
  const entries = (evidence.entries ?? []).map((e) => ({
    ...e,
    verdict: e.callSites.length > 0 ? ("passed" as const) : ("no-call-site" as const),
  }));
  const checks = invariants(evidence.log);
  const passed =
    evidence.error === undefined &&
    rows.every((r) => r.verdict === "passed") &&
    seams.every((s) => s.verdict === "passed") &&
    entries.every((e) => e.verdict === "passed") &&
    checks.every((c) => c.holds);
  return {
    composition: evidence.composition,
    planDigest: evidence.planDigest,
    passed,
    rows,
    seams,
    entries,
    invariants: checks,
    ...(evidence.error ? { error: evidence.error } : {}),
  };
}

/** A fresh fixture for one census run: its run seams, its sinks, and a read of the events the run committed. */
export interface CensusFixture {
  readonly seams: Partial<RunEnv>;
  readonly sinks: AssemblySinks;
  events(): Promise<readonly Event[]>;
}
/** A composition under census: its bound plan, its components, a fixture per run, its fixture run, its oracles and its registered entries. */
export interface CensusSubject {
  readonly composition: string;
  readonly bound: BoundPlan;
  readonly components: readonly Component<unknown>[];
  fixture(): CensusFixture;
  /** One fixture run of the composition over its assembly and its bound run seams. */
  run(assembly: Assembly, seams: Partial<RunEnv>): Promise<void>;
  /** A semantic oracle per component kind: whether the run shows its calls were meaningful (L7 §5.3). */
  readonly oracles: Readonly<Record<string, (events: readonly Event[]) => boolean>>;
  readonly entries?: readonly CensusEntry[];
}
/** A binder removed for a mutant: a bound slot the composition never reads, or a bound seam it never binds. */
export type MissingBinder = { readonly slot: SlotKey } | { readonly seam: string };
export interface CensusResult {
  readonly report: CensusReport;
  /** Each missing-binder mutant and whether the census failed it, as it must. */
  readonly mutants: readonly { readonly removed: MissingBinder; readonly failed: boolean }[];
  /** The census passed and every mutant failed. */
  readonly passed: boolean;
}

/** The seams with each call counted and logged, and `sink.durable` logged when an append resolves. */
function instrument(
  seams: Partial<RunEnv>,
  log: string[],
  counts: Map<string, number>,
): Partial<RunEnv> {
  return Object.fromEntries(
    Object.entries(seams).map(([name, seam]) => [
      name,
      intercept(seam, (method, fn, self, args) => {
        log.push(`${name}.${method}`);
        counts.set(name, (counts.get(name) ?? 0) + 1);
        const r = fn.apply(self, args);
        if (name === "sink" && isThenable(r)) {
          return Promise.resolve(r).then((v) => (log.push("sink.durable"), v));
        }
        return r;
      }),
    ]),
  ) as Partial<RunEnv>;
}

/** The run seams a fixture binds. */
const boundSeams = (seams: Partial<RunEnv>): string[] =>
  Object.entries(seams).flatMap(([name, seam]) => (seam === undefined ? [] : [name]));
/** An oracle's verdict; one that throws has not shown the calls were meaningful. */
const judge = (
  oracle: (events: readonly Event[]) => boolean,
  events: readonly Event[],
): boolean => {
  try {
    return oracle(events) === true;
  } catch {
    return false;
  }
};

/** An assembly whose binder for `slot` is missing: the slot is never read, so its fillers get no call. */
const withoutSlot = (a: RunAssembly, slot: SlotKey): Assembly => ({
  planDigest: a.planDigest,
  slot: <C>(key: SlotKey) =>
    key !== slot
      ? a.slot<C>(key)
      : CATALOGUE.get(key)?.cardinality.max === 1
        ? (undefined as C)
        : ([] as readonly C[]),
  chain: <I, O>(key: SlotKey) =>
    key === slot ? async (input: I) => input as unknown as O : a.chain<I, O>(key),
  stop: () => a.stop(),
});

async function censusRun(subject: CensusSubject, removed?: MissingBinder): Promise<CensusReport> {
  const f = subject.fixture();
  const log: string[] = [];
  const counts = new Map<string, number>();
  const given =
    removed !== undefined && "seam" in removed
      ? Object.fromEntries(Object.entries(f.seams).filter(([k]) => k !== removed.seam))
      : f.seams;
  const seams = instrument(given, log, counts);
  const { plan } = subject.bound;
  const base = {
    composition: subject.composition,
    planDigest: subject.bound.planDigest,
    log,
    entries: subject.entries ?? [],
  };
  const assembled = await assemble(subject.bound, {
    components: subject.components,
    seams,
    sinks: f.sinks,
  });
  const declared = new Map(
    subject.components.map((c) => [c.declaration.kind as string, c.declaration]),
  );
  if (!assembled.ok) {
    return checkCensus({
      ...base,
      instances: [],
      seams: [],
      events: [],
      error: "assembly-refused",
    });
  }
  const assembly = assembled.value;
  let error: CensusEvidence["error"];
  try {
    await subject.run(
      removed !== undefined && "slot" in removed ? withoutSlot(assembly, removed.slot) : assembly,
      seams,
    );
  } catch {
    error = "run-threw";
  }
  await assembly.stop().catch(() => undefined);
  const events = await f.events();
  const instances = plan.instances.map((i) => {
    const silent = declared.get(i.identity.kind)?.silent?.reason;
    const oracle = subject.oracles[i.identity.kind];
    return {
      id: i.id,
      kind: i.identity.kind,
      slot: i.slot,
      calls: assembly.calls(i.id),
      ...(silent === undefined ? {} : { silent }),
      ...(oracle === undefined ? {} : { oracle: judge(oracle, events) }),
    };
  });
  return checkCensus({
    ...base,
    instances,
    seams: boundSeams(f.seams).map((seam) => ({ seam, calls: counts.get(seam) ?? 0 })),
    events,
    ...(error ? { error } : {}),
  });
}

/** The census of `subject` (REQ-KRN-224, REQ-ARCH-917): one fixture run, then one run per missing-binder mutant, each of which must fail. */
export async function runCensus(subject: CensusSubject): Promise<CensusResult> {
  const report = await censusRun(subject);
  const binders: MissingBinder[] = [
    ...[...new Set(subject.bound.plan.instances.map((i) => i.slot))].map((slot) => ({ slot })),
    ...boundSeams(subject.fixture().seams).map((seam) => ({ seam })),
  ];
  const mutants = [];
  for (const removed of binders) {
    mutants.push({ removed, failed: !(await censusRun(subject, removed)).passed });
  }
  return {
    report,
    mutants,
    passed: report.passed && mutants.length > 0 && mutants.every((m) => m.failed),
  };
}
