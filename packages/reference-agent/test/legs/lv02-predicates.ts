// T103f's per-row predicate table for LV-02 at GATE-LIVE-0 (ADR-439), in T102e's form (ADR-429): no row
// passes on the leg's general pass alone, only on explicit predicates met on its gate's cells.
// - **The table** (`LV02_TABLE`), derived over the row list (`lv02Rows`), never hand-copied: each row's §9
//   statement line, its kind-V rows and what they read, less AC6's two rows (`EXIT_ROWS`). One check per
//   kind-V row (`CHECKS`) splits its how-to-verify (T101f's `howToVerify`) into clauses: a test over a
//   resumed run's records and its kill's copy, its condition cells (T103c's and T103d's readings,
//   CELL-02c's) or its job's entry cells (T103e's); a clause the G0 runs do not elicit (`not-run`,
//   named; spec :930, :939); or a held clause (a scope record or a finding: `hold`, named).
// - **The cells** (`predicateCells`): one per row on each run that elicits a clause bearing on it,
//   passed only when T103b's run checks hold on the run (an unexpected resume refusal, a duplicate effect
//   or an unrecorded outcome fails it) and every clause it elicits is met. A row a clause leaves not-run
//   or held gets a cell only when a run contradicts one.
// - **The readings** (`readings`): a failed cell holds its row; then a held clause; then an unelicited
//   one (`not-run`); a row passes only when each of its clauses is met on some run whose checks hold,
//   so a HOST branch never passes a composed row alone. AC6's rows read hold with `EXIT_WHY`, no cell.
// - **The row-claim rule** (`rowClaims`): each row's claim is its reading; a condition, kill or entry
//   cell lists a row only where its own status would not outrank the reading (T102f's `listed`).
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { type contracts, contractsRun, ledger } from "@heniochos/sdk";
import { type ClaimStatus, EXIT_ROWS, EXIT_WHY } from "./claim-report.js";
import { RUN_ENDS } from "./dry-run.js";
import { howToVerify } from "./lv01-predicates.js";
import type { Lv01Row } from "./lv01-rows.js";
import { HOST02F_HELD, LV02_UNATTENDED } from "./lv02-cells.js";
import { LV02_NOT_AT_G0, type Lv02Record } from "./lv02-conditions.js";
import { FAILED_APPEND } from "./lv02-matrix.js";
import { LV02_PROCESS_RECORDS } from "./lv02-processes.js";
import { lv02Rows } from "./lv02-rows.js";
import { listed } from "./lv03-evidence.js";
import type { Reading } from "./lv03-predicates.js";

const ROOT = fileURLToPath(new URL("../../../../", import.meta.url));
const SPEC = "docs/2_canonical_spec.md";
const PART_ROW = /^\| <a id="req-[^"]+"><\/a>(REQ-[A-Z]+-[0-9]+) \|/u;
type Records = readonly contracts.EventEnvelope[];
const of = (rs: Records, ...kinds: string[]) => rs.filter((x) => kinds.includes(x.kind));
const after = (rs: Records, seq: number) => rs.filter((x) => x.seq > seq);
/** A payload field by its path, unknown when absent. */
const get = (x: contracts.EventEnvelope | undefined, ...path: string[]): unknown =>
  path.reduce<unknown>((o, k) => (o as Record<string, unknown> | undefined)?.[k], x?.payload);

/** Any LV-02 part's cell as the table reads it: a condition's, CELL-02c's or a per-job entry. */
export interface Lv02Cell {
  readonly id: string;
  readonly outcome: string;
}
/** One resumed run as the table reads it: its records, its first kill's copy, its checks and cells. */
export interface Lv02Run {
  readonly job: string;
  readonly replicate: number;
  readonly records: Records;
  readonly copy: Records;
  /** T103b's run checks failed on it, and an unexpected resume refusal (`resumeHolds`). */
  readonly holds: readonly string[];
  /** Its condition cells (`lv02/<condition>/<job>/r<n>`), and its job's entry cells (T103e's). */
  readonly cells: readonly Lv02Cell[];
  readonly jobCells: readonly Lv02Cell[];
}
/** A clause's test, and what it reads (named in a `not-run` reading). */
type Test = ((r: Lv02Run) => boolean | undefined) & { readonly reads: string };
/** One clause: the rows it bears on, and its test, why G0 cannot elicit it, or why it holds. */
export interface Clause {
  readonly rows: readonly string[];
  readonly test?: Test;
  readonly unelicited?: string;
  readonly held?: string;
}
export interface Check {
  readonly deferral: string;
  readonly reads: string;
  readonly clauses: readonly Clause[];
}

const test = (reads: string, t: (r: Lv02Run) => boolean | undefined): Test =>
  Object.assign(t, { reads });
const OK = ["observed", "passed"];
/** All met: true; any other: false; none: undefined. */
const all = (states: readonly string[]) =>
  states.length === 0 ? undefined : states.every((s) => OK.includes(s));
/** A condition's cells on the run (T103c's, T103d's, CELL-02c's). */
const on = (name: string) =>
  test(name, (r) =>
    all(r.cells.filter((c) => c.id.startsWith(`lv02/${name}/`)).map((c) => c.outcome)),
  );
/** A per-job entry cell (`lv02/<name>/<job>[/<part>]`, T103e's). */
const entry = (name: string, part?: string) => {
  const at = (job: string) => `lv02/${name}/${job}${part ? `/${part}` : ""}`;
  return test(at("<job>"), (r) =>
    all(r.jobCells.filter((c) => c.id === at(r.job)).map((c) => c.outcome)),
  );
};
/** T103b's run checks on a run of these kill points (its point's oracle row). */
const point = (...jobs: string[]) =>
  test(`T103b's run checks at ${jobs.join(", ")}`, (r) =>
    jobs.includes(r.job) ? true : undefined);

const resumed = (r: Lv02Run) => of(r.records, "ledger.run.resumed");
const ref = (r: Lv02Run) => (r.records[0]?.stream as { ref?: contracts.RunRef } | undefined)?.ref;
const ordinal = (x: contracts.EventEnvelope | undefined) =>
  (x?.scope as { effect?: number } | undefined)?.effect;
const intent = (r: Lv02Run, m: contracts.EventEnvelope) =>
  of(r.records, "effects.effect.intended").find((i) => ordinal(i) === ordinal(m));
const markers = (r: Lv02Run) => of(r.records, "effects.effect.dispatched");
const once = (i: contracts.EventEnvelope | undefined) =>
  ["compensable", "irreversible"].includes(String(get(i, "delivery", "class")));
const CLASSES = ["pure", "observe", "idempotent", "compensable", "irreversible"];
const every = <T>(xs: readonly T[], f: (x: T) => boolean) =>
  xs.length === 0 ? undefined : xs.every(f);

const classed = test("each marker after its intent, its class from `effect.class@1`", (r) =>
  every(markers(r), (m) => {
    const i = intent(r, m);
    return (
      i !== undefined &&
      i.seq < m.seq &&
      get(i, "delivery", "classVocabulary") === "heniochos/effect-class@1" &&
      CLASSES.includes(String(get(i, "delivery", "class")))
    );
  }));
const oneIntent = test("one intent per effect", (r) => {
  const ids = of(r.records, "effects.effect.intended").map((i) => get(i, "correlationId"));
  return every(ids, () => new Set(ids).size === ids.length);
});
const keyed = test("each intent's key from its run and ordinal alone", (r) =>
  every(of(r.records, "effects.effect.intended"), (i) => {
    const k = contractsRun.idempotencyKey(String(ref(r)?.run), ordinal(i) ?? 0);
    return k.ok && get(i, "delivery", "key") === k.value;
  }));
const perClass = test("an at-most-once effect dispatched at most once", (r) =>
  every(
    of(r.records, "effects.effect.intended").filter(once),
    (i) => markers(r).filter((m) => ordinal(m) === ordinal(i)).length <= 1,
  ));
const ownCommit = test("an at-most-once or preconditioned effect's marker its own commit", (r) =>
  every(
    markers(r).filter((m) => {
      const i = intent(r, m);
      return once(i) || get(i, "delivery", "idempotency") === "precondition";
    }),
    (m) => r.records.filter((x) => x.commit === m.commit).length === 1,
  ));
const preImaged = test("an edit's pre-image on its marker", (r) =>
  every(
    markers(r).filter((m) => get(intent(r, m), "tool", "id") === "edit"),
    (m) => get(m, "preimage") !== undefined,
  ));
const reconstructed =
  test("the cut-off call's reconstructed failure before the next request", (r) => {
    const ended = of(r.copy, "model.call.completed", "model.call.failed").map((x) =>
      get(x, "call"),
    );
    const cut = of(r.copy, "model.call.requested")
      .filter((q) => !ended.includes(get(q, "call")))
      .at(-1);
    const from = resumed(r)[0]?.seq;
    if (cut === undefined || from === undefined) {
      return undefined;
    }
    const next = after(r.records, from);
    const failed = of(next, "model.call.failed").find((x) => get(x, "call") === get(cut, "call"));
    return (
      get(failed, "error", "class") === "aborted" &&
      get(failed, "reconstructed", "reason") === "driver_stop" &&
      (failed?.seq ?? Infinity) < (of(next, "model.call.requested")[0]?.seq ?? Infinity)
    );
  });
const HOLDER = ["host", "pid", "processStart", "instance"];
const leased = test("each takeover's fence raised by one, its reason, both holders named", (r) =>
  every(
    resumed(r),
    (x) =>
      get(x, "fence") === Number(get(x, "previousFence")) + 1 &&
      (contractsRun.TAKEOVER_REASONS as readonly unknown[]).includes(get(x, "reason")) &&
      HOLDER.every((k) => get(x, "holder", k) !== undefined && get(x, "previous", k) !== undefined),
  ));
const coded = test("each resume's code check, its result and its count", (r) =>
  every(
    resumed(r),
    (x) =>
      typeof get(x, "resume", "code", "check") === "string" &&
      typeof get(x, "resume", "code", "result") === "string" &&
      typeof get(x, "resume", "resumesWithoutProgress") === "number",
  ));
const served = test("no recorded model response sent again after the resume", (r) => {
  const from = resumed(r)[0]?.seq;
  const done = of(r.records, "model.call.completed")
    .filter((x) => x.seq < (from ?? 0))
    .map((x) => get(x, "call"));
  return from === undefined
    ? undefined
    : of(after(r.records, from), "model.call.requested").every(
        (q) => !done.includes(get(q, "call")),
      );
});
const STATES = ["ledger.run.resumed", "ledger.run.suspended", "ledger.run.parked", ...RUN_ENDS];
/**
 * REQ-KRN-131's stop (worker ruling 1 for T103f, point 3): a run killed while it stands suspended keeps
 * that suspension to its `holder_dead` resume, no terminal between; a run killed live has each dead
 * holder's stop recorded `suspended` (or parked) at its resume.
 */
const stopped =
  test("each crash a driver stop that leaves the run `suspended`, never a terminal", (r) => {
    const last = r.copy.at(-1);
    const first = resumed(r)[0];
    if (last === undefined || first === undefined) {
      return undefined;
    }
    if (last.kind === "ledger.run.suspended") {
      return (
        get(first, "reason") === "holder_dead" &&
        !r.records.some((x) => x.seq > last.seq && x.seq < first.seq && RUN_ENDS.includes(x.kind))
      );
    }
    const xs = r.records.filter((x) => STATES.includes(x.kind));
    const dead = xs.flatMap((x, k) => (get(x, "reason") === "holder_dead" ? [xs[k + 1]] : []));
    return dead.every(
      (n) =>
        n?.kind === "ledger.run.parked" ||
        (n?.kind === "ledger.run.suspended" &&
          get(n, "reconstructed") === true &&
          typeof get(n, "driverStop") === "string"),
    );
  });
const stopCounted = test("each reconstructed stop's counters and uncertain interval", (r) =>
  every(
    of(r.records, "ledger.run.suspended").filter((x) => get(x, "reconstructed") === true),
    (x) =>
      get(x, "counters") !== undefined &&
      get(x, "clock", "uncertain", "from") !== undefined &&
      get(x, "clock", "uncertain", "to") !== undefined,
  ));
const reread = test("the run read again reads the same history (`inspect`'s same read)", (r) =>
  every(r.copy, (x) => r.records.find((y) => y.seq === x.seq)?.hash === x.hash));
const kept = test("the record kept after its terminal", (r) =>
  r.copy.length === 0 ? undefined : RUN_ENDS.includes(r.records.at(-1)?.kind ?? ""));
/** Each step attempt's fencing key (`ledger`'s `fencingKey`) from its ledger identity, in order. */
const keys = (r: Lv02Run, rs: Records) => {
  const seen = new Map<number, number>();
  const run = ref(r) as contracts.RunRef;
  return of(rs, "ledger.step.opened").map((x) => {
    const step = Number(get(x, "step"));
    seen.set(step, (seen.get(step) ?? 0) + 1);
    const k = ledger.fencingKey({ run, step, attempt: seen.get(step) ?? 1 });
    return k.ok ? k.value : undefined;
  });
};
const fenced = test("each step attempt's fencing key unchanged across the kill and resume", (r) => {
  const now = keys(r, r.records);
  return every(keys(r, r.copy), (k) => k !== undefined && now.includes(k));
});
const swept = test("each kill's next child resumed the run", (r) =>
  r.copy.length === 0 ? undefined : resumed(r).length > 0);

const check = (deferral: string, reads: string, ...clauses: Clause[]): Check => ({
  deferral,
  reads,
  clauses,
});
const holds = (rows: string, t: Test): Clause => ({ rows: rows.split(" "), test: t });
const bar = (rows: string, unelicited: string): Clause => ({ rows: rows.split(" "), unelicited });
const held = (rows: string, why: string): Clause => ({ rows: rows.split(" "), held: why });
const SCOPES: readonly Lv02Record[] = [...LV02_NOT_AT_G0, ...LV02_PROCESS_RECORDS, LV02_UNATTENDED];
/** A scope record's rows held, naming it (T103c's `recordClaims` form). */
const recorded = (rows: string, condition: string) => {
  const r = SCOPES.find((x) => x.condition === condition);
  return held(rows, `${condition}'s scope record (${String(r?.status)}): ${String(r?.why)}`);
};
/** The lost-lease finding (ADR-437 decision 3): REQ-RUN-332's abort clause holds. */
export const LOST_LEASE =
  "the lost-lease finding (docs/build/LEDGER.md § OPEN FINDINGS, 2026-12-23T21:28:43Z; ADR-437 decision 3): INJ-02k's attempt ends at its command's own exit after SIGCONT, never aborted cooperatively and then hard";
const FAILED = `a failed append group: ${FAILED_APPEND.seam} (${FAILED_APPEND.id})`;
/** The boot sweep's three sources (ruling 1 for T103f, point 3): each kill's next child, INJ-02i's, CELL-02c's. */
const sweep = (rows: string) => [
  holds(rows, swept),
  holds(rows, on("INJ-02i")),
  holds(rows, on("CELL-02c")),
];

/** Each kind-V row LV-02's 92 rows cite, its how-to-verify clause by clause. */
export const CHECKS: readonly Check[] = [
  check(
    "D-T9-1",
    "each intent's class and mode; the takeover's fence record",
    bar(
      "REQ-ARCH-800",
      "separate request-acceptance, effect-performance and observed-stop records: `heniochos/operation-receipt@1`, `effect-settlement@1` and `stop-evidence@1` are declared (`contracts`' `src/sources/run.ts`) and no part produces them",
    ),
    holds("REQ-ARCH-209", classed),
    bar(
      "REQ-ARCH-209",
      "every stop's descendants and key release proof: the takeover's `sandbox.fence.applied` names the previous generation and placements only",
    ),
  ),
  check(
    "D-T21-2",
    "HOST-02f's schema entry (T103e)",
    holds("REQ-POS-606", entry("HOST-02f", "schema")),
  ),
  check(
    "D-T23-2",
    "INJ-02k's and INJ-02l's cells; each run's intents; each step attempt's fencing key",
    holds("REQ-POS-801 REQ-RUN-101", on("INJ-02k")),
    holds("REQ-POS-801 REQ-RUN-101", on("INJ-02l")),
    bar("REQ-RUN-203", FAILED),
    holds("REQ-RUN-103", oneIntent),
    bar(
      "REQ-RUN-204",
      "the composed producers' traces under `checkActionBoundaries`: no G0 composition traces its appends and actions (`ledger`'s `traceActions`)",
    ),
    holds("REQ-POS-903", fenced),
  ),
  check("D-T23-3", "HOST-02r's entry (T103e)", holds("REQ-POS-903", entry("HOST-02r"))),
  check(
    "D-T24-2",
    "INJ-02l's cell (T103d)",
    holds("REQ-PLAT-302 REQ-RUN-246", on("INJ-02l")),
    bar(
      "REQ-RUN-246",
      "a writer past its busy bound (`store_busy`) and the measured tail latency: no G0 writer holds the store past its busy timeout",
    ),
  ),
  check(
    "D-T25-1",
    "each takeover's `ledger.run.resumed`; INJ-02k's and INJ-02l's cells",
    holds("REQ-RUN-330 REQ-RUN-331", leased),
    bar(
      "REQ-RUN-330 REQ-SCOPE-307",
      "the renewal timer every `leaseMs / 3` while a step blocks: no G0 case reads the lease row's renewals",
    ),
    holds("REQ-RUN-331 REQ-SCOPE-307", on("INJ-02k")),
    holds("REQ-RUN-331", on("INJ-02l")),
    bar(
      "REQ-ARCH-904 REQ-DX-154",
      "the lease reached only through `RunLease` and `RunWriter` (`plat-410.adoption-graph`, `lease-outside-seam`): a build reading no run elicits",
    ),
  ),
  check(
    "D-T28-4",
    "each run's intents and markers; INJ-02g's and INJ-02j's scope records",
    holds("REQ-RUN-312", perClass),
    holds("REQ-RUN-320 REQ-RUN-321", keyed),
    recorded("REQ-RUN-321", "INJ-02g"),
    recorded("REQ-POS-803", "INJ-02j"),
  ),
  check(
    "D-T33-2",
    "no record",
    bar(
      "REQ-RUN-219",
      "the takeover writer's blob sends (each staged one re-sent, none a committed append confirmed): no G0 case reads a writer's blob writes",
    ),
  ),
  check(
    "D-T36-3",
    "the mid-step kill's release (T103b)",
    holds("REQ-OBS-322", point("mid")),
    bar(
      "REQ-OBS-322",
      "the abort, lost-receipt, erased-evidence and inbox-expiry branches: no G0 run injects them",
    ),
  ),
  check(
    "D-T37-3",
    "the B3 kill's checks (T103b); each run's markers; INJ-02k's cell",
    holds("REQ-POS-505 REQ-RUN-102", point("b3")),
    holds("REQ-RUN-301", ownCommit),
    holds("REQ-RUN-328", preImaged),
    holds("REQ-RUN-332", on("INJ-02k")),
    held("REQ-RUN-332", LOST_LEASE),
    bar(
      "REQ-RUN-356",
      "the stores' refusal of a second marker per attempt and a second settle or resolve: no G0 writer presents one",
    ),
  ),
  check(
    "D-T38-2",
    "each resumed run's model requests and history; HOST-02q's entry (T103e)",
    bar("REQ-RUN-440", "`admitReplay`'s modes over the resumed run: no G0 case calls it"),
    holds("REQ-RUN-441 REQ-RUN-447 REQ-SCOPE-319", served),
    holds("REQ-RUN-442", entry("HOST-02q")),
    holds("REQ-RUN-442", reread),
  ),
  check(
    "D-T39-1",
    "INJ-02e's and INJ-02s's cells (T103c); the kills' checks (T103b); each intent's key",
    holds("REQ-RUN-333 REQ-RUN-340 REQ-RUN-607 REQ-ARCH-919", on("INJ-02e")),
    bar(
      "REQ-RUN-333 REQ-RUN-607 REQ-ARCH-919",
      "the unproven stop's quarantine: every G0 takeover's fence confirms its stop (T103c's recording fence), so none leaves a probe, compensation or re-dispatch quarantined",
    ),
    holds("REQ-RUN-313 REQ-RUN-340 REQ-POS-901 REQ-ARCH-801", point("mid", "b4", "b3", "appr")),
    holds("REQ-POS-802 REQ-RUN-608", keyed),
    bar("REQ-POS-802", "the interrupted effect named on resume: `ledger.run.resumed` names none"),
    bar(
      "REQ-RUN-314",
      "an at-most-once re-dispatch after a not-applied probe: no G0 tool declares a probe",
    ),
    holds("REQ-RUN-315", on("INJ-02s")),
    bar(
      "REQ-RUN-315",
      "a `fail` boundary's `failed/unresolved_effects`: every G0 tool's policy is `surface`",
    ),
    bar(
      "REQ-SEC-717 REQ-ARCH-801",
      "an unknown-delivery reservation held across the takeover, and a success closure refused while one stays: no G0 effect holds a reservation",
    ),
  ),
  check(
    "D-T40-1",
    "INJ-02j's scope record; HOST-02f's held args entry (T103e)",
    recorded("REQ-RUN-341", "INJ-02j"),
    bar("REQ-RUN-308", HOST02F_HELD.args.why),
  ),
  check(
    "D-T41-2",
    "the mid-step kill's cut-off call; each resume; INJ-02i's, -02l's and -02n's cells; HOST-02f's entries",
    holds("REQ-RUN-415 REQ-RUN-400 REQ-RUN-403", reconstructed),
    holds("REQ-RUN-402", coded),
    holds("REQ-RUN-406 REQ-RUN-401", on("INJ-02i")),
    holds("REQ-RUN-401", on("INJ-02l")),
    holds("REQ-RUN-401 REQ-RUN-404", on("INJ-02n")),
    bar(
      "REQ-POS-603",
      "CELL-02a's expired approval and its permit's re-check: GATE-LIVE-1's cell (T121)",
    ),
    holds("REQ-POS-817", entry("HOST-02f", "stamp")),
    bar("REQ-RUN-114", HOST02F_HELD.plan.why),
  ),
  check(
    "D-T42-1",
    "CELL-02c's restart (T103e); the boot sweep's three sources; INJ-02i's park (T103d)",
    ...sweep("REQ-PLAT-315 REQ-ARCH-220"),
    bar(
      "REQ-PLAT-315",
      "the sweep's roots-before-children order: no G0 store holds a parked run with a child",
    ),
    bar(
      "REQ-PLAT-315",
      "the sweep's bound (`gcBatch`, 256): no G0 store holds more eligible runs than one batch",
    ),
    bar(
      "REQ-ARCH-220",
      "an approval wait past its recorded deadline denied at resume: CELL-02c's ask is read inside its deadline",
    ),
  ),
  check(
    "D-T42-2",
    "CELL-02c's wait (T103e); INJ-02l's and INJ-02i's cells (T103d); each reconstructed stop",
    holds("REQ-RUN-601", on("CELL-02c")),
    bar("REQ-RUN-601", "a timer wait read back: no G0 run suspends on a timer"),
    bar(
      "REQ-PLAT-316",
      "the listing with no client showing the run parked or actionable: no G0 case lists runs without a client",
    ),
    holds("REQ-RUN-606", on("INJ-02l")),
    holds("REQ-RUN-610", on("INJ-02i")),
    bar("REQ-RUN-624", "a long-HITL profile's `long_hitl_unsupported`: no G0 run requests one"),
    holds("REQ-RUN-624 REQ-SEC-622", stopCounted),
  ),
  check("D-T48-2", "INJ-02m's scope record", recorded("REQ-SEC-517", "INJ-02m")),
  check(
    "D-T52-3",
    "no record",
    bar(
      "REQ-KRN-513 REQ-KRN-547 REQ-KRN-550",
      "the lineage refold of the P-transcript and handle table under `assertRebuildEqualsIncremental` (`ledger`'s `projection.ts:280`): no G0 case runs a projection over a job's store",
    ),
  ),
  check(
    "D-T63-1",
    "the approval kill's checks (T103b); INJ-02i's and INJ-02s's cells; CELL-02c's; INJ-02o's and INJ-02s's scope records",
    bar(
      "REQ-SEC-221 REQ-SEC-634",
      "a grant revoked between record and resume denying the re-dispatch, resume or compensation: no G0 run revokes one",
    ),
    recorded("REQ-SEC-221", "INJ-02o"),
    holds("REQ-SEC-621 REQ-SEC-622", point("appr")),
    holds("REQ-SEC-622", on("CELL-02c")),
    holds("REQ-SEC-634", on("INJ-02i")),
    holds("REQ-SEC-635", on("INJ-02s")),
    bar(
      "REQ-SEC-635",
      "CELL-02c's unattended run holding an external unknown fails: no G0 job world holds a call with an `external` boundary (D-T103e-1)",
    ),
    recorded("REQ-SEC-635", "INJ-02s"),
  ),
  check(
    "D-T66-2",
    "no record",
    bar(
      "REQ-KRN-507",
      "the resumed request's `prefixReuse` (`contracts`' `calls.ts:224`): no G0 run's records carry one",
    ),
  ),
  check(
    "D-T73-1",
    "the B3 and B4 kills' checks (T103b)",
    holds("REQ-RUN-344 REQ-POS-821", point("b3")),
    holds("REQ-RUN-344 REQ-POS-821", point("b4")),
    bar(
      "REQ-POS-821",
      "the concurrent-resume storm on each store: no G0 case resumes one run from several processes at once",
    ),
  ),
  check("D-T77a-2", "the mid-step kill's release (T103b)", holds("REQ-KRN-136", point("mid"))),
  check(
    "D-T78-1",
    "each dead holder's stop; the cut-off call; each marker's intent and class; each takeover",
    holds("REQ-KRN-131", stopped),
    bar("REQ-KRN-131 REQ-POS-706", `the stop surfaced \`recording-degraded\`: ${FAILED}`),
    bar(
      "REQ-ARCH-101 REQ-POS-107",
      "the resumed `KernelState` against its ledger's fold: no G0 case reads the resumed kernel's state",
    ),
    holds("REQ-KRN-118", reconstructed),
    holds("REQ-KRN-118", point("mid")),
    holds("REQ-POS-108 REQ-POS-208 REQ-POS-305 REQ-POS-403", classed),
    holds("REQ-POS-108", kept),
    holds("REQ-POS-207", point("b3")),
    holds("REQ-POS-107", leased),
  ),
  check(
    "D-T78a-1",
    "INJ-02p's scope record; INJ-02i's cell (T103d); the boot sweep's three sources",
    recorded("REQ-POS-206", "INJ-02p"),
    holds("REQ-POS-405", on("INJ-02i")),
    ...sweep("REQ-POS-405"),
  ),
  check("D-T89-2", "INJ-02t's cell (T103c)", holds("REQ-KRN-619", on("INJ-02t"))),
  check("D-T95a.1-1", "INJ-02i's cell (T103d)", holds("REQ-DX-302", on("INJ-02i"))),
  check(
    "D-T95b-2",
    "no record",
    bar(
      "REQ-DX-312",
      "the reference agent's session view of the killed and resumed run: no G0 case reads it",
    ),
  ),
];

/** One row's entry: its statement, kind-V rows, row entry, reads, what meets it, and why it reads not-run or holds. */
export interface Lv02Predicate {
  readonly row: string;
  readonly spine: boolean;
  readonly statement: string;
  readonly source: { readonly kind: "table"; readonly deferrals: readonly string[] };
  readonly entry: Pick<Lv01Row, "conditions">;
  readonly reads: string;
  readonly observable: string;
  readonly notRun?: string;
  readonly held?: string;
}
/** AC6's two rows: no kind-V row names them, recorded unscorable (T100d's `EXIT_ROWS`), no cell. */
export const LV02_EXIT: readonly string[] = lv02Rows()
  .map((r) => r.row)
  .filter((row) => EXIT_ROWS.includes(row));
/** The table over `rows` less AC6's, its statements from `spec` and its observables from `deferrals`. */
export function lv02Predicates(
  rows: readonly Lv01Row[] = lv02Rows(),
  spec = readFileSync(`${ROOT}${SPEC}`, "utf8"),
  deferrals = howToVerify(),
  checks: readonly Check[] = CHECKS,
): ReadonlyMap<string, Lv02Predicate> {
  const lines = new Map(
    spec.split("\n").flatMap((l, i) => {
      const id = PART_ROW.exec(l)?.[1];
      return id ? [[id, i + 1] as const] : [];
    }),
  );
  return new Map(
    rows
      .filter((r) => !EXIT_ROWS.includes(r.row))
      .map((r): [string, Lv02Predicate] => {
        const own = checks.filter((k) => k.clauses.some((c) => c.rows.includes(r.row)));
        const clauses = own.flatMap((k) => k.clauses.filter((c) => c.rows.includes(r.row)));
        const notRun = clauses.flatMap((c) => (c.unelicited ? [c.unelicited] : [])).join("; ");
        const holding = clauses.flatMap((c) => (c.held ? [c.held] : [])).join("; ");
        return [
          r.row,
          {
            ...{ row: r.row, spine: r.spine, statement: `${SPEC}:${String(lines.get(r.row))}` },
            source: { kind: "table", deferrals: own.map((k) => k.deferral) },
            entry: { conditions: r.conditions },
            reads: own.map((k) => k.reads).join("; "),
            observable: own
              .map((k) => `${k.deferral}: ${deferrals.get(k.deferral) ?? ""}`)
              .join(" "),
            ...(notRun ? { notRun } : {}),
            ...(holding ? { held: holding } : {}),
          },
        ];
      }),
  );
}
export const LV02_TABLE: ReadonlyMap<string, Lv02Predicate> = lv02Predicates();

/** One row's cell on one run (`lv02/<job>/r<n>/<row>`), listing that row alone. */
export interface PredicateCell {
  readonly id: string;
  readonly row: string;
  readonly outcome: "passed" | "failed";
}
/** The clauses bearing on `row`. */
const clausesOf = (row: string, checks: readonly Check[]) =>
  checks.flatMap((k) => k.clauses.filter((c) => c.rows.includes(row)));
/**
 * The predicate cells of `run`: for each table row, a cell when the run elicits a clause bearing on it;
 * passed only when the run's checks hold and every clause it elicits is met. A row a clause leaves
 * not-run or held gets a cell only when the run contradicts one (or its checks fail).
 */
export function predicateCells(
  run: Lv02Run,
  checks: readonly Check[] = CHECKS,
  table = LV02_TABLE,
): PredicateCell[] {
  return [...table.keys()].flatMap((row) => {
    const clauses = clausesOf(row, checks);
    const got = clauses
      .flatMap((c) => (c.test ? [c.test(run)] : []))
      .filter((x) => x !== undefined);
    const passed = run.holds.length === 0 && !got.includes(false);
    const open = clauses.some((c) => c.unelicited !== undefined || c.held !== undefined);
    return got.length === 0 || (open && passed)
      ? []
      : [
          {
            id: `lv02/${run.job}/r${String(run.replicate)}/${row}`,
            row,
            outcome: passed ? "passed" : "failed",
          },
        ];
  });
}

/**
 * Each row's reading over `runs` and their cells: a failed cell holds it; then a held clause, then an
 * unelicited one (`not-run`, named); it passes only when each clause is met on some run whose checks
 * hold. AC6's rows (`exit`) read hold with `EXIT_WHY`.
 */
export function readings(
  runs: readonly { readonly run: Lv02Run; readonly cells: readonly PredicateCell[] }[],
  table = LV02_TABLE,
  checks: readonly Check[] = CHECKS,
  exit: readonly string[] = LV02_EXIT,
): ReadonlyMap<string, Reading> {
  const cells = runs.flatMap((x) => x.cells);
  const read = [...table.values()].map((p): [string, Reading] => {
    const failed = cells.filter((c) => c.row === p.row && c.outcome === "failed").map((c) => c.id);
    if (failed.length > 0) {
      return [p.row, { status: "hold", why: failed.join(", ") }];
    }
    if (p.held) {
      return [p.row, { status: "hold", why: p.held }];
    }
    if (p.notRun) {
      return [p.row, { status: "not-run", why: p.notRun }];
    }
    const open = clausesOf(p.row, checks).filter(
      (c) => c.test && !runs.some(({ run }) => run.holds.length === 0 && c.test?.(run) === true),
    );
    const none = clausesOf(p.row, checks).length === 0;
    return open.length === 0 && !none
      ? [p.row, { status: "pass" }]
      : [
          p.row,
          {
            status: "not-run",
            why: `no run elicits ${none ? "a clause" : open.map((c) => c.test?.reads).join("; ")}`,
          },
        ];
  });
  return new Map([
    ...read,
    ...exit.map((row): [string, Reading] => [row, { status: "hold", why: EXIT_WHY }]),
  ]);
}

/** A cell as the claim report lists it: its outcome and the rows it names. */
export interface ListingCell {
  readonly id: string;
  readonly outcome: string;
  readonly rows: readonly string[];
}
/** The claim report's ranking (`claim-report.ts:67`): hold, then not-run, then pass. */
const RANK: readonly ClaimStatus[] = ["hold", "not-run", "pass"];
const claimed = (o: string): ClaimStatus =>
  OK.includes(o) ? "pass" : o === "not-run" ? "not-run" : "hold";
/**
 * The row-claim rule (deliverable 4): each condition, kill or entry cell lists a row only where its own
 * status would not outrank the row's reading (T102f's `listed`), and each row's claim is ranked over its
 * reading and the cells listing it, so it is its reading: a cell never lifts a row the table reads
 * not-run or hold.
 */
export function rowClaims(cells: readonly ListingCell[], read: ReadonlyMap<string, Reading>) {
  const listing = cells.map((c) => ({ ...c, rows: listed(c.rows, c.outcome, read) }));
  const claims = new Map(
    [...read].map(([row, x]): [string, ClaimStatus] => {
      const on = listing.filter((c) => c.rows.includes(row)).map((c) => claimed(c.outcome));
      return [
        row,
        [x.status, ...on].sort((a, b) => RANK.indexOf(a) - RANK.indexOf(b))[0] ?? x.status,
      ];
    }),
  );
  return { cells: listing, claims };
}
