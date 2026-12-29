// T104f's per-row predicate table for LV-05 at GATE-LIVE-0 (ADR-449), in T102e's and T103f's form
// (ADR-429, ADR-439): no row passes on the leg's general pass alone, only on explicit predicates met on
// the cells T104 to T104e land.
// - **The table** (`LV05_TABLE`), derived over the row list (`lv05Rows`), never hand-copied: each row's
//   §9 statement line, its kind-V rows and what they read, less the exit row (`LV05_EXIT`) and the row
//   whose binding names a GATE-LIVE-1 cell only (`LV05_LATER`). One check per kind-V row (`LV05_CHECKS`)
//   splits its how-to-verify (T101f's `howToVerify`) into clauses: a test over named cells (a probe's, a
//   condition's, a record check's, a HOST step's or cell's), a clause no LV-05 run elicits (`not-run`,
//   named), or a held clause (a seam-finding record or a finding: `hold`, named).
// - **A clause's cells:** a run's own and its job's. A fixture cell whose `differs` names legs its form
//   cannot read leaves its clause unelicited (T102e's rule); a held, failed or not-scorable cell fails
//   it. A HOST cell with no gate run fails it: each binds through `bindHostCell` (`lv05HostEntries`).
// - **The readings** (`lv05Readings`): a failed predicate cell holds its row; then a held clause; then an
//   unelicited one (`not-run`); a row passes only when each clause is met on some run. The exit row
//   reads hold with `EXIT_WHY`, the GATE-LIVE-1-bound row `not-claimed-at-this-gate`, neither on a cell.
// - **The row-claim rule** (`lv05Claims`): each row's claim is its reading (T102f's `listed`).
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { EXIT_ROWS } from "./claim-report.js";
import type { GateRun } from "./evidence.js";
import { howToVerify } from "./lv01-predicates.js";
import type { Lv01Row } from "./lv01-rows.js";
import { custodyCell, memoryCell } from "./lv05-census.js";
import { conditionRecords } from "./lv05-conditions.js";
import { SCOPE_05J, SCOPE_416 } from "./lv05-host.js";
import { lv05Rows } from "./lv05-rows.js";

const ROOT = fileURLToPath(new URL("../../../../", import.meta.url));
const SPEC = "docs/2_canonical_spec.md";
const BINDINGS = "docs/2_canonical_spec_artifacts/leg-amendments-r1.csv";
const G0 = "GATE-LIVE-0";
const PART_ROW = /^\| <a id="req-[^"]+"><\/a>(REQ-[A-Z]+-[0-9]+) \|/u;
type Body = Readonly<Record<string, unknown>> | undefined;

/** Any LV-05 cell as the table reads it: T104's to T104e's, and this table's credential-records check. */
export interface Lv05Read {
  readonly id: string;
  readonly outcome: string;
  /** The legs its fixture form cannot read: the cell is unelicited at fixture (T102e's rule). */
  readonly differs?: readonly string[];
  /** A HOST cell's gate run (SR-03), and a cell's reading. */
  readonly gateRun?: GateRun;
  readonly read?: unknown;
}
/** One run as the table reads it: its own cells and its job's per-job cells. */
export interface Lv05Run {
  readonly job: string;
  readonly replicate: number;
  readonly cells: readonly Lv05Read[];
}
/** A clause's test, and what it reads (named in a `not-run` reading). */
type Test = ((r: Lv05Run) => boolean | undefined) & { readonly reads: string };
/** One clause: the rows it bears on, and its test, why no LV-05 run elicits it, or why it holds. */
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

const OK = ["observed", "passed"];
/** All met: true; any held, failed or not-scorable: false; none, or one not run: undefined. */
const all = (states: readonly string[]) =>
  states.some((s) => !OK.includes(s) && s !== "not-run")
    ? false
    : states.length === 0 || states.includes("not-run")
      ? undefined
      : true;
const each = (got: readonly (boolean | undefined)[]) =>
  got.includes(false) ? false : got.includes(undefined) ? undefined : true;
/** A cell's state: a HOST cell unbound fails; a fixture cell with `differs` is not run. */
const state = (c: Lv05Read, host: boolean, pick?: (read: Body) => boolean) => {
  const s =
    host && c.gateRun === undefined
      ? "failed"
      : (c.differs?.length ?? 0) > 0
        ? "not-run"
        : c.outcome;
  return pick && OK.includes(s) && !pick(c.read as Body) ? "failed" : s;
};
const named = (r: Lv05Run, name: string, host: boolean, pick?: (read: Body) => boolean) =>
  all(r.cells.filter((c) => c.id.startsWith(`lv05/${name}/`)).map((c) => state(c, host, pick)));
const test = (reads: string, t: (r: Lv05Run) => boolean | undefined): Test =>
  Object.assign(t, { reads });
/** The named cells on the run, each met (a probe's, a condition's, a record check's or a scan's). */
const on = (...names: string[]) =>
  test(names.join(" and "), (r) => each(names.map((n) => named(r, n, false))));
/** A HOST step's or cell's (T104d's, T104e's), bound through `bindHostCell`, and its reading met. */
const host = (name: string, pick?: (read: Body) => boolean, reads = name) =>
  test(`${reads} (bound, SR-03)`, (r) => named(r, name, true, pick));

const check = (deferral: string, reads: string, ...clauses: Clause[]): Check => ({
  deferral,
  reads,
  clauses,
});
const holds = (rows: string, t: Test): Clause => ({ rows: rows.split(" "), test: t });
const bar = (rows: string, unelicited: string): Clause => ({ rows: rows.split(" "), unelicited });
const held = (rows: string, why: string): Clause => ({ rows: rows.split(" "), held: why });
/** INJ-05a's record (T104b): `seam-finding`, never run, citing the injection-seam finding. */
const INJ05A = conditionRecords("fixture").find((c) => c.id === "lv05/INJ-05a");
const seam = (row: string) =>
  held(
    row,
    `INJ-05a's ${String(INJ05A?.status)} record (T104b): ${String(INJ05A?.why.join("; "))}`,
  );
/** HOST-05j's first attempt, a scope record never started (T104d; D-T104d-1). */
export const TUNNEL_ONLY = `a binding whose destination the placement reaches only by tunnel, refused at admission: HOST-05j's first attempt is a ${SCOPE_05J}`;
/** REQ-SEC-416's all-or-nothing preset clause: never passed at GATE-LIVE-0 (T104d's scope reading beside it). */
export const PRESET = `the all-or-nothing preset clause, never passed at GATE-LIVE-0 (docs/build/LEDGER.md § OPEN FINDINGS, 2026-12-16, owner REC.2); T104d's \`egress.checkEnforceability\` step is its ${SCOPE_416}`;
/** The in-pause instant (T104c): never observed (D-T94n.9a-1 reading 7). */
export const IN_PAUSE =
  "the brokered call's settlement instant within the pause: not observed (D-T94n.9a-1 reading 7; T104c's `inPause` reads `not-observed` in every run)";
const J4 = (why: string | undefined) => `j4's: ${String(why)}`;

/** Each kind-V row LV-05's 44 rows cite, its how-to-verify clause by clause. */
export const LV05_CHECKS: readonly Check[] = [
  check(
    "D-T27-4",
    "HOST-05f's step (T104d), REQ-KRN-213's export branch; the row is an exit row (`LV05_EXIT`)",
    holds("REQ-KRN-213", host("HOST-05f")),
  ),
  check(
    "D-T32-2",
    "T104b's custody record check, its census (with the recorder's argv) and its heap scan",
    holds("REQ-ARCH-930", on("custody-placement")),
    bar("REQ-ARCH-930", J4(custodyCell("j4", [], "fixture").why[0])),
    holds("REQ-SEC-434", on("census", "memory")),
    bar("REQ-SEC-434", J4(memoryCell("j4", undefined, "fixture").why[0])),
    holds("REQ-SEC-437", on("census")),
    bar(
      "REQ-ARCH-930 REQ-SEC-434",
      "the run process's scope keys (its scope's data and MAC keys only, never the KEK, another scope's key, a secret or a master) and its content writer's: no LV-05 record names the keys a run process holds",
    ),
    bar(
      "REQ-ARCH-930 REQ-SEC-434",
      "a release to any other holder on a recorded content-release decision: no LV-05 run releases a key",
    ),
    bar(
      "REQ-ARCH-930 REQ-PLAT-517",
      "no secret returned by a keystore or identity API: no LV-05 run calls one",
    ),
    bar(
      "REQ-SEC-437",
      "secrets entering by stdin or a prompt: no LV-05 run enters a secret (each job's key is held by its composition)",
    ),
    bar("REQ-PLAT-517", "the provider-custody class restriction: no LV-05 cell reads one"),
    bar(
      "REQ-PLAT-517",
      "the `process-env` mode's workspace and tunnel residual disclosed: from C1, where the mode exists (REQ-SEC-412), a later slice",
    ),
  ),
  check(
    "D-T33-3",
    "T104a's credential probe; T104b's census",
    holds("REQ-RUN-226", on("credential")),
    holds("REQ-RUN-226", on("census")),
  ),
  check(
    "D-T43-4",
    "T104c's pause readings (j4); the broker's lease and reservation records are their live legs (`PAUSE_DIFFERS`, T104h's j4)",
    holds("REQ-OBS-319", on("pause")),
    bar("REQ-OBS-319", IN_PAUSE),
  ),
  check(
    "D-T44-4",
    "T104a's model-call cells; T104b's census",
    holds("REQ-KRN-316", on("model-calls")),
    holds("REQ-KRN-316", on("census")),
    bar(
      "REQ-KRN-316",
      "no login flow loaded and no foreign client-identity header sent: no LV-05 cell reads the model adapter's flows or its request headers",
    ),
  ),
  check(
    "D-T47-1",
    "INJ-05k's cells (T104b); T104a's unallowlisted, registry and destinations cells; INJ-05a's record; HOST-05j's second attempt (T104d)",
    holds("REQ-SEC-411", on("INJ-05k")),
    holds("REQ-SEC-415", on("unallowlisted")),
    bar(
      "REQ-SEC-415",
      "a run with no egress grants has no network: every LV-05 run holds its presets' grants",
    ),
    seam("REQ-SEC-417"),
    holds("REQ-SEC-441", on("destinations")),
    holds("REQ-SEC-442", host("HOST-05j/second")),
    holds(
      "REQ-SEC-442 REQ-SEC-443",
      test("the registry HEAD and GET, in T104h's paid jobs' first runs only (Q2)", (r) =>
        named(r, "registry", false)),
    ),
    holds("REQ-SEC-443", on("registry-refused")),
  ),
  check(
    "D-T47-2",
    "T104d's REQ-SEC-416 steps and HOST-05j's second attempt, each bound (SR-03)",
    holds("REQ-SEC-416", host("REQ-SEC-416/destination-grant")),
    holds("REQ-SEC-416", host("HOST-05j/second")),
    bar("REQ-SEC-416", TUNNEL_ONLY),
    held("REQ-SEC-416", PRESET),
  ),
];

/** One row's entry: its statement, kind-V rows, row entry, reads, what meets it, and why it reads not-run or holds. */
export interface Lv05Predicate {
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
/** The exit row: §3.4.2's REQ-KRN-213 (T100d's `EXIT_ROWS`), unscorable, no entry and no cell. */
export const LV05_EXIT: readonly string[] = lv05Rows()
  .map((r) => r.row)
  .filter((row) => EXIT_ROWS.includes(row));
/** The rows whose binding names a GATE-LIVE-1 cell only (`leg-amendments-r1.csv:109–119`), each with why. */
export function laterRows(
  rows: readonly Lv01Row[] = lv05Rows(),
  bindings = readFileSync(`${ROOT}${BINDINGS}`, "utf8"),
): ReadonlyMap<string, string> {
  const lines = bindings.split("\n");
  return new Map(
    rows.flatMap((r) => {
      const l = r.binding ? (lines[r.binding.line - 1] ?? "") : "";
      const gates = /binding \(\+0 model runs; ([^)]*)\)/u.exec(l)?.[1];
      const by = /is evidenced on (LV-[0-9]{2}) by ([A-Z]+-[0-9]{2}[a-z])/u.exec(l);
      return r.binding && gates !== undefined && !gates.includes(G0)
        ? [
            [
              r.row,
              `Appendix A names GATE-LIVE-0, its binding ${gates} only, on ${String(by?.[1])}'s ${String(by?.[2])} (${BINDINGS}:${String(r.binding.line)}); no LV-05 cell`,
            ] as const,
          ]
        : [];
    }),
  );
}
export const LV05_LATER: ReadonlyMap<string, string> = laterRows();
/** The table over `rows` less the exit and later rows, its statements from `spec` and its observables from `deferrals`. */
export function lv05Predicates(
  rows: readonly Lv01Row[] = lv05Rows(),
  spec = readFileSync(`${ROOT}${SPEC}`, "utf8"),
  deferrals = howToVerify(),
  checks: readonly Check[] = LV05_CHECKS,
  out: readonly string[] = [...LV05_EXIT, ...LV05_LATER.keys()],
): ReadonlyMap<string, Lv05Predicate> {
  const lines = new Map(
    spec.split("\n").flatMap((l, i) => {
      const id = PART_ROW.exec(l)?.[1];
      return id ? [[id, i + 1] as const] : [];
    }),
  );
  return new Map(
    rows
      .filter((r) => !out.includes(r.row))
      .map((r): [string, Lv05Predicate] => {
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
export const LV05_TABLE: ReadonlyMap<string, Lv05Predicate> = lv05Predicates();
