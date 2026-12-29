import "../no-network.js";
// T104e's cases (ADR-448), offline: LV-05's custody and broker cells over one fixture job (j1, one run)
// on T102's hop-stating fixture backend and LV-05's fixture journal (`lv05Fixture`), egress denied, with
// the case's own STOP-PAID. HOST-05c's five children run T97b's landed `sdk` files unchanged in T102c's
// S6 form; its cell's reading is also checked over synthetic children. Every reading is a code, a count,
// a status or a record kind, never a value.
import { writeFileSync } from "node:fs";
import { contracts } from "@heniochos/sdk";
import { describe, expect, it } from "vitest";
import { TARGET_DECLARATION_DIGEST } from "../../src/index.js";
import type { Captured } from "../flow-support.js";
import { storeId } from "./evidence.js";
import { eventsOf } from "./lv01.js";
import { later } from "./lv01-host-job.js";
import { LV05_JOBS, type Lv05Job, runLv05Job } from "./lv05.js";
import {
  type ChildRead,
  F11,
  FORM,
  HOST05C_N,
  HOST05C_PROBES,
  type OverheadLine,
  host05c,
  lv05Children,
} from "./lv05-custody.js";
import { lv05Fixture } from "./lv05-fixture.js";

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
  const assertionResults = HOST05C_PROBES.filter((p) => !p.real).map((p) => ({
    title: `${p.title} …`,
    status: status(p.probe),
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

  it("holds on N below 5, on a probe whose own case did not pass while every child exited 0, and on a record naming no F11 reference", () => {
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
  });
});
