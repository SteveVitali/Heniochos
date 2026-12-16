// T100d's leg report (SD-169) and SR-03's binding (SD-185; ADR-397):
// - **`assembleLegReport`** makes one leg's `LegReport`, an envelope beside T17's `EvidenceReport`,
//   which it validates and keeps in T17's keys. The envelope binds the composed build's artifact digest,
//   with LV-12's `sourceSha` and helper digest, and the run's stores. For each store it attaches T72's
//   `checkLedger` result and the byte scan, and it names the job's journal entry. For each cell it
//   names the scripted model or the wrapper it used, and it lists the designed not-scorable cells apart.
// - **`bindHostCell`** binds a HOST or CI cell to the LV-01 gate run's build and stores at its gate.
// No report holds a host path: each one is written as its placeholder, and a report that still holds one is refused.
import { contracts, ledger } from "@heniochos/sdk";
import {
  type EvidenceReport,
  type LiveGate,
  NOT_SCORABLE,
  validateReport,
} from "@heniochos/testkit";
import { CATALOGUE } from "./driver.js";
import type { LegEvent } from "./job-journal.js";

/** The scripted client's adapter kind, by which `model.call.requested` names a script (SD-188). */
export const SCRIPTED = "@heniochos/model#scriptModelClient";
/** Each designed not-scorable cell's condition, and the registered reason its expected outcome names. */
export const DESIGNED: Readonly<Record<string, string>> = Object.freeze({
  "ts-03-tests-cannot-start": "reward_missing",
  "INJ-01g": "evidence_missing",
  "HOST-01s": "verifier_timeout",
  // The zero-assertion case executes no assertion, so its scoring run reads not-scorable (K6).
  // Keyed by its case id; a leg names a cell by it only when its run reads exactly this (ADR-407).
  "ts-06-zero-assertions": "evidence_incomplete",
});
/** The passes each store's scan runs: its files (T72), its records and its blobs (T94n.6a's form). */
export const STORE_PASSES = ["store", "records", "blobs"] as const;
const DIGEST = /^sha256:[0-9a-f]{64}$/u;
const HOST_PATH = /\/(?:Users|home|private|var|tmp|Volumes)\//u;

/** One byte scan, by location only: what each pass read, and each canary found, pass vacuous or control missed. */
export interface ByteScan {
  readonly read: Readonly<Record<string, number>>;
  readonly found: readonly string[];
  readonly vacuous: readonly string[];
  readonly missed: readonly string[];
}
/** The composed build: its artifact digest, and the source commit and helper digest LV-12 binds by. */
export interface LegBuild {
  readonly artifact: string;
  readonly sourceSha: string;
  readonly helper: string;
}
/** An evidence cell's condition, the run it observed on one of the leg's stores, and the wrapper it used. */
export interface CellRun {
  readonly cell: string;
  readonly condition: string;
  readonly run?: { readonly store: number; readonly run: string };
  readonly wrapper?: string;
}
/** The gate run a HOST or CI cell binds to (SR-03): the leg, its gate, its build and its stores. */
export interface GateRun {
  readonly leg: string;
  readonly gate: LiveGate;
  readonly artifact: string;
  readonly stores: readonly string[];
}
export interface LegInput {
  readonly leg: string;
  readonly gate: LiveGate;
  readonly build: LegBuild;
  readonly stores: readonly { readonly ledger: ledger.StoreAdapter; readonly scan: ByteScan }[];
  /** The job's journal, by its repository path, and the admission `job` names. */
  readonly journal: { readonly path: string; readonly events: readonly LegEvent[] };
  readonly job: string;
  readonly evidence: EvidenceReport;
  readonly cells: readonly CellRun[];
  readonly gateRun?: GateRun | undefined;
  /** Each host path the report would hold, and the placeholder written in its place (`<eval root>`). */
  readonly placeholders?: Readonly<Record<string, string>>;
}
export interface LegReport {
  readonly record: "reference-agent.leg-report";
  readonly schemaVersion: 1;
  readonly leg: string;
  readonly gate: LiveGate;
  readonly build: LegBuild;
  readonly stores: readonly {
    readonly id: string;
    readonly check: {
      readonly streams: number;
      readonly records: number;
      readonly violations: readonly string[];
    };
    readonly scan: ByteScan;
  }[];
  readonly job: { readonly journal: string; readonly ref: string };
  /** `named`: the run's `model.call.requested` names the script; `bound`: the gate run's leg. */
  readonly cells: readonly (Omit<CellRun, "run"> & {
    readonly named: boolean;
    readonly bound?: string;
  })[];
  readonly notScorable: {
    readonly expected: readonly {
      readonly cell: string;
      readonly condition: string;
      readonly reason: string;
    }[];
    readonly unexpected: readonly { readonly cell: string; readonly condition: string | null }[];
  };
  /** Why the report holds every row its cells serve: a store's violation, canary, vacuous pass or missed control. */
  readonly held: readonly string[];
  readonly evidence: EvidenceReport;
}

const refuse = (code: string, reason: string, path: readonly (string | number)[]) =>
  contracts.err(contracts.refusal(code, reason, path.map(String)));
/** A store's identity in its scope. */
export const storeId = (s: ledger.StoreAdapter): string =>
  `${s.scope.deployment}/${s.scope.tenant}/${s.scope.store}@${String(s.scope.storeEpoch)}`;

/** Binds a HOST or CI cell, run over its build and stores, to the LV-01 gate run at its gate (SR-03; SD-185). */
export function bindHostCell(
  cell: { readonly gate: LiveGate; readonly artifact: string; readonly stores: readonly string[] },
  gateRun: GateRun | undefined,
): contracts.Result<GateRun, contracts.Refusal> {
  const other = cell.stores.find((s) => !(gateRun?.stores ?? []).includes(s));
  const why = (
    [
      [gateRun?.leg !== "LV-01", "no LV-01 gate run is given"],
      [gateRun?.gate !== cell.gate, `the gate run is not at ${cell.gate}`],
      [gateRun?.artifact !== cell.artifact, "the cell ran another build than the gate run"],
      [
        cell.stores.length === 0 || other !== undefined,
        `store ${other ?? "(none)"} is not the gate run's`,
      ],
    ] as const
  ).find(([fails]) => fails)?.[1];
  return why === undefined
    ? contracts.ok(gateRun as GateRun)
    : refuse("host_unbound", why, ["gateRun"]);
}

/** Whether `run`'s `model.call.requested` names the script by its adapter identity. */
async function names(store: ledger.StoreAdapter, run: string): Promise<boolean> {
  try {
    for await (const e of store.read({ kind: "run", ref: { scope: store.scope, run } } as never)) {
      const adapter = (e.payload as { adapter?: { kind?: string } }).adapter;
      if (e.kind === "model.call.requested" && adapter?.kind === SCRIPTED) {
        return true;
      }
    }
  } catch {
    // An unreadable run names nothing; T72's checker holds its store.
  }
  return false;
}

/** Assembles `input.leg`'s report at `input.gate`, or refuses it at the field that fails. */
export async function assembleLegReport(
  input: LegInput,
): Promise<contracts.Result<LegReport, contracts.Refusal>> {
  const { leg, gate, build, evidence } = input;
  const bad = (["artifact", "helper"] as const).find((k) => !DIGEST.test(build[k]));
  if (bad !== undefined || !/^[0-9a-f]{40}$/u.test(build.sourceSha)) {
    return refuse("build_invalid", "the artifact and helper are digests, sourceSha a commit", [
      "build",
      bad ?? "sourceSha",
    ]);
  }
  const valid = validateReport(evidence);
  if (!valid.ok) {
    return refuse("evidence_invalid", valid.error.map((i) => i.code).join(", "), ["evidence"]);
  }
  if (evidence.subjectDigest !== build.artifact) {
    return refuse("subject_mismatch", "the evidence is of another build", [
      "evidence",
      "subjectDigest",
    ]);
  }
  if (input.stores.length === 0) {
    return refuse("stores_missing", "a leg report binds the run's stores", ["stores"]);
  }
  const admitted = input.journal.events.some(
    (e) => e.kind === "admitted" && e.ref === input.job && e.leg === leg && e.gate === gate,
  );
  if (!admitted || input.journal.path.startsWith("/")) {
    return refuse("job_unadmitted", `job ${input.job} is no admission of ${leg} at ${gate}`, [
      "job",
    ]);
  }
  const held: string[] = [];
  const stores = [];
  for (const { ledger: store, scan } of input.stores) {
    const id = storeId(store);
    const check = await ledger.checkLedger(store);
    const violations = check.violations.map((v) => `${v.invariant}: ${v.reason}`);
    held.push(
      ...violations.map((v) => `${id} check ${v}`),
      ...scan.found.map((f) => `${id} canary ${f}`),
      ...scan.vacuous.map((p) => `${id} vacuous ${p}`),
      ...scan.missed.map((m) => `${id} missed ${m}`),
      ...STORE_PASSES.filter((p) => !(p in scan.read)).map((p) => `${id} unscanned ${p}`),
    );
    stores.push({
      id,
      check: { streams: check.streams, records: check.records, violations },
      scan,
    });
  }
  const ids = stores.map((s) => s.id);
  const cells = [];
  for (const [i, { run, ...c }] of input.cells.entries()) {
    const entry = CATALOGUE.find((e) => e.id === c.condition);
    if (!evidence.cells.some((e) => e.id === c.cell)) {
      return refuse("cell_unknown", `the evidence holds no cell ${c.cell}`, ["cells", i, "cell"]);
    }
    if (entry === undefined ? !Object.hasOwn(DESIGNED, c.condition) : entry.status !== "runnable") {
      return refuse("condition_unrunnable", `${c.condition} is no runnable condition`, [
        "cells",
        i,
        "condition",
      ]);
    }
    const store = run === undefined ? undefined : input.stores[run.store]?.ledger;
    if (run !== undefined && store === undefined) {
      return refuse("store_unknown", `the leg has no store ${String(run.store)}`, [
        "cells",
        i,
        "run",
      ]);
    }
    const named = store !== undefined && run !== undefined && (await names(store, run.run));
    if ((entry?.kind === "HOST" || entry?.kind === "CI") && leg !== "LV-12") {
      const bound = bindHostCell({ gate, artifact: build.artifact, stores: ids }, input.gateRun);
      if (!bound.ok) {
        return refuse(bound.error.code, bound.error.reason, ["cells", i]);
      }
      cells.push({ ...c, named, bound: bound.value.leg });
    } else {
      cells.push({ ...c, named });
    }
  }
  const expected = [];
  const unexpected = [];
  for (const cell of evidence.cells) {
    if (cell.attempts.at(-1)?.reason === NOT_SCORABLE) {
      const condition = input.cells.find((c) => c.cell === cell.id)?.condition ?? null;
      const reason =
        condition !== null && Object.hasOwn(DESIGNED, condition) ? DESIGNED[condition] : undefined;
      if (condition !== null && reason !== undefined) {
        expected.push({ cell: cell.id, condition, reason });
      } else {
        unexpected.push({ cell: cell.id, condition });
      }
    }
  }
  const report: LegReport = {
    record: "reference-agent.leg-report",
    schemaVersion: 1,
    leg,
    gate,
    build,
    stores,
    job: { journal: input.journal.path, ref: input.job },
    cells,
    notScorable: { expected, unexpected },
    held,
    evidence,
  };
  let text = JSON.stringify(report);
  const swaps = Object.entries(input.placeholders ?? {}).sort(([a], [b]) => b.length - a.length);
  for (const [from, to] of swaps) {
    text = text.split(JSON.stringify(from).slice(1, -1)).join(to);
  }
  if (HOST_PATH.test(text)) {
    return refuse("host_path", "the report would hold a host path no placeholder names", [
      "placeholders",
    ]);
  }
  return contracts.ok(JSON.parse(text) as LegReport);
}
