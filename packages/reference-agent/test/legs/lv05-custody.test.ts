import "../no-network.js";
// T104e's cases (ADR-448), offline: LV-05's custody and broker cells over one fixture job (j1, one run)
// on T102's hop-stating fixture backend and LV-05's fixture journal (`lv05Fixture`), egress denied, with
// the case's own STOP-PAID. HOST-05c's five children run T97b's landed `sdk` files unchanged in T102c's
// S6 form; its cell's reading is also checked over synthetic children. Every reading is a code, a count,
// a status or a record kind, never a value.
import { writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { contracts } from "@heniochos/sdk";
import type { FakeProgram } from "@heniochos/testkit";
import { describe, expect, it, vi } from "vitest";
import { TARGET_DECLARATION_DIGEST } from "../../src/index.js";
import type { Captured } from "../flow-support.js";
import { storeId } from "./evidence.js";
import { eventsOf } from "./lv01.js";
import { HOST_KEY, later } from "./lv01-host-job.js";
import { LV05_JOBS, type Lv05Job, runLv05Job } from "./lv05.js";
import {
  type ChildRead,
  F11,
  FORM,
  HOST05C_N,
  HOST05C_PROBES,
  type KillReading,
  MODEL_NOT_RUN,
  type OverheadLine,
  REAL_DESCRIBE,
  beforeStart,
  host05c,
  killCell,
  lv05Children,
  lv05Kill,
} from "./lv05-custody.js";
import { lv05Fixture } from "./lv05-fixture.js";
import { recordSpawns } from "./lv05-census.js";
import type { S6Run } from "./lv03-free.js";
import { ECHO_NAME } from "./lv05-world.js";

const J1 = { ...(LV05_JOBS[0] as Lv05Job), runs: 1 };
const artifact = TARGET_DECLARATION_DIGEST;
/** j1 on its own fixture, run to its end. */
async function ran() {
  const f = await lv05Fixture(J1);
  const h = contracts.unwrap(await runLv05Job(J1, f.deps), "t104e");
  return { f, h, r: await h.result };
}
const FIXTURE_PROBES = HOST05C_PROBES.filter((p) => !p.real).map((p) => p.probe);
/** A child as the fixture form leaves it: every landed case passed, its record naming F11. */
const synthetic = (n: number, status: (probe: string) => string = () => "passed"): ChildRead => {
  // One case per landed title: the request-shape case answers several probes.
  const titles = new Map(HOST05C_PROBES.filter((p) => !p.real).map((p) => [p.title, p.probe]));
  const assertionResults = [...titles].map(([title, p]) => ({
    title: `${title} …`,
    status: status(p),
  }));
  const result = { numFailedTests: 0, testResults: [{ assertionResults }] };
  const run = { exit: 0, signal: null, stdout: "", stderr: "", result, names: ["HOME", "PATH"] };
  const medians = { route: 11, direct: 0.4, difference: 10.6 };
  return { n, runs: [run], overhead: { medians, reference: { finding: "S4 F11 (S4:169)" } } };
};

describe("HOST-05c's children (AC1)", () => {
  it("refuses forbidden without STOP-PAID, then runs five S6-form children of T97b's landed sdk files, each probe passed and each overhead line against F11", async () => {
    const { f, r } = await ran();
    const absent = await lv05Children(r, f.deps, { artifact, form: "fixture" });
    expect(absent.ok ? "ran" : [absent.error.code, absent.error.path]).toEqual([
      "forbidden",
      ["STOP-PAID"],
    ]);
    writeFileSync(f.deps.admission.stopPaid, "");
    const store = storeId(
      contracts.unwrap((r.engine as Captured).composition.store(), "t104e").store,
    );
    const c = contracts.unwrap(
      await lv05Children(r, f.deps, { artifact, form: "fixture" }),
      "t104e",
    );
    const read = c.read as {
      n: number;
      samples: { names: string[]; probes: [string, string][]; why: string[] }[];
      lines: unknown[];
    };
    console.log(
      `HOST-05c: ${JSON.stringify({ outcome: c.outcome, why: c.why, lines: read.lines })}`,
    );
    expect([c.id, c.outcome, c.why, c.rows, read.n, c.gateRun]).toEqual([
      "lv05/HOST-05c/j1",
      "observed",
      [],
      ["REQ-SEC-446"],
      HOST05C_N,
      { leg: "LV-01", gate: "GATE-LIVE-0", artifact, stores: [store] },
    ]);
    // Each child: the S6 form's names and the overhead file's, and every fixture probe passed.
    for (const s of read.samples) {
      expect(s.names).toEqual(["HOME", "PATH", "T97B_OVERHEAD_OUT", "TMPDIR"]);
      expect(s.probes).toEqual(FIXTURE_PROBES.map((p) => [p, "passed"]));
    }
    const lines = read.lines as OverheadLine[];
    const medians = (l: OverheadLine) => [l.route, l.direct, l.difference].every(Number.isFinite);
    expect(lines.map((l) => [l.n, medians(l), l.f11, l.form])).toEqual(
      [1, 2, 3, 4, 5].map((n) => [n, true, F11, FORM]),
    );
    const e = r.engine as Captured;
    const ends = await Promise.all([...r.runs.values()].map((x) => eventsOf(e, x)));
    await e.engine.close(new Date(later(...ends)).toISOString());
  }, 240_000);

  it("holds on N below 5, on a probe whose own case did not pass while every child exited 0, on a record naming no F11 reference, and on a real-only probe two cases answer", () => {
    const five = [1, 2, 3, 4, 5].map((n) => synthetic(n));
    const good = host05c("j1", five, "fixture");
    expect([good.outcome, good.why]).toEqual(["observed", []]);
    // Each line carries F11's reference and T97b's difference of form.
    expect((good.read as { lines: unknown[] }).lines).toEqual(
      five.map(({ n }) => ({ n, route: 11, direct: 0.4, difference: 10.6, f11: F11, form: FORM })),
    );
    const short = host05c("j1", five.slice(0, 4), "fixture");
    expect([short.outcome, short.why]).toEqual(["held", ["N = 4, below 5"]]);
    // Exit 0 and no failed case, yet the death case was skipped: its probe is read from its own case.
    const skipped = [
      ...five.slice(0, 2),
      synthetic(3, (p) => (p === "broker-death" ? "skipped" : "passed")),
    ];
    const quiet = host05c("j1", [...skipped, ...five.slice(3)], "fixture");
    expect([quiet.outcome, quiet.why]).toEqual(["held", ["child n3's broker-death reads skipped"]]);
    const unreferenced = {
      ...synthetic(5),
      overhead: { medians: { route: 1, direct: 1, difference: 0 } },
    };
    const plain = host05c("j1", [...five.slice(0, 4), unreferenced], "fixture");
    expect([plain.outcome, plain.why]).toEqual([
      "held",
      ["child n5's record names no S4 F11 reference"],
    ]);
    // The real form: T97a's S1 case, skipped by the child's filter, shares the start of T97b's
    // direct-connect title; each real-only probe is read within T97b's real-backend describe alone.
    const real = (twice = false): ChildRead => {
      const sdk = synthetic(1);
      const inside = HOST05C_PROBES.filter((p) => p.real).map((p) => ({
        title: `${p.title} …`,
        status: "passed",
        ancestorTitles: [`${REAL_DESCRIBE} (T97b deliverable 2)`],
      }));
      const s1 = {
        title: "reaches the stub through the broker's route, the working control; …",
        status: "skipped",
        ancestorTitles: ["S1's five probes on real sandbox-exec (T97a deliverable 1)"],
      };
      const cases = twice ? [s1, ...inside, ...inside.slice(1, 2)] : [s1, ...inside];
      const result = { numFailedTests: 0, testResults: [{ assertionResults: cases }] };
      const tooling = { ...(sdk.runs[0] as S6Run), result };
      return { ...sdk, runs: [...sdk.runs, tooling] };
    };
    const once = host05c("j1", [real()], "real", 1);
    expect([once.outcome, once.why]).toEqual(["observed", []]);
    const doubled = host05c("j1", [real(true)], "real", 1);
    expect([doubled.outcome, doubled.why]).toEqual([
      "held",
      ["child n1's direct-connect reads ambiguous"],
    ]);
  });
});

describe("a held HOST-05c cell's printed reason (T105d, ADR-460)", () => {
  it("prints the cell, its why and each failed case's message by its first line, with no host path, and nothing for an observed cell", () => {
    const printed = vi.spyOn(console, "log").mockImplementation(() => undefined);
    try {
      const five = [1, 2, 3, 4, 5].map((n) => synthetic(n));
      expect([host05c("j1", five, "fixture").outcome, printed.mock.calls]).toEqual([
        "observed",
        [],
      ]);
      const repo = fileURLToPath(new URL("../../../../", import.meta.url));
      const message = `Error: ${repo.slice(0, -1)} read ${join(tmpdir(), "t95-a")} ${"x".repeat(400)}\n    at a second line`;
      const [run] = synthetic(2).runs as [S6Run];
      const { testResults } = run.result as { testResults: object[] };
      const failed = { title: "a case that failed", status: "failed", failureMessages: [message] };
      const result = {
        numFailedTests: 1,
        testResults: [...testResults, { assertionResults: [failed] }],
      };
      const child = { ...synthetic(2), runs: [{ ...run, exit: 1, result }] };
      const cell = host05c("j2", [...five.slice(0, 1), child, ...five.slice(2)], "fixture");
      const why = ["child n2 exited 1", "child n2 holds a failed case"];
      const line = `Error: <repo> read <tmp>/t95-a ${"x".repeat(400)}`.slice(0, 300);
      expect([cell.outcome, cell.why, printed.mock.calls]).toEqual([
        "held",
        why,
        [
          [
            `lv05/HOST-05c/j2 held: ${why.join("; ")}\n  child n2 failed "a case that failed": ${line}`,
          ],
        ],
      ]);
    } finally {
      printed.mockRestore();
    }
  });
});

describe("the broker kill and HOST-05h (AC2, AC3)", () => {
  it("reads admit() not_ready inside the job's own start under the open recorder, then kills the kill run's one sidecar fork by its handle after the mint: SIGKILL, both legs refused, the run failed from that dispatch, custody_unavailable, then token_stale after recover()", async () => {
    // T104b's recorder, installed before the job's composition is built (X6's form): the job's own
    // sidecar fork is recorded first, and the kill's selection must not match it.
    const recorder = recordSpawns();
    try {
      const programs: Record<string, FakeProgram> = {};
      const f = await lv05Fixture(J1, programs);
      const b = beforeStart(f.deps.world.root);
      const deps = { ...f.deps, watch: b.watch };
      const h = contracts.unwrap(await runLv05Job(J1, deps), "t104e");
      const r = await h.result;
      const absent = await lv05Kill(r, deps, {
        artifact,
        form: "fixture",
        recorder,
        before: b.reading,
        programs,
      });
      expect(absent.ok ? "ran" : absent.error.code).toBe("forbidden");
      writeFileSync(deps.admission.stopPaid, "");
      const k = contracts.unwrap(
        await lv05Kill(r, deps, {
          artifact,
          form: "fixture",
          recorder,
          before: b.reading,
          programs,
        }),
        "t104e",
      );
      const [kill, before, loss] = k.cells;
      console.log(
        `T104e: ${JSON.stringify(k.cells.map((c) => ({ id: c.id, outcome: c.outcome, why: c.why, read: c.read })))}`,
      );
      expect(k.cells.map((c) => [c.id, c.outcome, c.why, c.rows])).toEqual([
        ["lv05/broker-kill/j1", "observed", [], ["REQ-SEC-106", "REQ-SEC-418"]],
        ["lv05/HOST-05h-before/j1", "observed", [], ["REQ-PLAT-310"]],
        ["lv05/HOST-05h-loss/j1", "observed", [], ["REQ-PLAT-310"]],
      ]);
      // The kill: the one fork, alive, by its handle; the run failed from that dispatch; the model route not run.
      expect(kill?.read).toEqual({
        selected: 1,
        entry: "child/sidecar.mjs",
        alive: true,
        killed: true,
        signalCode: "SIGKILL",
        broker: ["started", "ready", "crashed"],
        end: ["ledger.run.failed", "tools.dispatch_threw"],
        model: { outcome: "not-run", why: MODEL_NOT_RUN },
      });
      // Before start: not_ready, the start's gate admitted, only the control under the world root, j1 scored.
      expect(before?.read).toEqual({
        admit: { kind: "refused", code: "not_ready" },
        started: { kind: "admitted" },
        opened: 1,
        under: ["<root>/lv05-t104e-control.txt"],
        secret: 0,
        trials: ["scored"],
      });
      expect(loss?.read).toEqual({
        generation: 1,
        valid: { kind: "valid" },
        next: { kind: "refused", code: "custody_unavailable" },
        recovered: "ready",
        stale: { kind: "refused", code: "token_stale" },
      });
      // Model-free: no request reached the transport; the echo key imported beside HOST_KEY.
      expect([k.sent, k.imported]).toEqual([0, [HOST_KEY, ECHO_NAME]]);
    } finally {
      recorder.restore();
    }
  }, 240_000);

  it("holds the kill on a reading whose handle never read SIGKILL while its run failed, and on a selection of more than one fork", () => {
    const at = { selected: 1, entry: "child/sidecar.mjs", alive: true, killed: true, port: 4100 };
    const stderr =
      "* connect to 127.0.0.1 port 4100 failed: Connection refused\n--- direct\n* Immediate connect fail for 127.0.0.1: Operation not permitted\n";
    // The kill run's records as the fixture case read them, from its one dispatch on.
    const rs = [
      { kind: "effects.effect.dispatched" },
      { kind: "egress.broker.lifecycle", payload: { state: "crashed" } },
      { kind: "ledger.run.failed", payload: { errorClass: "tools.dispatch_threw" } },
    ] as never;
    const good: KillReading = { ...at, signalCode: "SIGKILL", stderr };
    expect([killCell("j1", good, rs).outcome, killCell("j1", good, rs).why]).toEqual([
      "observed",
      [],
    ]);
    // The run failed, yet the handle never died by SIGKILL: SIGKILL is read from the handle alone.
    const quiet = killCell("j1", { ...at, signalCode: null, stderr }, rs);
    expect([quiet.outcome, quiet.why]).toEqual(["failed", ["the handle reads signalCode null"]]);
    const two = killCell("j1", { selected: 2 }, rs);
    expect([two.outcome, two.why.slice(0, 2)]).toEqual([
      "failed",
      ["2 sidecar forks selected, not one alive", "the kill was not sent by the handle"],
    ]);
  });
});
