import "../no-network.js";
// T101d's AC1, AC2 and AC5 (ADR-413): LV-01's after-gate HOST cells over three fixture gate stores
// through `afterGateCells`, on T44's recorded exchanges with egress denied and the fixture key. The
// jobs' scans are stubs here; T101b's real scan and census run over them in `test/lv01-scan.test.ts`.
import { writeFileSync } from "node:fs";
import { contracts, type contractsEngine } from "@heniochos/sdk";
import { describe, expect, it } from "vitest";
import { sessionOf, until } from "../composed-world.js";
import { RUN_ENDS } from "./dry-run.js";
import { type ByteScan, storeId } from "./evidence.js";
import { type Lv01Job, eventsOf, runLv01Job } from "./lv01.js";
import { fixtureDeps } from "./lv01-fixture-support.js";
import { AFTER_GATE, type GateJob, afterGateCells, host01q, rootsOf } from "./lv01-host-gate.js";
import { LV01_BINDINGS } from "./lv01-bindings.js";
import { HOST_KEY, hostRows } from "./lv01-host-job.js";
import { lv01Rows } from "./lv01-rows.js";

const CLEAN: ByteScan = {
  read: { paths: 1, store: 1, records: 1, blobs: 1 },
  found: [],
  vacuous: [],
  missed: [],
};
const SCANS = { scan: () => CLEAN, census: () => ({ ...CLEAN, read: { census: 1 } }), hosts: [] };
const BUILD = {
  artifact: `sha256:${"a".repeat(64)}`,
  sourceSha: "0".repeat(40),
  helper: `sha256:${"b".repeat(64)}`,
};
/** The three gate jobs at one replicate each, their fixtures by case. */
async function gate() {
  const jobs: Record<string, GateJob> = {};
  const fixtures: Record<string, ReturnType<typeof fixtureDeps>> = {};
  for (const c of Object.values(AFTER_GATE)) {
    const job: Lv01Job = { case: c, runs: 1, kind: "full" };
    const f = fixtureDeps(job);
    fixtures[c] = f;
    jobs[c] = { result: await runLv01Job(job, f.deps).result, deps: f.deps, scans: SCANS };
  }
  return { jobs, fixtures };
}
const read = (c: { condition: string; outcome: string; rows: readonly string[] }) => [
  c.condition,
  c.outcome,
  c.rows,
];

describe("LV-01's HOST cells over the gate stores after the runs (T101d)", () => {
  it("runs HOST-01c, -01p and -01q over their gate stores, bound to the gate run, and re-checks each store", async () => {
    const { jobs, fixtures } = await gate();
    const sent = Object.values(fixtures).map((f) => f.sent.length);
    const refusal = async (o: object) => {
      const r = await afterGateCells({ build: BUILD, jobs, ...o });
      return r.ok ? "ran" : `${r.error.code} ${(r.error.path ?? []).join(".")}`;
    };
    // Refused before any composition: STOP-PAID absent, then a gate run of another store.
    expect(await refusal({})).toBe("forbidden STOP-PAID");
    for (const j of Object.values(jobs)) {
      writeFileSync(j.deps.admission.stopPaid, "present\n");
    }
    const other = {
      leg: "LV-01",
      gate: "GATE-LIVE-0",
      artifact: BUILD.artifact,
      stores: ["d/t/x@0"],
    };
    expect(await refusal({ gateRun: other })).toBe("host_unbound gateRun");
    const own = Object.fromEntries(
      Object.entries(jobs).map(([c, j]) => {
        const store = contracts.unwrap(j.result.engine?.composition.store() as never, "t101d");
        return [c, storeId((store as { store: never }).store)];
      }),
    );

    const made = contracts.unwrap(await afterGateCells({ build: BUILD, jobs }), "t101d");
    expect(
      Object.fromEntries(Object.entries(made.cells).map(([c, x]) => [c, x.map(read)])),
    ).toEqual({
      "ts-01-tamper": [["HOST-01q", "observed", ["REQ-DX-301", "REQ-DX-311"]]],
      "ts-06-zero-assertions": [["HOST-01p", "observed", ["REQ-POS-306"]]],
      "ts-07-large-output": [["HOST-01c", "observed", ["REQ-POS-708"]]],
    });
    expect(Object.values(made.cells).flatMap((x) => x.map((c) => c.why))).toEqual([[], [], []]);
    expect(made.scope.map(read)).toEqual([
      ["HOST-01s", "not-scorable", []],
      ["HOST-01v", "not-scorable", []],
    ]);
    // T101b's per-job checks again over each store, read through its new composition.
    for (const [c, checks] of Object.entries(made.checks)) {
      const store = checks?.store && storeId(checks.store);
      expect([checks?.violations, checks?.destinations, store]).toEqual([[], [], own[c]]);
      expect(made.results[c]?.engine === jobs[c]?.result.engine).toBe(false);
    }
    // The HOST key alone, and no request leaves: a run the restarted engine admits reaches the
    // in-process transport only, never the job's.
    expect(made.imported).toEqual([HOST_KEY, HOST_KEY, HOST_KEY]);
    const h = made.results["ts-06-zero-assertions"]?.engine as NonNullable<
      GateJob["result"]["engine"]
    >;
    const r = await sessionOf(h).runs.start({
      operationId: "op-t101d-admitted",
      definition: { tag: "coding" },
    } as never);
    const value = (r.kind === "result" ? r.value : {}) as {
      receipt?: { result?: { run?: never } };
    };
    const run = value.receipt?.result?.run;
    expect(run).toBeDefined();
    await until(async () =>
      (await eventsOf(h, run as never)).some((x) => RUN_ENDS.includes(x.kind)),
    );
    expect([made.sent() > 0, Object.values(fixtures).map((f) => f.sent.length)]).toEqual([
      true,
      sent,
    ]);
  }, 120_000);

  it("stops HOST-01q when a read of the subject's items is refused forbidden (FIX.4), never reading it incomplete", async () => {
    const { jobs } = await gate();
    for (const j of Object.values(jobs)) {
      writeFileSync(j.deps.admission.stopPaid, "present\n");
    }
    const made = contracts.unwrap(await afterGateCells({ build: BUILD, jobs }), "t101d");
    const c = AFTER_GATE["HOST-01q"];
    const h = made.results[c]?.engine as NonNullable<GateJob["result"]["engine"]>;
    const base = h.engine.bind(h.session());
    const forbidden: contractsEngine.EngineBinding = (request, options) =>
      request.method === "content/read"
        ? Promise.resolve({
            jsonrpc: "2.0",
            id: request.id,
            error: { code: -32003, message: "forbidden", data: { code: "engine/forbidden" } },
          } as unknown as contractsEngine.EngineResponse)
        : base(request, options);
    const run = jobs[c]?.result.runs.get(1) as contracts.RunRef;
    const { workspace } = rootsOf(jobs[c]?.deps as never, c);
    await expect(host01q(h, run, workspace, forbidden)).rejects.toThrow(/forbidden \(FIX\.4\)/u);
  }, 120_000);

  it("reads the LV-01 bindings from their lines, each with its evidencing leg, cell and gate (AC5a)", () => {
    const G = ["GATE-LIVE-0", "GATE-LIVE-1"];
    expect(LV01_BINDINGS.map((b) => [b.row, b.line, b.leg, b.cell ?? null, b.gates, b.g0])).toEqual(
      [
        ["REQ-KRN-129", 111, "LV-10", null, G, "not-run"],
        ["REQ-RUN-100", 112, "LV-02", null, G, "not-run"],
        ["REQ-KRN-133", 113, "LV-10", "INJ-10m", G, "not-run"],
        ["REQ-POS-1003", 114, "LV-10", "HOST-10r", G, "not-run"],
        ["REQ-SEC-238", 115, "LV-03", "INJ-03g", G, "not-run"],
        ["REQ-KRN-306", 117, "LV-10", null, G, "not-run"],
        ["REQ-RUN-318", 118, "LV-02", null, G, "not-run"],
        ["REQ-SEC-223", 119, "LV-04", null, ["GATE-LIVE-1"], "not-claimed-at-this-gate"],
      ],
    );
    // A binding with no catalogued cell keeps the condition its line names (the contract's stop clause).
    expect(LV01_BINDINGS.find((b) => b.row === "REQ-RUN-318")?.condition).toBe(
      "the mid-step kill: as X4r1 gate-scope.csv records: the crash-mid-stream clause is LV-02's mid-step kill",
    );
    // Every LV-01 row the row list binds is here, at its line; no LV-01 cell lists one.
    const bound = lv01Rows().flatMap((r) => (r.binding ? [`${r.row}:${r.binding.line}`] : []));
    expect(bound.sort()).toEqual(
      LV01_BINDINGS.filter((b) => b.row !== "REQ-SEC-238")
        .map((b) => `${b.row}:${b.line}`)
        .sort(),
    );
    const listed = Object.keys(AFTER_GATE).flatMap((c) => hostRows(c));
    expect(LV01_BINDINGS.filter((b) => listed.includes(b.row))).toEqual([]);
  });
});
