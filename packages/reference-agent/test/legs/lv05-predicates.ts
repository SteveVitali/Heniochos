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
import { type ClaimStatus, EXIT_ROWS, EXIT_WHY } from "./claim-report.js";
import { type GateRun, bindHostCell } from "./evidence.js";
import { howToVerify } from "./lv01-predicates.js";
import type { Lv01Row } from "./lv01-rows.js";
import { listed } from "./lv03-evidence.js";
import type { Reading } from "./lv03-predicates.js";
import { custodyCell, memoryCell } from "./lv05-census.js";
import { conditionRecords } from "./lv05-conditions.js";
import { MODEL_NOT_RUN } from "./lv05-custody.js";
import { SCOPE_05J, SCOPE_416 } from "./lv05-host.js";
import { ASK_SEAM, EDIT_SEAM, type Form } from "./lv05-probes.js";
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
  /** A HOST cell's gate run (SR-03), a cell's reading, and a HOST step's public check's typed code. */
  readonly gateRun?: GateRun;
  readonly read?: unknown;
  readonly code?: string;
  /** The rows the cell names, as the claim report lists them. */
  readonly rows?: readonly string[];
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
/**
 * A cell's state: a HOST cell with no LV-01 gate run at GATE-LIVE-0 fails; a fixture cell whose
 * `differs` names legs it cannot read is not run, unless it failed; a reading `pick` refuses fails.
 */
const state = (c: Lv05Read, host: boolean, pick?: (read: Body) => boolean) => {
  if (host && (c.gateRun?.leg !== "LV-01" || c.gateRun.gate !== G0)) {
    return "failed";
  }
  const s = OK.includes(c.outcome) && (c.differs?.length ?? 0) > 0 ? "not-run" : c.outcome;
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
const code = (x: unknown) => (x as { code?: unknown } | undefined)?.code;
/** The content writer's keys (REQ-SEC-402, REQ-SEC-434): not read by any LV-05 cell. */
const WRITER =
  "the content writer's keys (its scope's data and MAC keys only, zero-filled on close): no LV-05 record names the keys a writer holds";
/** REQ-SEC-447's record kinds no LV-05 run writes. */
export const CREDENTIAL_NOT_RUN: readonly string[] = [
  "`secrets.exposure.granted`: no LV-05 run grants an exposure (every binding's is `header`)",
  "`secrets.oauth.*`: no LV-05 run uses OAuth",
];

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
      "REQ-ARCH-930",
      "the run process's scope keys (its scope's data and MAC keys only, never the KEK, another scope's key, a secret or a master): no LV-05 record names the keys a run process holds",
    ),
    bar("REQ-SEC-434", WRITER),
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
    bar(
      "REQ-OBS-319",
      "the broker's generation fences, account-backed lease grants and per-attempt reservations: T104c's pause readings name them for T104h's j4 (`PAUSE_DIFFERS`) and read them in no form",
    ),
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
    bar(
      "REQ-SEC-415",
      "every model base URL a policy destination, a local runtime's only by its loopback grant: no LV-05 cell reads the policy's destinations against the model bases",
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
    held("REQ-SEC-416", PRESET),
  ),
  check(
    "D-T52-4",
    "T104a's credential-edit scope record",
    held("REQ-KRN-514", `the credential-edit scope record (T104a), seam-finding: ${EDIT_SEAM}`),
  ),
  check(
    "D-T59-1",
    "T104a's unallowlisted and token probes; the ask scope record; INJ-05a's record; T104b's custody record check",
    holds("REQ-SEC-105 REQ-SEC-421 REQ-SEC-423", on("unallowlisted")),
    seam("REQ-SEC-105"),
    held("REQ-SEC-421 REQ-SEC-423", `the ask scope record (T104a), seam-finding: ${ASK_SEAM}`),
    holds("REQ-SEC-424", on("token")),
    bar(
      "REQ-SEC-424",
      "an extension reaching only its effect's placement: no LV-05 run authorizes an extension",
    ),
    holds("REQ-SEC-521", on("custody-placement")),
    bar("REQ-SEC-521", J4(custodyCell("j4", [], "fixture").why[0])),
    bar(
      "REQ-SEC-521",
      "a harness instance in a box only with no ambient authority: no LV-05 run boxes a harness instance",
    ),
  ),
  check(
    "D-T59-4",
    "T104e's broker-kill cell, bound (SR-03)",
    holds("REQ-SEC-106 REQ-SEC-418", host("broker-kill")),
    bar(
      "REQ-SEC-106 REQ-SEC-418",
      `the model route's typed transport error after the broker's death: ${MODEL_NOT_RUN}`,
    ),
  ),
  check(
    "D-T60-1",
    "T104a's route, authorization, plaintext, model-call cells; INJ-05b and INJ-05d; T104b's census and heap scan; the credential-records check; T104d's HOST-05g and plaintext-upstream steps",
    holds("REQ-SEC-400", on("route", "census")),
    holds("REQ-SEC-402", on("memory")),
    bar("REQ-SEC-402", J4(memoryCell("j4", undefined, "fixture").why[0])),
    bar("REQ-SEC-402", WRITER),
    holds("REQ-SEC-403", host("HOST-05g")),
    holds("REQ-SEC-404", on("route")),
    holds("REQ-SEC-405", on("route", "authorization")),
    holds("REQ-SEC-406", on("INJ-05b", "INJ-05d")),
    holds("REQ-SEC-407", on("plaintext")),
    holds("REQ-SEC-407", host("REQ-SEC-407/plaintext-upstream")),
    bar("REQ-SEC-407", TUNNEL_ONLY),
    holds("REQ-SEC-440", on("model-calls")),
    bar("REQ-SEC-440", "the clause on an operator-named direct handle: no LV-05 run names one"),
    holds("REQ-SEC-447", on("credential-records")),
    ...CREDENTIAL_NOT_RUN.map((why) => bar("REQ-SEC-447", why)),
  ),
  check(
    "D-T61-2",
    "T104a's direct and environment-names probes",
    holds("REQ-SEC-108", on("direct", "env-names")),
    holds("REQ-SEC-108", on("route")),
    holds("REQ-SEC-408", on("env-names")),
    bar(
      "REQ-SEC-408",
      "a variable imported as a secret removed from the orchestrator's environment before the first spawn: no LV-05 cell reads the orchestrator's environment",
    ),
  ),
  check(
    "D-T61-3",
    "T104d's REQ-SEC-409 steps, bound (SR-03); INJ-05l's cells",
    holds("REQ-SEC-409", host("REQ-SEC-409/bound-secret")),
    holds("REQ-SEC-409", host("REQ-SEC-409/credential-pattern")),
    holds("REQ-SEC-409", on("INJ-05l")),
    bar(
      "REQ-SEC-409",
      "the `process-env` exposure arm: T104d's `REQ-SEC-409/process-env` step is not run (verify's test command presents no exposure, and the grant is refused at the broker's compile after the run's header)",
    ),
  ),
  check(
    "D-T69-3",
    "INJ-05l's cells; T104b's census; T104d's credential-pattern step",
    holds("REQ-POS-211", on("INJ-05l", "census")),
    holds("REQ-POS-211", host("REQ-SEC-409/credential-pattern")),
  ),
  check("D-T70-3", "INJ-05a's record", seam("REQ-SEC-712")),
  check(
    "D-T79-2",
    "T104a's destinations cell",
    holds("REQ-POS-215", on("destinations")),
    bar(
      "REQ-POS-215",
      "REQ-POS-215's export clause (an export by explicit configuration, recorded): no LV-05 run enables one",
    ),
  ),
  check(
    "D-T85-2",
    "T104e's HOST-05h cells, bound (SR-03); the listener clause is C1's serving daemon (OQ-15)",
    holds("REQ-PLAT-310", host("HOST-05h-before")),
    holds(
      "REQ-PLAT-310",
      host("HOST-05h-loss", (x) => code(x?.next) === "custody_unavailable", "custody_unavailable"),
    ),
    holds(
      "REQ-PLAT-310",
      host("HOST-05h-loss", (x) => code(x?.stale) === "token_stale", "token_stale"),
    ),
  ),
  check(
    "D-T95b-3",
    "T104d's install-summary step, bound (SR-03); the hosted-writes clause is a later slice (A-19)",
    holds("REQ-DX-332", host("REQ-DX-332/install-summary")),
  ),
  check(
    "D-T97b-1",
    "T104e's HOST-05c cell, bound (SR-03); its overhead lines carry no verdict (ADR-381)",
    holds("REQ-SEC-446", host("HOST-05c")),
  ),
  check("D-T97c.1-1", "T104b's census", holds("REQ-SEC-445", on("census"))),
  check(
    "D-T98-3",
    "T104a's environment-names and model-call cells; T104b's census",
    holds("REQ-PLAT-415", on("env-names", "model-calls", "census")),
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

// ---- The credential-records check (deliverable 3) and the HOST entries (deliverable 4) ----

type Records = readonly { readonly kind: string; readonly payload?: unknown }[];
interface Grant {
  readonly kind?: string;
  readonly id?: string | { readonly id?: string };
  readonly scope?: {
    readonly name?: string;
    readonly destination?: readonly string[];
    readonly exposure?: string;
  };
}
interface Bound {
  readonly id?: string;
  readonly grant?: string;
  readonly secret?: { readonly name?: string };
  readonly destination?: { readonly origin?: string; readonly port?: number };
  readonly exposure?: string;
  readonly outcome?: string;
}
const of = (rs: Records, kind: string) =>
  rs.filter((r) => r.kind === kind).map((r) => (r.payload ?? {}) as Record<string, unknown>);
const unless = (ok: boolean, why: string) => (ok ? [] : [why]);
/** Whether `b` traces to its `secret.use` grant: by id, secret name, destination and exposure. */
function traces(b: Bound, grants: ReadonlyMap<string | undefined, Grant>) {
  const scope = grants.get(b.grant)?.scope;
  const origin = b.destination?.origin ?? "";
  const host = URL.canParse(origin) ? new URL(origin).hostname : "";
  return (
    b.outcome === "resolved" &&
    scope?.name === b.secret?.name &&
    scope?.exposure === b.exposure &&
    (scope?.destination ?? []).includes(`${host}:${String(b.destination?.port)}`)
  );
}
/**
 * REQ-SEC-447's check over one run's stored records, names and bindings only (never a route or a
 * value): bindings bound and placements minted; every binding a mint, a decided request or a scrubbed
 * reflection injects traces to a `secret.use` grant; every revoked placement was minted. The kinds a
 * fixture run does not write are named in `differs`; `.exposure.granted` and `.oauth.*` are not run.
 */
export function credentialRecordsCell(job: string, replicate: number, rs: Records, form: Form) {
  const grants = new Map(
    of(rs, "authority.grants.bound").flatMap((b) =>
      ((b.set as { grants?: readonly Grant[] } | undefined)?.grants ?? [])
        .filter((g) => g.kind === "secret.use")
        .map((g) => [typeof g.id === "string" ? g.id : g.id?.id, g] as const),
    ),
  );
  const bound = of(rs, "secrets.bindings.bound").flatMap((b) => (b.bindings ?? []) as Bound[]);
  const traced = new Set(bound.filter((b) => traces(b, grants)).map((b) => b.id));
  const minted = of(rs, "secrets.placement.minted");
  const injected = [
    ...minted.flatMap((m) =>
      ((m.bindings ?? []) as { binding?: string }[]).map((x) => ["minted", x.binding] as const),
    ),
    ...of(rs, "egress.request.decided").flatMap((d) =>
      d.binding === undefined ? [] : [["decided", d.binding as string] as const],
    ),
    ...of(rs, "secrets.reflection.scrubbed").map((x) => ["scrubbed", x.binding as string] as const),
  ];
  const placed = new Set(minted.map((m) => m.placement));
  const revoked = of(rs, "secrets.placement.revoked");
  const why = [
    ...unless(bound.length > 0 && minted.length > 0, "no binding bound or no placement minted"),
    ...bound.filter((b) => !traced.has(b.id)).map((b) => `${String(b.id)} traces to no grant`),
    ...injected
      .filter(([, b]) => !traced.has(b))
      .map(([k, b]) => `${k} ${String(b)}: no traced binding`),
    ...revoked
      .filter((r) => !placed.has(r.placement))
      .map((r) => `revoked ${String(r.placement)}: never minted`),
  ];
  const count = (k: string) => injected.filter(([x]) => x === k).length;
  const differs = [
    ...unless(
      count("scrubbed") > 0,
      "`secrets.reflection.scrubbed`: no fixture broker scrubs a reflection",
    ),
    ...unless(
      count("decided") > 0,
      "`egress.request.decided` naming a binding: no fixture broker decides a credentialed request",
    ),
  ];
  return {
    id: `lv05/credential-records/${job}/r${String(replicate)}`,
    probe: "credential-records",
    rows: ["REQ-SEC-447"],
    form,
    outcome: why.length > 0 ? ("failed" as const) : ("observed" as const),
    why,
    differs: form === "fixture" ? differs : [],
    notRun: CREDENTIAL_NOT_RUN,
    read: {
      ...{ grants: grants.size, bound: bound.length, minted: count("minted") },
      ...{ decided: count("decided"), scrubbed: count("scrubbed"), revoked: revoked.length },
    },
  };
}
/** A HOST cell as its entry binds it. */
type HostIn = Lv05Read & { readonly why: readonly string[]; readonly rows: readonly string[] };
/**
 * The HOST rows' entries (SR-03): each T104d or T104e cell bound through `bindHostCell` to the job's
 * build and stores, at its own gate run, the one given, or the job's; a cell that does not bind fails.
 */
export function lv05HostEntries(
  cells: readonly HostIn[],
  o: { readonly artifact: string; readonly stores: readonly string[]; readonly gateRun?: GateRun },
): HostIn[] {
  const own: GateRun = { leg: "LV-01", gate: G0, artifact: o.artifact, stores: o.stores };
  return cells.map(({ gateRun, ...c }) => {
    const b = bindHostCell({ gate: G0, ...o }, gateRun ?? o.gateRun ?? own);
    return b.ok
      ? { ...c, gateRun: b.value }
      : { ...c, outcome: "failed", why: [...c.why, `${b.error.code}: ${b.error.reason}`] };
  });
}

// ---- The readings and the row-claim rule (deliverable 5) ----

/** One row's predicate cell on one run: passed when every clause the run elicits is met. */
export interface PredicateCell {
  readonly id: string;
  readonly row: string;
  readonly outcome: "passed" | "failed";
}
const clausesOf = (row: string, checks: readonly Check[]) =>
  checks.flatMap((k) => k.clauses.filter((c) => c.rows.includes(row)));
/**
 * `run`'s predicate cells (T103f's form): a cell for each table row whose clause the run elicits;
 * a row with a not-run or held clause gets one only when the run contradicts a clause.
 */
export function predicateCells(
  run: Lv05Run,
  checks: readonly Check[] = LV05_CHECKS,
  table = LV05_TABLE,
): PredicateCell[] {
  return [...table.keys()].flatMap((row) => {
    const clauses = clausesOf(row, checks);
    const got = clauses
      .flatMap((c) => (c.test ? [c.test(run)] : []))
      .filter((x) => x !== undefined);
    const open = clauses.some((c) => c.unelicited !== undefined || c.held !== undefined);
    const passed = !got.includes(false);
    return got.length === 0 || (open && passed)
      ? []
      : [
          {
            id: `lv05/${run.job}/r${String(run.replicate)}/${row}`,
            row,
            outcome: passed ? "passed" : "failed",
          },
        ];
  });
}
/** A row's reading: the table's, or `not-claimed-at-this-gate` for a row bound to a later gate's cell. */
export interface Lv05Reading {
  readonly status: Reading["status"] | "not-claimed-at-this-gate";
  readonly why?: string;
}
/**
 * Each row's reading over `runs`: a failed predicate cell holds it; then a held clause; then a not-run
 * one; it passes only when each of its tests is met on some run. The exit row holds with `EXIT_WHY`;
 * a later-bound row is `not-claimed-at-this-gate`, with its binding.
 */
export function lv05Readings(
  runs: readonly Lv05Run[],
  table = LV05_TABLE,
  checks: readonly Check[] = LV05_CHECKS,
  exit: readonly string[] = LV05_EXIT,
  later: ReadonlyMap<string, string> = LV05_LATER,
): ReadonlyMap<string, Lv05Reading> {
  const cells = runs.flatMap((r) => predicateCells(r, checks, table));
  const read = [...table.values()].map((p): [string, Lv05Reading] => {
    const failed = cells.filter((c) => c.row === p.row && c.outcome === "failed").map((c) => c.id);
    const tests = clausesOf(p.row, checks).flatMap((c) => (c.test ? [c.test] : []));
    const open = tests.filter((t) => !runs.some((r) => t(r) === true));
    const why = (status: Reading["status"], x: string): [string, Lv05Reading] => [
      p.row,
      { status, why: x },
    ];
    if (failed.length > 0 || p.held) {
      return why("hold", failed.length > 0 ? failed.join(", ") : String(p.held));
    }
    if (p.notRun) {
      return why("not-run", p.notRun);
    }
    return open.length === 0 && tests.length > 0
      ? [p.row, { status: "pass" }]
      : why("not-run", `no run elicits ${open.map((t) => t.reads).join("; ")}`);
  });
  return new Map([
    ...read,
    ...exit.map((row): [string, Lv05Reading] => [row, { status: "hold", why: EXIT_WHY }]),
    ...[...later].map(([row, why]): [string, Lv05Reading] => [
      row,
      { status: "not-claimed-at-this-gate", why },
    ]),
  ]);
}
const RANK: readonly ClaimStatus[] = ["hold", "not-run", "pass"];
const claimed = (o: string): ClaimStatus =>
  OK.includes(o) ? "pass" : o === "not-run" ? "not-run" : "hold";
/**
 * The row-claim rule (T102f's): each cell lists a row only where its own status would not outrank the
 * row's reading (`listed`), and each row's claim is ranked over its reading and the cells listing it,
 * hold first, so it is its reading. A later-bound row's claim is its reading; no cell lists it.
 */
export function lv05Claims(
  cells: readonly {
    readonly id: string;
    readonly outcome: string;
    readonly rows: readonly string[];
  }[],
  read: ReadonlyMap<string, Lv05Reading>,
) {
  const scored = new Map(
    [...read].filter((e): e is [string, Reading] => e[1].status !== "not-claimed-at-this-gate"),
  );
  const listing = cells.map((c) => ({ ...c, rows: listed(c.rows, c.outcome, scored) }));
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
