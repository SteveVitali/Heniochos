// T105g's per-row predicate table for LV-10 at GATE-LIVE-0 (ADR-465), in T104f's form (ADR-449) and by its
// helpers, given LV-10's rows, checks, exit row and later rows: no row passes on the leg's general pass
// alone, only on explicit predicates met on the runs and cells T105 to T105f land.
// - **The table** (`LV10_TABLE`), derived over the row list (`lv10Rows`), never hand-copied: each row's §9
//   statement line, its kind-V rows and what they read, less the exit row (`LV10_EXIT`). One check per
//   kind-V row (`LV10_CHECKS`) splits its how-to-verify into clauses: a test over a run's records, its
//   account, its step or its job's cells; a clause no LV-10 run elicits (`not-run`, named); or a held one.
// - **LV-10's hold rule** (`live-legs.csv` line 11): a run that left a reservation open, passed a ceiling or
//   exits untyped (`findings`) fails each clause it would have met, so it holds the rows that read it.
// - **The readings and the claims** are T104f's: a failed clause holds its row, then a held clause, then an
//   unelicited one; a row passes only when each of its tests is met on some run.
import { budget, contracts, contractsRun } from "@heniochos/sdk";
import { EXIT_ROWS, FINDINGS } from "./claim-report.js";
import type { Lv01Row } from "./lv01-rows.js";
import type { Lv10Condition } from "./lv10-cancel.js";
import { LV10_LATER, lv10Rows } from "./lv10-rows.js";
import {
  type Check,
  type Clause,
  type Lv05Predicate,
  type Lv05Run,
  lv05Predicates,
  lv05Readings,
  predicateCells,
} from "./lv05-predicates.js";

type Records = readonly contracts.EventEnvelope[];
type Body = Readonly<Record<string, unknown>>;
/** One run as the table reads it: its records, its account, what its job adds, and its job's cells. */
export interface Lv10Run extends Lv05Run {
  readonly condition?: Lv10Condition | undefined;
  readonly records: Records;
  /** Its accounting stream. */
  readonly account: Records;
  /** What LV-10's hold rule finds on it: a reservation, its exit, or an overrun (`overruns`). */
  readonly findings: readonly string[];
}
const body = (x: contracts.EventEnvelope | undefined) => (x?.payload ?? {}) as Body;
const of = (rs: Records, ...kinds: string[]) => rs.filter((x) => kinds.includes(x.kind));
const every = <T>(xs: readonly T[], f: (x: T, i: number) => boolean) =>
  xs.length === 0 ? undefined : xs.every(f);
const isValue = (v: unknown) =>
  typeof v === "number" || (typeof v === "object" && v !== null && "coefficient" in v);

/** Each overrun past a ceiling. A wall clock is checked at a boundary, so its overshoot is only measured. */
export function overruns(rs: Records, account: Records): string[] {
  const { dimension, overshoot } = body(rs.at(-1));
  const over = (overshoot as { value?: unknown } | undefined)?.value ?? 0;
  const past = typeof over === "number" ? over : Number((over as contracts.Decimal).coefficient);
  const isWall = String(dimension).endsWith("_wall_ms");
  const kept = account.filter((x) => Object.keys(body(x).overrun ?? {}).length > 0);
  return [
    ...(past !== 0 && !isWall ? [`it ends past its \`${String(dimension)}\` ceiling`] : []),
    ...kept.map((x) => `its account records an overrun at ${String(x.seq)}`),
  ];
}

/** A clause's test over a run, by what it reads: a run with a finding meets no clause. */
const test = (reads: string, t: (r: Lv10Run) => boolean | undefined) =>
  Object.assign(
    (given: Lv05Run) => {
      const r = given as Lv10Run;
      const got = t(r);
      return got === true && r.findings.length > 0 ? false : got;
    },
    { reads },
  );
type Test = ReturnType<typeof test>;
const check = (deferral: string, reads: string, ...clauses: Clause[]): Check => ({
  ...{ deferral, reads, clauses },
});
const holds = (rows: string, ...tests: Test[]): Clause[] =>
  tests.map((t) => ({ rows: rows.split(" "), test: t }));
const bar = (rows: string, unelicited: string): Clause => ({ rows: rows.split(" "), unelicited });
const held = (rows: string, why: string): Clause => ({ rows: rows.split(" "), held: why });

// ---- The general pass: what every LV-10 run's records show ----

const ENDS: readonly string[] = contracts.RUN_OUTCOMES.map((o) => `ledger.run.${o}`);
/** The member that gives each outcome's reason. */
const REASON: Readonly<Record<string, string>> = { cancelled: "by", budget_exhausted: "dimension" };
const ended =
  test("each run's one terminal record, its last, from the closed set, with its reason and cause", ({
    records,
  }) => {
    const [end, ...more] = of(records, ...ENDS);
    const p = body(end);
    const kind = String(p.kind);
    return (
      end !== undefined &&
      more.length === 0 &&
      end === records.at(-1) &&
      end.kind === `ledger.run.${kind}` &&
      typeof p[REASON[kind] ?? "reason"] === "string" &&
      (contractsRun.RUN_CAUSES as readonly unknown[]).includes(p.cause)
    );
  });
const mapped = test("each run's terminal: none is the unmapped fact's `failed/internal`", ({
  records,
}) => body(records.at(-1)).reason !== "internal");

const SETTLES = ["budget.usage.consumed", "budget.reservation.released"];
/** Each model call of a run: its request, its reservation on the account, and the records that settle it. */
const callsOf = ({ records, account }: Lv10Run) =>
  of(records, "model.call.requested").map((request) => {
    const { call, attempt } = body(request);
    const isOwn = (x: contracts.EventEnvelope) =>
      String(body(x).reservation).endsWith(`:${String(call)}:${String(attempt)}`);
    return {
      request,
      reserved: account.find((x) => body(x).kind === "reserve" && isOwn(x)),
      settles: of(records, ...SETTLES).filter(isOwn),
    };
  });
const reserved =
  test("each `model.call.requested` after its own reservation on the run's account", (r) =>
    every(callsOf(r), (c) => c.reserved !== undefined && c.reserved.at <= c.request.at));
const settled =
  test("each model call's one `budget.usage.consumed`, or its release on a resume, after it", (r) =>
    every(callsOf(r), (c) => c.settles.length === 1 && Number(c.settles[0]?.seq) > c.request.seq));
const inLoop =
  test("each model call inside an open turn, and a `main` one inside an open step (REQ-KRN-557 charges a summariser's to no step)", ({
    records,
  }) => {
    const isOpen = (at: number, part: string) =>
      of(records, `ledger.${part}.opened`, `ledger.${part}.closed`)
        .findLast((x) => x.seq < at)
        ?.kind.endsWith("opened") === true;
    return every(
      of(records, "model.call.requested"),
      (x) => isOpen(x.seq, "turn") && (body(x).purpose !== "main" || isOpen(x.seq, "step")),
    );
  });

/** The envelope a run records at its start. */
const envelopeOf = ({ records }: Lv10Run) =>
  body(of(records, "ledger.run.created")[0]).effectiveEnvelope as
    { readonly budget: Body; readonly guards: Body; readonly toolBatch: Body } | undefined;
const enveloped =
  test("`ledger.run.created`'s envelope: each dimension a value or `not-enforced`, each limit's tool-batch point, the C0-required ones finite", (r) => {
    const e = envelopeOf(r);
    const dims = contractsRun.BUDGET_DIMENSIONS;
    return (
      e !== undefined &&
      dims.every((d) => isValue(e.budget[d]) || e.budget[d] === "not-enforced") &&
      budget.C0_FINITE_DIMENSIONS.every((d) => isValue(e.budget[d])) &&
      Object.values(e.guards).every(isValue) &&
      [...dims, ...Object.keys(e.guards)].every((k) => typeof e.toolBatch[k] === "string")
    );
  });
const balanced =
  test("the run's account: exact amounts in T3's dimensions, one reservation a call, a cursor with no gap, and what is consumed and held within the allocation at each reservation", ({
    account,
  }) => {
    const used: Record<string, bigint> = {};
    const names = new Set<unknown>();
    const allocation = (body(account[0]).allocation ?? {}) as Readonly<Record<string, string>>;
    let through = 0;
    return every(account, (x, i) => {
      const { revision, kind, reservation, amount, released, consumed, from, ...own } = body(x);
      const isExact = [allocation, amount, released, consumed].every((v) =>
        Object.entries((v ?? {}) as Body).every(
          ([k, n]) =>
            Object.hasOwn(contracts.RESOURCE_DIMENSIONS, k.split(":")[0] ?? "") &&
            /^\d+$/u.test(String(n)),
        ),
      );
      const move = (sign: bigint, v: unknown) =>
        Object.entries((v ?? {}) as Readonly<Record<string, string>>).forEach(([k, n]) => {
          used[k] = (used[k] ?? 0n) + sign * BigInt(n);
        });
      const isNew = kind !== "reserve" || !names.has(reservation);
      if (kind === "reserve") {
        names.add(reservation);
        move(1n, amount);
      }
      move(-1n, released);
      const isNext = kind !== "account" || (from as { seq: number }).seq === through;
      through = kind === "account" ? (own.through as { seq: number }).seq : through;
      const isWithin = Object.entries(used).every(([k, n]) => n <= BigInt(allocation[k] ?? "0"));
      return revision === i && isExact && isNew && isNext && isWithin;
    });
  });
const attempted =
  test("each `model.call.requested` with its one completed or failed record, and each later attempt after its `kernel.retry.scheduled`", ({
    records,
  }) =>
    every(of(records, "model.call.requested"), (x) => {
      const { call, attempt } = body(x);
      const isSameCall = (y: contracts.EventEnvelope) =>
        body(y).call === call && body(y).attempt === attempt;
      const outcomes = of(records, "model.call.completed", "model.call.failed").filter(isSameCall);
      const decided = of(records, "kernel.retry.scheduled").some(
        (y) => y.seq < x.seq && body(y).attempt === attempt,
      );
      return outcomes.length === 1 && (attempt === 1 || decided);
    }));

// ---- The held rows ----

const LEDGER = "docs/build/LEDGER.md § OPEN FINDINGS";
/** Why each row only `seam-finding` conditions serve holds (`claim-report.ts`' rule). */
const seam = (condition: string) =>
  `only ${condition} serves it, a \`seam-finding\` no LV-10 run rides: ${FINDINGS.seam}`;
export const NO_POOLS = `the run's account opens with its four protected pools empty, and no composed code draws on one (${LEDGER}, 2026-12-31T00:59:26Z)`;

/** Each kind-V row LV-10's rows cite, its how-to-verify clause by clause. */
export const LV10_CHECKS: readonly Check[] = [
  check("D-T5-2", "every LV-10 run", ...holds("REQ-ARCH-122", ended, mapped)),
  check("D-T10-2", "every LV-10 run's account", ...holds("REQ-ARCH-212", balanced, settled)),
  check(
    "D-T36-2",
    "every LV-10 run's account; INJ-10s's scope record",
    held("REQ-OBS-308", seam("INJ-10s")),
    held("REQ-OBS-325", `its first clause is unmet on the composed run: ${NO_POOLS}`),
  ),
  check(
    "D-T40-2",
    "INJ-10o's reading by T105a",
    held(
      "REQ-RUN-317",
      `the composed run settles an unacknowledged idempotent effect \`unknown{stop_unacknowledged}\` and never re-executes it, so INJ-10o did not run (${LEDGER}, 2026-12-30T03:27:24Z and its notes)`,
    ),
  ),
  check("D-T43-1", "INJ-10t's scope record", held("REQ-OBS-314", seam("INJ-10t"))),
  check(
    "D-T51-2",
    "every LV-10 run; INJ-10g's scope record",
    ...holds("REQ-KRN-103 REQ-KRN-105 REQ-POS-1300", ended),
    ...holds("REQ-KRN-105", mapped),
    ...holds("REQ-POS-1300", reserved),
    ...holds("REQ-SCOPE-303", ended, inLoop, enveloped),
    held("REQ-KRN-104 REQ-POS-201", seam("INJ-10g")),
  ),
  check(
    "D-T53-2",
    "T105f's required-instruction seed and its scope record",
    held(
      "REQ-KRN-734",
      `the required half's refusal is not recorded on the run, and no composed run can mark an instruction root optional (${LEDGER}, 2026-12-31T13:20:14Z)`,
    ),
  ),
  check(
    "D-T64-1",
    "every LV-10 run's envelope",
    ...holds("REQ-KRN-112 REQ-POS-1115", enveloped),
    bar(
      "REQ-KRN-112",
      "an approval's wait counted on the wall clocks: no GATE-LIVE-0 run waits at an approval (CELL-10c, GATE-LIVE-1 only)",
    ),
  ),
  check(
    "D-T65-1",
    "every LV-10 run; INJ-10f's and INJ-10g's scope records",
    ...holds("REQ-POS-202", attempted),
    bar(
      "REQ-POS-202",
      `the decision intercepted: no LV-10 record shows a hook change one; only INJ-10u's hook does, a \`seam-finding\` (${FINDINGS.seam})`,
    ),
    held("REQ-KRN-117", seam("INJ-10f")),
    held("REQ-KRN-120 REQ-POS-302", seam("INJ-10g")),
  ),
];

/** The exit row: §3.4.2's REQ-POS-102 (T100d's `EXIT_ROWS`), unscorable, no entry and no cell. */
export const LV10_EXIT: readonly string[] = lv10Rows()
  .map((r) => r.row)
  .filter((row) => EXIT_ROWS.includes(row));
/** The table over `rows` less the exit row; each entry's `reads` names its checks' records and its own tests'. */
export function lv10Predicates(
  rows: readonly Lv01Row[] = lv10Rows(),
  checks: readonly Check[] = LV10_CHECKS,
  out: readonly string[] = LV10_EXIT,
): ReadonlyMap<string, Lv05Predicate> {
  const table = lv05Predicates(rows, undefined, undefined, checks, out);
  const testsOf = (row: string) =>
    checks.flatMap((k) =>
      k.clauses.flatMap((c) => (c.test && c.rows.includes(row) ? [c.test.reads] : [])),
    );
  return new Map(
    [...table].map(([row, p]) => [
      row,
      { ...p, reads: [p.reads, ...testsOf(row)].filter(Boolean).join("; ") },
    ]),
  );
}
export const LV10_TABLE = lv10Predicates();
/** The table's own check: each row whose entry names no record it reads, no observable or no source. */
export const unnamed = (table: ReadonlyMap<string, Lv05Predicate> = LV10_TABLE): string[] =>
  [...table.values()]
    .filter((p) => p.reads === "" || p.observable === "" || p.source.deferrals.length === 0)
    .map((p) => p.row);

// ---- The cells and the readings, by T104f's functions ----

const named = (text: string) => text.replaceAll("lv05/", "lv10/");
/** `run`'s predicate cells, `lv10/<job>/r<n>/<row>`. */
export const lv10Cells = (run: Lv10Run, checks = LV10_CHECKS, table = LV10_TABLE) =>
  predicateCells(run, checks, table).map((c) => ({ ...c, id: named(c.id) }));
/** Each row's reading over `runs`; the two GATE-LIVE-1 rows read `not-claimed-at-this-gate`. */
export const lv10Readings = (
  runs: readonly Lv10Run[],
  checks = LV10_CHECKS,
  table = LV10_TABLE,
  exit = LV10_EXIT,
) =>
  new Map(
    [...lv05Readings(runs, table, checks, exit, LV10_LATER)].map(([row, x]) => [
      row,
      x.why === undefined ? x : { ...x, why: named(x.why) },
    ]),
  );
