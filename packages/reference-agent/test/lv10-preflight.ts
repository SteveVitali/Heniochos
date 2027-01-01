// T105h.1's pre-flight composition (ADR-467), in ADR-451's form: LV-10's seven jobs through `collectLv10` in
// either form, each at the replicates that put every placed condition on a run once (`PREFLIGHT_JOBS`), over
// the fixture model, a fixture key and an unpaid admission of its own. The real pre-flight
// (`lv10-real.test.ts`) runs it on the real form, and its twin (`lv10-preflight.test.ts`) at fixture:
// - **The backend.** On the real form every run of a job, its verifiers and its entries take the
//   composition's own macOS backend. It is always given as `deps.sandbox`: `lv01Run` places a condition's own
//   placement only over a given one, so with none INJ-10q's would be dropped. `recording` reads the job's
//   and the entries' apart: the runs, the commands, and each death by a signal, kept and never retried.
// - **The fixture's stand-ins** (`timingOut`, `outlasting`) are left off on the real form, where a command
//   runs until its own timeout or its stop. `cancel` r1 to r3 are the packed `bin`'s there (`binStep`).
// - **`wall` r2's clock** (INJ-10q; ADR-459 decision 9) is the caller's: only the real case holds the host's
//   `Date`. With none given nothing is held, and the run ends before its `shell`.
// - **`paidFindings`:** no job runs over an admission that is not a per-test root's, that holds the provider's
//   key, or with INJ-10e's paid form.
// `preflight` runs the jobs in order and reads them, then the rows, the reports and the claims; `storeScan` is
// each store's byte scan, a `bin` step's under its own run's principal; `problems` is
// what must hold of the reading; `rowsOtherwise` is the row list, every row that reads otherwise than
// T105g's table expects. A reading holds names, ends, codes and counts, never a value. A file that runs it
// imports `legs/loopback.ts` first: `cost`'s refused requests cross to their run's own broker.
import {
  existsSync,
  mkdirSync,
  readFileSync,
  readdirSync,
  realpathSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { basename, join } from "node:path";
import { contracts, sandboxMacos } from "@heniochos/sdk";
import { TARGET_DECLARATION, TARGET_DECLARATION_DIGEST } from "../src/index.js";
import { KEY, NAME } from "./composed-world.js";
import { copyScan } from "./copy-scan.js";
import { canariesOf } from "./job-support.js";
import { type Watch, recording, traceOf, trialsOf, watching } from "./lv05-preflight.js";
import { tempRoot } from "./support.js";
import type { RunSandbox } from "./legs/driver.js";
import { HAIKU_TARIFF } from "./legs/haiku.js";
import type { LegAdmissionDeps } from "./legs/jobs.js";
import type { Lv01Deps } from "./legs/lv01.js";
import { TARIFF } from "./legs/lv01-fixture-support.js";
import type { Lv02Result } from "./legs/lv02.js";
import { holdKey, recordsOf, teardown } from "./legs/lv02-kill.js";
import { decisionsOf, swVers } from "./legs/lv03-evidence.js";
import { attemptsOf as brokerAttempts } from "./legs/lv03-probes.js";
import type { Lv05Evidence } from "./legs/lv05-evidence.js";
import type { Form } from "./legs/lv05-probes.js";
import { LV10_JOBS, type Lv10Job, type Lv10Key } from "./legs/lv10.js";
import { binKey, binStep, seamStep, trialConditions } from "./legs/lv10-bin.js";
import { attemptHolds, attemptsOf } from "./legs/lv10-c10b.js";
import { cancelHooks, conditionsOn } from "./legs/lv10-cancel.js";
import { type Lv10Collect, type Lv10Evidence, collectLv10 } from "./legs/lv10-collect.js";
import { type Inj10eForm, fixtureKey, invalidKey } from "./legs/lv10-errors.js";
import {
  type Lv10ReportInput,
  lv10Claims,
  lv10Reports,
  withEntries,
} from "./legs/lv10-evidence.js";
import {
  type Handle,
  lv10Fixture,
  lv10Journal,
  outlasting,
  timingOut,
} from "./legs/lv10-fixture.js";
import { DIRECTORY, guardHooks, riderHooks } from "./legs/lv10-guards.js";
import { type Lv10Run, lv10Cells, lv10Readings, lv10Runs } from "./legs/lv10-predicates.js";
import { noticedRequests, toBroker, unstopped, withRiders } from "./legs/lv10-riders.js";
import { lv10Rows } from "./legs/lv10-rows.js";
import type { Regeneration } from "./legs/regenerate-claims.js";

/** Each job's replicates: one a placed condition, and CELL-10b's own three (ruling 1, point 3; worker ruling 1). */
const RUNS: Readonly<Record<Lv10Key, number>> = Object.freeze({
  ...{ step: 4, guards: 5, token: 1, cost: 4, wall: 2, c10b: 3, cancel: 5 },
});
export const PREFLIGHT_JOBS: readonly Lv10Job[] = LV10_JOBS.map((j) => ({
  ...j,
  runs: RUNS[j.id],
}));
const PROVIDER_KEY = "ANTHROPIC_API_KEY";
/** The bound on each line `c10b`'s step waits for. */
const CHILD_MS: Readonly<Record<Form, number>> = { real: 300_000, fixture: 60_000 };
const noop = () => undefined;

/** INJ-10q's hold and pass of the host's `Date`, and its return, run as the job ends: the caller's. */
export interface Clock {
  readonly hold: () => void;
  readonly pass: () => void;
  readonly back: () => void;
}
export interface PreflightOptions {
  readonly clock?: Clock;
  readonly inj10e?: Inj10eForm;
  /** An admission in place of the job's own; refused unless it is an unpaid one of a per-test root. */
  readonly admission?: LegAdmissionDeps;
}
/** Why a job may not run over `admission` with INJ-10e's `form`: the pre-flight is never admitted paid. */
export function paidFindings(admission: LegAdmissionDeps, form?: Inj10eForm): string[] {
  const isOwn = admission.stopPaid.startsWith(`${realpathSync(tmpdir())}/`);
  return [
    ...(isOwn ? [] : ["its STOP-PAID is no per-test root's"]),
    ...(admission.present(PROVIDER_KEY) ? [`it holds ${PROVIDER_KEY}`] : []),
    ...(form === undefined || form.mode === "fixture" ? [] : [`INJ-10e's form is ${form.mode}`]),
  ];
}

type Fixture = Awaited<ReturnType<typeof lv10Fixture>>;
type Own = Pick<Lv10Collect, "hooks" | "step"> & { readonly deps?: object };
/** `cost`'s own: r3's refused request crosses to its broker, and INJ-10j's run is at Haiku 5.5's rates. */
function costed(f: Fixture): Own {
  const conditions = conditionsOn("cost");
  let held: Handle = {};
  const { transport } = toBroker({
    get held() {
      return held;
    },
    ...{ replicates: [3], tariff: TARIFF, answer: f.deps.transport },
  });
  const tariff = {
    ...TARIFF,
    // Read as each run is charged, since a collected job is given one tariff (T105h's form).
    get rates() {
      const isJ = conditions.get(held.h?.runs.size ?? 0) === "INJ-10j";
      return isJ ? HAIKU_TARIFF.rates : TARIFF.rates;
    },
  };
  const hooks: Own["hooks"] = (h) => {
    held = h;
    return withRiders(conditions, riderHooks(f.deps, conditions));
  };
  return { deps: { transport, tariff }, hooks };
}
/** The conditions `job`'s own part places on its runs, in `form`. */
export function conditioned(
  job: Lv10Key,
  form: Form,
  f: Fixture,
  clock: Pick<Clock, "hold" | "pass">,
): Own {
  const placed = conditionsOn(job);
  const isFixture = form === "fixture";
  const failing = timingOut(DIRECTORY, noop);
  switch (job) {
    case "step":
      return { hooks: () => withRiders(placed, riderHooks(f.deps, placed)) };
    case "guards": {
      const stands = isFixture ? { "differing-errors": failing, "no-progress": failing } : {};
      return { hooks: () => guardHooks(placed, stands) };
    }
    case "cost":
      return costed(f);
    case "wall": {
      const isQ = (r: number) => placed.get(r) === "INJ-10q";
      return { hooks: () => ({ injection: (_c, r) => (isQ(r) ? unstopped(clock) : undefined) }) };
    }
    case "cancel": {
      const stands = isFixture ? { sandbox: { "mid-tool": outlasting([]) } } : {};
      return {
        step: (c) => (isFixture ? seamStep(c) : binStep(c)),
        hooks: cancelHooks(trialConditions(), stands),
      };
    }
    default:
      return {};
  }
}

/** One job's collection: its evidence or refusal, and what the reading takes beside it. */
export interface Preflight {
  readonly job: Lv10Job;
  readonly made: contracts.Result<Lv10Evidence, contracts.Refusal>;
  readonly root: string;
  readonly events: Lv10ReportInput["journal"]["events"];
  readonly unanswered: number;
  readonly notices: NonNullable<Lv10ReportInput["notices"]>;
  readonly watch: Watch;
  /** The holds and passes INJ-10q asked for: a pass is asked only as its `shell` reaches its placement. */
  readonly asked: { hold: number; pass: number };
  /** Each run as its backend was first built and each request, at its milliseconds from the job's start. */
  readonly line: readonly (readonly [string, number])[];
  readonly ms: number;
}
const refused = (findings: readonly string[]) =>
  contracts.err(contracts.refusal("forbidden", findings.join("; "), ["admission"]));
/** `job` through `collectLv10` in `form`, its entries' store kept; refused before any run unless unpaid. */
export async function preflightJob(
  job: Lv10Job,
  form: Form,
  o: PreflightOptions = {},
  watch: Watch = watching(),
): Promise<Preflight> {
  const from = performance.now();
  const since = () => Math.round(performance.now() - from);
  const notices = new Map<number, Awaited<ReturnType<typeof noticedRequests>>>();
  const line: [string, number][] = [];
  const asked = { hold: 0, pass: 0 };
  const counted = (k: "hold" | "pass") => () => {
    asked[k] += 1;
    line.push([k, since()]);
    o.clock?.[k]();
  };
  const collect = async (
    root: string,
    deps: Parameters<typeof collectLv10>[1],
    more: Partial<Lv10Collect>,
    unanswered: (made: Preflight["made"]) => number,
  ): Promise<Preflight> => {
    const { journal, stopPaid } = deps.admission;
    const findings = paidFindings(deps.admission, o.inj10e);
    const options: Lv10Collect = {
      ...{ artifact: TARGET_DECLARATION_DIGEST, sw: () => swVers(), ...more },
      restored: () => writeFileSync(stopPaid, ""),
      ...(o.inj10e ? { inj10e: o.inj10e } : {}),
    };
    try {
      const got = findings.length > 0 ? refused(findings) : await collectLv10(job, deps, options);
      const made = got.ok ? contracts.ok(await withEntries(got.value)) : got;
      const read = { events: journal.events, unanswered: unanswered(made), notices, watch };
      return { job, made, root, ...read, asked, line, ms: since() };
    } finally {
      o.clock?.back();
    }
  };
  if (job.form === "engine-child") {
    const root = tempRoot("t105h1-c10b");
    mkdirSync(join(root, "tmp"), { recursive: true });
    const admission = o.admission ?? (await lv10Journal(tempRoot("t105h1-journal")));
    const allowed = { PATH: "/usr/bin:/bin", HOME: join(root, "home"), TMPDIR: join(root, "tmp") };
    const at = { root, allowed, admission, dir: join(root, "logs"), now: () => 0 };
    const input = form === "real" ? { input: { real: true } } : {};
    const deps = { ...at, ...input, key: holdKey({ [NAME]: KEY }, NAME), ms: CHILD_MS[form] };
    return collect(root, deps, {}, (made) => {
      const said = made.ok ? (made.value.result as Lv02Result).children : [];
      return said.flatMap((c) => c.messages).filter((m) => m.t === "unanswered").length;
    });
  }
  const f = await lv10Fixture(job);
  let held: Handle = {};
  const real: RunSandbox = (r) =>
    held.h?.engine()?.composition.sandbox(r) ??
    contracts.err(contracts.refusal("not_found", "no composition yet"));
  const backend = form === "real" ? real : (f.deps.sandbox as RunSandbox);
  const timed: RunSandbox = (r) => {
    if (!line.some(([what]) => what === r.run.run)) {
      line.push([r.run.run, since()]);
    }
    return backend(r);
  };
  const own = conditioned(job.id, form, f, { hold: counted("hold"), pass: counted("pass") });
  const { transport: replay, ...rest } = { ...f.deps, ...own.deps };
  const deps: Lv01Deps = {
    ...{ ...rest, admission: o.admission ?? f.deps.admission },
    sandbox: recording(watch.job)(timed),
    transport: (input, init) => {
      line.push(["request", since()]);
      return replay(input, init);
    },
  };
  const more: Partial<Lv10Collect> = {
    hooks: (h) => {
      held = h;
      return own.hooks?.(h) ?? {};
    },
    ...(own.step ? { step: own.step } : {}),
    sandbox: recording(watch.entries)(backend),
    whileOpen: async (engine, { replicate, records }) => {
      if (job.id === "step" && replicate === 1) {
        // Its two requests are the job's first two.
        notices.set(replicate, await noticedRequests(engine, records, f.bodies.slice(0, 2)));
      }
    },
  };
  return collect(f.w.root, deps, more, () => f.unanswered());
}

type Records = readonly contracts.EventEnvelope[];
type Body = Readonly<Record<string, unknown>>;
const body = (x: contracts.EventEnvelope | undefined) => (x?.payload ?? {}) as Body;
/** A run's end as its last record gives it: the outcome, then its reason, its ceiling or who ended it. */
export function endOf(rs: Records): string {
  const { reason, dimension, by } = body(rs.at(-1));
  const why = [reason, dimension, by].filter((x) => typeof x === "string");
  return [String(rs.at(-1)?.kind).replace("ledger.run.", ""), ...why].join("/");
}
const over = (dimension: string) => `budget_exhausted/${dimension}`;
const UNVERIFIED = "failed/verification_failed";
const CANCELLED = "cancelled/principal";
const GUARDED = ["malformed_output_limit", "malformed_output_limit"]
  .concat("tool_error_limit", "tool_error_limit")
  .map((r) => `failed/${r}`);
/** The ends of the jobs whose runs a ceiling or a failed check stops in either form. */
const STOPPED = {
  step: ["steps", "steps", "steps", "steps"].map(over),
  token: [over("total_tokens")],
  cost: ["cost_usd", "tool_calls", "cost_usd", "cost_usd"].map(over),
  c10b: [UNVERIFIED, UNVERIFIED, UNVERIFIED],
};
/**
 * Each run's end, any other failing the pre-flight. On the real form a subject that would complete fails its
 * verification, since only the fixture backend answers the world's test command (ADR-451 decision 13), and
 * `wall` r1 races its own ceiling, so either end is taken (worker ruling 1). The fixture's `tail` never waits,
 * so its `guards` r5 completes, and its `cancel` r2 and r3 are the seam's.
 */
export const ENDS: Readonly<Record<Form, Readonly<Record<Lv10Key, readonly string[]>>>> = {
  real: {
    ...STOPPED,
    guards: [...GUARDED, "failed/no_progress"],
    wall: [`${over("run_wall_ms")}|${UNVERIFIED}`, over("run_wall_ms")],
    cancel: [CANCELLED, "completed/answered", "completed/answered", CANCELLED, CANCELLED],
  },
  fixture: {
    ...STOPPED,
    guards: [...GUARDED, "completed/submitted"],
    wall: ["completed/submitted", over("run_wall_ms")],
    cancel: [CANCELLED, "completed/submitted", "completed/submitted", CANCELLED, CANCELLED],
  },
};

/** T105g's readings (ADR-465), by row: what its table expects of the two forms (`lv10-readings.test.ts`). */
const PASS =
  "ARCH-122 ARCH-212 DX-319 DX-320 KRN-103 KRN-105 KRN-114 KRN-134 KRN-308 KRN-419 KRN-420 KRN-511 KRN-557 PLAT-414 POS-1115 POS-1300 POS-200 POS-401 POS-700 SCOPE-303 SCOPE-311";
/** The two that the fixture's unmoved clock leaves unread, and the real form reads. */
const CLOCKED = "KRN-135 RUN-342";
const HOLD =
  "KRN-104 KRN-117 KRN-120 KRN-734 OBS-306 OBS-308 OBS-314 OBS-325 POS-102 POS-201 POS-302 RUN-317";
const NOT_RUN =
  "DX-128 DX-537 KRN-112 KRN-113 KRN-116 KRN-122 KRN-301 KRN-302 KRN-309 KRN-509 KRN-616 KRN-617 OBS-313 OBS-315 OBS-316 OBS-317 POS-1014 POS-202 POS-402 POS-502 POS-618 POS-702 RUN-335 SEC-413";
const LATER = "KRN-119 RUN-309";
export const expectedRows = (form: Form): ReadonlyMap<string, string> =>
  new Map(
    Object.entries({
      ...{ pass: PASS, hold: HOLD, "not-run": NOT_RUN, "not-claimed-at-this-gate": LATER },
      [form === "real" ? "pass " : "not-run "]: CLOCKED,
    }).flatMap(([s, rows]) => rows.split(" ").map((r) => [`REQ-${r}`, s.trim()] as const)),
  );
/** A row that reads otherwise than the table expects of the form, and why. */
export interface Otherwise {
  readonly row: string;
  readonly spine: boolean;
  readonly expected: string;
  readonly read: string;
  readonly why: string;
}
/** The row list: every row of `readings` or of the table that does not read as expected of `form`. */
export function rowsOtherwise(readings: ReturnType<typeof lv10Readings>, form: Form): Otherwise[] {
  const expected = expectedRows(form);
  const spine = new Set(lv10Rows().flatMap((r) => (r.spine ? [r.row] : [])));
  return [...new Set([...expected.keys(), ...readings.keys()])].sort().flatMap((row) => {
    const [want, got] = [expected.get(row) ?? "unlisted", readings.get(row)];
    const read = got?.status ?? "unread";
    const why = got?.why ?? "it gives no reason";
    return read === want ? [] : [{ row, spine: spine.has(row), expected: want, read, why }];
  });
}

const LOOPBACK = ["127.0.0.1", "localhost", "::1", "[::1]"];
const homeOf = (db: string) => db.split("/.heniochos/")[0] ?? db;
/** Each effect's settle or resolution: its ordinal, what it says, and why. */
const settledOf = (rs: Records) =>
  rs
    .filter((r) => ["effects.effect.settled", "effects.effect.resolved"].includes(r.kind))
    .map((r) => {
      const { outcome, by } = body(r);
      const { tool, kind, reason, errorClass } = (outcome ?? {}) as Body;
      const what = [tool, kind, reason, errorClass, by].filter((x) => typeof x === "string");
      return [`e${String((r.scope as { effect?: number }).effect)}`, ...what].join(" ");
    });
/** A run's fence rows: each command's start as the host's `Date` had it, and whether its exit is recorded. */
const rowsOf = (home: string, run: contracts.RunRef) =>
  (fenceAt(home).read(run) ?? []).map(
    (x) => [new Date(x.startedAt ?? x.at).toISOString(), x.exited] as const,
  );
const fenceAt = (home: string) =>
  new sandboxMacos.FenceRegistry(join(home, ".heniochos", "state", "fence"));
/** ADR-345's teardown over every home a job's stores name, and each fence file of theirs no run here names. */
function fenceOf(homes: readonly string[], runs: readonly contracts.RunRef[]) {
  const unique = [...new Map(runs.map((r) => [r.run, r])).values()];
  return homes.map((home) => {
    const fence = fenceAt(home);
    const files = existsSync(fence.dir) ? readdirSync(fence.dir) : [];
    const named = new Set(unique.map((r) => basename(fence.file(r))));
    return { ...teardown(home, unique), unread: files.filter((f) => !named.has(f)).length };
  });
}
/** Each engine child's log: its name, its size, ADR-258's attempts and any line of an abort (ADR-408). */
function logsOf(dir: string, to?: string) {
  const files = existsSync(dir) ? readdirSync(dir, { withFileTypes: true }) : [];
  return files.flatMap((x) => {
    if (!x.isFile()) {
      return [];
    }
    const text = readFileSync(join(dir, x.name), "utf8");
    if (to !== undefined) {
      mkdirSync(to, { recursive: true });
      writeFileSync(join(to, x.name), text);
    }
    const aborts = text.split("\n").filter((l) => /intern\.c|SIGABRT|Abort trap/u.test(l));
    return [{ log: x.name, bytes: text.length, broker: brokerAttempts(text), aborts }];
  });
}

/** One job's reading: names, ends, ordinals, codes and counts. */
export async function readingOf(p: Preflight, logs?: string) {
  const e = contracts.unwrap(p.made, "t105h1");
  const runs = await lv10Runs(e, p.events, p.notices);
  const trials = e.result.report?.ok ? e.result.report.value.trials : [];
  const { kills = [], children = [] } = e.result as Partial<Lv02Result>;
  const { job: own, entries } = p.watch;
  const homes = [...new Set(e.stores.map((s) => homeOf(s.db)))];
  const cited = e.cells.flatMap((c) =>
    c.runs.map((run) => ({
      run,
      copy: e.stores.find((s) => s.role === (c.store?.role ?? "entries"))?.copy,
    })),
  );
  const entered = await Promise.all(cited.map(({ run, copy }) => recordsOf(copy ?? "", run)));
  const fenced = [
    ...e.runs.map((x) => x.run),
    ...trials.flatMap((t) => [...t.attempts.map((a) => a.run), t.scoring.run]),
    ...[...own.runs, ...entries.runs, ...cited.map((c) => c.run)],
  ];
  const egress = decisionsOf([...e.runs.flatMap((x) => x.records), ...entered.flat()]);
  const at = (run: contracts.RunRef) => p.line.find(([what]) => what === run.run)?.[1];
  return {
    ...{ ms: p.ms, record: e.result.record?.outcome, report: e.result.report?.ok },
    trials: trialsOf(e as unknown as Lv05Evidence),
    ...{ macos: e.macos, order: e.order, open: e.ends, unanswered: p.unanswered, asked: p.asked },
    runs: e.runs.map((x, i) => ({
      ...{ replicate: x.replicate, condition: runs[i]?.condition, end: endOf(x.records) },
      ...{ at: at(x.run), exit: x.exit.exit, findings: runs[i]?.findings, spent: x.spent },
      ...(x.step
        ? { bin: { form: x.step.form, exit: x.step.exit, resumed: x.step.resumed?.exit } }
        : {}),
      ...{ settled: settledOf(x.records), fence: homes.flatMap((h) => rowsOf(h, x.run)) },
      trace: traceOf(x.records),
    })),
    kills: kills.map((k, i) => ({
      ...{ replicate: k.replicate, aim: k.kill.aim?.aim, signal: k.kill.signal },
      ...{ drained: k.kill.drained, violations: k.checker.violations.length },
      attempts: attemptHolds(attemptsOf(runs[i]?.records ?? [], runs[i]?.copy ?? [])),
    })),
    children: children.map((c) => [c.child.exitCode, c.child.signalCode]),
    logs: logsOf(join(p.root, "logs"), logs),
    backend: [own, entries].map((s) => ({ runs: s.runs.length, commands: s.commands })),
    fence: fenceOf(homes, fenced),
    deaths: [...own.deaths, ...entries.deaths],
    egress: Object.entries(
      Object.groupBy(egress, (d) => [d.mode, d.verdict, d.basis, d.status, d.host].join(" ")),
    ).map(([d, all]) => [d, all?.length]),
    beyond: egress.filter((d) => d.verdict === "permit" && !LOOPBACK.includes(d.host)).length,
    cells: [
      ...runs.flatMap((r) => lv10Cells(r).map((c) => ({ id: c.id, outcome: c.outcome, why: [] }))),
      ...e.cells.map(({ id, outcome, why }) => ({ id, outcome: String(outcome), why: [...why] })),
    ] as { id: string; outcome: string; why: string[] }[],
    line: p.line,
  };
}
export type JobReading = Awaited<ReturnType<typeof readingOf>>;
/** `real`'s cells, its runs' and its entries', against `fixture`'s: how many read the same, and each that does not. */
export function differences(real: JobReading, fixture: JobReading) {
  const [a, b] = [fixture, real].map((r) => new Map(r.cells.map((c) => [c.id, c])));
  const text = (c?: { outcome: string; why: string[] }) => JSON.stringify([c?.outcome, c?.why]);
  const ids = [...new Set([...(a?.keys() ?? []), ...(b?.keys() ?? [])])];
  const differ = ids.filter((id) => text(a?.get(id)) !== text(b?.get(id)));
  return {
    same: ids.length - differ.length,
    differ: differ.map((id) => ({ id, fixture: a?.get(id), real: b?.get(id) })),
  };
}

/**
 * The byte scan of each store of a job whose runs are `runs`, for `canaries` (T105i's too). An installed `bin`
 * draws its principal at its first start, so a `bin` step's store takes as its control the one its own run's
 * first record names, from the step's records and never the copy scanned; one that names none is held
 * unscanned. Every other store, a seam step's among them, keeps the fixture's.
 */
export function storeScan(
  runs: readonly Pick<Lv10Evidence["runs"][number], "step">[],
  canaries: readonly string[],
): Lv10ReportInput["scan"] {
  return ({ role, copy }) => {
    const own = runs.find(
      ({ step }) => step?.form === "bin" && `bin-${step.condition}` === role,
    )?.step;
    if (own === undefined) {
      return copyScan(copy, canaries);
    }
    const { principal } = body(own.rs[0]);
    return typeof principal === "string" && principal !== ""
      ? copyScan(copy, canaries, principal)
      : {
          read: {},
          found: [],
          vacuous: [],
          missed: [`${role}: its first record names no principal`],
        };
  };
}

/** The four fake keys LV-10's jobs hold, each made at run time. */
export const KEYS = () => [KEY, fixtureKey(), invalidKey(), binKey()];
export interface LegOptions extends Pick<PreflightOptions, "clock"> {
  /** Each path the reading names and its placeholder; each job's root is added as it ends. */
  readonly placeholders: Record<string, string>;
  /** Given each job's reading as it ends, or what a throw or a refusal left. */
  readonly each?: (job: Lv10Key, reading: object) => void;
  /** Where each engine child's log is kept past its root. */
  readonly logs?: string;
}
/** The seven jobs in `form`, one at a time; then their rows, their reports and the claims, in a root of their own. */
export async function preflight(form: Form, o: LegOptions) {
  const got = new Map<string, Preflight>();
  const jobs = {} as Record<Lv10Key, JobReading>;
  const lost: Partial<Record<Lv10Key, string>> = {};
  for (const job of PREFLIGHT_JOBS) {
    const w = watching();
    try {
      const p = await preflightJob(job, form, o.clock ? { clock: o.clock } : {}, w);
      o.placeholders[p.root] = `<${job.id} root>`;
      got.set(job.id, p);
      jobs[job.id] = await readingOf(p, o.logs);
      o.each?.(job.id, jobs[job.id]);
    } catch (e) {
      // A job that throws or is refused is never retried: what it left is kept, and the next job runs.
      lost[job.id] = String(e);
      got.delete(job.id);
      o.each?.(job.id, { lost: String(e), deaths: [...w.job.deaths, ...w.entries.deaths] });
    }
  }
  const evs: Record<string, Lv10Evidence> = {};
  const runs: Lv10Run[] = [];
  for (const [id, p] of got) {
    evs[id] = contracts.unwrap(p.made, "t105h1");
    runs.push(...(await lv10Runs(evs[id], p.events, p.notices)));
  }
  const readings = lv10Readings(runs);
  const helper = contracts.unwrap(contracts.digest(TARGET_DECLARATION.helpers as never), "t105h1");
  const reports = await lv10Reports(evs, (id) => {
    const { events, notices } = got.get(id) as Preflight;
    const secrets = [...KEYS(), ...canariesOf(evs[id]?.job.case ?? "")];
    return {
      build: { artifact: TARGET_DECLARATION_DIGEST, sourceSha: "0".repeat(40), helper },
      ...{ journal: { path: "<case root>/journal.json", events }, notices },
      ...{ mode: "transport-replay", placeholders: o.placeholders },
      target: { os: "darwin", arch: "arm64", version: evs[id]?.macos.start.version ?? "" },
      scan: storeScan(evs[id]?.runs ?? [], secrets),
    };
  });
  const claims = reports.ok
    ? lv10Claims(reports.value, join(tempRoot("t105h1-claims"), "lv10-g0"))
    : reports;
  const claimed = claims.ok ? (JSON.parse(claims.value) as Regeneration).report : undefined;
  return {
    ...{ jobs, lost },
    rows: rowsOtherwise(readings, form),
    readings: Object.fromEntries(readings),
    reports: reports.ok
      ? Object.entries(reports.value).map(([id, r]) => ({ id, held: r.held, scope: r.scope }))
      : JSON.stringify(reports.error),
    claims: claimed
      ? {
          spine: claimed.spine,
          // A row's claim reads as the table does; any that does not, by name.
          otherwise: [...readings].flatMap(([row, x]) =>
            claimed.rows.find((r) => r.row === row)?.status === x.status ? [] : [row],
          ),
        }
      : { refused: claims.ok ? "" : JSON.stringify(claims.error) },
  };
}
export type Leg = Awaited<ReturnType<typeof preflight>>;

/** What must hold of a leg's reading in `form`, each failure by its job; a row or a cell that differs is no failure. */
export function problems(
  leg: Pick<Leg, "jobs" | "lost" | "reports" | "claims">,
  form: Form,
): string[] {
  const found = PREFLIGHT_JOBS.flatMap(({ id, runs }) => {
    if (leg.lost[id] !== undefined) {
      return [`${id}: it did not finish: ${leg.lost[id]}`];
    }
    const r = leg.jobs[id];
    const ends = r.runs.map((x) => x.end);
    const wants = ENDS[form][id];
    const isQ = id === "wall";
    const checks: Readonly<Record<string, boolean>> = {
      [`it is ${String(r.record)}, its report ${String(r.report)}`]:
        r.record === "completed" && r.report === true,
      [`its trials read ${JSON.stringify(r.trials)}`]:
        r.trials.length > 0 && r.trials.every((t) => t[2] === "scored"),
      [`its runs end ${ends.join(", ")}`]:
        ends.length === runs && ends.every((x, i) => wants[i]?.split("|").includes(x)),
      "a run has no terminal record, or gained one after its job": r.open.length === 0,
      "a request went unanswered": r.unanswered === 0,
      "a command died by a signal": r.deaths.length === 0,
      "a child's log names an abort": r.logs.every((l) => l.aborts.length === 0),
      "a group was stopped, not confirmed or in a fence file no run names": r.fence.every(
        (f) => f.stopped.length + f.unconfirmed.length + f.unread === 0,
      ),
      "it has no fence row": form === "fixture" || r.fence.some((f) => f.rows > 0),
      "it permits a destination beyond loopback": r.beyond === 0,
      "a kill is not its own handle's SIGKILL, drained, its copy clean":
        r.kills.length === (id === "c10b" ? runs : 0) &&
        r.kills.every((k) => k.signal === "SIGKILL" && k.drained && k.violations === 0),
      // INJ-10q's placement answered, not the backend: its `edit` settled so, and its `shell` was reached.
      "INJ-10q's placement was not applied":
        r.asked.hold === (isQ ? 1 : 0) &&
        r.asked.pass === (isQ && form === "real" ? 1 : 0) &&
        (!isQ || r.runs[1]?.settled.some((x) => x.includes("stop_unacknowledged")) === true),
    };
    return Object.keys(checks).flatMap((k) => (checks[k] ? [] : [`${id}: ${k}`]));
  });
  const { reports } = leg;
  const isRefused = typeof reports === "string";
  const isReported = !isRefused && reports.length === PREFLIGHT_JOBS.length;
  const held = isRefused ? [] : reports.filter((r) => r.held.length > 0);
  const isClaimed = leg.claims.otherwise?.length === 0;
  return [
    ...found,
    ...(isReported ? [] : [`a job has no report: ${isRefused ? reports : "it did not finish"}`]),
    ...held.map((r) => `${r.id}: its report is held: ${r.held.join("; ")}`),
    ...(isClaimed ? [] : [`the claims read otherwise: ${JSON.stringify(leg.claims)}`]),
  ];
}
