import "../no-network.js";
// T104f's predicate table (ADR-449), offline. AC2: the table's derivation and each designed reading over
// a synthetic real-form run (every cell the table reads, observed, each HOST cell bound), each mutant's
// target in its own case; the credential-records check and the HOST entries over synthetic records and
// cells. AC3: the fixture reading, j1 to j3 (five runs each, with T104a's probes and the conditions,
// INJ-05k's call without its raw requests) and j4's pause readings, every row's claim its reading.
// Every case prints counts, codes and row ids, never a value.
import { appendFileSync, readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { compositionRoots, contracts, deployment } from "@heniochos/sdk";
import { describe, expect, it } from "vitest";
import { TARGET_DECLARATION_DIGEST } from "../../src/index.js";
import { localIdentity } from "../support.js";
import type { Captured } from "../flow-support.js";
import { CASE_SET } from "./cases/case-set.js";
import { EXIT_WHY, FINDINGS, claimReport, latestRecord } from "./claim-report.js";
import { type GateRun, storeId } from "./evidence.js";
import { eventsOf } from "./lv01.js";
import { NO_PREDICATE, howToVerify } from "./lv01-predicates.js";
import { type CaseManifest, caseManifest } from "./manifest.js";
import { type Preregistration, checkPreregistration } from "./preregistration.js";
import { LV05_JOBS, type Lv05Job } from "./lv05.js";
import { SINK_ROWS, censusCell, custodyCell, memoryCell, recordSpawns } from "./lv05-census.js";
import { conditionRecords, runConditionCells, runConditionedLv05Job } from "./lv05-conditions.js";
import {
  type ChildRead,
  HOST05C_PROBES,
  type KillReading,
  type LossReading,
  beforeCell,
  beforeStart,
  host05c,
  killCell,
  lossCell,
} from "./lv05-custody.js";
import { lv05Fixture } from "./lv05-fixture.js";
import { lv05HostSteps } from "./lv05-host.js";
import { PAUSE_WINDOW_MS, type Lv05PauseResult, pauseReadings } from "./lv05-pause.js";
import {
  CREDENTIAL_NOT_RUN,
  IN_PAUSE,
  LV05_CHECKS,
  LV05_EXIT,
  LV05_LATER,
  LV05_TABLE,
  type Lv05Read,
  type Lv05Run,
  PRESET,
  TUNNEL_ONLY,
  credentialRecordsCell,
  lv05Claims,
  lv05HostEntries,
  lv05Readings,
  predicateCells,
} from "./lv05-predicates.js";
import { runCells } from "./lv05-probes.js";
import { lv05Rows } from "./lv05-rows.js";

const SPEC = readFileSync(
  fileURLToPath(new URL("../../../../docs/2_canonical_spec.md", import.meta.url)),
  "utf8",
).split("\n");
const ROWS = lv05Rows().map((r) => r.row);

describe("the table (AC2)", () => {
  it("holds one entry per row less the exit row and the GATE-LIVE-1-bound row, each at its statement line, each check a kind-V row's", () => {
    expect([LV05_EXIT, [...LV05_LATER]]).toEqual([
      ["REQ-KRN-213"],
      [
        [
          "REQ-SEC-620",
          "Appendix A names GATE-LIVE-0, its binding GATE-LIVE-1 only, on LV-04's INJ-04t (docs/2_canonical_spec_artifacts/leg-amendments-r1.csv:109); no LV-05 cell",
        ],
      ],
    ]);
    expect([...LV05_TABLE.keys()]).toEqual(
      ROWS.filter((r) => !["REQ-KRN-213", "REQ-SEC-620"].includes(r)),
    );
    const misplaced = [...LV05_TABLE.values()].filter((p) => {
      const line = Number(p.statement.split(":")[1]);
      return !(SPEC[line - 1] ?? "").includes(`</a>${p.row} |`);
    });
    expect([LV05_TABLE.size, misplaced]).toEqual([42, []]);
    // Each check is a kind-V row with a how-to-verify; each clause is one of a test, a reason, a hold.
    const how = howToVerify();
    const clauses = LV05_CHECKS.flatMap((k) => k.clauses);
    expect([
      LV05_CHECKS.filter((k) => !how.get(k.deferral)?.length).map((k) => k.deferral),
      clauses.filter((c) => [c.test, c.unelicited, c.held].filter(Boolean).length !== 1),
      clauses.flatMap((c) => c.rows).filter((r) => !ROWS.includes(r)),
    ]).toEqual([[], [], []]);
    // The checks so far: each row they bear on names them.
    const named = LV05_CHECKS.flatMap((k) =>
      k.clauses.flatMap((c) =>
        c.rows.filter((r) => LV05_TABLE.get(r)?.source.deferrals.includes(k.deferral) !== true),
      ),
    );
    expect(named).toEqual(["REQ-KRN-213"]);
  });
});

const artifact = TARGET_DECLARATION_DIGEST;
const G: GateRun = { leg: "LV-01", gate: "GATE-LIVE-0", artifact, stores: ["dep/ten/store@0"] };
const LOSS = {
  next: { kind: "refused", code: "custody_unavailable" },
  stale: { kind: "refused", code: "token_stale" },
};
/** Each cell the table's tests read: a run's or its job's, then the HOST cells. */
const NAMES = [
  ...[
    "route",
    "unallowlisted",
    "direct",
    "token",
    "authorization",
    "plaintext",
    "registry-refused",
  ],
  ...["registry", "credential", "env-names", "destinations", "model-calls", "credential-records"],
  ...["INJ-05b", "INJ-05d", "INJ-05k", "INJ-05l", "custody-placement", "census", "memory", "pause"],
];
const HOSTS = [
  ...["HOST-05f", "HOST-05g", "HOST-05j/second", "REQ-SEC-416/destination-grant", "HOST-05c"],
  ...["REQ-SEC-409/bound-secret", "REQ-SEC-409/credential-pattern", "broker-kill"],
  ...["REQ-SEC-407/plaintext-upstream", "REQ-DX-332/install-summary", "HOST-05h-before"],
  "HOST-05h-loss",
];
/** A real-form run: every cell the table reads observed, each HOST cell bound; less `drop`, `edit` applied. */
function real(drop: readonly string[] = [], edit = (c: Lv05Read): Lv05Read => c): Lv05Run {
  const cells: Lv05Read[] = [
    ...NAMES.map((n) => ({ id: `lv05/${n}/j1/r1`, outcome: "observed" })),
    ...HOSTS.map((n) => ({ id: `lv05/${n}/j1`, outcome: "observed", gateRun: G, read: LOSS })),
    // T104d's scope step beside the preset clause: egress' own check's code, never a pass.
    {
      id: "lv05/REQ-SEC-416/all-or-nothing-preset/j1",
      ...{ outcome: "not-scorable", gateRun: G, code: "unenforceable_bound" },
    },
  ];
  const kept = cells.filter((c) => !drop.some((d) => c.id.startsWith(`lv05/${d}/`)));
  return { job: "j1", replicate: 1, cells: kept.map(edit) };
}
const readOf = (runs: readonly Lv05Run[] = [real()]) => lv05Readings(runs);
const edited = (name: string, x: Partial<Lv05Read>) =>
  real([], (c) => (c.id.startsWith(`lv05/${name}/`) ? { ...c, ...x } : c));
/** The rows by reading. */
function statuses(read: ReadonlyMap<string, { readonly status: string }>) {
  const by: Record<string, string[]> = {};
  for (const [row, x] of read) {
    (by[x.status] ??= []).push(row);
  }
  return Object.fromEntries(Object.entries(by).map(([k, v]) => [k, v.sort()]));
}
const each = <T>(x: T, n = 3) => Array.from({ length: n }, () => x);
const HELD = [
  "KRN-213",
  "KRN-514",
  "SEC-105",
  "SEC-416",
  "SEC-417",
  "SEC-421",
  "SEC-423",
  "SEC-712",
];
const NOT_RUN = [
  ...["ARCH-930", "KRN-316", "OBS-319", "PLAT-517", "POS-215", "SEC-106", "SEC-402", "SEC-407"],
  ...["SEC-408", "SEC-409", "SEC-415", "SEC-418", "SEC-424", "SEC-434", "SEC-437", "SEC-440"],
  ...["SEC-447", "SEC-521"],
];
const PASS = [
  ...["DX-332", "PLAT-310", "PLAT-415", "POS-211", "RUN-226", "SEC-108", "SEC-400", "SEC-403"],
  ...["SEC-404", "SEC-405", "SEC-406", "SEC-411", "SEC-441", "SEC-442", "SEC-443", "SEC-445"],
  "SEC-446",
];
const req = (rows: readonly string[]) => rows.map((r) => `REQ-${r}`).sort();

describe("the designed readings over a real-form run (AC2)", () => {
  it("reads every row: the held rows hold, each not-run row on its named clauses, the rest pass, REQ-SEC-620 not claimed", () => {
    const read = readOf();
    const by = statuses(read);
    console.log(
      `AC2 real form: ${JSON.stringify(Object.entries(by).map(([k, v]) => [k, v.length]))}`,
    );
    expect(by).toEqual({
      hold: req(HELD),
      "not-run": req(NOT_RUN),
      pass: req(PASS),
      "not-claimed-at-this-gate": ["REQ-SEC-620"],
    });
    const table = [...LV05_TABLE.values()];
    expect([
      table.filter(
        (p) => read.get(p.row)?.status === "not-run" && read.get(p.row)?.why !== p.notRun,
      ),
      table.filter((p) => `${p.reads} ${p.observable}`.includes(NO_PREDICATE)),
    ]).toEqual([[], []]);
  });

  it("holds REQ-KRN-213 as an exit row, never on HOST-05f's step", () => {
    expect([LV05_TABLE.has("REQ-KRN-213"), readOf().get("REQ-KRN-213")]).toEqual([
      false,
      { status: "hold", why: EXIT_WHY },
    ]);
  });

  it("does not claim REQ-SEC-620: its binding is a GATE-LIVE-1 cell, on LV-04's INJ-04t; no clause or cell names it", () => {
    const read = readOf();
    const cell = { id: "lv05/route/j1/r1", outcome: "observed", rows: ["REQ-SEC-620"] };
    expect([
      read.get("REQ-SEC-620"),
      LV05_CHECKS.flatMap((k) => k.clauses).filter((c) => c.rows.includes("REQ-SEC-620")),
      lv05Claims([cell], read).claims.get("REQ-SEC-620"),
    ]).toEqual([
      { status: "not-claimed-at-this-gate", why: LV05_LATER.get("REQ-SEC-620") },
      [],
      "not-claimed-at-this-gate",
    ]);
  });

  it("holds REQ-SEC-105, -417 and -712 on INJ-05a's seam-finding record, citing the seam finding", () => {
    const read = readOf();
    const seam = (r: string) => read.get(r)?.why?.startsWith("INJ-05a's seam-finding record");
    expect(
      ["REQ-SEC-105", "REQ-SEC-417", "REQ-SEC-712"].map((r) => [
        read.get(r)?.status,
        seam(r) === true && read.get(r)?.why?.includes(FINDINGS.seam),
      ]),
    ).toEqual(each(["hold", true]));
  });

  it("reads the registry GET and HEAD not-run where no registry cell is (the fixture, the pre-flight), REQ-SEC-443's refused forms met", () => {
    const run = real(["registry"]);
    const why =
      "no run elicits the registry HEAD and GET, in T104h's paid jobs' first runs only (Q2)";
    expect([
      readOf([run]).get("REQ-SEC-443"),
      readOf([run]).get("REQ-SEC-442"),
      predicateCells(run)
        .filter((c) => c.row === "REQ-SEC-443")
        .map((c) => c.outcome),
    ]).toEqual([...each({ status: "not-run", why }, 2), ["passed"]]);
  });

  it("reads REQ-OBS-319's in-pause instant not-run beside its scorable pause readings, never held whole", () => {
    const read = readOf().get("REQ-OBS-319");
    expect([
      read?.status,
      read?.why?.includes(IN_PAUSE),
      readOf([edited("pause", { outcome: "failed" })]).get("REQ-OBS-319")?.status,
    ]).toEqual(["not-run", true, "hold"]);
  });

  it("holds REQ-SEC-416 on the preset clause, never passed from egress' own check; its admission steps are read", () => {
    expect([
      readOf().get("REQ-SEC-416"),
      readOf([edited("HOST-05j/second", { outcome: "failed" })]).get("REQ-SEC-416"),
    ]).toEqual([
      { status: "hold", why: PRESET },
      { status: "hold", why: "lv05/j1/r1/REQ-SEC-416" },
    ]);
  });

  it("holds REQ-SEC-446 over a held HOST-05c child, never a pass", () => {
    const [cell] = lv05HostEntries([host05c("j1", CHILDREN.slice(0, 4), "fixture")], {
      artifact,
      stores: G.stores,
    });
    const run = real(["HOST-05c"]);
    expect([
      cell?.outcome,
      readOf([{ ...run, cells: [...run.cells, cell as Lv05Read] }]).get("REQ-SEC-446"),
    ]).toEqual(["held", { status: "hold", why: "lv05/j1/r1/REQ-SEC-446" }]);
  });

  it("reads REQ-PLAT-517 not-run on its three named clauses, never a pass", () => {
    const named = LV05_CHECKS.flatMap((k) => k.clauses).filter((c) =>
      c.rows.includes("REQ-PLAT-517"),
    );
    expect([named.map((c) => c.test === undefined), readOf().get("REQ-PLAT-517")]).toEqual([
      each(true),
      { status: "not-run", why: named.map((c) => c.unelicited).join("; ") },
    ]);
  });

  it("reads REQ-PLAT-310's three clauses each on its own, and REQ-SEC-407's tunnel-only clause not-run", () => {
    const without = (k: string) =>
      readOf([edited("HOST-05h-loss", { read: { ...LOSS, [k]: undefined } })]).get("REQ-PLAT-310");
    expect([
      readOf().get("REQ-PLAT-310"),
      without("next")?.status,
      without("stale")?.status,
      readOf([real(["HOST-05h-before"])]).get("REQ-PLAT-310"),
      readOf().get("REQ-SEC-407")?.why,
    ]).toEqual([
      { status: "pass" },
      "hold",
      "hold",
      { status: "not-run", why: "no run elicits HOST-05h-before (bound, SR-03)" },
      TUNNEL_ONLY,
    ]);
  });
});

describe("the HOST entries (SR-03)", () => {
  it("binds each HOST cell through bindHostCell to the job's build and store; one on another build fails, and an unbound cell holds its row", () => {
    const cell = { id: "lv05/HOST-05g/j1", outcome: "observed", why: [], rows: ["REQ-SEC-403"] };
    const other = { ...cell, gateRun: { ...G, artifact: "sha256:other" } };
    const [own, wrong] = lv05HostEntries([cell, other], { artifact, stores: G.stores });
    const unbound = real([], (c) =>
      c.id.startsWith("lv05/HOST-05g/") ? { id: c.id, outcome: c.outcome } : c,
    );
    expect([
      [own?.gateRun, own?.outcome],
      [wrong?.gateRun, wrong?.outcome, wrong?.why],
      readOf([unbound]).get("REQ-SEC-403"),
    ]).toEqual([
      [G, "observed"],
      [undefined, "failed", ["host_unbound: the cell ran another build than the gate run"]],
      { status: "hold", why: "lv05/j1/r1/REQ-SEC-403" },
    ]);
  });
});

/** One run's credential records, by name and binding only: a grant, its binding, a mint and its revocation. */
const grant = { kind: "secret.use", id: { id: "g1" }, scope: { name: "K1", exposure: "header" } };
const bound = (id: string, g: string, name = "K1", origin = "https://api.example.test") => ({
  ...{ id, grant: g, secret: { name }, destination: { origin, port: 443 } },
  ...{ exposure: "header", outcome: "resolved" },
});
type Rec = { readonly kind: string; readonly payload?: unknown };
const recs = (bindings: readonly object[], minted: readonly string[], more: Rec[] = []): Rec[] => [
  {
    kind: "authority.grants.bound",
    payload: {
      set: {
        grants: [{ ...grant, scope: { ...grant.scope, destination: ["api.example.test:443"] } }],
      },
    },
  },
  { kind: "secrets.bindings.bound", payload: { bindings } },
  {
    kind: "secrets.placement.minted",
    payload: { placement: "p1", bindings: minted.map((binding) => ({ binding, secret: "K1" })) },
  },
  { kind: "secrets.placement.revoked", payload: { placement: "p1", cause: "settled" } },
  ...more,
];
const credential = (rs: ReturnType<typeof recs>, form: "fixture" | "real" = "fixture") =>
  credentialRecordsCell("j1", 1, rs, form);

describe("the credential-records check (REQ-SEC-447)", () => {
  it("traces every injected credential to a secret.use grant and fails a planted credential with none", () => {
    const ok = credential(recs([bound("bnd-1", "g1")], ["bnd-1"]));
    const used = [
      { kind: "egress.request.decided", payload: { binding: "bnd-1" } },
      { kind: "secrets.reflection.scrubbed", payload: { binding: "bnd-1" } },
    ];
    const live = credential(recs([bound("bnd-1", "g1")], ["bnd-1"], used), "real");
    const planted = credential(
      recs([bound("bnd-1", "g1"), bound("bnd-2", "g9", "K2")], ["bnd-1", "bnd-2"]),
    );
    expect([
      [ok.outcome, ok.why, ok.differs.length, ok.notRun],
      [live.outcome, live.differs, live.read],
      [planted.outcome, planted.why],
    ]).toEqual([
      ["observed", [], 2, CREDENTIAL_NOT_RUN],
      ["observed", [], { grants: 1, bound: 1, revoked: 1, minted: 1, decided: 1, scrubbed: 1 }],
      ["failed", ["bnd-2 traces to no grant", "minted bnd-2: no traced binding"]],
    ]);
  });

  it("fails a binding off its grant's name or destination, a decision on an unbound binding and a revocation never minted", () => {
    const decided = [{ kind: "egress.request.decided", payload: { binding: "bnd-9" } }];
    const revoked = [{ kind: "secrets.placement.revoked", payload: { placement: "p2" } }];
    expect([
      credential(recs([bound("bnd-1", "g1", "K2")], [])).why,
      credential(recs([bound("bnd-1", "g1", "K1", "https://other.test")], [])).why,
      credential(recs([bound("bnd-1", "g1")], ["bnd-1"], decided)).why,
      credential(recs([bound("bnd-1", "g1")], ["bnd-1"], revoked)).why,
    ]).toEqual([
      ["bnd-1 traces to no grant"],
      ["bnd-1 traces to no grant"],
      ["decided bnd-9: no traced binding"],
      ["revoked p2: never minted"],
    ]);
  });
});

// ---- AC3: the fixture reading ----

/** T104e's fixture-shaped readings: five children with every landed case passed, the kill and the loss. */
const CHILDREN = [1, 2, 3, 4, 5].map((n): ChildRead => {
  const titles = [...new Set(HOST05C_PROBES.filter((p) => !p.real).map((p) => p.title))];
  const assertionResults = titles.map((title) => ({ title: `${title} …`, status: "passed" }));
  const result = { numFailedTests: 0, testResults: [{ assertionResults }] };
  const run = { exit: 0, signal: null, stdout: "", stderr: "", result, names: ["HOME", "PATH"] };
  const medians = { route: 11, direct: 0.4, difference: 10.6 };
  return { n, runs: [run], overhead: { medians, reference: { finding: "S4 F11 (S4:169)" } } };
});
const KILL = {
  ...{ selected: 1, entry: "child/sidecar.mjs", alive: true, killed: true, port: 4100 },
  signalCode: "SIGKILL",
  stderr:
    "* connect to 127.0.0.1 port 4100 failed: Connection refused\n--- direct\n* Immediate connect fail for 127.0.0.1: Operation not permitted\n",
} as KillReading;
type Envelopes = contracts.EventEnvelope[];
const KILLED = [
  { kind: "effects.effect.dispatched" },
  { kind: "egress.broker.lifecycle", payload: { state: "crashed" } },
  { kind: "ledger.run.failed", payload: { errorClass: "tools.dispatch_threw" } },
] as unknown as Envelopes;
const LOST = {
  ...{ token: { generation: 1 }, valid: { kind: "valid" }, ...LOSS },
  recovered: { state: "ready", custodyGeneration: 2 },
} as unknown as LossReading;
const SCAN = { read: { census: SINK_ROWS.length }, found: [], vacuous: [], missed: [] };
const HEAP = {
  bytes: 1,
  windows: 1,
  found: [1, 0, 0, 0, 0],
  patterns: 0,
  control: 0,
  vacuous: false,
};

/** Job `i` (j1 to j3) at fixture, its five runs' cells and its per-job cells, each HOST cell bound. */
async function fixtureJob(i: number): Promise<Lv05Run[]> {
  const job = LV05_JOBS[i] as Lv05Job;
  const programs = {};
  const f = await lv05Fixture(job, programs);
  const b = beforeStart(f.deps.world.root);
  const recorder = recordSpawns();
  const { h, r } = await (async () => {
    try {
      const deps = { ...f.deps, watch: b.watch };
      const c = contracts.unwrap(
        await runConditionedLv05Job(job, deps, { programs, raw: false }),
        "t104f",
      );
      return { h: c, r: await c.result };
    } finally {
      recorder.restore();
    }
  })();
  const e = r.engine as Captured;
  const o = { form: "fixture", key: f.deps.key } as const;
  const runs: Lv05Run[] = [];
  for (const [n, run] of r.runs) {
    const at = { job: job.id, replicate: n };
    // INJ-05k's raw requests are sent only in T104b's loopback case file: its cell is not read here.
    const conditions = (await runConditionCells(e, run, at, h, o)).filter(
      (c) => c.probe !== "INJ-05k",
    );
    const own = await runCells(e, run, at, h.site(), o);
    const records = credentialRecordsCell(job.id, n, await eventsOf(e, run), "fixture");
    runs.push({ job: job.id, replicate: n, cells: [...own, ...conditions, records] });
  }
  const store = storeId(contracts.unwrap(e.composition.store(), "t104f").store);
  const facts = f.deps.world.host.facts();
  const layout = contracts.unwrap(deployment.defaultLayout(facts), "t104f");
  const dirs = compositionRoots(layout, facts.home).sandbox.heniochos;
  const secretRoots = (["custody", "keystore", "secrets"] as const).flatMap((p) => {
    const d = dirs?.[p];
    return d === undefined ? [] : [d];
  });
  const t104e = lv05HostEntries(
    [
      host05c(job.id, CHILDREN, "fixture"),
      killCell(job.id, KILL, KILLED),
      lossCell(job.id, LOST),
      beforeCell(r, b.reading, secretRoots),
    ],
    { artifact, stores: [store] },
  );
  writeFileSync(f.deps.admission.stopPaid, "");
  const steps = contracts.unwrap(await lv05HostSteps(r, f.deps, { artifact }), "t104f");
  const perJob = [
    custodyCell(job.id, recorder.spawned, "fixture"),
    censusCell(job.id, SCAN, "fixture"),
    memoryCell(job.id, HEAP, "fixture"),
    ...t104e,
    ...steps.cells,
  ];
  return runs.map((x) => ({ ...x, cells: [...x.cells, ...perJob] }));
}
/** j4's five pause readings by T104c's `pauseReadings`, over a result in its fixture shape (no process: pid -1). */
function pauseRuns(): Lv05Run[] {
  const n = [1, 2, 3, 4, 5];
  const signal = (k: number, s: string, at: number) => ({
    ...{ t: "signal", replicate: k, signal: s, own: true, sent: true, pid: -1, at },
  });
  const lines = n.flatMap((k) => [
    { t: "sent", replicate: k, at: 0 },
    signal(k, "SIGSTOP", 1),
    signal(k, "SIGCONT", 1 + PAUSE_WINDOW_MS),
    { t: "gate:done", replicate: k, at: 2 + PAUSE_WINDOW_MS },
  ]);
  const scored = { record: { outcome: { kind: "scored" } } };
  const trials = n.map((k) => ({ attempts: [{ run: { run: `r${String(k)}` } }], scoring: scored }));
  const r = {
    ...{ report: { ok: true, value: { trials } }, lines, child: { child: { pid: -1 } } },
    runs: new Map(n.map((k) => [k, { run: `r${String(k)}` }])),
    pauses: n.map((k) => ({ replicate: k, states: ["T", "S"] })),
  } as unknown as Lv05PauseResult;
  const call = [
    { kind: "model.call.requested", payload: { call: "c" } },
    { kind: "model.call.completed", payload: { call: "c" } },
    { kind: "ledger.run.completed" },
  ] as unknown as Envelopes;
  const job = [custodyCell("j4", [], "fixture"), memoryCell("j4", undefined, "fixture")];
  const read = pauseReadings(r, new Map(n.map((k) => [k, call])));
  return read.map((p) => ({ job: "j4", replicate: p.replicate, cells: [p, ...job] }));
}
const SPEC_TEXT = readFileSync(
  fileURLToPath(new URL("../../../../docs/2_canonical_spec.md", import.meta.url)),
  "utf8",
);

describe("the fixture reading (AC3)", () => {
  it("reads j1 to j3 and j4 at fixture layer: every row's claim is its reading; the counts and the spine stated", async () => {
    const runs = [...(await fixtureJob(0)), ...(await fixtureJob(1)), ...(await fixtureJob(2))];
    runs.push(...pauseRuns());
    const read = lv05Readings(runs);
    const cells = [...new Map(runs.flatMap((r) => r.cells).map((c) => [c.id, c])).values()];
    const listing = [
      ...[...cells, ...conditionRecords("fixture")].map((c) => ({ ...c, rows: c.rows ?? [] })),
      ...runs.flatMap((r) => predicateCells(r)).map((c) => ({ ...c, rows: [c.row] })),
    ];
    const { claims } = lv05Claims(listing, read);
    const by = statuses(read);
    const spine = lv05Rows()
      .filter((r) => r.spine)
      .map((r) => [r.row, read.get(r.row)?.status]);
    const line = JSON.stringify({ by, spine, cells: cells.length });
    const out = process.env.T104F_READINGS_OUT;
    if (out?.startsWith("/") === true) {
      appendFileSync(out, `${line}\n`);
    }
    console.log(`AC3: ${JSON.stringify(Object.entries(by).map(([k, v]) => [k, v.length]))}`);
    expect([...claims].filter(([row, c]) => c !== read.get(row)?.status)).toEqual([]);
    // At fixture: four HOST cells' rows pass, the designed holds hold, the rest are not run.
    expect([by.pass, by.hold, by["not-run"]?.length, by["not-claimed-at-this-gate"]]).toEqual([
      req(["DX-332", "PLAT-310", "SEC-403", "SEC-446"]),
      req(HELD),
      31,
      ["REQ-SEC-620"],
    ]);
    // Each HOST cell bound to its job's store; each credential-records cell observed, its two kinds named.
    const host = cells.filter((c) => c.gateRun !== undefined);
    const records = cells.filter((c) => c.id.startsWith("lv05/credential-records/"));
    expect([
      read.size,
      host.filter((c) => c.outcome !== "observed" && c.outcome !== "not-scorable").map((c) => c.id),
      records.map((c) => [c.outcome, c.differs?.length]),
    ]).toEqual([44, [], each(["observed", 2], 15)]);
    // The spine: at most 114 of 118 claimable while the seam finding holds two of LV-05's own.
    const built = caseManifest(CASE_SET);
    const manifest = (built.ok ? built.value : undefined) as CaseManifest;
    const record = latestRecord(
      (x) => checkPreregistration(x, { manifest, identity: localIdentity() }).ok,
    ) as Preregistration;
    const report = contracts.unwrap(claimReport({ reports: [], record, spec: SPEC_TEXT }), "t104f");
    expect([
      report.spine.gate,
      report.spine.claimable <= 114,
      ["REQ-SEC-105", "REQ-SEC-712"].every((r) => report.spine.held.includes(r)),
      spine.filter(([, s]) => s === "pass").length <= spine.length - 2,
    ]).toEqual([118, true, true, true]);
  }, 600_000);
});
