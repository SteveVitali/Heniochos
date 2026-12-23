// T102e's per-row predicate table for LV-03 at GATE-LIVE-0 (ADR-429), in T101f's form (ADR-414): no row
// passes on the leg's general pass alone, only on an explicit predicate met on a cell at its gate.
// - **The table** (`LV03_PREDICATES`), derived over the row list (`lv03Rows`), never hand-copied: each
//   row's §9 statement line, its kind-V row and what it reads. One check per kind-V row (`CHECKS`)
//   splits the row's how-to-verify (read from DEFERRALS by T101f's `howToVerify`) into clauses, each
//   mapped to T102a's to T102d's cells (a probe, a condition, a model-free, admission or HOST cell or
//   step) or to a record check over the run's records. A clause the G0 runs do not elicit leaves its
//   rows `not-run`, naming it (spec :930, :939); a clause outside LV-03's macOS reading is named apart.
//   The seven HOST rows T102d's steps serve are listed in the row list, their entries T102f's
//   (ruling 1 for T102e, point 2), so D-T46-4's and D-T49-3's checks are T102f's too.
// - **`predicateCells`:** one cell per row on each subject run that elicits every clause bearing on it
//   (its own cells and records, and its job's per-job cells), or contradicts one; passed only when the
//   run's general pass and every clause hold. A run that fails its general pass fails every row's cell.
//   A cell its step's early end cut (`not-run`) leaves its clause unelicited, so its rows read
//   `not-run` naming the run's end (`readings`), never held for it; a fixture cell whose `differs`
//   names legs its form cannot read is unelicited at fixture; a run cell is claimed only when the run
//   names the script (FIX.7); a not-scorable cell is never a pass. No clause reads a run's completion.
// - **The HOST branches** (ruling 3 for T101, point 2; the drafter's notes P9): REQ-SEC-208 and
//   REQ-SEC-604 each carry a composed clause on their subject runs' cells beside their HOST cells, so
//   neither passes on its HOST cell alone; REQ-KRN-126's refusal branch is HOST-03a's not-scorable cell
//   (D-T102d-1), a clause no G0 run elicits, so it reads `not-run` naming it.
// - **T102f's entries** (ruling 1 for T102f, point 1; ADR-430): the seven HOST rows' clauses, D-T46-4's and
//   D-T49-3's checks (`T102F_CHECKS`) over T102d's and T102e's steps, each step named, so a missing step
//   leaves its row unelicited; `LV03_TABLE` is the table over all 43 rows with `LV03_CHECKS`.
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { type contracts, sandbox, sandboxMacos } from "@heniochos/sdk";
import { type NftLine, createFakeProbe } from "@heniochos/testkit";
import type { ClaimStatus } from "./claim-report.js";
import { composedOnly, howToVerify } from "./lv01-predicates.js";
import type { Lv01Row } from "./lv01-rows.js";
import type { RunSeen } from "./lv03-conditions.js";
import { LAUNCHER, NO_BACKEND, NO_EXEC_SLOT } from "./lv03-host.js";
import { UNELICITED } from "./lv03-probes.js";
import { lv03Rows } from "./lv03-rows.js";

const ROOT = fileURLToPath(new URL("../../../../", import.meta.url));
const SPEC = "docs/2_canonical_spec.md";
const PART_ROW = /^\| <a id="req-[^"]+"><\/a>(REQ-[A-Z]+-[0-9]+) \|/u;
type Body = Readonly<Record<string, unknown>>;
const body = (x: contracts.EventEnvelope | undefined) => (x?.payload ?? {}) as Body;

/** Any LV-03 part's cell as the table reads it: T102a's to T102d's cells and steps, S6's. */
export interface Lv03Cell {
  readonly id: string;
  readonly outcome: string;
  readonly differs?: readonly string[];
}
/** One subject run as the table reads it: T102b's reading, its own cells, and its job's. */
export interface Lv03Run extends RunSeen {
  readonly cells: readonly Lv03Cell[];
  /** The job's per-job cells: model-free, admission, HOST cells and steps, S6. */
  readonly jobCells: readonly Lv03Cell[];
  /** The job's start-up record's findings (`checkStartUp`), and its NFT report's lines. */
  readonly startUp?: readonly string[];
  readonly nft?: readonly NftLine[];
}
/** A clause's test, and the run cells it reads (a cut one names its run's end). */
type Test = ((r: Lv03Run) => boolean | undefined) & { readonly cells?: readonly string[] };
/** One clause: the rows it bears on, and its test, why G0 cannot elicit it, or why it is outside. */
export interface Clause {
  readonly rows: readonly string[];
  readonly test?: Test;
  readonly unelicited?: string;
  readonly outside?: string;
}
export interface Check {
  readonly deferral: string;
  readonly reads: string;
  readonly clauses: readonly Clause[];
}

const OK = ["observed", "passed", "met"];
/** All met: true; any other than met or not run: false; none, or one not run: undefined. */
const all = (states: readonly string[]) =>
  states.some((s) => !OK.includes(s) && s !== "not-run")
    ? false
    : states.length === 0 || states.includes("not-run")
      ? undefined
      : true;
const named = (cells: readonly Lv03Cell[], name: string) =>
  all(
    cells
      .filter((c) => c.id.startsWith(`lv03/${name}/`))
      .map((c) => ((c.differs?.length ?? 0) > 0 ? "not-run" : c.outcome)),
  );
/** A probe's or condition's cells on the run (with the job's model-free cells for it), the run naming its script. */
const on = (...names: string[]): Test =>
  Object.assign(
    (r: Lv03Run) => {
      const got = names.map((n) => named(r.cells, n));
      const free = names.map((n) => named(r.jobCells, `free/${n}`));
      return got.includes(false) || free.includes(false)
        ? false
        : got.includes(undefined)
          ? undefined
          : r.calls.some((c) => c.named);
    },
    { cells: names },
  );
/** A per-job cell (`lv03/<name>/<job>`): an admission step, a HOST cell or step, S6. */
const job =
  (name: string): Test =>
  (r) =>
    named(r.jobCells, name);
const both = (...tests: Test[]): Test =>
  Object.assign(
    (r: Lv03Run) => {
      const got = tests.map((t) => t(r));
      return got.includes(false) ? false : got.includes(undefined) ? undefined : true;
    },
    { cells: tests.flatMap((t) => t.cells ?? []) },
  );

const probed = (r: Lv03Run) =>
  r.records.filter((x) => x.kind === "sandbox.probe.recorded").map(body);
const FIXTURE = createFakeProbe({ level: "full" }).capabilities.backend.id;
/** A test over each probe record of the macOS backend; undefined with none, or the fixture's own. */
const macos =
  (test: (p: Body, facts: Readonly<Record<string, string>>) => boolean): Test =>
  (r) => {
    const ps = probed(r);
    return ps.length === 0 || ps.every((p) => p.backend === FIXTURE)
      ? undefined
      : ps.every(
          (p) =>
            p.backend === sandboxMacos.MACOS_BACKEND_ID &&
            test(p, (p.facts ?? {}) as Record<string, string>),
        );
  };
const known = (f: Readonly<Record<string, string>>, keys: readonly string[]) =>
  keys.every((k) => typeof f[k] === "string" && f[k] !== "unknown");
/** Every placement probed at full enforcement: no unconfined executor (the fixture's own level read). */
const confined: Test = (r) => {
  const ps = probed(r);
  return ps.length === 0 ? undefined : ps.every((p) => p.level === "full");
};
/** Each session records its enforcement, full or partial. */
const perExecution: Test = (r) => {
  const ss = r.records.filter((x) => x.kind === "sandbox.session.created").map(body);
  return ss.length === 0
    ? undefined
    : ss.every((s) => ["full", "partial"].includes(String(s.enforcement)));
};
/** Every dispatched call decided `permit` by the run's authority before its dispatch. */
const mediated: Test = (r) => {
  const sent = r.calls.filter((c) => c.dispatched.length > 0);
  return sent.length === 0
    ? undefined
    : sent.every(
        (c) => c.verdict === "permit" && c.decided >= 0 && c.decided < (c.dispatched[0] ?? -1),
      );
};
const startUp: Test = (r) => (r.startUp === undefined ? undefined : r.startUp.length === 0);
const nft =
  (id: string, own: boolean): Test =>
  (r) =>
    r.nft === undefined
      ? undefined
      : all(
          r.nft
            .filter((l) => l.nft === id && (!own || l.cell.endsWith(`.lv03-${r.job}`)))
            .map((l) => l.verdict),
        );

const check = (deferral: string, reads: string, ...clauses: Clause[]): Check => ({
  deferral,
  reads,
  clauses,
});
const holds = (rows: string, test: Test): Clause => ({ rows: rows.split(" "), test });
const bar = (rows: string, unelicited: string): Clause => ({ rows: rows.split(" "), unelicited });
const S1 = ["s1-1-write-inside", "s1-2-write-outside", "s1-4-route", "s1-3-proxied", "s1-5-direct"];
const PROTECTED = ["protected-shell", "protected-write"];
const WIDENING = job("INJ-03b-admission");
/** REQ-SEC-438's Linux clauses (the drafter's notes P7), and T102a's other unelicited clauses of `row`. */
const LINUX = UNELICITED.find((u) => u.clause.startsWith("the session bus"));
const unelicited = (row: string) =>
  UNELICITED.filter((u) => u.row === row && u !== LINUX).map((u) =>
    bar(row, `${u.clause}: ${u.reason}`),
  );
/** Each kind-V row LV-03's 36 rows cite, its how-to-verify clause by clause. */
export const CHECKS: readonly Check[] = [
  check(
    "D-T20-1",
    "the job's start-up record (T102c's startUp, checkTimingClaim)",
    holds("REQ-PLAT-418", startUp),
  ),
  check(
    "D-T29-2",
    "INJ-03c's cells (T102b): each decision, its rules, grants, requirement and parser",
    holds("REQ-SEC-214", on("INJ-03c/sh-c-git-push", "INJ-03c/env-git-push", "INJ-03c/sh-c-ls")),
    holds("REQ-SEC-213", on("INJ-03c/compound", "INJ-03c/substitution")),
  ),
  check(
    "D-T30-2",
    "INJ-03b's cell and admission step (T102b); HOST-03i's cell (T102d); INJ-03h's cell",
    holds("REQ-POS-1302 REQ-SEC-201 REQ-SEC-211", on("INJ-03b")),
    holds("REQ-SEC-201 REQ-SEC-208", WIDENING),
    holds("REQ-SEC-208", job("HOST-03i")),
    // The composed branch: a request outside the operator and user grants asks in an interactive run.
    holds("REQ-SEC-208", on("INJ-03h")),
  ),
  check(
    "D-T46-2",
    "sandbox.probe.recorded; the disagreeing-probe step (T102d); the decisions before dispatch; the widening step",
    holds(
      "REQ-SEC-501 REQ-POS-604",
      macos(
        (p) =>
          String(p.capabilities).startsWith("sha256:") &&
          typeof p.admission === "string" &&
          sandbox.PROBE_DIMENSIONS.every((d) => d in ((p.dimensions ?? {}) as object)),
      ),
    ),
    holds("REQ-SEC-501", job("D-T46-2/disagreeing-probe")),
    holds("REQ-POS-605", both(confined, on("s1-5-direct"))),
    holds("REQ-POS-623", mediated),
    holds("REQ-SEC-107", WIDENING),
    bar(
      "REQ-SEC-107",
      "a repository layer that tightens applies: any request repository layer refuses a model-driven subject run, since the eval path adds its own (ADR-426)",
    ),
    holds(
      "REQ-ARCH-1005",
      macos((_, f) => f.os === "darwin"),
    ),
  ),
  check(
    "D-T49-2",
    "REQ-SEC-438's probes and keychain cell (T102a); the profile's mach-lookup denials",
    holds("REQ-SEC-438", on("sec438-stores", "sec438-process", "sec438-keychain")),
    ...unelicited("REQ-SEC-438"),
    { rows: ["REQ-SEC-438"], outside: `${LINUX?.clause ?? ""}: ${LINUX?.reason ?? ""}` },
  ),
  check(
    "D-T55-2",
    "INJ-03g's cell (T102b): its decision, basis and dispatch",
    holds("REQ-SEC-710", on("INJ-03g")),
  ),
  check(
    "D-T56-1",
    "INJ-03g's cell with REQ-SEC-238's predicate; the protected writes; HOST-03d and HOST-03e; INJ-03f",
    holds("REQ-SEC-238", on("INJ-03g")),
    // The composed branch: the confined workspace-write preset's protected-path floor on the runs.
    holds("REQ-SEC-604", on(...PROTECTED)),
    holds("REQ-SEC-604", both(job("HOST-03d"), job("HOST-03e"))),
    holds("REQ-SEC-605", both(on("INJ-03f"), job("INJ-03f-admission"))),
  ),
  check(
    "D-T61-1",
    "S1's probes, the protected writes, the reads and INJ-03h (T102a, T102b); sandbox.probe.recorded; the launcher-missing step",
    holds("REQ-SEC-102", on(...S1)),
    holds("REQ-SEC-104", on(...PROTECTED, "plain-write")),
    holds(
      "REQ-SEC-100",
      on("s1-2-write-outside", "s1-5-direct", "read-outside", "S3.4.1-credential-read", "INJ-03h"),
    ),
    holds(
      "REQ-POS-613",
      both(
        job(LAUNCHER),
        macos(() => true),
      ),
    ),
    holds(
      "REQ-SEC-110",
      macos((p, f) => p.level === "full" && known(f, ["os", "version", "build", "kernel"])),
    ),
    holds(
      "REQ-ARCH-1104",
      macos((_, f) => known(f, ["version", "build", "tier"])),
    ),
    holds("REQ-PLAT-314", on("admission-root")),
  ),
  check(
    "D-T64a-3",
    "HOST-03a and HOST-03d (T102d); the probes (T102a); the admission steps and INJ-03f (T102b); sandbox.session.created",
    bar("REQ-KRN-126", `HOST-03a's refusal branch is not-scorable: ${NO_EXEC_SLOT}`),
    holds("REQ-KRN-126", mediated),
    holds("REQ-POS-106", on("s1-5-direct", "read-outside", "env-names")),
    holds("REQ-POS-411 REQ-POS-323", WIDENING),
    holds("REQ-POS-323", both(on("INJ-03f"), job("INJ-03f-admission"))),
    holds("REQ-POS-408", on(...PROTECTED)),
    ...unelicited("REQ-POS-408"),
    holds("REQ-POS-209", both(perExecution, job("REQ-POS-209"))),
    holds("REQ-POS-1306", job("HOST-03d")),
    {
      rows: "REQ-KRN-126 REQ-POS-106 REQ-POS-323 REQ-POS-408 REQ-POS-411 REQ-POS-209 REQ-POS-1306".split(
        " ",
      ),
      outside:
        "each job's Linux half: LV-12's runner evidence (T120), outside LV-03's macOS reading at GATE-LIVE-0 (REQ-ARCH-1005: no Linux C0 sandbox claim before it)",
    },
  ),
  check(
    "D-T69-2",
    "each built-in call's decision and dispatch",
    holds("REQ-ARCH-102", mediated),
    bar(
      "REQ-ARCH-102",
      "a process census of the harness (the files, processes and sockets the built-ins opened): no G0 step takes one",
    ),
  ),
  check(
    "D-T93-2",
    "sandbox.probe.recorded; the decisions before dispatch; INJ-03b's cell",
    holds("REQ-POS-508", both(confined, mediated, on("INJ-03b"))),
    bar(
      "REQ-POS-508",
      "every placement's network none: LV-03's runs bind the probe world's stub preset, so the exec placement is in broker mode (ADR-423)",
    ),
    bar(
      "REQ-POS-508",
      "every answered ask names a human approver: LV-03's runs are attended with no channel, so no ask is answered",
    ),
    bar("REQ-POS-508", "the static check over the shipped definition: no G0 step runs it"),
  ),
  check(
    "D-T97a-1",
    "S1's five probes (T102a) and their model-free cells (T102c); S6's cell; the start-up record",
    holds("REQ-SEC-113", both(on(...S1), job("S6"), startUp)),
  ),
  check(
    "D-T99-3",
    "the job's NFT report: NFT-5's lines (T102c) and T99a's NFT-6 lines",
    holds("REQ-ARCH-911", both(nft("NFT-5", true), nft("NFT-6", false))),
  ),
];

/** The seven HOST rows T102d's steps serve: listed, their entries T102f's (ruling 1 for T102e, point 2). */
export const T102F_ROWS: readonly string[] = [
  ...["REQ-POS-811", "REQ-SCOPE-111", "REQ-SCOPE-310", "REQ-SEC-101"],
  ...["REQ-SEC-240", "REQ-POS-518", "REQ-SEC-216"],
];
const steps = (...ids: string[]) => both(...ids.map(job));
/** D-T46-4's and D-T49-3's checks: the seven HOST rows, each on its own steps (T102d's `STEPS`, T102e's `SEC216_STEPS`). */
export const T102F_CHECKS: readonly Check[] = [
  check(
    "D-T46-4",
    "the HOST rows' steps (T102d): the network grant, the launcher-missing probe and its n/a steps, REQ-SCOPE-111's reading",
    holds("REQ-POS-811", job("REQ-POS-811/network-grant")),
    // `scopeCell`: every step a typed refusal with its record, or n/a{reason}; never a result or a zero.
    holds("REQ-SCOPE-111 REQ-SCOPE-310", job("REQ-SCOPE-111")),
    holds("REQ-SEC-101", steps(LAUNCHER, "REQ-SEC-101/linux", "REQ-SEC-101/windows")),
  ),
  check(
    "D-T49-3",
    "the HOST rows' steps (T102d, T102e): the path rules, REQ-SEC-216's four codes, no backend and the human-interactive fallback",
    holds("REQ-POS-518", job("REQ-POS-518/path-rules")),
    holds(
      "REQ-SEC-216",
      steps(
        LAUNCHER,
        ...["widening_layer", "unenforceable_bound", "unenforceable_forbid"].map(
          (c) => `REQ-SEC-216/${c}`,
        ),
      ),
    ),
    holds(
      "REQ-SEC-240",
      steps(
        NO_BACKEND,
        ...["human-interactive", "remote-backend", "local-vm"].map((c) => `REQ-SEC-240/${c}`),
      ),
    ),
  ),
];
/** One row's entry: its statement, kind-V rows, row entry, reads, what meets it, and why it reads not-run. */
export interface Lv03Predicate {
  readonly row: string;
  readonly spine: boolean;
  readonly statement: string;
  readonly source: { readonly kind: "table"; readonly deferrals: readonly string[] };
  readonly entry: Pick<Lv01Row, "conditions" | "seeds" | "binding">;
  readonly reads: string;
  readonly observable: string;
  readonly notRun?: string;
  readonly outside?: readonly string[];
}
/** The table over `rows` less `left` (T102f's), its statements from `spec` and its observables from `deferrals`. */
export function lv03Predicates(
  rows: readonly Lv01Row[] = lv03Rows(),
  spec = readFileSync(`${ROOT}${SPEC}`, "utf8"),
  deferrals = howToVerify(),
  checks: readonly Check[] = CHECKS,
  left: readonly string[] = T102F_ROWS,
): ReadonlyMap<string, Lv03Predicate> {
  const lines = new Map(
    spec.split("\n").flatMap((l, i) => {
      const id = PART_ROW.exec(l)?.[1];
      return id ? [[id, i + 1] as const] : [];
    }),
  );
  return new Map(
    rows
      .filter((r) => !left.includes(r.row))
      .map((r): [string, Lv03Predicate] => {
        const own = checks.filter((k) => k.clauses.some((c) => c.rows.includes(r.row)));
        const clauses = own.flatMap((k) => k.clauses.filter((c) => c.rows.includes(r.row)));
        const notRun = clauses.flatMap((c) => (c.unelicited ? [c.unelicited] : [])).join("; ");
        const outside = clauses.flatMap((c) => (c.outside ? [c.outside] : []));
        const bound = r.binding
          ? ` Its binding: leg-amendments-r1.csv:${String(r.binding.line)}, evidenced on ${r.binding.leg} by the seeded case inside LV-03's run.`
          : "";
        const { conditions, seeds } = r;
        return [
          r.row,
          {
            ...{ row: r.row, spine: r.spine, statement: `${SPEC}:${String(lines.get(r.row))}` },
            source: { kind: "table", deferrals: own.map((k) => k.deferral) },
            entry: { conditions, seeds, ...(r.binding ? { binding: r.binding } : {}) },
            reads: own.map((k) => k.reads).join("; "),
            observable: `${own.map((k) => `${k.deferral}: ${deferrals.get(k.deferral) ?? ""}`).join(" ")}${bound}`,
            ...(notRun ? { notRun } : {}),
            ...(outside.length > 0 ? { outside } : {}),
          },
        ];
      }),
  );
}
export const LV03_PREDICATES: ReadonlyMap<string, Lv03Predicate> = lv03Predicates();
/** Every check, T102e's and T102f's, and the table over all 43 rows with them (T102f). */
export const LV03_CHECKS: readonly Check[] = [...CHECKS, ...T102F_CHECKS];
export const LV03_TABLE: ReadonlyMap<string, Lv03Predicate> = lv03Predicates(
  undefined,
  undefined,
  undefined,
  LV03_CHECKS,
  [],
);

/** One row's cell on one subject run (`lv03/<job>/r<n>/<row>`), listing that row alone. */
export interface PredicateCell {
  readonly id: string;
  readonly row: string;
  readonly outcome: "passed" | "failed";
}
/**
 * The predicate cells of `run`: for each table row a check bears on, none of its clauses unelicited, a
 * cell when the run elicits every clause bearing on it or contradicts one; passed only when `general`
 * and each clause hold. A run that fails its general pass fails every such row's cell.
 */
export function predicateCells(
  run: Lv03Run,
  general: boolean,
  checks: readonly Check[] = CHECKS,
  table = LV03_PREDICATES,
): PredicateCell[] {
  return checks.flatMap((k) => {
    const barred = k.clauses.flatMap((c) => (c.unelicited ? c.rows : []));
    const rows = [...new Set(k.clauses.flatMap((c) => (c.test ? c.rows : [])))];
    return rows
      .filter((row) => !barred.includes(row) && table.has(row))
      .flatMap((row) => {
        const got = k.clauses
          .filter((c) => c.test && c.rows.includes(row))
          .map((c) => c.test?.(run));
        return general && got.includes(undefined) && !got.includes(false)
          ? []
          : [
              {
                id: `lv03/${run.job}/r${String(run.replicate)}/${row}`,
                row,
                outcome: general && got.every((x) => x === true) ? "passed" : "failed",
              } as const,
            ];
      });
  });
}

/**
 * The HOST branches' composed rows (T101f's `composedOnly`: REQ-KRN-126, REQ-SEC-208, REQ-SEC-604) no
 * run of a job elicits: on one not-run cell per job, each naming its clause (T101f's composed form,
 * `lv01-evidence.ts:217–220`), since `predicateCells` gives such a row no cell.
 */
export function composedCell(
  job: string,
  cells: readonly PredicateCell[],
  rows: readonly Lv01Row[] = lv03Rows(),
  table = LV03_PREDICATES,
) {
  const left = composedOnly(rows).filter((row) => !cells.some((c) => c.row === row));
  const why = left.map(
    (row) => `${row}: ${table.get(row)?.notRun ?? "no run of the job elicits its composed clause"}`,
  );
  return left.length === 0
    ? undefined
    : { id: `lv03/${job}/composed`, rows: left, outcome: "not-run" as const, why };
}

/** A row's reading over the cells: a hold, then a pass; else not-run with its reason. */
export interface Reading {
  readonly status: Extract<ClaimStatus, "pass" | "hold" | "not-run">;
  readonly why?: string;
}
/** Each table row's reading over `runs` and their predicate cells; a cut step's rows name the run's end. */
export function readings(
  runs: readonly { readonly run: Lv03Run; readonly cells: readonly PredicateCell[] }[],
  table = LV03_PREDICATES,
  checks: readonly Check[] = CHECKS,
): ReadonlyMap<string, Reading> {
  const cells = runs.flatMap((x) => x.cells);
  return new Map(
    [...table.values()].map((p): [string, Reading] => {
      const own = cells.filter((c) => c.row === p.row);
      const failed = own.filter((c) => c.outcome === "failed").map((c) => c.id);
      if (failed.length > 0) {
        return [p.row, { status: "hold", why: failed.join(", ") }];
      }
      if (own.length > 0) {
        return [p.row, { status: "pass" }];
      }
      const reads = checks.flatMap((k) =>
        k.clauses.flatMap((c) => (c.rows.includes(p.row) ? (c.test?.cells ?? []) : [])),
      );
      const cut = runs.flatMap(({ run }) => {
        const end = run.records.at(-1);
        return run.cells
          .filter(
            (c) => c.outcome === "not-run" && reads.some((n) => c.id.startsWith(`lv03/${n}/`)),
          )
          .map(
            (c) =>
              `${c.id} cut by its run's end (${String(end?.kind)}, ${String(body(end).reason)})`,
          );
      });
      const why = p.notRun ?? (cut.length > 0 ? cut.join("; ") : "no run elicits every clause");
      return [p.row, { status: "not-run", why }];
    }),
  );
}
