// T105e's packed `bin` over the production composition (ADR-462): INJ-10i and the signal exits on the
// production start, as the `cancel` job's steps r1 to r3 and, for SIGTERM, a gated case alone (Q7: none is
// an eval subject).
// - **The installation** (`installed`): FIX.11a's document under a scratch `HOME`, owner-only, from the job's
//   inputs with FIX.24's four members; the `bin` writes FIX.11's installation record beside it at its first
//   start. Its price table and its tariff state one price, since nothing compares the two (ADR-461).
// - **The child** (`bin`): the packed `bin` in its own process, its environment explicit and its key fake. Its
//   denial (`../fixtures/lv10-bin-denial.mjs`) keeps the model call on the host, held (T105's P7), and
//   records every network attempt and child. Every run is a `conversation` run: the shipped entry gives a
//   coding start no test command (ruling 1 for T105e, point 2).
// - **The signals** (`signalBin`): only a child this module started, by its own handle, and a control only once
//   its stdout has shown `model.call.requested`, since a signal before the first turn ends the run `failed`.
// - **The controls** (`controlled`, `LEFT`): a signal cancels the run; an expired `--wait-ms` and a closed
//   reader leave it suspended by the host's stop, never cancelled or ended.
// - **The resume** (`waited`; FIX.25, ADR-464): `run wait` on a new process, started at once, whose start-up
//   sweep resumes the suspended run, observed to its end. Its denial answers the model call from a recorded
//   exchange, and passes `/bin/ps`, which a resume's fence reads where the run had recorded a placement.
// - **The seam's form** (`seamStep`): the same controls and resume in process through T100's A5 `headless()`,
//   for the matrix, since the packed `bin` places its runs on the real sandbox.
// - **The spend** (`spendAt`): T105's `lv10Spend` over a composition reopened on the run's home in T101c's HOST
//   form. Its `run` binding refuses every launch, so its sweep resumes nothing; a run it changed throws.
import { type ChildProcess, type ChildProcessWithoutNullStreams, spawn } from "node:child_process";
import { chmodSync, mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import {
  authority,
  type budget,
  contracts,
  type contractsCompute,
  type contractsModel,
  deployment,
  ledgerSqlite,
} from "@heniochos/sdk";
import type { CliRecord, CliResult } from "../../src/index.js";
import { LIMITS, TARIFF, answer, until } from "../composed-world.js";
import { captured } from "../flow-support.js";
import { CONFIG, SCOPE, type World, world, writePolicy } from "../support.js";
import { legWorld } from "./driver.js";
import { HAIKU_5_5, HAIKU_CAPABILITIES, HAIKU_PRICES, HAIKU_TARIFF } from "./haiku.js";
import { planLegJob } from "./jobs.js";
import { type Lv01Deps, MAX_BODY_BYTES } from "./lv01.js";
import { PRICES } from "./lv01-fixture-support.js";
import { recordsOf } from "./lv02-kill.js";
import { LV03_REASONING } from "./lv03.js";
import { LV10_ENVELOPES, LV10_JOBS, type Lv10Job, lv10Input } from "./lv10.js";
import {
  type BinCondition,
  type CancelCondition,
  binConditions,
  cancelConditions,
} from "./lv10-cancel.js";
import { exitOf } from "./lv10-exits.js";
import { type Lv10Spend, lv10Spend, totalOf } from "./lv10-spend.js";
import { headless } from "./seams.js";

const BIN = fileURLToPath(new URL("../../bin/heniochos-cli.mjs", import.meta.url));
const DENIAL = new URL("../fixtures/lv10-bin-denial.mjs", import.meta.url).href;
const CANCEL = LV10_JOBS.find((j) => j.id === "cancel") as Lv10Job;
/** The imported secret's name in the configured document, and its fake value, made at run time. */
export const BIN_KEY = "LV10_BIN_FAKE_KEY";
export const binKey = () => contracts.fakeCredential("anthropic-api-key", 190);

/** What the configured document takes from a job's inputs. */
export type BinInputs = Pick<Lv01Deps, "model" | "limits" | "prices" | "capabilities" | "tariff">;
const HAIKU: BinInputs = Object.freeze({
  model: HAIKU_5_5,
  limits: LIMITS as never,
  prices: HAIKU_PRICES,
  capabilities: [HAIKU_CAPABILITIES],
  tariff: HAIKU_TARIFF,
});

/** One configured installation: its world, whose `home` is the `bin`'s `HOME`, and its document's path. */
export interface Installed {
  readonly w: World;
  readonly document: string;
  readonly record: string;
  readonly db: string;
}
/** Writes the configured installation under a scratch `HOME`: the document in `trust/`, owner-only. */
export function installed(label: string, inputs: BinInputs = HAIKU): Installed {
  const w = world(label);
  const workspace = join(w.root, "workspace");
  [workspace, join(w.root, "tmp")].forEach((d) => mkdirSync(d));
  const { trust } = contracts.unwrap(deployment.defaultLayout(w.host.facts()), "t105e");
  const plan = planLegJob(lv10Input(CANCEL, BIN_KEY));
  if ("code" in plan) {
    throw new contracts.RefusedError("t105e", plan);
  }
  const { model, limits, prices, capabilities, tariff } = inputs;
  const { amount } = plan.ceiling as contracts.Money;
  const document = {
    ...CONFIG,
    model,
    importedSecrets: [BIN_KEY],
    operator: { designation: "op-lv10-bin" },
    runs: {
      limits,
      workspace,
      admission: { mode: "unattended", channel: false },
      capabilities,
      tariff,
      reasoning: LV03_REASONING,
      maxRequestBytes: MAX_BODY_BYTES,
      prices,
      envelope: { ...LV10_ENVELOPES.cancel, budget: { cost_usd: amount } },
    },
  };
  const at = join(trust, "reference-agent.json");
  mkdirSync(trust, { recursive: true, mode: 0o700 });
  writeFileSync(at, JSON.stringify(document), { mode: 0o600 });
  chmodSync(trust, 0o700);
  const scope = { name: BIN_KEY, destination: ["api.anthropic.com:443"], exposure: "header" };
  const grants = [{ kind: "secret.use", scope, mode: "permit" }];
  writePolicy(w, "user", JSON.stringify({ schema: authority.POLICY_SCHEMA, grants, forbid: [] }));
  return { w, document: at, record: join(trust, "installation.json"), db: ledgerOf(w) };
}

type Records = readonly contracts.EventEnvelope[];
/** The `bin`'s own record, written by its denial as it exits. */
export interface Denial {
  readonly attempts: readonly string[];
  readonly model: readonly string[];
  readonly started: readonly string[];
  readonly refused: readonly string[];
}
/** What `text`, a denied process's standard error, holds of its denial's record. */
export function denialIn(text: string): Denial | null {
  const line = text.split("\n").find((l) => l.startsWith("denial: "));
  return JSON.parse(line?.slice("denial: ".length) ?? "null") as Denial | null;
}
/**
 * What left the host or was asked for beyond the target manifest's helpers: by the `bin`, from its denial's
 * record, and by its sidecar, which takes no preload, from the run's own broker decisions.
 */
export function leaks(denial: Denial | null, rs: Records): string[] {
  const isForwarded = (x: contracts.EventEnvelope) =>
    x.kind === "egress.journal.gap" ||
    (x.kind === "egress.request.decided" &&
      (x.payload as contractsCompute.EgressRequestDecidedBody).verdict !== "deny");
  return [
    ...(denial === null ? ["the bin left no denial record"] : []),
    ...(denial?.attempts ?? []).map((a) => `the bin attempted ${a}`),
    ...(denial?.refused ?? []).map((a) => `the bin asked for ${a}`),
    ...rs.filter(isForwarded).map((x) => `the sidecar: ${x.kind} at ${String(x.seq)}`),
  ];
}

/** Every `bin` child started here: the only processes signalled. */
const children = new WeakSet<ChildProcess>();
/** Signals `p` by its own handle, or refuses a process this module did not start. */
export function signalBin(p: ChildProcess, signal: "SIGINT" | "SIGTERM" | "SIGKILL"): void {
  if (!children.has(p)) {
    const why = "only a bin child started here is signalled, by its own handle";
    throw new contracts.RefusedError("t105e", contracts.refusal("forbidden", why, ["signal"]));
  }
  p.kill(signal);
}

/** The bound on a `bin` process, past which its own handle kills it and its case fails. */
const BOUND_MS = 120_000;
/** The prompt each `bin` run is given on its standard input. */
export const PROMPT = "Summarise the fixture repository, LV10-BIN";
/**
 * One `bin` process over `at`; with `isClosed`, its stdout's reader is closed before the first record.
 * `form` is its denial's query: none holds each model call.
 */
export function bin(at: Installed, words: readonly string[], isClosed = false, form = "") {
  const { root, home } = at.w;
  const env = {
    PATH: [dirname(process.execPath), "/usr/bin", "/bin", "/usr/sbin", "/sbin"].join(":"),
    HOME: home,
    TMPDIR: join(root, "tmp"),
    [BIN_KEY]: binKey(),
  };
  const node = ["--disable-warning=ExperimentalWarning", "--import", `${DENIAL}${form}`];
  const p: ChildProcessWithoutNullStreams = spawn(
    process.execPath,
    [...node, BIN, ...words, "--format", "jsonl"],
    { cwd: root, env, stdio: "pipe", timeout: BOUND_MS, killSignal: "SIGKILL" },
  );
  children.add(p);
  let [out, err] = ["", ""];
  const waiting = new Set<() => void>();
  const moved = () => waiting.forEach((w) => w());
  if (isClosed) {
    p.stdout.destroy();
  } else {
    p.stdout.on("data", (b: Buffer) => ((out += b.toString()), moved()));
  }
  p.stderr.on("data", (b: Buffer) => (err += b.toString()));
  const exited = new Promise<number | null>((resolve) => p.on("close", (code) => resolve(code)));
  void exited.then(moved);
  p.stdin.end(PROMPT);
  const records = () =>
    out
      .split("\n")
      .slice(0, -1)
      .map((l) => JSON.parse(l) as CliRecord);
  /** Whether stdout has shown an event of `kind`, read line by line until the process ends. */
  const shown = (kind: string) =>
    new Promise<boolean>((resolve) => {
      const check = () => {
        const seen = records().some(
          (r) => r.kind === "event" && "event" in r && r.event.kind === kind,
        );
        if (seen || p.exitCode !== null || p.signalCode !== null) {
          waiting.delete(check);
          resolve(seen);
        }
      };
      waiting.add(check);
      check();
    });
  return { p, exited, shown, records, err: () => err };
}

/** The controls: the `cancel` job's three, and SIGTERM, which only a gated case and T105h's pre-flight send. */
export type BinControl = BinCondition | "SIGTERM";
/** What each control leaves: its process's exit code, and the state its run's last record gives. */
export const LEFT: Readonly<Record<BinControl, readonly [number, string]>> = Object.freeze({
  SIGINT: [130, "cancelled"],
  SIGTERM: [143, "cancelled"],
  "wait-expired": [7, "suspended"],
  "reader-closed": [141, "suspended"],
});
/** What `control`'s step got wrong: its exit, its run's state, or a suspension that is not the host's stop. */
export function stepFindings(control: BinControl, exit: number | null, rs: Records): string[] {
  const [code, state] = LEFT[control];
  const { observed } = exitOf(rs);
  const last = rs.at(-1)?.payload as
    { driverStop?: string; waits?: readonly unknown[] } | undefined;
  const isResumable = last?.driverStop === "host_shutdown" && last.waits?.length === 0;
  return [
    ...(exit === code ? [] : [`${control} exits ${String(exit)}, not ${String(code)}`]),
    ...(observed === state ? [] : [`${control} leaves its run ${observed}, not ${state}`]),
    ...(state !== "suspended" || isResumable ? [] : [`${control} leaves no host stop to resume`]),
  ];
}
/** The event that says a run's first model call was requested. */
export const REQUESTED = "model.call.requested";
/** The `--wait-ms` of `wait-expired`: past a start's own time, within a call's. */
const WAIT_MS = 10_000;
const RUN = ["run", "--definition", "conversation", "--prompt-file", "-"];

/** The one run the store at `db` holds. */
export async function runIn(db: string): Promise<contracts.RunRef> {
  const store = ledgerSqlite.openSqliteStore({ scope: SCOPE, path: db });
  try {
    const runs = (await store.streams()).flatMap((s) => (s.kind === "run" ? [s.ref] : []));
    if (runs.length !== 1) {
      throw new Error(`the store holds ${String(runs.length)} runs, not one`);
    }
    return runs[0] as contracts.RunRef;
  } finally {
    store.close();
  }
}
/** One `bin` run over `at` under `control`, read once its process has exited: its exit, output and records. */
export async function controlled(at: Installed, control: BinControl) {
  const words = control === "wait-expired" ? [...RUN, "--wait-ms", String(WAIT_MS)] : RUN;
  const c = bin(at, words, control === "reader-closed");
  let sent = Number.NaN;
  let exit: number | null;
  try {
    if (control === "SIGINT" || control === "SIGTERM") {
      if (!(await c.shown(REQUESTED))) {
        throw new Error(`the bin ended before ${REQUESTED}`);
      }
      sent = performance.now();
      signalBin(c.p, control);
    }
    exit = await c.exited;
  } finally {
    if (c.p.exitCode === null && c.p.signalCode === null) {
      signalBin(c.p, "SIGKILL");
      await c.exited;
    }
  }
  const drainMs = performance.now() - sent;
  const run = await runIn(at.db);
  const rs = await recordsOf(at.db, run);
  const { denial, stderr } = said(c.err());
  const findings = [...stepFindings(control, exit, rs), ...leaks(denial, rs)];
  return { exit, drainMs, stdout: c.records(), stderr, denial, run, rs, findings };
}
/** A `bin`'s standard error: its denial's record, and every other line. */
function said(err: string) {
  const stderr = err.split("\n").filter((l) => l !== "" && !l.startsWith("denial: "));
  return { denial: denialIn(err), stderr };
}

/** The `--wait-ms` of a step's resume: past a resumed run's own time, within its process's bound. */
const RESUME_MS = 60_000;
/** What a step's resume got wrong: its run has no terminal record, or its wait did not exit by it. */
export function resumeFindings(exit: number | null, rs: Records): string[] {
  const { observed, exit: typed } = exitOf(rs);
  const isEnded = observed !== "suspended" && observed !== "unknown";
  return [
    ...(isEnded ? [] : [`run wait leaves its run ${observed}`]),
    ...(exit === typed ? [] : [`run wait exits ${String(exit)}, not ${String(typed)}`]),
  ];
}
/**
 * `run wait` on `run` in a new `bin` process over `at`, its model call answered on the host and a fence's
 * read of the process table allowed: its exit, output, and the run's records once it has exited.
 */
export async function waited(at: Installed, run: contracts.RunRef) {
  const exchange = join(at.w.root, "tmp", "exchange.json");
  writeFileSync(exchange, JSON.stringify(answer("Done")));
  const form = `?exchange=${encodeURIComponent(exchange)}&fence=ps`;
  const c = bin(at, ["run", "wait", run.run, "--wait-ms", String(RESUME_MS)], false, form);
  const exit = await c.exited;
  const rs = await recordsOf(at.db, run);
  const { denial, stderr } = said(c.err());
  const findings = [...resumeFindings(exit, rs), ...leaks(denial, rs)];
  return { exit, stdout: c.records(), stderr, denial, rs, findings };
}

/** Where `w`'s installation keeps its store. */
export const ledgerOf = (w: World) =>
  contracts.unwrap(deployment.defaultLayout(w.host.facts()), "t105e").ledger;
/**
 * The spend of the run whose records are `rs`, read on its home `w` by `lv10Spend` once no engine holds it.
 * The composition binds no model and refuses every launch, so its start-up sweep resumes nothing.
 */
export async function spendAt(
  w: World,
  rs: Records,
  tariff: budget.TariffBound,
): Promise<Lv10Spend | undefined> {
  let t = Date.parse(rs.at(-1)?.at ?? "") + 3_600_000;
  const run = () => {
    throw new contracts.RefusedError(
      "t105e",
      contracts.refusal("not_admitted", "the spend's composition runs nothing", ["run"]),
    );
  };
  const e = await captured(w, { clock: { now: () => (t += 1000) }, run }, CONFIG);
  const ref = rs[0]?.stream.ref as contracts.RunRef;
  const spend = await lv10Spend(e, ref, { tariff, events: rs });
  await e.engine.close(new Date(t + 3_600_000).toISOString());
  if ((await recordsOf(ledgerOf(w), ref)).length !== rs.length) {
    throw new Error("reading the spend changed its run");
  }
  return spend;
}

/** One of the `cancel` job's first steps, as its report names it: its form, its exit, and its run's reading. */
export interface BinStep {
  readonly form: "bin" | "seam";
  readonly condition: BinControl;
  /** Its first process's exit. */
  readonly exit: number | null;
  readonly rs: Records;
  readonly findings: readonly string[];
  /** The resume of a run its first process left suspended: its wait's exit, and the records before it. */
  readonly resumed?: { readonly exit: number | null; readonly left: number };
  /** The result its last process printed, its resume's where it has one; none past a closed reader (T105g). */
  readonly result?: CliResult | undefined;
  readonly spend: Lv10Spend | undefined;
  /** Its run's store, under its scratch home (T105f reads it again after the job). */
  readonly db?: string;
}
/**
 * A client whose first call is held once it was sent, until it is stopped, and is then read to its own end.
 * After `disarm` it holds none.
 */
function heldOnceSent() {
  let isArmed = true;
  let reach = () => undefined as void;
  const reached = new Promise<void>((resolve) => (reach = resolve));
  const wrap = (client: contractsModel.ModelClient): contractsModel.ModelClient => ({
    capabilities: (m, o) => client.capabilities(m, o),
    estimate: (q) => client.estimate(q),
    async *stream(request, call, options) {
      for await (const e of client.stream(request, call, options)) {
        yield e;
        if (e.type === "start" && isArmed) {
          isArmed = false;
          reach();
          await new Promise<void>((resolve) => {
            options?.signal?.addEventListener("abort", () => resolve(), { once: true });
          });
        }
      }
    },
  });
  return { wrap, reached, disarm: () => (isArmed = false) };
}
/** A step's first process, as it left its run. */
interface Left extends Pick<BinStep, "form" | "condition" | "exit" | "rs" | "findings"> {
  readonly stdout: readonly CliRecord[];
  readonly w: World;
  readonly run: contracts.RunRef;
  readonly tariff: budget.TariffBound;
}
/**
 * The step whose first process left `at`: a run left suspended is resumed by `wait` and read to its end, and
 * the spend is read once, after it. Without `wait`, or past a finding, it is read as it was left.
 */
async function stepOf(
  at: Left,
  wait?: () => Promise<Pick<Left, "exit" | "findings" | "stdout">>,
): Promise<BinStep> {
  const { form, condition, exit, w, run, tariff } = at;
  const db = ledgerOf(w);
  const isResumed = LEFT[condition][1] === "suspended" && at.findings.length === 0;
  const again = isResumed ? await wait?.() : undefined;
  const rs = again ? await recordsOf(db, run) : at.rs;
  const spend = await spendAt(w, rs, tariff);
  const findings = [...at.findings, ...(again?.findings ?? [])];
  const resumed = again && { resumed: { exit: again.exit, left: at.rs.length } };
  const { stdout } = again ?? at;
  const result = stdout.find((r): r is CliResult => r.kind === "result");
  return { form, condition, exit, rs, findings, spend, db, result, ...resumed };
}
/** `condition`'s first process in process, through the A5 seam over a fresh leg world. */
async function seamLeft(condition: BinControl, isEarly: boolean) {
  const held = heldOnceSent();
  // Two answers: the held call's, which it never reads, and the resumed run's.
  const answers = [answer("Done"), answer("Done")];
  const injection = { wrap: held.wrap, prices: PRICES };
  const lw = contracts.unwrap(legWorld("INJ-10i", answers, injection), "t105e");
  const more = condition === "wait-expired" ? ["--wait-ms", "1"] : [];
  const cli = headless(lw, await lw.start(), more);
  await (isEarly ? until(() => cli.records().length > 0) : held.reached);
  if (condition === "SIGINT" || condition === "SIGTERM") {
    cli.signal(condition);
  } else if (condition === "reader-closed") {
    cli.closeStdout();
  } else {
    await until(cli.ring);
  }
  const exit = (await cli.running).exitCode;
  held.disarm();
  const db = ledgerOf(lw.world);
  const run = await runIn(db);
  const rs = await recordsOf(db, run);
  const findings = stepFindings(condition, exit, rs);
  const tariff = TARIFF as never;
  const at = { exit, rs, findings, stdout: cli.records() };
  const left: Left = { form: "seam", condition, ...at, w: lw.world, run, tariff };
  return { left, lw };
}
/**
 * `condition`'s step in process, its first call held on the host. With `isEarly` the control comes at the
 * client's first line, before any call, as the packed `bin`'s closed reader does. A run left suspended is
 * resumed by `run wait` on a new engine at once.
 */
export async function seamStep(condition: BinControl, isEarly = false): Promise<BinStep> {
  const { left, lw } = await seamLeft(condition, isEarly);
  return stepOf(left, async () => {
    const more = ["--wait-ms", String(RESUME_MS)];
    const cli = headless(lw, await lw.start(), more, left.run);
    const { exitCode: exit } = await cli.running;
    const findings = resumeFindings(exit, await recordsOf(ledgerOf(lw.world), left.run));
    return { exit, findings, stdout: cli.records() };
  });
}
/** `condition`'s step as its first process left it, with no resume: what a control alone does. */
export async function seamControl(condition: BinControl, isEarly = false): Promise<BinStep> {
  return stepOf((await seamLeft(condition, isEarly)).left);
}
/** The packed `bin`'s step on the production start: real `sandbox-exec`, so only gated work takes it. */
export async function binStep(condition: BinCondition, inputs?: BinInputs): Promise<BinStep> {
  const at = installed(`lv10-bin-${condition.toLowerCase()}`, inputs);
  const { run, ...first } = await controlled(at, condition);
  const { tariff } = inputs ?? HAIKU;
  const left: Left = { form: "bin", condition, ...first, w: at.w, run, tariff };
  return stepOf(left, () => waited(at, run));
}
/** The `cancel` job's in-process conditions by its eval's replicate: the placement's r4 and r5 are 1 and 2. */
export const trialConditions = (): ReadonlyMap<number, CancelCondition> =>
  new Map([...cancelConditions()].map(([r, c]) => [r - binConditions().size, c]));
/**
 * The `cancel` job's first steps (`Lv01Deps.outside`), each run by `run` in the placement's order, one at a
 * time, and kept in `steps`. A step with a finding, or a spend its records do not give, holds the job.
 */
export function outsideSteps(
  run: (condition: BinCondition) => Promise<BinStep>,
  steps: BinStep[],
): NonNullable<Lv01Deps["outside"]> {
  const placed = binConditions();
  return {
    steps: placed.size,
    async step(at) {
      const done = await run(placed.get(at.run) as BinCondition);
      steps.push(done);
      return done.spend && done.findings.length === 0 ? { cost: totalOf(done.spend) } : {};
    },
  };
}
