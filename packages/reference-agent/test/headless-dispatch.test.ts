import "./no-network.js";
// T96b AC1 and AC2 (REQ-DX-320; ADR-377): the headless client's dispatcher over T95a.1's composed world,
// with the composition's clock and a trigger source the case drives, so no real signal reaches the
// test's own process and no wall-clock sleep runs. Each run is held at its model request when the
// trigger comes; the engine's `close` drains, so a run left suspended is resumed by a later invocation.
// - **Signals** cancel once and reconcile until the run's own terminal record, or the bound, past
//   which the result says what the records show, never `cancelled`; a second signal exits at once.
// - **The broken pipe and the expired wait** never cancel: the drain leaves the run suspended, and a
//   later `run wait` on a new engine, whose start-up sweep resumes it, observes it to its terminal record.
import { describe, expect, it } from "vitest";
import { contracts } from "@heniochos/sdk";
import {
  CLI_OUTPUT_RECORD,
  type CliRecord,
  DRAIN_BUDGET_MS,
  HEADLESS_FLOWS,
  type ReferenceEngine,
  runHeadless,
} from "../src/index.js";
import { readInvocation } from "../src/headless-request.js";
import { CHECK, answer, composedWorld, until, verification } from "./composed-world.js";
import { instrumented, ioOf, stdin, triggers, writer } from "./headless-support.js";
import { steppedClock } from "./support.js";

const PROMPT = "Summarise the fixture repository, T96B-PROMPT-2d8e";
// A verified coding run, so a later engine's resume binds the same verification as its start.
const ARGV = ["run", "--definition", "coding", "--test-arg", CHECK, "--prompt-file", "-"];
type Held = ReturnType<ReturnType<typeof composedWorld>["holdRequest"]>;
const DECLARED = HEADLESS_FLOWS[0]?.methods ?? [];
/** The process's signal listeners, which the entry never adds to, even with its triggers bound. */
const listeners = () => ["SIGINT", "SIGTERM", "SIGPIPE"].map((s) => process.listenerCount(s));

/** The committed events among `records`, by kind. */
const kinds = (records: readonly CliRecord[]) =>
  records.flatMap((r) => (r.kind === "event" && "event" in r ? [r.event.kind] : []));
/** `engine`, whose connections answer `runs/cancel` accepted and never pass it on. */
function deaf(engine: ReferenceEngine): ReferenceEngine {
  const accepted = { class: "success", receipt: { replayed: false } };
  return {
    ...engine,
    open(credential?: unknown) {
      const opened = engine.open(credential as never);
      if (!opened.ok) {
        return opened;
      }
      const c = opened.value;
      const runs = { ...c.client.runs, cancel: async () => ({ kind: "result", value: accepted }) };
      return { ok: true, value: { ...c, client: { ...c.client, runs } as never } };
    },
  };
}

/**
 * A run of `label`'s world started through the client with `more` switches, held at its model
 * request, with the case's trigger source; `wrap` stands between the client and the engine.
 */
async function heldRun(label: string, more: string[] = [], wrap = (e: ReferenceEngine) => e) {
  const clock = steppedClock();
  const cw = composedWorld(label, [answer("Done")], { check: true, clock });
  const e = await cw.start();
  const held: Held = cw.holdRequest();
  // Every drain is kept, so a case whose client exits at once still awaits the one it started.
  const draining: Promise<unknown>[] = [];
  const inner = wrap(e.engine);
  const close = (deadline: string) => {
    const drained = inner.close(deadline);
    draining.push(drained);
    return drained;
  };
  const kept: ReferenceEngine = { ...inner, close };
  const h = instrumented(kept, true);
  const w = writer();
  const t = triggers();
  const signals = listeners();
  let settled = false;
  const { config, task } = verification(cw.workspace);
  const { argv: _argv, ...command } = config;
  const running = runHeadless(h.engine, [...ARGV, "--format", "jsonl", ...more], stdin(PROMPT), {
    ...ioOf(w, clock, { command, fields: task } as never),
    triggers: t.source,
  });
  void running.then(
    () => (settled = true),
    () => (settled = true),
  );
  await held.reached;
  const run = () => w.records().find((r) => r.kind === "receipt")?.runId as string;
  const ring = () => {
    t.ring();
    return settled;
  };
  return { cw, clock, h, w, t, running, run, ring, draining, signals };
}
/**
 * `run wait` on a new engine over the same store: its sweep resumes the run, held at its model
 * request, before the wait's first read; released once the wait wrote the resumed record.
 */
async function resumed(cw: ReturnType<typeof composedWorld>, clock: contracts.Clock, run: string) {
  const next = cw.holdRequest();
  const e = await cw.start();
  await next.reached;
  const w = writer();
  const h = instrumented(e.engine);
  const waiting = runHeadless(
    h.engine,
    ["run", "wait", run, "--format", "jsonl"],
    {},
    ioOf(w, clock),
  );
  await until(() => kinds(w.records()).includes("ledger.run.resumed"));
  next.release();
  const result = await waiting;
  expect(h.methods().filter((m) => !DECLARED.includes(m))).toEqual([]);
  return { result, records: w.records(), h };
}

describe("signals: cancel once, reconcile within the bound, no invented settlement (AC1)", () => {
  it.each([
    ["SIGINT", 130],
    ["SIGTERM", 143],
  ] as const)(
    "cancels once on %s, records the run's own cancellation and exits %i",
    async (signal, code) => {
      const r = await heldRun(`dispatch-${signal}`);
      r.t.fire(signal);
      const result = await r.running;

      expect(r.h.methods().filter((m) => m === "runs/cancel")).toHaveLength(1);
      const cancel = r.h.calls.find((c) => c.method === "runs/cancel")?.params as {
        reason: string;
      };
      expect(cancel.reason).toBe(`the headless client caught ${signal}`);
      expect([result.observed, result.terminal?.kind, result.exitCode]).toEqual([
        "cancelled",
        "cancelled",
        code,
      ]);
      const records = r.w.records();
      expect(kinds(records).at(-1)).toBe("ledger.run.cancelled");
      expect(records.at(-1)).toEqual(result);
      expect(records.filter((x) => !contracts.check(CLI_OUTPUT_RECORD, x).ok)).toEqual([]);
      expect(r.h.closed).toHaveLength(1);
      expect(r.t.isBound()).toBe(false);
      expect(r.h.methods().filter((m) => !DECLARED.includes(m))).toEqual([]);
      expect(listeners()).toEqual(r.signals);
    },
  );

  it("at the bound with no terminal record drains the engine and says unknown, never cancelled", async () => {
    const r = await heldRun("dispatch-bound", [], deaf);
    r.t.fire("SIGINT");
    await until(() => r.h.methods().includes("runs/cancel"));
    // The bound is read on the composition's clock, which each alarm reads again until it passes.
    const at = r.clock.now();
    await until(r.ring);
    const result = await r.running;

    expect(r.clock.now() - at).toBeGreaterThanOrEqual(DRAIN_BUDGET_MS);
    expect(r.h.methods().filter((m) => m === "runs/cancel")).toHaveLength(1);
    expect([result.observed, result.terminal, result.exitCode]).toEqual([
      "unknown",
      undefined,
      130,
    ]);
    expect(kinds(r.w.records())).not.toContain("ledger.run.cancelled");
    expect(r.h.closed).toHaveLength(1);
    // The drain left the run at its resumable suspension: the next engine's sweep resumes it.
    const { result: waited, records } = await resumed(r.cw, r.clock, r.run());
    expect(kinds(records)).not.toContain("ledger.run.cancelled");
    expect([waited.observed, waited.verification.status, waited.exitCode]).toEqual([
      "completed",
      "passed",
      0,
    ]);
  });

  it("exits at once on a second signal, with no result written", async () => {
    const r = await heldRun("dispatch-again", [], deaf);
    r.t.fire("SIGINT");
    await until(() => r.h.methods().includes("runs/cancel"));
    r.t.fire("SIGTERM");
    const result = await r.running;

    expect([result.outputComplete, result.exitCode]).toEqual([false, 143]);
    expect(r.w.records().filter((x) => x.kind === "result")).toEqual([]);
    expect(r.h.methods().filter((m) => m === "runs/cancel")).toHaveLength(1);
    // The background drain settles before the case ends; no result is written after the exit.
    await until(() => r.h.closed.length === 1 && !r.t.isBound());
    await Promise.all(r.draining);
    expect(r.w.records().filter((x) => x.kind === "result")).toEqual([]);
  });
});

describe("the broken pipe and the expired wait never cancel (AC2)", () => {
  it("detaches on a broken pipe the embedder reports: no cancel, drained, 141, then resumed by the sweep", async () => {
    const r = await heldRun("dispatch-pipe");
    r.t.fire("pipe");
    const result = await r.running;

    expect(r.h.methods()).not.toContain("runs/cancel");
    expect([result.observed, result.exitCode]).toEqual(["running", 141]);
    expect(r.w.records().filter((x) => x.kind === "result")).toEqual([]);
    expect(r.w.diagnostics).toEqual(["heniochos-cli: stdout/detached\n"]);
    expect(r.h.closed).toHaveLength(1);
    const { result: waited, records } = await resumed(r.cw, r.clock, r.run());
    // The drain's suspension, then the sweep's resumption: the client appended nothing between.
    const life = kinds(records).filter((k) => k.startsWith("ledger.run."));
    expect(life).toEqual([
      "ledger.run.created",
      "ledger.run.started",
      "ledger.run.suspended",
      "ledger.run.resumed",
      "ledger.run.completed",
    ]);
    const stop = records.find(
      (x) => x.kind === "event" && "event" in x && x.event.kind === "ledger.run.suspended",
    );
    expect(stop).toMatchObject({ event: { payload: { driverStop: "host_shutdown" } } });
    expect([waited.observed, waited.terminal?.kind, waited.exitCode]).toEqual([
      "completed",
      "completed",
      0,
    ]);
  });

  it("writes a nonterminal result at an expired --wait-ms: 7, no cancel, then resumed by the sweep", async () => {
    const r = await heldRun("dispatch-wait", ["--wait-ms", "1"]);
    await until(r.ring);
    const result = await r.running;

    expect(r.h.methods()).not.toContain("runs/cancel");
    expect([result.observed, result.terminal, result.exitCode]).toEqual(["running", undefined, 7]);
    expect(r.w.records().at(-1)).toEqual(result);
    expect(r.h.closed).toHaveLength(1);
    const { result: waited, records } = await resumed(r.cw, r.clock, r.run());
    const life = kinds(records).filter((k) => k.startsWith("ledger.run."));
    expect(life).toEqual([
      "ledger.run.created",
      "ledger.run.started",
      "ledger.run.suspended",
      "ledger.run.resumed",
      "ledger.run.completed",
    ]);
    expect([waited.observed, waited.exitCode]).toEqual(["completed", 0]);
  });

  it("reads --wait-ms for run and run wait only, a positive integer of milliseconds, never a request member", async () => {
    const read = (argv: string[]) => readInvocation(argv, stdin(PROMPT));
    const wait = await read(["run", "wait", "run-1", "--wait-ms", "250"]);
    expect(wait).toEqual({
      ok: true,
      value: { verb: "wait", format: "json", deltas: false, run: "run-1", waitMs: 250 },
    });
    const started = await read([...ARGV, "--wait-ms", "5000"]);
    expect(started.ok && started.value.verb === "run" && started.value.waitMs).toBe(5000);
    expect(started.ok && started.value.verb === "run" && "waitMs" in started.value.request).toBe(
      false,
    );
    for (const value of ["0", "-5", "1.5", "abc", "99999999999999999999"]) {
      const refused = await read(["run", "wait", "run-1", "--wait-ms", value]);
      expect(refused.ok ? undefined : refused.error).toMatchObject({
        code: "engine/invalid_params",
        path: ["--wait-ms"],
      });
    }
    const inspect = await read(["run", "inspect", "run-1", "--wait-ms", "5"]);
    expect(inspect.ok ? undefined : inspect.error.code).toBe("engine/invalid_params");
  });
});
