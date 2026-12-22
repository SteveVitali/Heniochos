// T101f's per-row predicate table for LV-01 at GATE-LIVE-0 (ADR-414; ruling 2 for T101, point 5; ruling 3,
// points 2 and 3). `live-legs.csv` line 2's general pass is necessary on every cell and never sufficient,
// since Appendix A names only each row's leg and gate, so a row passes only on an explicit predicate:
// - **The table** (`LV01_PREDICATES`), derived over T101b's `lv01Rows`, never hand-copied: each row's
//   statement line in §9, its source, what it reads and what meets it. A condition's, seed's or binding's
//   row reads on the cells T101a to T101d give it. A `table` row reads on its kind-V row's check
//   (`CHECKS`): the row's how-to-verify, read from DEFERRALS, split into clauses, each naming the rows
//   whose statement it bears on. A clause the G0 runs do not elicit leaves its rows `not-run`, naming it,
//   never passed (spec :930, :939). The non-spine rows a cited kind-V row names share its check; every
//   other row reads `not-run`, re-checked by T121 at GATE-LIVE-1. REQ-ARCH-910 reads `not-run` (P2).
// - **`predicateCells`:** a cell for each scorable row on every subject run that elicits its clauses,
//   passed only when the run's general pass and every clause bearing on the row hold over its records. A
//   run that fails its general pass fails every row's cell, so the row holds.
// - **The composed rows only HOST conditions serve** (ruling 3, point 2): with no `table` entry, each
//   goes on one not-run cell, so it never passes on its HOST cell alone.
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { type contracts, evals, tools } from "@heniochos/sdk";
import { REWARD_FILES } from "./cases/case-set.js";
import { CATALOGUE } from "./driver.js";
import { RUN_ENDS } from "./dry-run.js";
import { type Lv01Result, eventsOf } from "./lv01.js";
import { type JobChecks, storeRecords } from "./lv01-checks.js";
import { NOT_AT_G0 } from "./lv01-conditions.js";
import { type Lv01Row, lv01Rows } from "./lv01-rows.js";

const ROOT = fileURLToPath(new URL("../../../../", import.meta.url));
const read = (path: string) => readFileSync(`${ROOT}${path}`, "utf8");
const SPEC = "docs/2_canonical_spec.md";
const PART_ROW = /^\| <a id="req-[^"]+"><\/a>(REQ-[A-Z]+-[0-9]+) \|/u;
const T121 = "re-checked by T121 at GATE-LIVE-1 (all cases)";
type Records = readonly contracts.EventEnvelope[];
type Body = Readonly<Record<string, unknown>>;
const of = (rs: Records, kind: string) => rs.filter((x) => x.kind === kind);
const body = <T = Body>(x: contracts.EventEnvelope | undefined) => (x?.payload ?? {}) as T;
const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);

/** One subject run as `lv01Report` hands it over: its records, its trial, its job and the job's checks. */
export interface PredicateRun {
  readonly subject: Records;
  readonly trial: evals.LocalTrial;
  readonly job: Lv01Result;
  readonly checks: JobChecks;
}
/** What a clause reads: the run, its scoring run's records, every run record of the store, and the store. */
export interface Ctx extends PredicateRun {
  readonly scoring: Records;
  readonly store: Records;
  readonly reader: (ref: unknown) => Promise<Uint8Array | undefined>;
}
/** True, false, or undefined where the run does not elicit it (no cell on that run). */
type Test = (c: Ctx) => boolean | undefined | Promise<boolean | undefined>;
/** One clause of a kind-V row's how-to-verify: the rows it bears on, and its test or why G0 cannot elicit it. */
export interface Clause {
  readonly rows: readonly string[];
  readonly test?: Test;
  readonly unelicited?: string;
}
/** One kind-V row's check: the records it reads and its clauses. */
export interface Check {
  readonly deferrals: readonly string[];
  readonly reads: readonly string[];
  readonly clauses: readonly Clause[];
}

/** The subject's terminal, which its scoring run's header causes. */
const terminal = (c: Ctx) => c.trial.attempts.at(-1)?.terminal;
const causedByTerminal = (c: Ctx) => {
  const end = terminal(c);
  const head = c.scoring.slice(0, 1 + c.scoring.findIndex((x) => x.kind === "ledger.run.started"));
  return (
    head.length > 0 &&
    RUN_ENDS.includes(c.subject.at(-1)?.kind ?? "") &&
    head.every((x) => x.causes.some((r) => r.seq === end?.seq && r.hash === end.hash))
  );
};
const runOf = (x: contracts.EventEnvelope) => (x.stream as { ref: { run?: string } }).ref.run;
/** D-T91-1's scoring run: caused and correlated, its verifier decided and settled, then its one score. */
function scoringRun(c: Ctx) {
  const at = (k: string) => c.scoring.findIndex((x) => x.kind === k);
  const order = [
    "evals.verifier.started",
    "authority.decision.recorded",
    "effects.effect.settled",
    "evals.score.recorded",
  ].map(at);
  const scorers = new Set(
    of(c.store, "ledger.run.created")
      .filter((x) => body(x).correlate !== undefined)
      .map(runOf),
  );
  const [score] = of(c.scoring, "evals.score.recorded");
  const target = body<{ target?: { seq?: number; hash?: string } }>(score).target;
  return (
    causedByTerminal(c) &&
    body<{ correlate?: { trial?: string } }>(c.scoring[0]).correlate?.trial ===
      c.trial.identity.trial &&
    order.every((i, n) => i > (order[n - 1] ?? 0)) &&
    of(c.scoring, "evals.score.recorded").length === 1 &&
    target?.seq === terminal(c)?.seq &&
    of(c.store, "evals.score.recorded").every((x) => scorers.has(runOf(x)))
  );
}
type Started = {
  mode?: string;
  network?: string;
  placement?: string;
  artifacts?: unknown;
  verifier?: { instrument?: string };
};
type Grants = {
  grantSetDigest?: string;
  admissionOutcomes?: { request?: { scope?: { commands?: string[][][] } } }[];
};
/** D-T91-1's verifier: its own placement and authority, the declared artifacts only, the stale clear first. */
const verifierApart = (c: Ctx) => {
  const v = body<Started>(of(c.scoring, "evals.verifier.started")[0]);
  const placements = of(c.subject, "sandbox.session.created").map((x) => body(x).placement);
  const grants = (rs: Records) => body<Grants>(of(rs, "authority.grants.bound")[0]).grantSetDigest;
  return (
    v.mode === "separate" &&
    v.network === "none" &&
    !placements.includes(v.placement) &&
    typeof v.verifier?.instrument === "string" &&
    grants(c.scoring) !== grants(c.subject) &&
    same(v.artifacts, c.trial.scoring.verifier.staged)
  );
};
const staleClearFirst = (c: Ctx) => {
  const g = body<Grants>(of(c.scoring, "authority.grants.bound")[0]);
  const first = g.admissionOutcomes?.[0]?.request?.scope?.commands?.[0]?.flat();
  return same(first, ["/bin/rm", "-f", "--", REWARD_FILES.json, REWARD_FILES.txt]);
};
/** D-T92-1: the trial's identity, its aggregate from the score records, and the identity closure. */
const trialIdentity = (c: Ctx) => {
  const { identity } = c.trial;
  const k = c.job.job.runs;
  return (
    causedByTerminal(c) &&
    identity.case === c.job.job.case &&
    identity.replicate >= 1 &&
    identity.replicate <= k &&
    [identity.experiment, identity.cell, identity.trial].every((s) => s.length > 0)
  );
};
const aggregated = (c: Ctx) => {
  const report = c.job.report?.ok ? c.job.report.value : undefined;
  const records = (report?.trials ?? []).map((t) => t.scoring.record);
  const count = (k: string) => records.filter((r) => r.outcome.kind === k).length;
  const [agg] = report?.aggregate ?? [];
  const reasons = records
    .filter((r) => r.outcome.kind === "not-scorable")
    .every((r) => typeof r.notScorable?.value === "string");
  return (
    reasons &&
    agg?.scored === count("scored") &&
    agg.notScorable === count("not-scorable") &&
    records.length === c.job.job.runs
  );
};
const closed = (c: Ctx) => {
  const report = c.job.report?.ok ? c.job.report.value : undefined;
  const closure = report && evals.checkIdentityClosure(report.closure);
  const end = terminal(c);
  const entry = closure?.ok
    ? closure.value.trials.find((t) => t.trial === c.trial.identity.trial)
    : undefined;
  return entry?.scoring.length === 1 && entry.scoring[0]?.causedBy.seq === end?.seq;
};
/** D-T26-1: the plan bound at seq 2 before the first model call, its artifact read back by its digest. */
const planBound = async (c: Ctx) => {
  type Bound = { binding?: { planDigest?: string; plan?: { digest?: string } } };
  const at = (k: string) => c.subject.findIndex((x) => x.kind === k);
  const { binding } = body<Bound>(c.subject[at("compose.plan.bound")]);
  const plan = binding?.plan && (await c.reader(binding.plan));
  return (
    c.subject[at("compose.plan.bound")]?.seq === 2 &&
    at("model.call.requested") > at("compose.plan.bound") &&
    binding?.planDigest === binding?.plan?.digest &&
    plan !== undefined
  );
};
/** D-T26-1: compose's lifecycle in the run, and each component's events produced under a placed instance. */
const composeLifecycle = (c: Ctx) => {
  const placed = of(c.subject, "compose.component.placed").map((x) => body(x).instance);
  return (
    of(c.subject, "compose.plan.resolved").length === 1 &&
    placed.length > 0 &&
    c.subject.every(
      (x) => x.producer.instance === undefined || placed.includes(x.producer.instance),
    )
  );
};
/** K3's C0 built-in set (REQ-KRN-427). */
const BUILTINS = ["read", "write", "edit", "glob", "grep", "shell", "submit"];
const toolOf = (x: contracts.EventEnvelope) => body<{ tool?: { id?: string } }>(x).tool?.id ?? "";
const builtins = (c: Ctx) =>
  of(c.subject, "effects.effect.intended").filter((x) => BUILTINS.includes(toolOf(x)));
/** D-T69-1: every built-in decided and settled mediated, through the run's sandbox at full enforcement. */
const throughExecHandle = (c: Ctx) => {
  const calls = builtins(c);
  if (calls.length === 0) {
    return undefined;
  }
  type Surface = { tools?: { tool: string }[] };
  const surface = body<Surface>(of(c.subject, "tools.surface.recorded")[0]).tools ?? [];
  const ids = calls.map((x) => body(x).correlationId);
  const settled = of(c.subject, "effects.effect.settled").filter((x) =>
    ids.includes(body(x).correlationId),
  );
  const decided = of(c.subject, "authority.decision.recorded").map(
    (x) => `e${String(body(x).effect)}`,
  );
  return (
    surface.length > 0 &&
    surface.every((t) => BUILTINS.includes(t.tool)) &&
    settled.length === calls.length &&
    settled.every((x) => body(x).mediation === "mediated") &&
    ids.every((id) => decided.includes(String(id))) &&
    of(c.subject, "sandbox.session.created").every((x) => body(x).enforcement === "full")
  );
};
/** D-T69-1: each `shell` call classed as its parser gives it, decided at that class, with a hard timeout. */
const shellClassed = async (c: Ctx) => {
  const shells = builtins(c).filter((x) => toolOf(x) === "shell");
  if (shells.length === 0) {
    return undefined;
  }
  const decided = new Map(
    of(c.subject, "authority.decision.recorded").map((x) => [
      `e${String(body(x).effect)}`,
      body(x).effectClass,
    ]),
  );
  for (const x of shells) {
    type Intended = { args?: unknown; correlationId?: string; delivery?: { class?: string } };
    const p = body<Intended>(x);
    const args = await c.reader(p.args);
    const parsed = args && (JSON.parse(new TextDecoder().decode(args)) as contracts.JsonObject);
    const cls = parsed && tools.classifyShell(parsed);
    const timed = Number(body(x).timeoutMs) > 0;
    if (!timed || cls !== p.delivery?.class || decided.get(String(p.correlationId)) !== cls) {
      return false;
    }
  }
  return true;
};

const RESUME = "a resume or a compaction: no G0 run resumes or compacts";
/** Each kind-V row the spine's `table` rows cite, as its how-to-verify reads, clause by clause. */
export const CHECKS: readonly Check[] = [
  {
    deferrals: ["D-T93a-1"],
    reads: ["compose.plan.bound", "verify.task.verdict", "ledger.run.completed"],
    clauses: [
      {
        rows: ["REQ-DX-303"],
        unelicited:
          "a verified definition missing its required verification refused before any model call, and the conversation definition's run completing not-run, labelled apart: no G0 run starts another definition",
      },
    ],
  },
  {
    deferrals: ["D-T93-1"],
    reads: ["compose.plan.bound", "ledger.run.created", "context.compaction.recorded"],
    clauses: [
      {
        rows: ["REQ-DX-305"],
        test: (c) => {
          type Head = { effectiveEnvelope?: { profile?: string; budget?: { cost_usd?: unknown } } };
          const env = body<Head>(c.subject[0]).effectiveEnvelope;
          const bound = body<{ binding?: Body }>(of(c.subject, "compose.plan.bound")[0]).binding;
          const ceiling = "code" in c.job.admitted ? undefined : c.job.admitted.plan.ceiling;
          return (
            env?.profile === "default@1" &&
            same(env.budget?.cost_usd, ceiling?.amount) &&
            bound?.identified === true &&
            typeof bound.definitionDigest === "string"
          );
        },
      },
      {
        rows: ["REQ-DX-305"],
        unelicited: `each context.compaction.recorded naming the resolved thresholds, and the debt records: ${RESUME}`,
      },
      {
        rows: ["REQ-DX-307"],
        unelicited:
          "a spawn request refused spawn_refused, nothing spawned: no G0 run asks a spawn",
      },
    ],
  },
  {
    deferrals: ["D-T91-1"],
    reads: [
      "the scoring run's ledger.run.created, authority.grants.bound, evals.verifier.started, authority.decision.recorded, effects.effect.settled, evals.score.recorded",
      "the subject's sandbox.session.created and terminal",
      "every run's evals.score.recorded",
    ],
    clauses: [
      {
        rows: ["REQ-EVAL-117", "REQ-EVAL-532", "REQ-ARCH-819", "REQ-EVAL-306"],
        test: scoringRun,
      },
      { rows: ["REQ-EVAL-117", "REQ-ARCH-819"], test: verifierApart },
      { rows: ["REQ-EVAL-117"], test: staleClearFirst },
      {
        rows: ["REQ-EVAL-532"],
        unelicited:
          "a missing, malformed or timed-out reward recorded not-scorable, never 0: HOST-01s is held at G0 and no gate case's verifier misses its reward",
      },
    ],
  },
  {
    deferrals: ["D-T92-1"],
    reads: [
      "the local-task report's trials, aggregate and identity closure",
      "each scoring run's header",
    ],
    clauses: [
      { rows: ["REQ-ARCH-1501", "REQ-EVAL-501"], test: trialIdentity },
      { rows: ["REQ-ARCH-1501"], test: aggregated },
      { rows: ["REQ-EVAL-501"], test: closed },
      {
        rows: ["REQ-EVAL-506"],
        unelicited:
          "a bundle built from the runs holding no key or credential: no G0 step builds one",
      },
    ],
  },
  {
    deferrals: ["D-T26-1"],
    reads: [
      "compose.plan.bound and its plan artifact",
      "model.call.requested",
      "compose.plan.resolved, compose.component.placed and each event's producer",
    ],
    clauses: [
      { rows: ["REQ-KRN-207"], test: planBound },
      { rows: ["REQ-KRN-232"], test: composeLifecycle },
      {
        rows: ["REQ-PLAT-408"],
        unelicited:
          "the reference agent's census on the same run, with its missing-binder mutants: a suite outside the run",
      },
    ],
  },
  {
    deferrals: ["D-T69-1"],
    reads: [
      "tools.surface.recorded",
      "each built-in's effects.effect.intended (its args read back), authority.decision.recorded and effects.effect.settled",
      "sandbox.session.created",
    ],
    clauses: [
      { rows: ["REQ-KRN-427"], test: throughExecHandle },
      { rows: ["REQ-KRN-430"], test: shellClassed },
      {
        rows: ["REQ-KRN-422"],
        unelicited: `an output handle resolving and paging after ${RESUME}`,
      },
      {
        rows: ["REQ-POS-705"],
        unelicited:
          "tool output over its threshold stored once with a recap naming it: no fixture run's output passes the threshold, so no check of it is built at this gate",
      },
    ],
  },
];

/** A row's predicate source. */
export type Source =
  | {
      readonly kind: "condition";
      readonly conditions: readonly string[];
      readonly seeds: readonly string[];
    }
  | { readonly kind: "seed"; readonly seeds: readonly string[] }
  | { readonly kind: "binding"; readonly line: number; readonly leg: string }
  | { readonly kind: "table"; readonly deferrals: readonly string[] }
  | { readonly kind: "not-run" };
/** One row's entry: its statement, its source, the records it reads, what meets it, and why it reads not-run at G0. */
export interface Lv01Predicate {
  readonly row: string;
  readonly spine: boolean;
  readonly statement: string;
  readonly source: Source;
  readonly reads: readonly string[];
  readonly observable: string;
  readonly notRun?: string;
}
export const NO_PREDICATE = `no per-row predicate at this gate; ${T121}`;
export const ARCH_910 =
  "NFT-3's cold start and NFT-4's kernel lines are not measured as defined in a gate job, so no LV-01 cell lists it (ruling 2 for T101, point 3, P2; D-T99-2)";

/** The `how to verify` text of each DEFERRALS row, by id. */
export function howToVerify(text = read("docs/tickets/DEFERRALS.md")): ReadonlyMap<string, string> {
  return new Map(
    text.split("\n").flatMap((l) => {
      const [, id = "", , , , how = ""] = l.split(/(?<!\\)\|/u).map((s) => s.trim());
      return /^D-[A-Za-z0-9.]+-[0-9]+$/u.test(id) ? [[id, how] as const] : [];
    }),
  );
}
/**
 * The composed rows only HOST conditions serve at G0, as T101c's `hostRows` leaves them off (the
 * drafter's notes § 8, item 5). HOST-01b's rows are not among them: HOST-01b runs after every run, its
 * cells read with the byte scan in every run (§3.3; the contract's spine table).
 */
export const composedOnly = (rows: readonly Lv01Row[]) => {
  const host = (c: string) =>
    c !== "HOST-01b" && CATALOGUE.find((e) => e.id === c)?.kind === "HOST";
  return rows
    .filter((r) => r.kind === "COMPOSED" && r.conditions.length > 0 && r.conditions.every(host))
    .filter((r) => r.seeds.length === 0 && r.binding === undefined)
    .map((r) => r.row);
};

/** The table over `rows`, its statements from `spec` and its observables from `deferrals`. */
export function lv01Predicates(
  rows: readonly Lv01Row[] = lv01Rows(),
  spec = read(SPEC),
  deferrals = howToVerify(),
  checks: readonly Check[] = CHECKS,
): ReadonlyMap<string, Lv01Predicate> {
  const lines = new Map(
    spec.split("\n").flatMap((l, i) => {
      const id = PART_ROW.exec(l)?.[1];
      return id ? [[id, i + 1] as const] : [];
    }),
  );
  const composed = composedOnly(rows);
  return new Map(
    rows.map((r): [string, Lv01Predicate] => {
      const head = { row: r.row, spine: r.spine, statement: `${SPEC}:${String(lines.get(r.row))}` };
      const check = checks.find((k) => k.clauses.some((c) => c.rows.includes(r.row)));
      if (r.binding) {
        const { line, leg } = r.binding;
        const observable = `its ${leg} cell (leg-amendments-r1.csv:${String(line)}), on no LV-01 cell`;
        const notRun = "until its evidencing leg's cell lands (T101d's LV01_BINDINGS)";
        return [
          r.row,
          { ...head, source: { kind: "binding", line, leg }, reads: [], observable, notRun },
        ];
      }
      if (r.conditions.length + r.seeds.length > 0) {
        const { conditions, seeds } = r;
        const source: Source = conditions.length
          ? { kind: "condition", conditions, seeds }
          : { kind: "seed", seeds };
        // A row each of its conditions' parts off at G0 records (T101a's `NOT_AT_G0`) is on no cell.
        const off = conditions.map((id) =>
          NOT_AT_G0.find((s) => s.condition === id && s.part && s.rows.includes(r.row)),
        );
        const notRun = composed.includes(r.row)
          ? "a composed row only HOST conditions serve, with no composed predicate at this gate (ruling 3 for T101, point 2)"
          : seeds.length === 0 && off.every((s) => s !== undefined)
            ? off.map((s) => `${s.condition}: ${s.why}`).join("; ")
            : undefined;
        const observable = [...conditions, ...seeds].map((c) => `${c}'s cell`).join(", ");
        return [r.row, { ...head, source, reads: [], observable, ...(notRun ? { notRun } : {}) }];
      }
      if (check) {
        const why = check.clauses.filter((c) => c.unelicited && c.rows.includes(r.row));
        const observable = check.deferrals.map((d) => `${d}: ${deferrals.get(d) ?? ""}`).join(" ");
        const notRun = why.map((c) => c.unelicited).join("; ");
        const source = { kind: "table" as const, deferrals: check.deferrals };
        return [
          r.row,
          { ...head, source, reads: check.reads, observable, ...(notRun ? { notRun } : {}) },
        ];
      }
      const notRun = r.row === "REQ-ARCH-910" ? ARCH_910 : NO_PREDICATE;
      return [r.row, { ...head, source: { kind: "not-run" }, reads: [], observable: "", notRun }];
    }),
  );
}
export const LV01_PREDICATES: ReadonlyMap<string, Lv01Predicate> = lv01Predicates();

/** What the checks read of `run`: its scoring run's records, every run record of its store, and its content. */
export async function contextOf(run: PredicateRun): Promise<Ctx> {
  const e = run.job.engine;
  const live = e?.composition.store();
  const reader = async (ref: unknown) => {
    const got = live?.ok ? await live.value.ledger.reader.content(ref as never) : undefined;
    return got?.state === "ok" ? got.bytes : undefined;
  };
  const scoring = e ? await eventsOf(e, run.trial.scoring.run) : [];
  return { ...run, scoring, store: e ? await storeRecords(e) : [], reader };
}
/** One row's cell on one subject run. */
export interface PredicateCell {
  readonly row: string;
  readonly outcome: "passed" | "failed";
}
/**
 * The predicate cells of `run`: for each row a check's clauses bear on, none of them unelicited, a cell
 * when the run elicits every clause bearing on it; passed only when `general` and each clause hold. A
 * run that fails its general pass fails every such row's cell.
 */
export async function predicateCells(
  run: PredicateRun | Ctx,
  general: boolean,
  checks: readonly Check[] = CHECKS,
): Promise<PredicateCell[]> {
  const c = "reader" in run ? run : await contextOf(run);
  const out: PredicateCell[] = [];
  for (const check of checks) {
    const barred = check.clauses.flatMap((k) => (k.unelicited ? k.rows : []));
    const rows = [...new Set(check.clauses.flatMap((k) => k.rows))].filter(
      (r) => !barred.includes(r),
    );
    for (const row of rows) {
      const tests = check.clauses.filter((k) => k.rows.includes(row) && k.test);
      const results = await Promise.all(tests.map(async (k) => k.test?.(c)));
      if (general && results.some((x) => x === undefined)) {
        continue;
      }
      out.push({ row, outcome: general && results.every((x) => x === true) ? "passed" : "failed" });
    }
  }
  return out;
}
