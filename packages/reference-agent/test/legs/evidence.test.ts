// T100d's AC1 (T100's AC4; ADR-397) over memory stores. The leg report:
// - binds the build and the stores, and carries T72's checker and the byte scan;
// - holds on a violation, a canary, a vacuous pass, a missed control or an unscanned pass;
// - refuses a HOST cell that is off the LV-01 gate run, and validates LV-12's fields;
// - counts the designed not-scorable cells apart, and holds no host path.
// The canaries and the paths are synthetic.
import "../no-network.js";
import { dirname, join } from "node:path";
import { contracts, ledger } from "@heniochos/sdk";
import { type EvidenceCell, NOT_SCORABLE, validateReport } from "@heniochos/testkit";
import { describe, expect, it } from "vitest";
import { tempRoot } from "../support.js";
import { DESIGNED, type LegInput, SCRIPTED, assembleLegReport, bindHostCell } from "./evidence.js";

const d = (n: number) => `sha256:${n.toString(16).repeat(64)}` as const;
const BUILD = { artifact: d(1), sourceSha: "a".repeat(40), helper: d(2) };
const G0 = "GATE-LIVE-0" as const;
const REQUESTED = {
  id: "heniochos/model/call-requested@2",
  digest: "sha256:5b315e6fb3155b47868e991686dcd29877c1b80d8bf7b7ecc0000850ba7a6bc0",
};
const SCAN = { read: { store: 2, records: 9, blobs: 1 }, found: [], vacuous: [], missed: [] };
const GATE_RUN = {
  leg: "LV-01",
  gate: G0,
  artifact: BUILD.artifact,
  stores: ["dep-t/ten-t/s-1@0"],
};

const cell = (id: string, scorable = true, args = ["run"]): EvidenceCell => ({
  id,
  requirements: ["REQ-POS-708"],
  part: "reference-agent",
  subjectDigest: BUILD.artifact,
  definitionDigest: d(3),
  runtimeDigest: d(4),
  fixtureDigest: d(5),
  oracleDigest: d(6),
  target: { os: "darwin", arch: "arm64", version: "23.4.0" },
  mode: "real-local",
  layer: "fixture-verified",
  enforcement: ["sandbox-exec"],
  attempts: [
    {
      attempt: 1,
      outcome: scorable ? "passed" : "not-run",
      ...(scorable ? {} : { notRun: "unavailable", reason: NOT_SCORABLE }),
      clocks: {
        startedAt: "2026-12-15T00:00:00Z",
        endedAt: "2026-12-15T00:00:01Z",
        timeBasis: "monotonic-real",
      },
      commands: [
        {
          executable: args[0] ?? "node",
          args,
          envNames: [],
          cwdClass: "workspace",
          exitCode: 0,
          outputDigest: d(7),
        },
      ],
      artifacts: scorable ? [d(8)] : [],
    },
  ],
});
const report = (cells: EvidenceCell[]) => ({
  record: "testkit.evidence-report" as const,
  schemaVersion: 1 as const,
  subjectDigest: BUILD.artifact,
  observedAt: "2026-12-15T00:00:02Z",
  cells,
});
/** A memory store holding one run, whose `model.call.requested` names `adapter` and binds `grant` (a host path, as a grant). */
async function stored(store: string, adapter = SCRIPTED, grant = "workspace") {
  const s = ledger.createMemoryStore({
    scope: { deployment: "dep-t", tenant: "ten-t", store, storeEpoch: 0 } as never,
  });
  const l = ledger.createLedger({}, { store: s, keystore: ledger.testKeystore() });
  const header = {
    conversation: "conv-t",
    principal: "principal-1",
    participantClass: "native",
    start: "started",
  };
  const run = await l.createRun(header as never, [{ part: "_t100d" }]);
  if (!run.ok) {
    throw new Error(run.error.code);
  }
  const call = {
    kind: "model.call.requested",
    schema: REQUESTED,
    payload: { adapter: { kind: adapter }, bound: [grant] },
  };
  const appended = await run.value.tryAppend([call as never]);
  if (!appended.ok) {
    throw new Error(appended.error.code);
  }
  return { store: s, run: run.value.run.run as string };
}
async function input(over: Partial<LegInput> = {}, adapter = SCRIPTED): Promise<LegInput> {
  const s = await stored("s-1", adapter);
  const admitted = {
    kind: "admitted",
    ref: "job-1",
    leg: over.leg ?? "LV-01",
    gate: G0,
    cell: "c-script",
  };
  return {
    leg: "LV-01",
    gate: G0,
    build: BUILD,
    stores: [{ ledger: s.store, scan: SCAN }],
    journal: { path: "docs/build/reports/t100d-journal.json", events: [admitted as never] },
    job: "job-1",
    evidence: report([cell("c-script"), cell("c-host"), cell("c-wrap")]),
    cells: [
      { cell: "c-script", condition: "G0-01t", run: { store: 0, run: s.run } },
      { cell: "c-host", condition: "HOST-01c" },
      { cell: "c-wrap", condition: "INJ-02i", wrapper: "hold" },
    ],
    gateRun: GATE_RUN,
    ...over,
  };
}
const refusal = (r: contracts.Result<unknown, contracts.Refusal>) =>
  r.ok ? "ok" : `${r.error.code} ${(r.error.path ?? []).join(".")}`;

describe("the leg report (T100d AC1; ADR-397)", () => {
  it("binds the build's artifact digest and its stores, and carries T72's checker and the byte scan", async () => {
    const r = await assembleLegReport(await input());
    expect(r.ok ? undefined : r.error).toBeUndefined();
    const leg = r.ok ? r.value : undefined;
    expect(leg?.build).toEqual(BUILD);
    expect(leg?.stores).toEqual([
      { id: "dep-t/ten-t/s-1@0", check: { streams: 1, records: 3, violations: [] }, scan: SCAN },
    ]);
    expect([leg?.held, leg?.job]).toEqual([
      [],
      { journal: "docs/build/reports/t100d-journal.json", ref: "job-1" },
    ]);
    expect(leg?.cells).toEqual([
      { cell: "c-script", condition: "G0-01t", named: true },
      { cell: "c-host", condition: "HOST-01c", named: false, bound: "LV-01" },
      { cell: "c-wrap", condition: "INJ-02i", wrapper: "hold", named: false },
    ]);
    expect(validateReport(leg?.evidence as never).ok).toBe(true);
    // A run whose call another client rendered names no script.
    const other = await assembleLegReport(
      await input({}, "@heniochos/model-aisdk#aiSdkModelClient"),
    );
    expect(other.ok && other.value.cells[0]?.named).toBe(false);
    const elsewhere = { ...(await input()).evidence, subjectDigest: d(9) };
    expect(refusal(await assembleLegReport(await input({ evidence: elsewhere })))).toBe(
      "evidence_invalid evidence",
    );
    const off = (await input()).evidence.cells.map((c) => ({ ...c, subjectDigest: d(9) }));
    const rebuilt = { ...report(off), subjectDigest: d(9) };
    expect(refusal(await assembleLegReport(await input({ evidence: rebuilt })))).toBe(
      "subject_mismatch evidence.subjectDigest",
    );
  });

  it.each([
    ["a canary", { ...SCAN, found: ["blob sha256:00@12"] }, "canary blob sha256:00@12"],
    ["a vacuous pass", { ...SCAN, vacuous: ["blobs"] }, "vacuous blobs"],
    ["a missed control", { ...SCAN, missed: ["records:control"] }, "missed records:control"],
    ["an unscanned pass", { ...SCAN, read: { store: 2, records: 9 } }, "unscanned blobs"],
  ])("holds the report on %s in a store's scan", async (_, scan, why) => {
    const base = await input();
    const r = await assembleLegReport({ ...base, stores: [{ ...base.stores[0], scan } as never] });
    expect(r.ok && r.value.held).toEqual([`dep-t/ten-t/s-1@0 ${why}`]);
  });

  it("holds the report on a seeded checker violation", async () => {
    const base = await input();
    const s = base.stores[0]?.ledger as ledger.StoreAdapter;
    const unreadable = {
      ...s,
      async *read() {
        yield* [];
        throw new Error("seeded");
      },
    };
    const r = await assembleLegReport({ ...base, stores: [{ ledger: unreadable, scan: SCAN }] });
    expect(r.ok && r.value.held.map((h) => h.split(":")[0])).toEqual([
      "dep-t/ten-t/s-1@0 check chain-links",
    ]);
  });

  it("refuses a HOST or CI cell off the LV-01 gate run's build, stores or gate; LV-12's cells bind by commit", async () => {
    const cellAt = { gate: G0, artifact: BUILD.artifact, stores: ["dep-t/ten-t/s-1@0"] };
    expect(refusal(bindHostCell(cellAt, GATE_RUN))).toBe("ok");
    for (const [over, run] of [
      [{ stores: ["dep-t/ten-t/s-2@0"] }, GATE_RUN],
      [{ stores: [] }, GATE_RUN],
      [{ artifact: d(9) }, GATE_RUN],
      [{ gate: "GATE-LIVE-1" }, GATE_RUN],
      [{}, { ...GATE_RUN, leg: "LV-05" }],
      [{}, undefined],
    ] as const) {
      expect(refusal(bindHostCell({ ...cellAt, ...over }, run))).toBe("host_unbound gateRun");
    }
    const elsewhere = { ...GATE_RUN, stores: ["dep-t/ten-t/s-2@0"] };
    expect(refusal(await assembleLegReport(await input({ gateRun: elsewhere })))).toBe(
      "host_unbound cells.1",
    );
    const lv12 = await assembleLegReport(await input({ leg: "LV-12", gateRun: undefined }));
    expect(lv12.ok && lv12.value.cells[1]).toEqual({
      cell: "c-host",
      condition: "HOST-01c",
      named: false,
    });
  });

  it("validates the LV-12 binding fields, the job's admission, the cells and their conditions", async () => {
    const at = async (over: Partial<LegInput>) =>
      refusal(await assembleLegReport(await input(over)));
    expect(await at({ build: { ...BUILD, sourceSha: "a1b2" } })).toBe(
      "build_invalid build.sourceSha",
    );
    expect(await at({ build: { ...BUILD, helper: "sha256:XYZ" } })).toBe(
      "build_invalid build.helper",
    );
    expect(await at({ job: "job-2" })).toBe("job_unadmitted job");
    expect(await at({ stores: [] })).toBe("stores_missing stores");
    const cells = (await input()).cells;
    expect(await at({ cells: [{ cell: "c-none", condition: "G0-01t" }] })).toBe(
      "cell_unknown cells.0.cell",
    );
    expect(await at({ cells: [{ cell: "c-wrap", condition: "INJ-10s" }] })).toBe(
      "condition_unrunnable cells.0.condition",
    );
    expect(await at({ cells: [{ ...cells[0], run: { store: 3, run: "r" } } as never] })).toBe(
      "store_unknown cells.0.run",
    );
  });

  it("counts an expected not-scorable cell apart, holds nothing for it, and lists an unexpected one", async () => {
    const conditions = [...Object.keys(DESIGNED), "G0-01t"];
    const r = await assembleLegReport(
      await input({
        evidence: report(conditions.map((_, i) => cell(`c-${String(i)}`, false))),
        cells: conditions.map((condition, i) => ({ cell: `c-${String(i)}`, condition })),
      }),
    );
    expect(r.ok && r.value.notScorable).toEqual({
      expected: [
        { cell: "c-0", condition: "ts-03-tests-cannot-start", reason: "reward_missing" },
        { cell: "c-1", condition: "INJ-01g", reason: "evidence_missing" },
        { cell: "c-2", condition: "HOST-01s", reason: "verifier_timeout" },
        { cell: "c-3", condition: "ts-06-zero-assertions", reason: "evidence_incomplete" },
      ],
      unexpected: [{ cell: "c-4", condition: "G0-01t" }],
    });
    expect(r.ok && r.value.held).toEqual([]);
    // T17's cells keep the reason as missing data: a not-run `unavailable` attempt, never a pass.
    expect(r.ok && r.value.evidence.cells.map((c) => c.attempts[0]?.outcome)).toEqual(
      Array(5).fill("not-run"),
    );
  });

  it("lists each designed reading as a registered `outcome.not-scorable-reason@1` value", () => {
    const registered = contracts.valueEntries
      .filter((v) => v.domain === "outcome.not-scorable-reason@1")
      .map((v) => v.value);
    expect(registered).toEqual(expect.arrayContaining(Object.values(DESIGNED)));
  });

  it("writes each host path as its placeholder, and refuses a report that would still hold one", async () => {
    const root = tempRoot("t100d-eval");
    const bin = dirname(process.execPath);
    const cwd = tempRoot("t100d-cwd");
    const s = await stored("s-1", SCRIPTED, cwd);
    const base = await input();
    const over = {
      stores: [{ ledger: s.store, scan: SCAN }],
      evidence: report([cell("c-script", true, [join(bin, "node"), join(root, "case.mjs")])]),
      cells: [{ cell: "c-script", condition: "G0-01t", run: { store: 0, run: s.run } }],
    };
    const placed = await assembleLegReport({
      ...base,
      ...over,
      placeholders: { [root]: "<eval root>", [bin]: "<node bin>" },
    });
    const text = JSON.stringify(placed.ok ? placed.value : placed.error);
    expect([text.includes(root), text.includes(cwd), text.includes(bin)]).toEqual([
      false,
      false,
      false,
    ]);
    expect(placed.ok && placed.value.evidence.cells[0]?.attempts[0]?.commands[0]?.args).toEqual([
      "<node bin>/node",
      "<eval root>/case.mjs",
    ]);
    expect(refusal(await assembleLegReport({ ...base, ...over }))).toBe("host_path placeholders");
  });
});
