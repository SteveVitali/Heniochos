import "./no-network.js";
// FIX.25 AC1 to AC4 (ADR-464): `run wait`, and a `run` whose start is replayed, read on past a driver
// stop's suspension until the engine's start-up sweep has ended, then read once more and stop where the
// records stand.
// - **Over the composed world** (AC1, AC2): a `conversation` run on `productionRun`'s inputs, drained while
//   its call is held. The next invocation starts at once on a new engine; no case waits for the resumed
//   run first, which no operator's process can do (T105e's finding).
// - **Over a fixture run** (AC2 to AC4): the case holds the sweep's end and reveals the records, so each
//   order of the two is the case's own. A wait that must not have settled is read by counted turns.
import { describe, expect, it } from "vitest";
import { contracts } from "@heniochos/sdk";
import { APPROVAL_VIEW_VECTORS } from "@heniochos/testkit";
import { type CliRecord, runHeadless } from "../src/index.js";
import { answer, composedWorld, recordsOf, until } from "./composed-world.js";
import { captured } from "./flow-support.js";
import {
  COMPLETED,
  RUN,
  event,
  fixtureRun,
  instrumented,
  ioOf,
  stdin,
  triggers,
  writer,
} from "./headless-support.js";
import { CONFIG, steppedClock } from "./support.js";

const PROMPT = "Summarise the fixture repository, FIX25-PROMPT";
const START = ["run", "--definition", "conversation", "--prompt-file", "-"];
const ARGV = [...START, "--operation-id", "op-fix25", "--format", "jsonl"];
const waitFor = (run: string) => ["run", "wait", run, "--format", "jsonl"];
/** The committed events among `records`, by kind. */
const kinds = (records: readonly CliRecord[]) =>
  records.flatMap((r) => (r.kind === "event" && "event" in r ? [r.event.kind] : []));
/** An end the case holds until `open`. */
function gate() {
  let open = () => undefined as void;
  const shut = new Promise<void>((resolve) => (open = resolve));
  return { shut, open: () => open() };
}
/** A counted number of event-loop turns, in which a client free to settle has settled. */
async function turns(count = 200) {
  for (let n = 0; n < count; n += 1) {
    await new Promise((resolve) => setImmediate(resolve));
  }
}
/** `running`, and whether it has settled. */
function watched<T>(running: Promise<T>) {
  const w = { running, isSettled: false };
  const settle = () => void (w.isSettled = true);
  void running.then(settle, settle);
  return w;
}

/** A run under `op-fix25`, its call held, left at the host's stop by the drain after a broken pipe. */
async function drained(label: string) {
  const clock = steppedClock();
  const cw = composedWorld(label, [answer("Done")], { production: {}, clock });
  const e = await cw.start();
  const held = cw.holdRequest();
  const [w, t] = [writer(), triggers()];
  const io = { ...ioOf(w, clock), triggers: t.source };
  const running = runHeadless(instrumented(e.engine, true).engine, ARGV, stdin(PROMPT), io);
  await held.reached;
  t.fire("pipe");
  expect((await running).exitCode).toBe(141);
  const run = w.records().find((r) => r.kind === "receipt")?.runId as string;
  return { cw, clock, run };
}

describe("a drained run's next invocation, started at once on a new engine", () => {
  it.each([
    ["run wait", waitFor, ["runs/get", "runs/subscribe", "runs/events"]],
    ["its own run sent again", () => ARGV, ["runs/start", "runs/subscribe", "runs/events"]],
  ] as const)(
    "%s observes the sweep's resumption to the run's end and exits 0, and sends no resume (AC1)",
    async (_, words, methods) => {
      const { cw, clock, run } = await drained("swept-resumed");
      const h = instrumented((await cw.start()).engine, true);
      const w = writer();
      const result = await runHeadless(h.engine, words(run), stdin(PROMPT), ioOf(w, clock));
      const life = kinds(w.records()).filter((k) => k.startsWith("ledger.run."));
      expect(life.slice(-3)).toEqual([
        "ledger.run.suspended",
        "ledger.run.resumed",
        "ledger.run.completed",
      ]);
      expect(result).toMatchObject({
        runId: run,
        observed: "completed",
        terminal: { kind: "completed", reason: "answered" },
        exitCode: 0,
      });
      expect([...new Set(h.methods())]).toEqual(methods);
    },
    120_000,
  );

  it("exits 7 once the sweep has ended without resuming the run, and not before, nothing appended (AC2)", async () => {
    const { cw, clock, run } = await drained("swept-refused");
    // This engine's `run` binding refuses every launch, so its sweep resumes nothing.
    const why = contracts.refusal("not_admitted", "this engine drives no run", ["run"]);
    const refuse = () => {
      throw new contracts.RefusedError("fix25", why);
    };
    const e = await captured(cw.world, { clock, run: refuse }, CONFIG);
    const ref = { scope: e.engine.scope, run } as unknown as contracts.RunRef;
    const before = await recordsOf(e, ref);
    const end = gate();
    const swept = Promise.all([e.engine.swept, end.shut]).then(() => undefined);
    const w = writer();
    const engine = { ...instrumented(e.engine).engine, swept };
    const waiting = watched(runHeadless(engine, waitFor(run), {}, ioOf(w, clock)));
    await until(() => kinds(w.records()).includes("ledger.run.suspended"));
    await turns();
    expect(waiting.isSettled).toBe(false);
    end.open();
    const { observed, exitCode } = await waiting.running;
    expect([observed, exitCode]).toEqual(["suspended", 7]);
    expect(await recordsOf(e, ref)).toEqual(before);
  }, 120_000);
});

const STARTED = event(1, "ledger.run.started");
/** The suspension at `seq` the host's stop left, over `waits`. */
const stopped = (seq: number, waits: readonly object[] = []) =>
  event(seq, "ledger.run.suspended", { waits, driverStop: "host_shutdown" });
/** The two records a resumed run ends with, after `seq`. */
const resumed = (seq: number) => [
  event(seq + 1, "ledger.run.resumed"),
  event(seq + 2, "ledger.run.completed", COMPLETED),
];
/** A `run wait` on the fixture run of `events`, `visible` of them at first, its sweep's end held. */
function waited(
  events: readonly contracts.EventEnvelope[],
  visible: number,
  o: { readonly more?: Record<string, object>; readonly argv?: string[] } = {},
) {
  const end = gate();
  const f = fixtureRun(events, visible, [], o.more, end.shut);
  const [w, t] = [writer(), triggers()];
  /** Runs the wait over `io`, stdout by default the writer's own. */
  const start = (stdout = (text: string) => w.io.stdout(text)) => {
    const io = { ...ioOf(w), stdout, triggers: t.source };
    return watched(runHeadless(f.engine, [...waitFor(RUN.run), ...(o.argv ?? [])], {}, io));
  };
  const sent = (method: string) => f.requests.filter((r) => r.method === method);
  return { end, f, w, t, start, sent };
}

describe("where the wait stops while the sweep is held, and at its end", () => {
  it("ends at a running head once the sweep has ended: a resume that exited recording nothing (AC2)", async () => {
    const x = waited([STARTED, stopped(2), ...resumed(2)], 2);
    const waiting = x.start();
    await turns();
    // One read of the suspended head, however long the sweep takes.
    expect([waiting.isSettled, x.f.reads()]).toEqual([false, 1]);
    x.f.reveal(3, true);
    await turns();
    expect([waiting.isSettled, x.f.reads()]).toEqual([false, 2]);
    x.end.open();
    await turns();
    expect([waiting.isSettled, x.f.reads()]).toEqual([true, 3]);
    const { observed, exitCode } = await waiting.running;
    expect([observed, exitCode]).toEqual(["running", 7]);
  });

  it.each([
    ["a parked head", "ledger.run.parked", {}, "parked"],
    [
      "a suspension with no driver stop",
      "ledger.run.suspended",
      { waits: [{ id: "w-1", source: { kind: "timer" } }] },
      "suspended",
    ],
  ] as const)("ends at %s at once, as it did (AC3)", async (_, kind, payload, state) => {
    const waiting = waited([STARTED, event(2, kind, payload)], 2).start();
    await turns();
    expect(waiting.isSettled).toBe(true);
    const { observed, exitCode } = await waiting.running;
    expect([observed, exitCode]).toEqual([state, 7]);
  });

  it("ends at an expired --wait-ms with 7, nothing cancelled (AC3)", async () => {
    const x = waited([STARTED, stopped(2)], 2, { argv: ["--wait-ms", "5000"] });
    const waiting = x.start();
    await turns();
    expect(waiting.isSettled).toBe(false);
    await until(() => (x.t.ring(), waiting.isSettled));
    const { observed, exitCode } = await waiting.running;
    expect([observed, exitCode, x.sent("runs/cancel")]).toEqual(["suspended", 7, []]);
  });

  it("sends one cancel at SIGINT, which the engine may refuse, and exits 130 at the drain bound (AC3)", async () => {
    const refusal = { code: "run_limit_reached", reason: "one run is driven", path: ["run"] };
    const more = { "runs/cancel": { class: "refused-before-mutation", refusal } };
    const x = waited([STARTED, stopped(2)], 2, { more });
    const waiting = x.start();
    await turns();
    x.t.fire("SIGINT");
    await until(() => (x.t.ring(), waiting.isSettled));
    const { observed, exitCode } = await waiting.running;
    expect([observed, exitCode, x.sent("runs/cancel").length]).toEqual(["suspended", 130, 1]);
  });

  it("reads the records that come with the sweep's end: a completion, never 7 (AC4)", async () => {
    const x = waited([STARTED, stopped(2), ...resumed(2)], 2);
    const waiting = x.start();
    await turns();
    x.f.reveal(4);
    x.end.open();
    const { observed, exitCode } = await waiting.running;
    expect([observed, exitCode]).toEqual(["completed", 0]);
  });

  it("does so where both come while the page that ended at the suspension is still being written (AC4)", async () => {
    const steps = Array.from({ length: 29 }, (_, n) => event(n + 2));
    const x = waited([STARTED, ...steps, stopped(31), ...resumed(31)], 31);
    // Stdout is held from its tenth line on, so the queue fills inside the second and last page.
    let line = 0;
    const waiting = x.start((text) => {
      line += 1;
      if (line === 10) {
        x.w.hold();
      }
      return x.w.io.stdout(text);
    });
    await turns();
    expect([x.f.reads(), x.w.lines.length, waiting.isSettled]).toEqual([2, 9, false]);
    x.f.reveal(33);
    x.end.open();
    await turns();
    x.w.open();
    const { observed, exitCode } = await waiting.running;
    expect([observed, exitCode]).toEqual(["completed", 0]);
  });

  it("reads a running head on past the sweep's end where the client's own denial was accepted, by the frame it still awaited", async () => {
    const view = {
      ...APPROVAL_VIEW_VECTORS[0]?.view,
      approval: "ap-1",
      run: RUN,
      state: "pending",
    };
    const wait = { id: "approval-ap-1", source: { kind: "hitl_response", approval: "ap-1" } };
    const asked = event(2, "authority.approval.requested", { approval: "ap-1" });
    const more = {
      "approvals/list": { approvals: [view] },
      "approvals/answer": { class: "success", receipt: { replayed: false } },
    };
    const x = waited([STARTED, asked, stopped(3, [wait]), ...resumed(3)], 3, { more });
    const waiting = x.start();
    await turns();
    expect([waiting.isSettled, x.sent("approvals/answer").length]).toEqual([false, 1]);
    // The answer's takeover, committed as the sweep ends: the run is driven, and its end comes later.
    x.f.reveal(4);
    x.end.open();
    await turns();
    expect([waiting.isSettled, x.f.reads()]).toEqual([false, 2]);
    x.f.reveal(5, true);
    await turns();
    expect(waiting.isSettled).toBe(true);
    const { observed, exitCode } = await waiting.running;
    expect([observed, exitCode]).toEqual(["completed", 0]);
  });
});
