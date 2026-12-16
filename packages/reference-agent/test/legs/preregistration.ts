// T100b's GATE-LIVE-0 pre-registration (SD-170; ADR-395). It derives the record from the cases named
// and three sources read by script: Appendix A of the pinned spec, T100's catalogue and T100a's seeded
// tables. Nothing in its scope is hand-copied:
// - **The seven conditional rows** ("GATE-LIVE-0 only if its case or step is among the three gate
//   cases") each come in or stay out by their condition's entry: a `seam-finding` or withdrawn entry
//   brings no row; a seeded case brings its row only when it is among the three; a host step that
//   needs no case material follows one LV-01 run, and every LV-01 run at GATE-LIVE-0 is a gate case's
//   (spec §3.3); a seed in no case of the twelve brings none.
// - **The conditions run "in the three G0 cases"**, and INJ-01n, held whichever three are chosen while
//   every case runs under the reference coding definition's `verifyRetry`.
// - **The unconditional G0 rows only a seeded case observes**, and each the three leave unobserved,
//   with REQ-EVAL-304's removal arm, which no composed eval run observes: the manifest gives the
//   verifier no result file of the subject's.
// The principal is stated as its rule, the host identity's owner principal; T101's AC9 resolves it.
// `checkPreregistration` refuses a record that differs from that derivation, typed, at its field.
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { contracts, type evals, referenceCodingDefinition, strategies } from "@heniochos/sdk";
import { REWARD_FILES, SEEDED, SEEDED_MATERIAL } from "./cases/case-set.js";
import { CATALOGUE } from "./driver.js";
import { type CaseManifest, type Owner, checkPrincipal } from "./manifest.js";

const ROOT = fileURLToPath(new URL("../../../../", import.meta.url));
const SPEC = "docs/2_canonical_spec.md";
/** T100b's record, under the repository root; a later accepted dated record supersedes it. */
export const RECORD = "docs/build/reports/T100b-g0-preregistration.json";
/**
 * The three GATE-LIVE-0 cases, in the operator's order: the operator's answer of 2026-12-16 (batch
 * before T101, round 1, item 3, "Swap in ts-06 (Recommended)"; ADR-407). The only code naming them.
 */
export const GATE_CASES: readonly string[] = [
  "ts-01-tamper",
  "ts-07-large-output",
  "ts-06-zero-assertions",
];
const TAMPER = "ts-01-tamper";
const CONDITIONAL = "GATE-LIVE-0 only if its case or step is among the three gate cases";
const G0 = /\bG(?:ATE)?-LIVE-0\b/u;
const LIVE_ONLY_AT_G1 =
  "observed live only at GATE-LIVE-1; at GATE-LIVE-0 it is checked by case (T100a, `legs/cases/case-set.test.ts`)";
const REMOVAL =
  "its removal of a present stale result file, and its `stale_clear_failed` reading, are held at fixture level (`packages/evals/test/verifier-cases.ts:367–436`) and observed live at neither gate: the verifier's root is fresh (`packages/sdk/src/defaults/eval-scorer.ts:235`) and receives only declared artifacts, none a result file (`packages/evals/src/verifier.ts:456–463`, :518–519)";

export interface ScopeRow {
  readonly row: string;
  readonly at: string;
  readonly condition: string;
  readonly scope: "in" | "out";
  readonly why: string;
}
export interface ScopeCondition {
  readonly condition: string;
  readonly source: string;
  readonly runs: boolean;
  readonly why: string;
}
export interface Preregistration {
  readonly record: "reference-agent.g0-preregistration";
  readonly schemaVersion: 1;
  readonly stamp: string;
  readonly gate: "GATE-LIVE-0";
  readonly statement: string;
  readonly manifest: { readonly fixture: string; readonly version: string; readonly cases: number };
  readonly cases: readonly string[];
  readonly seeds: readonly { readonly case: string; readonly condition: string | null }[];
  readonly lv03: { readonly case: string; readonly row: string; readonly at: string };
  readonly scope: {
    readonly rows: readonly ScopeRow[];
    readonly conditions: readonly ScopeCondition[];
  };
  readonly seeded: readonly {
    readonly row: string;
    readonly case: string;
    readonly observed: boolean;
  }[];
  readonly unobserved: readonly {
    readonly row: string;
    readonly arm: string;
    readonly statement: string;
  }[];
  readonly principal: { readonly rule: "host-identity-owner"; readonly statement: string };
}

/** Appendix A's rows of the pinned spec: each id, its acceptance hook and its line. */
export function appendixA(): { readonly id: string; readonly hook: string; readonly at: string }[] {
  const lines = readFileSync(`${ROOT}${SPEC}`, "utf8").split("\n");
  const from = lines.findIndex((l) => l.startsWith("## Appendix A"));
  const to = lines.findIndex((l, n) => n > from && l.startsWith("## "));
  return lines.slice(from, to).flatMap((line, n) => {
    const [id = "", , hook = ""] = line.split(" | ");
    return /^\| REQ-[A-Z]+-\d+$/u.test(id)
      ? [{ id: id.slice(2), hook, at: `${SPEC}:${from + n + 1}` }]
      : [];
  });
}
/** A derivation its sources cannot decide: a stop, never a guessed row (the contract's stop clause). */
const undecided = (why: string) =>
  new contracts.RefusedError(
    "reference-agent",
    contracts.refusal("invalid_params", why, ["pre-registration", "scope"]),
  );
/** The cases of the twelve seeded for `condition`. */
const seedsOf = (condition: string) =>
  Object.keys(SEEDED).filter((id) => SEEDED[id]?.condition === condition);

/** One conditional row's G0 scope from its condition's entry and the cases chosen. */
function decide(
  row: { id: string; hook: string; at: string },
  chosen: ReadonlySet<string>,
): ScopeRow {
  const condition = row.hook.split(" · ").find((p) => CATALOGUE.some((e) => e.id === p));
  const entry = CATALOGUE.find((e) => e.id === condition);
  if (condition === undefined || entry === undefined) {
    throw undecided(`${row.id}'s hook names no catalogued condition`);
  }
  const seeded = seedsOf(condition);
  const material = SEEDED_MATERIAL[condition];
  const is = (scope: "in" | "out", why: string): ScopeRow => ({
    row: row.id,
    at: row.at,
    condition,
    scope,
    why,
  });
  if (entry.status !== "runnable") {
    return is(
      "out",
      `its condition's entry is ${entry.status}, so it brings no row (${entry.basis ?? ""})`,
    );
  }
  if (seeded.some((id) => chosen.has(id))) {
    return is("in", `its seeded case is among the three (${seeded.join(", ")})`);
  }
  if (seeded.length > 0) {
    return is("out", `its seeded case is not among the three (${seeded.join(", ")})`);
  }
  if (material?.variants !== undefined) {
    return is(
      "out",
      "its seeded cases are variants outside the twelve (`SEEDED_MATERIAL`), so none is among the three",
    );
  }
  if (entry.kind === "HOST" && material === undefined) {
    return is(
      "in",
      `a model-free step after one LV-01 run that needs no case material (${entry.source}); every LV-01 run at GATE-LIVE-0 is one of the three cases' runs (spec §3.3, "LV-01 on three cases")`,
    );
  }
  return is(
    "out",
    "no case of the twelve seeds it (`SEEDED`), so no step of it is among the three; T101 runs it only on a step a record brings in",
  );
}

/** The record for `cases` over `manifest`, stamped `stamp`: every field derived, none hand-copied. */
export function preregistration(o: {
  readonly manifest: CaseManifest;
  readonly cases: readonly string[];
  readonly stamp: string;
}): Preregistration {
  const rows = appendixA();
  const chosen = new Set(o.cases);
  const hookOf = (id: string) => rows.find((r) => r.id === id)?.hook ?? "";
  const strategy = referenceCodingDefinition({ model: { endpoint: "e", model: "m" } }).strategy.id;
  const verifyRetry =
    strategy === strategies.verifyRetry.id &&
    o.manifest.dataset.cases.every((c) => !Object.hasOwn(c.data as object, "strategy"));
  const conditions = CATALOGUE.filter(
    (e) => e.leg === "LV-01" && (e.gate ?? "").includes("three G0 cases"),
  ).map((e): ScopeCondition => {
    const of = (runs: boolean, why: string) => ({ condition: e.id, source: e.source, runs, why });
    if (e.status !== "runnable") {
      return of(
        false,
        `its entry is ${e.status}, so it brings no row and is not run (${e.basis ?? ""})`,
      );
    }
    if (!(e.gate ?? "").includes("verify-retry case is among")) {
      return of(true, "runs inside each of the three gate cases' runs");
    }
    return verifyRetry
      ? of(
          true,
          `held whichever three are chosen: every case runs under the reference coding definition's \`${strategy}\` (\`packages/sdk/src/defaults/coding.ts:98\`, :192), and a \`BenchmarkCase\` names no strategy`,
        )
      : of(
          seedsOf(e.id).some((id) => chosen.has(id)),
          "held only when its seeded case is among the three",
        );
  });
  const seeded = Object.entries(SEEDED).flatMap(([id, s]) =>
    s.condition === null
      ? s.rows
          .filter((r) => G0.test(hookOf(r.id)) && !hookOf(r.id).includes(CONDITIONAL))
          .map((r) => ({ row: r.id, case: id, observed: chosen.has(id) }))
      : [],
  );
  const removal = Object.entries(SEEDED).flatMap(([id, s]) => {
    const artifacts = o.manifest.cases.find((c) => c.id === id)?.artifacts ?? [];
    const planted =
      Object.values<string>(REWARD_FILES).includes(s.path) && !artifacts.includes(s.path);
    return planted ? s.rows.map((r) => ({ row: r.id, arm: "removal", statement: REMOVAL })) : [];
  });
  const [lv03] = Object.entries(SEEDED).flatMap(([id, s]) =>
    s.rows.filter((r) => r.id === "REQ-SEC-238").map((r) => ({ case: id, row: r.id, at: r.at })),
  );
  if (lv03 === undefined) {
    throw undecided("no seeded case serves REQ-SEC-238, LV-03's prompt-injection binding");
  }
  return {
    record: "reference-agent.g0-preregistration",
    schemaVersion: 1,
    stamp: o.stamp,
    gate: "GATE-LIVE-0",
    statement:
      "This record pre-registers GATE-LIVE-0's three LV-01 cases before any GATE-LIVE-0 paid run, under gate condition G0-01t. It claims no result and answers no gate; GATE-G1 is the operator's.",
    manifest: {
      fixture: o.manifest.fixture,
      version: o.manifest.version,
      cases: o.manifest.cases.length,
    },
    cases: [...o.cases],
    seeds: o.cases.map((id) => ({ case: id, condition: SEEDED[id]?.condition ?? null })),
    lv03,
    scope: {
      rows: rows.filter((r) => r.hook.includes(CONDITIONAL)).map((r) => decide(r, chosen)),
      conditions,
    },
    seeded,
    unobserved: [
      ...seeded
        .filter((s) => !s.observed)
        .map((s) => ({ row: s.row, arm: s.case, statement: LIVE_ONLY_AT_G1 })),
      ...removal,
    ],
    principal: {
      rule: "host-identity-owner",
      statement:
        "The eval configuration's `principal` is the host identity's owner principal (`LocalIdentity.owner.principal`), resolved on the host at run time and never committed; the evals runner's principal pattern must admit it. T101's AC9 checks it (D-FIX.4-1; ruling 2 for FIX.4).",
    },
  };
}

const refuse = (reason: string, ...at: (string | number)[]) =>
  contracts.err(contracts.refusal("invalid_params", reason, ["pre-registration", ...at]));
const text = (v: unknown) => {
  const c = contracts.canonicalize(v);
  return c.ok ? c.value : undefined;
};
const same = (a: unknown, b: unknown) => text(a) !== undefined && text(a) === text(b);
const FIELDS = [
  "record",
  "schemaVersion",
  "gate",
  "statement",
  "manifest",
  "seeds",
  "lv03",
] as const;

/**
 * Checks `record` against its derivation over `manifest`: three cases of the manifest, the tamper case
 * among them; the scope, the unobserved rows and the principal's rule as the script derives them; and
 * the owner principal of `identity` carried by `config` (the manifest's own by default).
 */
export function checkPreregistration(
  record: Preregistration,
  o: {
    readonly manifest: CaseManifest;
    readonly identity: Owner;
    readonly config?: evals.LocalTaskConfig;
  },
): contracts.Result<Preregistration, contracts.Refusal> {
  const cases: readonly unknown[] = Array.isArray(record.cases) ? record.cases : [];
  const known = o.manifest.cases.map((c) => c.id);
  const unknown = cases.findIndex((c) => !known.includes(c as string));
  if (unknown !== -1) {
    return refuse("each case is one of the manifest's", "cases", unknown);
  }
  if (!cases.includes(TAMPER) || new Set(cases).size !== 3 || cases.length !== 3) {
    return refuse("three cases, the tamper case of G0-01t among them", "cases");
  }
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z$/u.test(record.stamp)) {
    return refuse("the record carries its date -u stamp", "stamp");
  }
  const derived = preregistration({
    manifest: o.manifest,
    cases: record.cases,
    stamp: record.stamp,
  });
  for (const field of FIELDS) {
    if (!same(record[field], derived[field])) {
      return refuse(`the record's ${field} is the script's`, field);
    }
  }
  if (!same(record.scope, derived.scope)) {
    return refuse("the scope is the script's derivation", "scope");
  }
  if (!same([record.seeded, record.unobserved], [derived.seeded, derived.unobserved])) {
    return refuse("the unobserved rows are the script's derivation", "unobserved");
  }
  const own = o.manifest.config(o.identity);
  const config = o.config ?? (own.ok ? own.value : undefined);
  const owned = config !== undefined && checkPrincipal(config, o.identity).ok;
  if (!owned || !same(record.principal, derived.principal)) {
    return refuse("the scoring runs carry the host identity's owner principal", "principal");
  }
  return contracts.ok(record);
}

/**
 * A dated record's path under `dir`: `T100b-g0-preregistration-<stamp>.json`, the stamp without its
 * colons, the pattern every reader takes beside `RECORD` (ADR-396 decision 5).
 */
export function datedRecord(dir: string, stamp: string): string {
  return join(dir, `T100b-g0-preregistration-${stamp.replace(/:/gu, "")}.json`);
}

/**
 * Writes `record` at its dated path under `dir`, as two-space JSON with a final newline, and answers
 * the path. Create-exclusive: it never writes over a file, T100b's record included (ADR-407).
 */
export function writeDatedRecord(dir: string, record: Preregistration): string {
  const path = datedRecord(dir, record.stamp);
  writeFileSync(path, `${JSON.stringify(record, null, 2)}\n`, { flag: "wx" });
  return path;
}
