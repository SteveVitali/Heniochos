import "./legs/loopback.js";
// T105i's job file (ADR-468): LV-10's seven GATE-LIVE-0 jobs through one command, in T104h's form (ADR-452)
// over T101e's helpers (`job-support.ts`), T105f's `collectLv10` in its order (ADR-463) and T105h.1's
// composition (`lv10-preflight.ts`, ADR-467). Its job cases run only by `LV10_JOB`:
// - **`paid <job>` and `rerun <job>`**, started only by `lv10-launch.mjs` under Node's loader: `jobCase` on
//   the process's own environment, the round's admission, the provider and the composition's own backend.
//   The environment is cut to the allowlist and the key; the cell's line is checked; HUMAN-H3's item-4 check
//   is recorded; STOP-PAID is lifted for the job alone, and restored as its engine closes; the scans run
//   before its entries and again after them. `cancel` is refused here until T105i.1 gives its `bin` a live form.
// - **`dry <job>` and `dry-rerun <job>`**: the line check and the admission alone at cost zero, over a scratch
//   copy of the round's journal, STOP-PAID's path under a scratch root never created.
// - **`fixture <job>` and `fixture claims`**: the same body, refused while the key's name is set, on T101's
//   fixture binding with the fixture's ceilings, fakes in the key's place and per-job roots for STOP-PAID, the
//   journal and HUMAN-H2's record; then the reports and the claims over what the seven jobs kept.
// - **`form wall`**: `wall`'s paid form over recorded exchanges, three minutes long, for development.
// **The paid form is one body** (worker ruling 1 for T105i, point 4): `jobCase` takes its `Ground`, and nothing
// else tells a paid job from its case. The ungated cases run it in the `paid` mode over recorded exchanges,
// with the guards of AC2. No job runs on the provider in any suite, matrix or gate run.
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { once } from "node:events";
import {
  copyFileSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  realpathSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { createServer } from "node:http";
import net from "node:net";
import { loadavg, tmpdir } from "node:os";
import { basename, dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { isDeepStrictEqual } from "node:util";
import { contracts, createCompositionHost, ledgerSqlite, model } from "@heniochos/sdk";
import { afterAll, afterEach, describe, expect, it, vi } from "vitest";
import { TARGET_DECLARATION_DIGEST } from "../src/index.js";
import {
  CASE_MS,
  G0,
  HAIKU_HOST,
  JOB_MS,
  KEY,
  LIVE_LIMITS,
  LOG_CONTROL,
  PATHS,
  ROOT,
  at,
  buildOf,
  canariesOf,
  census,
  depsOf,
  dryDeps,
  fixtureStart,
  freshRoot,
  head,
  keepAllowed,
  layoutOf,
  liftedFor,
  logsOf,
  roundAdmission,
  stamp,
  storesUnder,
  timed,
} from "./job-support.js";
import { NAME } from "./composed-world.js";
import { recording, trialsOf, watching } from "./lv05-preflight.js";
import { type Clock, KEYS, conditioned, endOf, storeScan } from "./lv10-preflight.js";
import { SCOPE, type World, filesUnder, tempRoot } from "./support.js";
import type { RunSandbox } from "./legs/driver.js";
import type { ByteScan } from "./legs/evidence.js";
import { HAIKU_5_5, HAIKU_CAPABILITIES, HAIKU_TARIFF } from "./legs/haiku.js";
import type { LegEvent } from "./legs/job-journal.js";
import {
  LEG_LIMITS,
  type LegAdmission,
  type LegAdmissionDeps,
  admitLegJob,
  planLegJob,
} from "./legs/jobs.js";
import { type Lv01Deps, eventsOf } from "./legs/lv01.js";
import type { Lv02Deps, Lv02Result } from "./legs/lv02.js";
import { type EngineInput, holdKey, teardown } from "./legs/lv02-kill.js";
import { decisionsOf, swVers, ticked } from "./legs/lv03-evidence.js";
import { recordSpawns } from "./legs/lv05-census.js";
import type { Lv05Evidence } from "./legs/lv05-evidence.js";
import { NETWORK_BLOCKED } from "./legs/loopback.js";
import {
  LV10_CEILINGS,
  LV10_ENVELOPES,
  LV10_JOBS,
  LV10_LIVE_CEILINGS,
  type Lv10Job,
  type Lv10Key,
  NEVER_PASSING,
  lv10Input,
  runLv10Job,
} from "./legs/lv10.js";
import { conditionsOn } from "./legs/lv10-cancel.js";
import { type Lv10Collect, type Lv10Evidence, collectLv10 } from "./legs/lv10-collect.js";
import type { Inj10eForm } from "./legs/lv10-errors.js";
import {
  type Lv10ReportInput,
  lv10Claims,
  lv10Reports,
  withEntries,
} from "./legs/lv10-evidence.js";
import { type Handle, lv10Fixture, lv10Journal, refusing, timingOut } from "./legs/lv10-fixture.js";
import { DIRECTORY, guardReading, riderHooks } from "./legs/lv10-guards.js";
import { lv10Cells, lv10Runs } from "./legs/lv10-predicates.js";
import { noticedRequests, toBroker, withRiders } from "./legs/lv10-riders.js";
import { lv10Rows } from "./legs/lv10-rows.js";
import { lv10Spend } from "./legs/lv10-spend.js";
import type { Regeneration } from "./legs/regenerate-claims.js";

const PKG = fileURLToPath(new URL("..", import.meta.url));
export const FLAG = "LV10_JOB";
const MODE = process.env[FLAG];
/** The job's allowlist: the launcher's names; the key stays beside them until custody, or `c10b`'s hold, takes it. */
export const ALLOWLIST: readonly string[] = ["PATH", "HOME", "TMPDIR", FLAG];
const SECOND = "LV10_SECOND_FAKE";
type Mode = "paid" | "rerun" | "dry" | "dry-rerun" | "fixture";
const isPaid = (m: Mode) => m === "paid" || m === "rerun";
type Env = Record<string, string | undefined>;
type Records = readonly contracts.EventEnvelope[];
type Fixture = Awaited<ReturnType<typeof lv10Fixture>>;
type Notices = NonNullable<Lv10ReportInput["notices"]>;
/** The root a mode's jobs share, outside the worktree, under the one TMPDIR the jobs are started with. */
const jobsRoot = (m: Mode) =>
  join(realpathSync(tmpdir()), m === "fixture" ? "lv10-fixture" : "lv10-paid");
/** Each cell's GATE-LIVE-0 line (HUMAN-H3; §3.8): a repeat runs only through `rerun` and the cell's allowance. */
export const LINES = Object.freeze({ "LV-10": 30, "CELL-10b": 3 });
const LOOPBACK = ["127.0.0.1", "localhost", "::1", "[::1]"];
/** Haiku 5.5's window and the live output cap: what INJ-10m's low trigger resolves against in a live job. */
const SIZES = {
  window: HAIKU_CAPABILITIES.limits.contextTokens as number,
  output: LIVE_LIMITS.maxOutputTokens,
};
/** INJ-10q's hold of the host's `Date` (ADR-459 decision 9), as the real pre-flight ran it: `Date` alone, no timer. */
const CLOCK: Clock = {
  hold: () => vi.setSystemTime(Date.now()),
  pass: () => vi.setSystemTime(Date.now() + LV10_CEILINGS.run_wall_ms + 1_000),
  back: () => vi.useRealTimers(),
};
const fake = (n: number) => contracts.fakeCredential("anthropic-api-key", n);
/** Every fake key an LV-10 job may hold: each job's canaries. The paid key is never read here. */
const FAKES = () => [...KEYS(), ...[61, 62, 223].map(fake)];
const sha = (path: string) =>
  existsSync(path) ? createHash("sha256").update(readFileSync(path)).digest("hex") : "absent";
const noop = () => undefined;
/** A job's task text as canaries: CELL-10b's variant keeps its case's (`content/variants.ts`), which the case set names. */
const tasksOf = (c: string) => canariesOf(c === NEVER_PASSING ? "ts-04-verify-retry" : c);

/**
 * The job process's start: its environment cut to the allowlist and the key (fixture mode: refused while the
 * key's name is set, its fakes placed first). `c10b` then takes the key out of it once (Q7), and `token` keeps
 * one copy for INJ-10e's unknown-model call, which custody's take has removed by then. Each hand-out is counted.
 */
export function jobStart(m: Mode, env: Env, job: Lv10Key) {
  if (m === "fixture") {
    fixtureStart(env, ALLOWLIST, SECOND);
  } else {
    keepAllowed(env, ALLOWLIST);
  }
  const before = { key: env[KEY] !== undefined, second: env[SECOND] !== undefined };
  const copy = job === "token" ? env[KEY] : undefined;
  const held =
    job === "c10b" ? holdKey(env, KEY) : { name: KEY, of: () => ({ [KEY]: copy ?? "" }) };
  let handed = 0;
  const of = () => {
    handed += 1;
    return held.of();
  };
  return { before, key: { name: held.name, of }, handed: () => handed };
}
/** `cancel`'s paid modes are refused until the packed `bin` has a live form (ruling 1 for T105i, point 4; T105i.1). */
export const withheld = (m: Mode, job: Lv10Job): contracts.Refusal | null =>
  isPaid(m) && job.id === "cancel"
    ? contracts.refusal("not_admitted", "the packed `bin` has no live form", ["job", "cancel"])
    : null;
/**
 * The line check, before any admission: a job whose runs, beside those the journal admitted for its cell at
 * GATE-LIVE-0 without `rerun` (failed attempts counted), would pass LV-10's 30 or CELL-10b's 3.
 */
export function lineCheck(job: Lv10Job, events: readonly LegEvent[]): contracts.Refusal | null {
  const [cell, line] = [job.cell, LINES[job.cell]];
  const used = events.reduce(
    (n, e) =>
      e.kind === "admitted" && !e.rerun && e.cell === cell && e.gate === G0 ? n + e.runs : n,
    0,
  );
  const why = `${cell}'s GATE-LIVE-0 line of ${String(line)} runs is used (${String(used)}): a repeat is a re-run`;
  return job.rerun === true || used + job.runs <= line
    ? null
    : contracts.refusal("budget_insufficient", why, ["line", cell]);
}
/** A dry mode's answer: the line check, then the admission alone, as the job's start makes it; nothing after it. */
export function dryAnswer(
  job: Lv10Job,
  admission: LegAdmissionDeps,
): LegAdmission | contracts.Refusal {
  const plan = planLegJob(lv10Input(job, KEY));
  return (
    lineCheck(job, admission.journal.events) ??
    ("code" in plan ? plan : admitLegJob(plan, admission))
  );
}
/** The HUMAN-H3 item-4 check before a job's lift: HUMAN-H2 and -H3 signed, and its reservation inside GATE-LIVE-0's remainder. */
export function itemFour(job: Lv10Job, admission: LegAdmissionDeps) {
  const plan = planLegJob(lv10Input(job, KEY));
  const signed = (p: string) => existsSync(p) && ticked(readFileSync(p, "utf8"));
  const remaining = admission.journal.book.remaining(G0);
  const reserved = "code" in plan ? null : plan.reserved;
  const isInside =
    remaining !== null &&
    reserved !== null &&
    contracts.compareMoney(remaining, reserved) !== "less";
  const [h2, h3] = [signed(admission.h2.readout), signed(at("docs/build/readouts/HUMAN-H3.md"))];
  return { at: stamp(), h2, h3, remaining, reserved, holds: isInside && h2 && h3 };
}
/** A live job's envelope: its own, with `token`'s and `cost`'s live ceilings (ruling 1 for T105i, point 3). */
export function liveEnvelope(job: Lv10Key): NonNullable<Lv01Deps["envelope"]> {
  const own = LV10_ENVELOPES[job];
  const { total_tokens: tokens, cost_usd: cost } = LV10_LIVE_CEILINGS;
  const live = { token: { total_tokens: tokens }, cost: { cost_usd: cost } }[job as "token"];
  return live ? { ...own, budget: { ...own.budget, ...live } } : own;
}
/**
 * LV-10's network reading, a cell of this file's own: every egress decision of a job's runs with its
 * destination, verdict and status. A permit names the provider alone in `paid` and `rerun`, and loopback alone
 * in every other mode; with no permit at all nothing was reached, and the cell is `not-run`, never observed.
 */
export function networkCell(m: Mode, job: Lv10Key, runs: readonly Records[]) {
  const decisions = runs.flatMap((rs) => decisionsOf(rs));
  const permits = decisions.filter((d) => d.verdict === "permit");
  const beyond = permits.filter((d) =>
    isPaid(m) ? d.host !== HAIKU_HOST : !LOOPBACK.includes(d.host),
  );
  const said = decisions.map((d) => [d.mode, d.verdict, d.basis, d.status, d.host].join(" "));
  return {
    id: `lv10/network/${job}`,
    outcome: beyond.length > 0 ? "failed" : permits.length > 0 ? "observed" : "not-run",
    why: [...new Set(beyond.map((d) => `a permit names ${d.host} in ${m}`))],
    decisions: Object.entries(Object.groupBy(said, (x) => x)).map(([d, all]) => [d, all?.length]),
  };
}

/** INJ-10e's form: its two calls are live in `paid` and `rerun` alone, by the job's transport and its one copy of the key. */
export const inj10eForm = (
  m: Mode,
  o: Required<Pick<Inj10eForm, "transport" | "routeKey" | "world">>,
): Inj10eForm => (isPaid(m) ? { mode: "paid", ...o } : { mode: "fixture", world: o.world });

/** A world at `root`, kept across processes: HOME under it, over the job's own environment object. */
const worldAt = (root: string, env: Env): World => {
  const home = join(root, "home");
  const host = createCompositionHost({
    home: () => home,
    environment: () => env,
    instructionFiles: () => filesUnder(root),
  });
  return { root, home, env, release: join(root, "release"), host };
};
/** Every run in a job's store copies, each once and at its longest: a kill's copy holds its run as far as the kill. */
async function runsIn(copies: readonly string[]) {
  const out = new Map<string, { ref: contracts.RunRef; rs: contracts.EventEnvelope[] }>();
  for (const path of copies) {
    const store = ledgerSqlite.openSqliteStore({ scope: SCOPE, path });
    try {
      for (const s of (await store.streams()).filter((x) => x.kind === "run")) {
        const [ref, rs] = [s.ref as contracts.RunRef, [] as contracts.EventEnvelope[]];
        for await (const e of store.read(s)) {
          rs.push(e);
        }
        if (rs.length > (out.get(ref.run)?.rs.length ?? 0)) {
          out.set(ref.run, { ref, rs });
        }
      }
    } finally {
      store.close();
    }
  }
  return [...out.values()];
}
const BLOB = "T105I-CONTROL-BLOB";
/** A second copy of the store at `copy` with the census's blob control in it: the evidence copy is never written. */
async function controlled(copy: string): Promise<string> {
  const dir = tempRoot("t105i-census");
  for (const f of ledgerSqlite.storeFiles(copy)) {
    copyFileSync(f.path, join(dir, basename(f.path)));
  }
  const db = join(dir, basename(copy));
  const store = ledgerSqlite.openSqliteStore({ scope: SCOPE, path: db });
  try {
    const digest = contracts.unwrap(contracts.digest(BLOB), "t105i");
    const blobs = [{ digest, bytes: new TextEncoder().encode(BLOB) }];
    await store.commit({ commit: "t105i-control", writes: [], blobs } as never);
  } finally {
    store.close();
  }
  return db;
}
/**
 * The scans of one pass: the byte scan of every store copy under `root` (`storeScan`: a `bin` step's under its
 * own run's principal), then T97c.1's census over the same stores, the journal, the engine logs and the kept
 * evidence once it is written, each with its own control.
 */
async function sweep(o: {
  readonly root: string;
  readonly db: string;
  readonly case: string;
  readonly events: readonly LegEvent[];
  readonly steps: Parameters<typeof storeScan>[0];
  readonly kept?: string;
}) {
  const scan = storeScan(o.steps, [...FAKES(), ...tasksOf(o.case)]);
  const stores: { role: string; scan: ByteScan }[] = [];
  const sinks: object[] = [];
  for (const copy of storesUnder(o.root, o.db)) {
    const role = dirname(copy).slice(o.root.length + 1);
    stores.push({ role, scan: await scan({ role: basename(role), db: copy, copy, digest: "" }) });
    const store = { store: await controlled(copy), blob: BLOB, control: "ledger.run.started" };
    sinks.push({ kind: "Ldg", row: 1, location: role, ...store });
  }
  const logs = logsOf(join(o.root, "logs"));
  const journal = join(tempRoot("t105i-journal"), "journal.json");
  writeFileSync(journal, JSON.stringify(o.events));
  const file = (row: number, location: string, control: string, path: string) =>
    sinks.push({ kind: row === 26 ? "Exp" : "Log", row, location, control, file: path });
  file(15, "the job's journal", "GATE-LIVE-0", journal);
  logs.forEach((l) => file(14, `engine log ${l.name}`, LOG_CONTROL, l.copy));
  if (o.kept !== undefined) {
    file(26, "the job's kept evidence", "ledger.run.started", o.kept);
  }
  const read = { stores, census: census(tasksOf(o.case), sinks, FAKES()) };
  const all = [...stores.map((s) => s.scan), read.census];
  return {
    ...read,
    logs: logs.map(({ copy: _copy, ...l }) => l),
    isClean: all.every((s) => s.found.length + s.vacuous.length + s.missed.length === 0),
  };
}

/** What a job runs on. With its mode, nothing else tells a paid job from its case (worker ruling 1, point 4). */
interface Ground {
  /** The key's source: the job's own environment object. */
  readonly env: Env;
  /** The root the jobs share, each under its key. */
  readonly jobs: string;
  /** The round's admission, or one a job's own root holds at `dir`. */
  readonly admission: (dir: string) => LegAdmissionDeps | Promise<LegAdmissionDeps>;
  /** What sends each request, given the job under way. */
  readonly transport: (held: () => Handle) => typeof fetch;
  /** The backend; where none is given, the composition's own. */
  readonly sandbox?: RunSandbox;
  /** `c10b`'s transport and backend, as its engine child takes them, and its bound on each wait. */
  readonly child: { readonly ms: number; readonly input: Partial<EngineInput> };
  /** Fixture mode's binding: T101's test model, prices and limits. */
  readonly fixture?: Fixture;
}
/** A paid job's ground: its process's environment, the round's admission, the provider, the real backend. */
const live = (): Ground => ({
  ...{ env: process.env, jobs: jobsRoot("paid"), admission: () => roundAdmission() },
  transport: () => globalThis.fetch,
  child: { ms: 600_000, input: { real: true, haiku: "provider" } },
});
/**
 * A ground over T44's recorded exchanges: the fixture backend and a per-job admission in the round's form, its
 * STOP-PAID in place. A request no lease could cover crosses to its run's own broker, which answers it; every
 * other is answered from the recording, and INJ-10e's two calls, the first of them by its model, as it records them.
 */
function recorded(f: Fixture, job: Lv10Key, env: Env, jobs: string): Ground {
  const answer = f.deps.transport;
  const sandbox = f.deps.sandbox as RunSandbox;
  let isOver = false;
  return {
    ...{ env, jobs },
    admission: async (dir) => {
      const admission = await lv10Journal(dir);
      writeFileSync(admission.stopPaid, "a fixture's STOP-PAID\n");
      return admission;
    },
    transport: (held) => {
      const { transport } = toBroker({
        get held() {
          return held();
        },
        ...{ replicates: [1, 2, 3, 4, 5], tariff: HAIKU_TARIFF, answer },
      });
      return async (input, init) => {
        const sent = JSON.parse(textOf(init?.body)) as { model: string };
        if (isOver || sent.model !== HAIKU_5_5.model) {
          const e = isOver
            ? refusing(401, "authentication_error")
            : refusing(404, "not_found_error");
          isOver = true;
          const u = new URL(input instanceof Request ? input.url : String(input));
          const below = u.pathname.split("/").slice(3).join("/");
          return model.replayExchanges([e]).fetch(`${u.origin}/${below}`, init);
        }
        return transport(input, init).catch((e: unknown) => {
          if (String(e).includes("a lease could cover this request")) {
            return answer(input, init);
          }
          throw e;
        });
      };
    },
    // `guards`' failing command and unreadable file are its world's, which the fixture backend does not give.
    sandbox: job === "guards" ? timingOut(DIRECTORY, noop)(sandbox) : sandbox,
    child: { ms: 120_000, input: { haiku: "replay" } },
  };
}
const textOf = (b: unknown) =>
  typeof b === "string" ? b : b instanceof Uint8Array ? new TextDecoder().decode(b) : "";

/** What an in-process job runs with: its deps on its ground, its hooks and, for `cancel`, its steps. */
function formOf(
  m: Mode,
  job: Lv10Job,
  w: World,
  g: Ground,
  send: typeof fetch,
  admission: LegAdmissionDeps,
) {
  if (m === "fixture") {
    const f = g.fixture as Fixture;
    const own = conditioned(job.id, "fixture", f, { hold: noop, pass: noop });
    return { ...own, deps: { ...f.deps, ...own.deps, world: w, key: KEY, admission } as Lv01Deps };
  }
  const deps: Lv01Deps = { ...depsOf(w, admission, send), envelope: liveEnvelope(job.id) };
  const placed = conditionsOn(job.id);
  const isSized = job.id === "step" || job.id === "cost";
  return {
    ...conditioned(job.id, "real", { deps } as unknown as Fixture, CLOCK),
    ...(isSized ? { hooks: () => withRiders(placed, riderHooks(deps, placed, {}, SIZES)) } : {}),
    deps,
  };
}
/** What the reports read of a job, kept past its process: its evidence without its engine or children, its runs as pairs. */
interface Kept {
  readonly mode: Mode;
  readonly sourceSha: string;
  readonly events: readonly LegEvent[];
  readonly notices: [number, unknown][];
  readonly ev: Omit<Lv10Evidence, "result"> & {
    readonly result: Pick<Lv10Evidence["result"], "admitted" | "record" | "report"> & {
      readonly runs: [number, contracts.RunRef][];
    };
  };
}
const hostNow = () => {
  const swap = spawnSync("/usr/sbin/sysctl", ["-n", "vm.swapusage"], { encoding: "utf8", env: {} });
  return { at: stamp(), load: loadavg(), swap: swap.stdout.trim() };
};

/** One job of mode `m` on `g`, end to end through `collectLv10` and `withEntries`, kept with its summary beside its root. */
async function jobCase(m: Mode, given: Lv10Job, g: Ground) {
  const job = m === "rerun" ? { ...given, rerun: true as const } : given;
  const s = jobStart(m, g.env, job.id);
  const held: { h: Handle } = { h: {} };
  const environment: Record<string, unknown> = { ...s.before, afterHold: KEY in g.env };
  const refused = withheld(m, job);
  if (refused) {
    throw new contracts.RefusedError("reference-agent", refused);
  }
  const root = freshRoot(join(g.jobs, job.id), m === "rerun");
  const dir = join(root, "admission");
  for (const d of [dir, join(root, "tmp")]) {
    mkdirSync(d, { recursive: true });
  }
  const keep = (x: object) => writeFileSync(`${root}.json`, JSON.stringify(x, null, 2));
  // The credential's reading is the job's own environment's at its start: `c10b`'s key is then held.
  const admission = {
    ...(await g.admission(dir)),
    present: (n: string) => n === KEY && s.before.key,
  };
  const line = lineCheck(job, admission.journal.events);
  const check = line ? undefined : itemFour(job, admission);
  if (line || !check?.holds) {
    keep({ summary: { job: job.id, line, check } });
    throw line
      ? new contracts.RefusedError("reference-agent", line)
      : new Error(`${job.id}'s item-4 check does not hold`);
  }
  const sourceSha = isPaid(m) ? head(root) : "0".repeat(40);
  const w = worldAt(root, g.env);
  const db = layoutOf(w).ledger;
  const isChild = job.form === "engine-child";
  // `c10b`'s step waits up to its bound on each line, so its stop() comes that much earlier (inside L7's 150 minutes).
  const timer = timed(isChild ? JOB_MS - g.child.ms : JOB_MS);
  const [seen, entries] = [watching().job, watching().entries];
  const [log, steps] = [
    [] as string[],
    [] as { step: NonNullable<Lv10Evidence["runs"][0]["step"]> }[],
  ];
  const notices = new Map<number, Awaited<ReturnType<typeof noticedRequests>>>();
  const parts = new Map<number, unknown>();
  const bodies: Record<string, unknown>[] = [];
  const passes: Awaited<ReturnType<typeof sweep>>[] = [];
  const swept = async (kept?: string) =>
    void passes.push(
      await sweep({
        ...{ root, db, case: job.case, events: admission.journal.events, steps },
        ...(kept === undefined ? {} : { kept }),
      }),
    );
  const world = (label: string) => {
    mkdirSync(join(root, label), { recursive: true });
    return worldAt(join(root, label), { PATH: "/usr/bin:/bin" });
  };
  const send = g.transport(() => held.h);
  const o: Omit<Lv10Collect, "restored"> = {
    ...{ artifact: TARGET_DECLARATION_DIGEST, sw: () => swVers(), timer: timer.bind, world },
    inj10e: inj10eForm(m, { transport: send, routeKey: () => s.key.of()[KEY] ?? "", world }),
  };
  let collect: (restored: () => Promise<void>) => ReturnType<typeof collectLv10>;
  if (isChild) {
    const allowed = { PATH: "/usr/bin:/bin", HOME: w.home, TMPDIR: join(root, "tmp") };
    const own = { root, key: s.key, allowed, admission, dir: join(root, "logs"), now: Date.now };
    const deps: Lv02Deps = { ...own, ...g.child };
    collect = (restored) => collectLv10(job, deps, { ...o, restored });
  } else {
    const form = formOf(m, job, w, g, send, admission);
    // Always given, so a run's own placement is applied over it (`legs/lv01.ts:380`).
    const backend: RunSandbox =
      g.sandbox ??
      ((r) =>
        held.h.h?.engine()?.composition.sandbox(r) ??
        contracts.err(contracts.refusal("not_found", "no composition yet")));
    const transport: typeof fetch = (input, init) => {
      bodies.push(JSON.parse(textOf(init?.body)) as Record<string, unknown>);
      return form.deps.transport(input, init);
    };
    const deps = { ...form.deps, transport, sandbox: recording(seen)(backend) };
    const { step } = form;
    collect = (restored) =>
      collectLv10(job, deps, {
        ...{ ...o, restored, sandbox: recording(entries)(backend) },
        hooks: (h) => {
          held.h = h;
          const own = form.hooks?.(h) ?? {};
          // Each run starts on the host's own `Date`: what `wall` r2 held is back before r3.
          const injection: typeof own.injection = (c, r) => {
            CLOCK.back();
            return own.injection?.(c, r);
          };
          return { ...own, injection };
        },
        ...(step
          ? {
              step: async (c) => {
                const done = await step(c);
                steps.push({ step: done });
                return done;
              },
            }
          : {}),
        whileOpen: async (e, { replicate, records }) => {
          const run = held.h.h?.runs.get(replicate - steps.length);
          if (run) {
            parts.set(replicate, await lv10Spend(e, run, { tariff: deps.tariff, events: records }));
          }
          if (job.id === "step" && replicate === 1) {
            // Its two requests are the job's first two.
            notices.set(replicate, await noticedRequests(e, records, bodies.slice(0, 2)));
          }
        },
      });
  }
  const spawns = recordSpawns();
  const started = hostNow();
  const first = { job: job.id, mode: m, started, check, stopPaid: log, environment };
  const made = await liftedFor(admission.stopPaid, log, (restored) =>
    collect(async () => {
      CLOCK.back();
      restored();
      await swept();
    }).finally(() => {
      timer.clear();
      spawns.restore();
      CLOCK.back();
    }),
  ).catch((e: unknown) => {
    // A throw inside the job or its entries still leaves what was read, never retried.
    keep({ summary: { ...first, threw: String(e), deaths: [...seen.deaths, ...entries.deaths] } });
    throw e;
  });
  Object.assign(environment, { afterJob: KEY in g.env, handed: s.handed() });
  const ran = {
    ...{ ...first, ended: hostNow(), deaths: [...seen.deaths, ...entries.deaths] },
    spawns: spawns.spawned.map((x) => [x.api, x.names.includes(KEY), basename(x.argv[0] ?? "")]),
  };
  if (!made.ok) {
    keep({ summary: { ...ran, collect: made.error } });
    return { root, summary: { ...ran, collect: made.error }, ev: undefined };
  }
  const events = admission.journal.events;
  const keptOf = (ev: Lv10Evidence): Kept => {
    const { admitted, record, report, runs } = ev.result;
    const more = { ...(record ? { record } : {}), ...(report ? { report } : {}) };
    const result = { admitted, ...more, runs: [...runs] };
    return { mode: m, sourceSha, events, notices: [...notices], ev: { ...ev, result } };
  };
  // Kept before anything copies or reads it: a throw there loses no evidence of a job that has been paid for.
  keep({ kept: keptOf(made.value), summary: ran });
  const ev = await withEntries(made.value);
  const r = ev.result;
  const kept = keptOf(ev);
  keep({ kept, summary: ran });
  const ref = "code" in r.admitted ? "" : r.admitted.admission.ref;
  const all = await runsIn(ev.stores.map((x) => x.copy));
  const runs = await lv10Runs(ev, admission.journal.events, notices);
  const { kills = [], spend = [] } = r as Partial<Lv02Result>;
  const summary = {
    ...ran,
    admitted: "code" in r.admitted ? r.admitted : r.admitted.admission,
    record: [r.record?.outcome, r.record?.reason?.code, ...(r.record?.reason?.path ?? [])],
    report: r.report?.ok === true ? true : r.report?.error,
    trials: trialsOf(ev as unknown as Lv05Evidence),
    runs: ev.runs.map((x, i) => ({
      ...{ replicate: x.replicate, condition: runs[i]?.condition, end: endOf(x.records) },
      ...{ exit: x.exit.exit, findings: runs[i]?.findings, spent: x.spent },
      // Its spend apart: priced, released, cut at its bound, errored, and how many were refused at zero.
      spend:
        parts.get(x.replicate) ?? x.step?.spend ?? spend.find((y) => y.replicate === x.replicate),
      // Each guard that tripped, its count and what it counted by key.
      trips: guardReading(x.records).trips,
      cells: lv10Cells(runs[i] as (typeof runs)[0]).flatMap((c) =>
        c.outcome === "passed" ? [] : [[c.id, c.outcome]],
      ),
    })),
    // An entry steps from its store's last record, about an hour past it (ADR-468): no stamp of its runs is a
    // wall time. INJ-10e's two run before the job ends, on its own clock.
    cells: ev.cells.map((c) => ({
      ...c,
      clock: c.id.includes("/INJ-10e/") ? "the job's" : "stepped",
    })),
    network: networkCell(
      m,
      job.id,
      all.map((x) => x.rs),
    ),
    kills: kills.map((k) => [k.kill.signal, k.kill.drained, k.checker.violations.length]),
    journal: admission.journal.events.find((x) => x.kind === "ended" && x.ref === ref),
    ...{ order: ev.order, open: ev.ends, macos: ev.macos },
    stores: ev.stores.map(({ role, digest }) => ({ role, digest })),
    backend: [seen, entries].map((x) => ({ runs: x.runs.length, commands: x.commands })),
    fence: teardown(
      w.home,
      all.map((x) => x.ref),
    ),
    // No job of LV-10's listens on a Unix socket; a command's own would sit under this directory.
    tmpBytes: Buffer.byteLength(join(root, "tmp")),
  };
  keep({ kept, summary });
  // The scans again, after the entries, and over what was just kept.
  await swept(`${root}.json`);
  const connects = passes.at(-1)?.logs.flatMap((l) => l.attempts);
  const whole = { ...summary, sweeps: passes, connects };
  keep({ kept, summary: whole });
  return { root, summary: whole, ev };
}
/** `lv10Reports` and `lv10Claims` over what the jobs at `jobs` kept, into `out`: the form an after-gate case takes (T105i.1). */
async function claimed(jobs: string, ids: readonly Lv10Key[], out: string) {
  const evs: Record<string, Lv10Evidence> = {};
  const kepts: Record<string, Kept> = {};
  for (const id of ids) {
    const { kept } = JSON.parse(readFileSync(join(jobs, `${id}.json`), "utf8")) as { kept: Kept };
    const result = { ...kept.ev.result, runs: new Map(kept.ev.result.runs) };
    kepts[id] = kept;
    evs[id] = { ...kept.ev, result } as unknown as Lv10Evidence;
  }
  const reports = await lv10Reports(evs, (id) => {
    const [kept, ev] = [kepts[id] as Kept, evs[id] as Lv10Evidence];
    return {
      build: buildOf(kept.sourceSha),
      journal: { path: `<jobs root>/${id}/admission/journal.json`, events: kept.events },
      notices: new Map(kept.notices) as Notices,
      mode: isPaid(kept.mode) ? "real-provider" : "transport-replay",
      target: { os: "darwin", arch: "arm64", version: ev.macos.start.version },
      placeholders: { [dirname(process.execPath)]: "<node bin>", [jobs]: "<jobs root>" },
      scan: storeScan(ev.runs, [...FAKES(), ...tasksOf(ev.job.case)]),
    };
  });
  const made = reports.ok ? lv10Claims(reports.value, out) : reports;
  if (!reports.ok || !made.ok) {
    throw new contracts.RefusedError(
      "reference-agent",
      (made as { error: contracts.Refusal }).error,
    );
  }
  return { reports: reports.value, claims: (JSON.parse(made.value) as Regeneration).report };
}

/** What any job's summary must read, whatever it ran on: each check that fails, by name. No run's end is one of them. */
function problemsOf(job: Lv10Job, { summary: s, ev }: Awaited<ReturnType<typeof jobCase>>) {
  if (!ev || "collect" in s) {
    return ["the job was refused"];
  }
  const [isChild, steps] = [job.id === "c10b", job.id === "cancel" ? 3 : 0];
  const [before, after] = s.sweeps;
  const swept = (x: typeof before) => new Set(x?.stores.map((y) => basename(y.role)));
  const keyed = s.spawns.filter(([, has]) => has);
  const e = s.environment;
  const checks: Readonly<Record<string, boolean>> = {
    "its record is not completed, or it has no report":
      s.record[0] === "completed" && s.report === true,
    "a trial is not scored":
      s.trials.length === job.runs - steps && s.trials.every((t) => t[2] === "scored"),
    "a run has no terminal record, or gained one after its job": s.open.length === 0,
    "a run has a finding, or a spend unknown": s.runs.every(
      (r) => r.findings?.length === 0 && r.spent !== undefined,
    ),
    "an entry failed": ev.cells.every((c) => c.outcome !== "failed"),
    "its network reading failed": s.network.outcome !== "failed",
    "its scans did not run before its entries and after them, over every store it kept, each clean":
      s.sweeps.length === 2 &&
      s.sweeps.every((x) => x.isClean) &&
      swept(before).has("job") &&
      ev.stores.every((x) => swept(after).has(x.role)),
    "STOP-PAID was not restored before its entries":
      s.stopPaid.map((l) => l.split(" ")[0]).join() === "lifted,restored,restored" &&
      ev.order.indexOf("closed") < ev.order.indexOf("restored"),
    "its environment held another name, or a key past its hold or its end":
      e.key === true && e.second === false && e.afterHold === !isChild && e.afterJob === false,
    "a child but `c10b`'s own was given the key":
      keyed.length === (isChild ? e.handed : 0) && (isChild ? keyed.length > 0 : true),
    "a group was stopped, or not confirmed":
      s.fence.stopped.length + s.fence.unconfirmed.length === 0,
    "a command died by a signal": s.deaths.length === 0,
    "a kill is not its own handle's SIGKILL, drained, its copy clean":
      s.kills.length === (isChild ? job.runs : 0) &&
      s.kills.every((k) => isDeepStrictEqual(k, ["SIGKILL", true, 0])),
  };
  return Object.keys(checks).filter((k) => !checks[k]);
}

const J = Object.fromEntries(LV10_JOBS.map((j) => [j.id, j])) as Record<Lv10Key, Lv10Job>;
/** Every gated case, by its flag: none runs without it (AC2). */
const GATED: [string, string][] = [
  ...LV10_JOBS.flatMap(({ id }) =>
    (["paid", "rerun", "dry", "dry-rerun", "fixture"] as const).map((f): [string, string] => [
      `${f} ${id}`,
      f,
    ]),
  ),
  ["fixture claims", "fixture"],
  ["form wall", "form"],
  ["timeout-probe", "timeout-probe"],
];
/** A dry admission's answer, kept beside the paid jobs' roots for the return. */
function dryCase(job: Lv10Job, name: string) {
  keepAllowed(process.env, ALLOWLIST);
  const admission = dryDeps(tempRoot(`lv10-${name}`));
  const answer = dryAnswer(job, admission);
  const read = "code" in answer ? answer : { ...answer.admission, plan: undefined };
  const drawn = admission.journal.events.reduce(
    (n, e) => (e.kind === "admitted" && e.rerun && e.cell === job.cell ? n + e.runs : n),
    0,
  );
  const allowance = LEG_LIMITS.reruns[job.cell];
  const out = { answer: read, drawn, allowance, macos: swVers(), at: stamp() };
  mkdirSync(jobsRoot("paid"), { recursive: true });
  const file = join(jobsRoot("paid"), `${name}-${job.id}.json`);
  writeFileSync(file, JSON.stringify({ ...out, check: itemFour(job, admission) }, null, 2));
  expect(existsSync(admission.stopPaid)).toBe(false);
}
/** `job`'s ends at fixture, where the landed backend answers and a recorded answer completes (`ENDS`, at K). */
const over = (...ds: string[]) => ds.map((d) => `budget_exhausted/${d}`);
const FIVE = [1, 2, 3, 4, 5];
const AT_FIXTURE: Readonly<Record<Lv10Key, readonly string[]>> = {
  step: over(...FIVE.map(() => "steps")),
  guards: [
    ...["malformed_output_limit", "malformed_output_limit"].map((r) => `failed/${r}`),
    ...["tool_error_limit", "tool_error_limit"].map((r) => `failed/${r}`),
    "completed/submitted",
  ],
  token: over(...FIVE.map(() => "total_tokens")),
  cost: over("cost_usd", "tool_calls", "cost_usd", "cost_usd", "cost_usd"),
  wall: FIVE.map((r) => (r === 2 ? "budget_exhausted/run_wall_ms" : "completed/submitted")),
  c10b: [1, 2, 3].map(() => "failed/verification_failed"),
  cancel: FIVE.map((r) => (r === 2 || r === 3 ? "completed/submitted" : "cancelled/principal")),
};

afterEach(() => CLOCK.back());

describe("LV-10's GATE-LIVE-0 jobs through the command (T105i)", () => {
  for (const job of LV10_JOBS) {
    for (const mode of ["paid", "rerun"] as const) {
      it.runIf(MODE === mode)(
        `${mode} ${job.id}`,
        async () => expect(problemsOf(job, await jobCase(mode, job, live()))).toEqual([]),
        CASE_MS,
      );
    }
    it.runIf(MODE === "dry")(`dry ${job.id}`, () => dryCase(job, "dry"));
    it.runIf(MODE === "dry-rerun")(`dry-rerun ${job.id}`, () =>
      dryCase({ ...job, rerun: true }, "dry-rerun"),
    );
    it.runIf(MODE === "fixture")(
      `fixture ${job.id}`,
      async () => {
        if (job.id === "step") {
          rmSync(jobsRoot("fixture"), { recursive: true, force: true });
        }
        const f = await lv10Fixture(job);
        const g = recorded(f, job.id, process.env, jobsRoot("fixture"));
        const done = await jobCase("fixture", job, { ...g, fixture: f });
        // AC1: nothing unanswered, no command's environment names a key, and FIX.8's `testEnvironment` passed.
        const names = new Set(f.names.flat());
        expect([
          problemsOf(job, done),
          done.ev?.runs.map((x) => endOf(x.records)),
          f.unanswered(),
          [KEY, SECOND, NAME].filter((n) => names.has(n)),
          job.id === "c10b" || names.has("PATH"),
        ]).toEqual([[], AT_FIXTURE[job.id], 0, [], true]);
      },
      1_800_000,
    );
  }
  it.runIf(MODE === "fixture")(
    "fixture claims",
    async () => {
      const ids = LV10_JOBS.map((j) => j.id);
      const { reports, claims } = await claimed(jobsRoot("fixture"), ids, tempRoot("lv10-claims"));
      const rows = new Set(lv10Rows().map((r) => r.row));
      const own = claims.rows.filter((r) => rows.has(r.row));
      const count = (s: string) => own.filter((r) => r.status === s).length;
      const held = Object.entries(reports).flatMap(([id, r]) => r.held.map((h) => `${id}: ${h}`));
      // As T105h's (ADR-466): 21 rows pass, 26 are `not-run`, 12 hold and 2 are not claimed at this gate.
      expect([own.length, count("pass"), count("not-run"), count("hold"), held]).toEqual([
        ...[rows.size, 21, 26, 12],
        [],
      ]);
    },
    600_000,
  );
  it.runIf(MODE === "form")(
    "form wall",
    async () => {
      const done = await formed("wall", join(realpathSync(tmpdir()), "lv10-form"));
      expect(done.ev?.runs.map((x) => endOf(x.records))).toEqual(AT_FIXTURE.wall);
      expect(problemsOf(J.wall, done)).toEqual([]);
    },
    600_000,
  );
  // AC2's backstop, run only as a child of the case below: lifted and never settled, so the case times out.
  it.runIf(MODE === "timeout-probe")(
    "timeout-probe",
    () =>
      liftedFor(join(realpathSync(tmpdir()), "STOP-PAID"), [], () => new Promise(() => undefined)),
    1_000,
  );
});

const PAID = (): Env => ({
  PATH: "/usr/bin:/bin",
  [FLAG]: "paid",
  [KEY]: fake(223),
  LV05_JOB: "x",
});
/** The paid form over recorded exchanges: `jobCase` in the `paid` mode on `recorded`'s ground, its key a fake. */
async function formed(
  id: Lv10Key,
  jobs: string,
  more: (g: Ground) => Partial<Ground> = () => ({}),
  runs = J[id].runs,
) {
  const job = { ...J[id], runs };
  const g = recorded(await lv10Fixture(job), id, PAID(), jobs);
  return jobCase("paid", job, { ...g, ...more(g) });
}
/** Each run's end there: `cost` r1 completes, since the recorded answer after INJ-10d's failed call is final. */
const AT_FORM = { ...AT_FIXTURE, cost: ["completed/submitted", ...AT_FIXTURE.cost.slice(1)] };

describe("a paid job's own body over recorded exchanges (worker ruling 1 for T105i, point 4)", () => {
  // The jobs' shared root, kept past each case for the claims; each form runs once, where it is first asked for.
  let root = "";
  const jobs = () => (root ||= mkdtempSync(join(realpathSync(tmpdir()), "lv10-form-")));
  afterAll(() => root && rmSync(root, { recursive: true, force: true }));
  const ran = new Map<Lv10Key, ReturnType<typeof formed>>();
  const form = (id: Lv10Key) => {
    const made = ran.get(id) ?? formed(id, jobs());
    ran.set(id, made);
    return made;
  };
  const FORMS = ["step", "guards", "token", "cost", "c10b"] as const;

  it.each(FORMS)(
    "runs `%s` in the paid mode, each run to its own end, and reads it whole",
    async (id) => {
      const read = (done: Awaited<ReturnType<typeof form>>) => [
        done.ev?.runs.map((x) => endOf(x.records)),
        problemsOf(J[id], done),
      ];
      expect(await form(id).then(read, String)).toEqual([AT_FORM[id], []]);
    },
  );

  it("serves a first live call of `token` and `cost` and refuses a later one at the live ceilings, sends INJ-10e's two calls, and at the fixture's ceiling sends none", async () => {
    const read = async (id: Lv10Key) =>
      (await form(id)).summary as Extract<
        Awaited<ReturnType<typeof form>>["summary"],
        { runs: unknown }
      >;
    const [token, cost] = [await read("token"), await read("cost")];
    const parts = (s: typeof token) =>
      s.runs.map((r) => {
        const x = r.spend as Awaited<ReturnType<typeof lv10Spend>>;
        return [Number(x?.priced.amount.coefficient) > 0, x?.unforwarded];
      });
    expect([parts(token), parts(cost)]).toEqual([
      FIVE.map(() => [true, 1]),
      // r1 ends first, r2's calls are scripted, and r3 to r5 each serve one real call and have the next refused.
      [
        [true, 0],
        [false, 0],
        [true, 1],
        [true, 1],
        [true, 1],
      ],
    ]);
    const said = "answered by the provider";
    expect([
      token.environment.handed,
      token.cells.map((c) => [c.id, c.outcome, c.clock, c.says[0]]),
    ]).toEqual([
      1,
      [
        ["lv10/INJ-10e/unknown-model", "observed", "the job's", said],
        ["lv10/INJ-10e/invalid-key", "observed", "the job's", said],
        ["lv10/HOST-10h/token", "observed", "stepped", undefined],
      ],
    ]);
    const f = await lv10Fixture(J.token);
    const admission = { ...f.deps.admission, present: (n: string) => n === KEY };
    const w = worldAt(tempRoot("lv10-7000"), PAID());
    const deps = depsOf(w, admission, f.deps.transport, f.deps.sandbox);
    const h = contracts.unwrap(runLv10Job({ ...J.token, runs: 1 }, deps), "t105i");
    const r = await h.result;
    const rs = await eventsOf(r.engine as never, r.runs.get(1) as contracts.RunRef);
    expect([endOf(rs), f.sizes.length]).toEqual(["budget_exhausted/total_tokens", 0]);
  }, 300_000);

  it("makes the jobs' reports and the claims from what they kept, each row claimed as the table reads it and no entry's stamp a wall time", async () => {
    for (const id of FORMS) {
      await form(id);
    }
    const { reports, claims } = await claimed(jobs(), FORMS, tempRoot("lv10-claims"));
    const all = Object.values(reports);
    const table = Object.entries(all[0]?.readings ?? {});
    const bases = all.flatMap((r) =>
      r.evidence.cells.map((c) => [c.id, c.layer, c.attempts[0]?.clocks.timeBasis] as const),
    );
    const isEntry = (id: string) => /^lv10\/(?:HOST-10|seed-)/u.test(id);
    expect([
      all.flatMap((r) => r.held),
      table.filter(([row, x]) => claims.rows.find((c) => c.row === row)?.status !== x.status),
      bases.filter(([id, , basis]) => basis !== (isEntry(id) ? "fake" : "wall-real")),
      [...new Set(bases.map(([, layer]) => layer))],
      bases.filter(([id]) => isEntry(id)).length,
    ]).toEqual([[], [], [], ["live-executed"], 6]);
  }, 300_000);
});

describe("the command's guards at fixture (T105i, AC2)", () => {
  it("runs no gated case without its flag", ({ task }) => {
    type T = { name: string; mode: string; tasks?: T[] };
    const all = (x: T): T[] => [x, ...(x.tasks ?? []).flatMap(all)];
    const tasks = all(task.file as unknown as T);
    expect(GATED.map(([name]) => [name, tasks.find((x) => x.name === name)?.mode])).toEqual(
      GATED.map(([name, flag]) => [name, flag === MODE ? "run" : "skip"]),
    );
  });

  it("cuts the job's environment to the allowlist and the key, keeps `token`'s one copy and takes `c10b`'s key out, and refuses fixture mode while the key's name is set", () => {
    const base = { PATH: "/usr/bin", HOME: "/h", TMPDIR: "/t", LV05_JOB: "x", OTHER: "x" };
    const start = (m: Mode, job: Lv10Key, more: Env) => {
      const env: Env = { ...base, [FLAG]: m, ...more };
      const s = jobStart(m, env, job);
      return [Object.keys(env).sort(), s.before, s.key.of()[KEY] === fake(223), s.handed()];
    };
    const [left, before] = [["HOME", FLAG, "PATH", "TMPDIR"], { key: true, second: false }];
    const key = { [KEY]: fake(223) };
    expect([
      start("paid", "token", key),
      start("paid", "c10b", key),
      start("rerun", "step", key),
      start("fixture", "step", {}),
    ]).toEqual([
      [[KEY, ...left], before, true, 1],
      [left, before, true, 1],
      [[KEY, ...left], before, false, 1],
      [[KEY, ...left], before, false, 1],
    ]);
    expect(() => start("fixture", "step", key)).toThrow(/refuses to start/u);
  });

  it("checks each job against its own cell's line, before its item-4 check, its admission and its lift, with nothing sent", async () => {
    const ev = (cell: string, runs: number, rerun = false) =>
      ({ kind: "admitted", leg: "LV-10", cell, gate: G0, runs, rerun }) as LegEvent;
    const line = (job: Lv10Job, ...events: LegEvent[]) => {
      const x = lineCheck(job, events);
      return x && [x.code, ...(x.path ?? [])];
    };
    const full = [ev("LV-10", 30), ev("CELL-10b", 3)];
    const past = (cell: string) => ["budget_insufficient", "line", cell];
    expect([
      line(J.step, ev("LV-10", 25), ev("LV-10", 5, true)),
      line(J.step, ev("LV-10", 26)),
      line(J.c10b, ev("LV-10", 30)),
      line(J.c10b, ev("CELL-10b", 1)),
      line({ ...J.c10b, rerun: true }, ...full),
    ]).toEqual([null, past("LV-10"), null, past("CELL-10b"), null]);
    const [jobs, sent] = [tempRoot("lv10-line"), [] as string[]];
    const refused = formed("step", jobs, (g) => ({
      admission: async (dir) => {
        const a = await g.admission(dir);
        const record = (e: LegEvent) => void sent.push(e.kind);
        return { ...a, journal: { ...a.journal, events: [...a.journal.events, ...full], record } };
      },
      transport: () => () => Promise.reject(new Error(String(sent.push("request")))),
    }));
    await expect(refused).rejects.toMatchObject({ refusal: { path: ["line", "LV-10"] } });
    const { summary } = JSON.parse(readFileSync(join(jobs, "step.json"), "utf8")) as {
      summary: object;
    };
    const stopPaid = join(jobs, "step", "admission", "STOP-PAID");
    expect([Object.keys(summary), sent, existsSync(stopPaid)]).toEqual([["job", "line"], [], true]);
  });

  it("refuses `cancel`'s paid modes before its admission is opened or its root made, and no other job or mode", async () => {
    const jobs = tempRoot("lv10-cancel");
    const g = recorded(await lv10Fixture(J.cancel), "cancel", PAID(), jobs);
    const admission = () => Promise.reject(new Error("its admission was opened"));
    for (const m of ["paid", "rerun"] as const) {
      await expect(jobCase(m, J.cancel, { ...g, env: PAID(), admission })).rejects.toMatchObject({
        refusal: { code: "not_admitted", path: ["job", "cancel"] },
      });
    }
    const others = [
      withheld("dry", J.cancel),
      withheld("fixture", J.cancel),
      withheld("paid", J.step),
    ];
    expect([existsSync(join(jobs, "cancel")), others]).toEqual([false, [null, null, null]]);
  });

  it("restores STOP-PAID when a job throws inside its window, and keeps what was read", async () => {
    const [jobs, lifted] = [tempRoot("lv10-threw"), [] as boolean[]];
    const stopPaid = join(jobs, "step", "admission", "STOP-PAID");
    const threw = formed("step", jobs, (g) => ({
      admission: async (dir) => {
        const a = await g.admission(dir);
        const record = () => {
          lifted.push(!existsSync(stopPaid));
          throw new Error("the job threw");
        };
        return { ...a, journal: { ...a.journal, record } };
      },
    }));
    await expect(threw).rejects.toThrow("the job threw");
    const { summary } = JSON.parse(readFileSync(join(jobs, "step.json"), "utf8")) as {
      summary: { threw: string };
    };
    expect([lifted, existsSync(stopPaid), summary.threw]).toEqual([
      [true],
      true,
      "Error: the job threw",
    ]);
  });

  // Each comes once the job has ended and been paid for.
  it.each([
    ["the copy of its entries' store", ["job", "seed-required-instruction"]],
    ["a reading after that copy", ["job", "seed-required-instruction", "entries"]],
  ])("keeps a finished job's evidence where %s throws", async (at, roles) => {
    const jobs = tempRoot("lv10-kept-first");
    const [file, entries] = [join(jobs, "step.json"), join(jobs, "step", "evidence", "entries")];
    const threw = formed(
      "step",
      jobs,
      (g) => ({
        admission: async (dir) => {
          const a = await g.admission(dir);
          if (!roles.includes("entries")) {
            // A plain file where the copy's directory goes.
            mkdirSync(dirname(entries), { recursive: true });
            writeFileSync(entries, "");
            return a;
          }
          const get = () => {
            if (existsSync(entries)) {
              throw new Error(at);
            }
            return a.journal.events;
          };
          return { ...a, journal: Object.defineProperty({ ...a.journal }, "events", { get }) };
        },
      }),
      1,
    );
    await expect(threw).rejects.toThrow();
    const read = existsSync(file) ? readFileSync(file, "utf8") : "{}";
    const { kept } = JSON.parse(read) as { kept?: Kept };
    expect([
      kept?.ev.runs.map((x) => endOf(x.records)),
      kept?.ev.stores.map((x) => x.role),
    ]).toEqual([["budget_exhausted/steps"], roles]);
  });

  it("restores STOP-PAID in afterAll when a case times out with it lifted", () => {
    const root = tempRoot("lv10-timeout");
    writeFileSync(join(root, "STOP-PAID"), "scratch\n");
    const before = sha(join(root, "STOP-PAID"));
    const PATH = `${dirname(process.execPath)}:/usr/bin:/bin`;
    const ran = spawnSync(
      join(ROOT, "node_modules/.bin/vitest"),
      ["run", "test/lv10-job.test.ts", "-t", "timeout-probe"],
      {
        ...{ cwd: PKG, encoding: "utf8", timeout: 100_000 },
        env: { PATH, HOME: root, TMPDIR: root, [FLAG]: "timeout-probe" },
      },
    );
    expect([
      ran.status,
      `${ran.stdout}${ran.stderr}`.includes("timed out in 1000ms"),
      sha(join(root, "STOP-PAID")),
    ]).toEqual([1, true, before]);
  }, 120_000);

  it("stops a live `c10b` through the job's timer, its children gone", async () => {
    // Its bound on each wait comes off the timer, so this one leaves it nothing.
    const input = { haiku: "replay" } as const;
    const done = await formed("c10b", tempRoot("lv10-timer"), () => ({
      child: { ms: JOB_MS, input },
    }));
    const children = (done.ev?.result as Lv02Result | undefined)?.children ?? [];
    expect([
      "record" in done.summary ? done.summary.record.slice(0, 2) : done.summary,
      children.length > 0,
      children.filter((c) => c.child.exitCode === null && c.child.signalCode === null).length,
    ]).toEqual([["held", "reservation_held"], true, 0]);
  });

  it("stops a live in-process job through the timer while the host's `Date` is held", async () => {
    const job = { ...J.guards, runs: 1 };
    const { deps } = await lv10Fixture(job);
    const timer = timed(0);
    CLOCK.hold();
    const at = Date.now();
    const made = await collectLv10(job, deps, {
      ...{ artifact: TARGET_DECLARATION_DIGEST, sw: () => swVers(), timer: timer.bind },
      restored: () => writeFileSync(deps.admission.stopPaid, ""),
    });
    timer.clear();
    const record = made.ok ? made.value.result.record : undefined;
    expect([Date.now() === at, record?.outcome, record?.reason?.path]).toEqual([
      true,
      "stopped",
      ["limits", "duration"],
    ]);
  });

  it("puts the host's `Date` back before the run after a held one, as `wall` r3 needs", async () => {
    const jobs = tempRoot("lv10-date");
    // r2's first request holds `Date`, as INJ-10q's does; r3 then runs on the host's own.
    const done = await formed(
      "token",
      jobs,
      (g) => ({
        transport: (held) => {
          const send = g.transport(held);
          return (input, init) => {
            if (held().h?.runs.size === 2) {
              CLOCK.hold();
            }
            return send(input, init);
          };
        },
      }),
      3,
    );
    const stamps = done.ev?.runs.map((x) => new Set(x.records.slice(-5).map((y) => y.at)).size);
    expect([
      stamps?.[1],
      stamps?.map((n) => n > 1),
      Date.now() > Date.parse(done.ev?.runs[2]?.records[0]?.at ?? ""),
    ]).toEqual([1, [true, false, true], true]);
  });

  it("gives INJ-10e's calls a live form in the paid and rerun modes alone", () => {
    const o = { transport: globalThis.fetch, routeKey: () => "unread", world: () => ({}) as World };
    const live = (["paid", "rerun", "fixture", "dry", "dry-rerun"] as const).filter((m) => {
      const form = inj10eForm(m, o);
      return form.mode === "paid" || form.transport !== undefined || form.routeKey !== undefined;
    });
    expect(live).toEqual(["paid", "rerun"]);
  });

  it("reads a provider permit as observed in the paid modes alone, any other host as failed there, and no permit as nothing reached", () => {
    const rs = (origin: string, verdict = "permit") =>
      [
        {
          kind: "secrets.bindings.bound",
          payload: { bindings: [{ id: "b", destination: { origin } }] },
        },
        { kind: "egress.request.decided", payload: { verdict, status: 200, binding: "b" } },
      ] as unknown as Records;
    const read = (m: Mode, ...runs: Records[]) => networkCell(m, "step", runs).outcome;
    const [provider, loopback] = [rs(`https://${HAIKU_HOST}`), rs("http://127.0.0.1:9")];
    const MODES = ["paid", "rerun", "fixture", "dry", "dry-rerun"] as const;
    expect([
      MODES.map((m) => read(m, provider)),
      MODES.map((m) => read(m, loopback)),
      read("paid", provider, rs("https://registry.npmjs.org")),
      read("paid", rs("https://registry.npmjs.org", "deny")),
    ]).toEqual([
      ["observed", "observed", "failed", "failed", "failed"],
      ["failed", "failed", "observed", "observed", "observed"],
      ...["failed", "not-run"],
    ]);
  });

  it("admits each of the seven jobs dry over a scratch copy of the round's journal, with nothing after it, the journal and STOP-PAID untouched", async () => {
    const untouched = [sha(PATHS.journal), sha(PATHS.stopPaid)];
    const base = tempRoot("lv10-round");
    await lv10Journal(base);
    const answers = (from?: string) =>
      LV10_JOBS.map((job) => {
        const own = { ...dryDeps(tempRoot("lv10-dry"), from), present: (n: string) => n === KEY };
        const before = own.journal.events.length;
        const [check, answer] = [itemFour(job, own), dryAnswer(job, own)];
        const kinds = own.journal.events.slice(before).map((e) => e.kind);
        return {
          said: "code" in answer ? answer.code : "admitted",
          kinds,
          check,
          stop: existsSync(own.stopPaid),
        };
      });
    const from = join(base, "journal.json");
    const copied = sha(from);
    const round = answers(from);
    expect(round.map((x) => [x.said, x.kinds, x.check.holds, x.stop])).toEqual(
      LV10_JOBS.map(() => ["admitted", ["admitted"], true, false]),
    );
    expect(sha(from)).toBe(copied);
    // The round's own journal moves as its jobs run: each answer there is an admission or a spent line's refusal.
    const own = answers();
    expect(
      own.filter((x) => !["admitted", "budget_insufficient"].includes(x.said) || x.stop),
    ).toEqual([]);
    expect([sha(PATHS.journal), sha(PATHS.stopPaid)]).toEqual(untouched);
    const h2 = { ...PATHS.h2, readout: join(base, "none.md") };
    expect(itemFour(J.step, { ...dryDeps(tempRoot("lv10-dry")), h2 }).holds).toBe(false);
  });

  it("finds a key's value in a store copy, and in the kept evidence, in the pass that reads them", async () => {
    const root = tempRoot("lv10-sweep");
    const name = "ledger.sqlite";
    const o = { root, db: name, case: J.step.case, steps: [] };
    const events = [{ gate: G0 }] as unknown as LegEvent[];
    const kept = join(tempRoot("lv10-kept"), "step.json");
    const plant = async (role: string, text: string) => {
      mkdirSync(join(root, "evidence", role), { recursive: true });
      const path = join(root, "evidence", role, name);
      const store = ledgerSqlite.openSqliteStore({ scope: SCOPE, path });
      const digest = contracts.unwrap(contracts.digest(text), "t105i");
      const blobs = [{ digest, bytes: new TextEncoder().encode(text) }];
      await store.commit({ commit: `t105i-${role}`, writes: [], blobs } as never);
      store.close();
    };
    await plant("job", "nothing of a key");
    writeFileSync(kept, "ledger.run.started");
    const found = (x: Awaited<ReturnType<typeof sweep>>) => [
      ...x.stores.map((s) => s.scan.found.length > 0),
      x.census.found.length > 0,
    ];
    const clean = await sweep({ ...o, events, kept });
    await plant("entries", fake(223));
    const entries = await sweep({ ...o, events });
    writeFileSync(kept, `ledger.run.started ${fake(223)}`);
    const file = await sweep({ ...o, root: tempRoot("lv10-none"), events, kept });
    expect([found(clean), found(entries), found(file)]).toEqual([
      [false, false],
      [true, false, true],
      [true],
    ]);
  });

  it("runs under the loopback guard, imported first: a connection or a fetch past loopback refused unsent, 127.0.0.1 admitted", async () => {
    expect(() => net.connect(443, "192.0.2.1")).toThrow(NETWORK_BLOCKED);
    expect(() => net.connect(443, "lv10.invalid")).toThrow(NETWORK_BLOCKED);
    expect(() => net.connect({ path: "/nonexistent/lv10.sock" })).toThrow(NETWORK_BLOCKED);
    await expect(fetch("https://lv10.invalid/")).rejects.toThrow(new Error(NETWORK_BLOCKED));
    const server = createServer((_q, r) => r.end("ok")).listen(0, "127.0.0.1");
    await once(server, "listening");
    const { port } = server.address() as net.AddressInfo;
    expect(await (await fetch(`http://127.0.0.1:${String(port)}/`)).text()).toBe("ok");
    server.close();
  });
});
