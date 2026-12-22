import "../no-network.js";
// T101b's per-run and per-job checks (AC1, AC2; ADR-411) through T101's run path at fixture, on T44's
// recorded exchanges with egress denied and the fake key (T101's `lv01-fixture-support.ts`). The real
// scan and census are composed outside `test/legs/` (`test/lv01-scan.test.ts`); here they are stubs.
import { describe, expect, it } from "vitest";
import { PRESENTATION_DESTINATION } from "../../src/index.js";
import type { ByteScan } from "./evidence.js";
import { type Lv01Job, runLv01Job } from "./lv01.js";
import {
  type Answer,
  type Exporter,
  HOST_01B,
  afterJobChecks,
  afterRunChecks,
  destinationsOf,
  entered,
  ownerExport,
} from "./lv01-checks.js";
import { fixtureDeps } from "./lv01-fixture-support.js";

const JOB: Lv01Job = { case: "ts-07-large-output", runs: 3, kind: "full" };
const refused = (code: string): Promise<Answer> =>
  Promise.resolve({
    kind: "result",
    value: { class: "refused-before-mutation", refusal: { code } },
  });
const CLEAN: ByteScan = {
  read: { paths: 1, store: 1, records: 1, blobs: 1 },
  found: [],
  vacuous: [],
  missed: [],
};
const NONE: ByteScan = { read: { census: 1 }, found: [], vacuous: [], missed: [] };
/** `job` through T101's run path with the per-run checks, `wrap` over the owner's exports. */
async function checked(job: Lv01Job, wrap?: (real: Exporter) => Exporter) {
  const f = fixtureDeps(job);
  const runs = afterRunChecks(wrap ? { export: wrap(ownerExport) } : {});
  const r = await runLv01Job(job, f.deps, { afterRun: runs.afterRun }).result;
  return { r, runs };
}

describe("the per-run checks (T101b, AC1)", () => {
  it("runs HOST-01b and FIX.4 after every run: a typed refusal, references only, plaintext under its decision, one principal", async () => {
    const { r, runs } = await checked(JOB);
    expect([r.record?.outcome, r.record?.steps]).toEqual(["completed", 3]);
    expect(runs.cells.map((c) => [c.replicate, c.condition, c.outcome, c.why])).toEqual(
      [1, 2, 3].map((n) => [n, "HOST-01b", "observed", []]),
    );
    const trials = r.report?.ok ? r.report.value.trials : [];
    expect(runs.owners.map((o) => [o.replicate, o.scoring, o.why])).toEqual(
      trials.map((t) => [t.identity.replicate, t.scoring.run.run, []]),
    );
    expect(HOST_01B.expected).not.toBe("forbidden");
  }, 120_000);

  it("stops the job at a forbidden answer to the owner, and never reads it as HOST-01b's outcome", async () => {
    const { r, runs } = await checked(JOB, () => () => refused("forbidden"));
    expect([r.record?.outcome === "completed", r.record?.steps]).toEqual([false, 1]);
    expect(runs.cells.map((c) => [c.outcome, c.why[0]])).toEqual([
      ["failed", "answered forbidden"],
    ]);
  }, 120_000);

  it("counts plaintext delivered only under a recorded decision its answer names", async () => {
    const forged: Answer = {
      kind: "result",
      value: {
        class: "success",
        receipt: {
          result: {
            delivery: "plaintext",
            items: 1,
            decision: {
              stream: { kind: "run", ref: {} } as never,
              seq: 1,
              hash: `sha256:${"0".repeat(64)}`,
            },
          },
        },
      },
    };
    const job = { ...JOB, runs: 1 };
    const { runs } = await checked(
      job,
      (real) => (e, p) =>
        p.destination === PRESENTATION_DESTINATION && p.plaintext
          ? Promise.resolve(forged)
          : real(e, p),
    );
    expect(runs.cells.map((c) => [c.outcome, c.why])).toEqual([
      ["failed", ["plaintext left under no recorded decision the answer names"]],
    ]);
  }, 120_000);
});

describe("the per-job checks (T101b, AC2)", () => {
  it("names each broker destination by its binding's host, and a planted one beyond the provider's fails", () => {
    const bound = {
      kind: "secrets.bindings.bound",
      payload: {
        bindings: [
          { id: "b1", destination: { origin: "https://api.anthropic.com" } },
          { id: "b2", destination: { origin: "https://elsewhere.example:8443" } },
        ],
      },
    };
    const decided = (binding?: string) => ({
      kind: "egress.request.decided",
      payload: binding ? { binding } : {},
    });
    const rs = [bound, decided("b1"), decided("b2"), decided("b1"), decided()] as never;
    const hosts = destinationsOf(rs);
    expect(hosts).toEqual(["api.anthropic.com", "elsewhere.example", "(unnamed)"]);
    expect(entered(CLEAN, NONE, hosts, ["api.anthropic.com"]).found).toEqual([
      "destination elsewhere.example",
      "destination (unnamed)",
    ]);
    expect(entered(CLEAN, NONE, ["api.anthropic.com"], ["api.anthropic.com"]).found).toEqual([]);
    expect(entered(CLEAN, NONE, [], []).found).toEqual([]);
  });

  it("enters every pass of the job's store, the census and the checker, and a pass not run is vacuous", async () => {
    const { r } = await checked({ ...JOB, runs: 1 });
    const { records: _dropped, ...three } = CLEAN.read;
    const census: ByteScan = {
      read: { census: 2 },
      found: ["Ldg row 1 store: pattern x"],
      vacuous: [],
      missed: [],
    };
    const all = afterJobChecks({ scan: () => CLEAN, census: () => NONE, hosts: [] });
    const short = afterJobChecks({
      scan: () => ({ ...CLEAN, read: three }),
      census: () => census,
      hosts: [],
    });
    await all.afterJob(r);
    await short.afterJob(r);
    const [a, s] = [all.jobs[0], short.jobs[0]];
    expect([a?.violations, a?.destinations, a?.scan.found, a?.scan.vacuous]).toEqual([
      [],
      [],
      [],
      [],
    ]);
    expect(Object.keys(a?.scan.read ?? {}).sort()).toEqual([
      "blobs",
      "census",
      "paths",
      "records",
      "store",
    ]);
    expect([s?.scan.found, s?.scan.vacuous]).toEqual([
      ["census Ldg row 1 store: pattern x"],
      ["records"],
    ]);
    expect(a?.store).toBeDefined();
  }, 120_000);
});
