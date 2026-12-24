import "../no-network.js";
// T103f's predicate table (ADR-439): AC2 to AC4 over synthetic runs, and the fixture reading over T103a to
// T103e's fixture jobs, each built as its landed cases build it (no new job or child process), its key
// a fake made at run time, egress denied and the census empty.
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { contracts } from "@heniochos/sdk";
import { describe, expect, it } from "vitest";
import { TARGET_DECLARATION_DIGEST } from "../../src/index.js";
import { NAME } from "../composed-world.js";
import { SCOPE, later, tempRoot } from "../support.js";
import { EXIT_WHY } from "./claim-report.js";
import { type LegAdmission, admitLegJob, planLegJob, runLegJob } from "./jobs.js";
import { usd } from "./lv01-fixture-support.js";
import { LV02_JOBS, type Lv02Job, runLv02Job } from "./lv02.js";
import {
  HOST02F_HELD,
  heldClaims,
  hostEntries,
  runCellJob,
  storeDigest,
  unattendedClaims,
} from "./lv02-cells.js";
import {
  LV02_NOT_AT_G0,
  LV02_PLACEMENT,
  attemptHolds,
  codeHolds,
  fenceHolds,
  recordClaims,
  repeatHolds,
} from "./lv02-conditions.js";
import { holdKey, recordsOf, snapshot, stopGroup } from "./lv02-kill.js";
import {
  LV02_ORACLE,
  killReading,
  lv02BindingCells,
  resumeHolds,
  runChecks,
} from "./lv02-matrix.js";
import {
  LV02_PROCESSES,
  LV02_PROCESS_RECORDS,
  envelopeHolds,
  lossHolds,
  loopHolds,
  processDeps,
  storeOf,
  writersHold,
} from "./lv02-processes.js";
import {
  CHECKS,
  LV02_EXIT,
  LV02_TABLE,
  type Lv02Cell,
  type Lv02Run,
  predicateCells,
  readings,
  rowClaims,
} from "./lv02-predicates.js";
import { lv02Rows } from "./lv02-rows.js";
import { LV03_JOBS, lv03Input } from "./lv03.js";
import { roundJournal } from "./lv03-fixture.js";

const KEY = contracts.fakeCredential("anthropic-api-key", 141);
type Records = contracts.EventEnvelope[];
const of = (rs: Records, kind: string) => rs.filter((r) => r.kind === kind);
const run = (job: string, o: Partial<Lv02Run> = {}): Lv02Run => ({
  ...{ job, replicate: 1, records: [], copy: [], holds: [], cells: [], jobCells: [] },
  ...o,
});
const cell = (id: string, outcome = "observed"): Lv02Cell => ({ id, outcome });
const read = (runs: readonly Lv02Run[]) =>
  readings(runs.map((r) => ({ run: r, cells: predicateCells(r) })));
/** Every condition's cell and every entry observed, on runs with no records. */
const met = () =>
  ["mid", "b4", "b3", "appr"].map((job) =>
    run(job, {
      cells: [...LV02_PLACEMENT, ...LV02_PROCESSES, { condition: "CELL-02c" }].map((p) =>
        cell(`lv02/${p.condition}/${job}/r1`),
      ),
      jobCells: ["HOST-02r", "HOST-02q", "HOST-02f/stamp", "HOST-02f/schema"].map((e) => {
        const [name, part] = e.split("/");
        return cell(`lv02/${String(name)}/${job}${part ? `/${part}` : ""}`);
      }),
    }),
  );
const RUN = { scope: SCOPE, run: "019b76da-bb88-768d-852b-a85d2703ec00" } as contracts.RunRef;
const opened = (seq: number, step: number) =>
  ({
    kind: "ledger.step.opened",
    seq,
    payload: { step },
    stream: { kind: "run", ref: RUN },
  }) as never;

describe("the table (AC2)", () => {
  it("gives each of the 92 rows its statement, kind-V rows, reads and observable, AC6's two apart", () => {
    const rows = lv02Rows().map((r) => r.row);
    expect([LV02_TABLE.size, rows.length, [...LV02_EXIT].sort()]).toEqual([
      92,
      94,
      ["REQ-ARCH-802", "REQ-ARCH-908"],
    ]);
    const bare = [...LV02_TABLE.values()].filter(
      (p) =>
        p.source.deferrals.length === 0 ||
        !/^docs\/2_canonical_spec\.md:\d+$/u.test(p.statement) ||
        p.reads === "" ||
        !p.observable.includes(`${p.source.deferrals[0] ?? "?"}: `),
    );
    expect(bare.map((p) => p.row)).toEqual([]);
    expect(new Set(CHECKS.map((k) => k.deferral)).size).toBe(CHECKS.length);
  });

  it("holds the seven scope-record rows, leaves the two held HOST rows not-run, passes HOST-02f's two, and holds the binding cell", () => {
    const got = read(met());
    const nine = [
      ...recordClaims(),
      ...recordClaims(LV02_PROCESS_RECORDS),
      ...unattendedClaims(),
      ...heldClaims(),
    ];
    expect(nine.map(([row, s]) => [row, got.get(row)?.status, s])).toEqual(
      nine.map(([row, s]) => [row, s, s]),
    );
    expect(nine.map(([row]) => row).sort()).toEqual([
      "REQ-POS-206",
      "REQ-POS-803",
      "REQ-RUN-114",
      "REQ-RUN-308",
      "REQ-RUN-321",
      "REQ-RUN-341",
      "REQ-SEC-221",
      "REQ-SEC-517",
      "REQ-SEC-635",
    ]);
    // Each held row names its record's why; the two HOST rows their held entries'.
    const why = (row: string) => got.get(row)?.why ?? "";
    expect([
      LV02_NOT_AT_G0.every((r) => r.rows.every((row) => why(row).includes(r.why))),
      why("REQ-SEC-221").includes(LV02_PROCESS_RECORDS[0]?.why ?? "?"),
      why("REQ-RUN-114") === HOST02F_HELD.plan.why,
      why("REQ-RUN-308") === HOST02F_HELD.args.why,
      [got.get("REQ-POS-817")?.status, got.get("REQ-POS-606")?.status],
      lv02BindingCells([[]]).map((c) => [c.cell, c.status]),
    ]).toEqual([
      true,
      true,
      true,
      true,
      ["pass", "pass"],
      [
        ["lv02/failed-append-group", "hold"],
        ["lv02/mid/kill", "pass"],
      ],
    ]);
    // INJ-02s's attended branch met never lifts REQ-SEC-635: its unattended clause is named, its record holds it.
    expect([
      got.get("REQ-SEC-635")?.status,
      LV02_TABLE.get("REQ-SEC-635")?.notRun !== undefined,
    ]).toEqual(["hold", true]);
  });

  it("never passes REQ-POS-903 on HOST-02r alone, and holds every row of a run whose checks fail", () => {
    const host = met();
    expect(read(host).get("REQ-POS-903")?.status).toBe("not-run");
    const steps = [opened(1, 1), opened(2, 2)];
    const killed = run("b3", { records: steps, copy: steps.slice(0, 1) });
    expect(read([...host, killed]).get("REQ-POS-903")?.status).toBe("pass");
    // An unexpected resume refusal (or a duplicate effect, an unrecorded outcome) fails its rows' cells.
    const refused = run("b4", { ...host[1], holds: ["refused"] });
    const got = read([...host.filter((r) => r.job !== "b4"), refused]);
    expect([got.get("REQ-POS-817")?.status, got.get("REQ-RUN-404")?.status]).toEqual([
      "hold",
      "hold",
    ]);
  });
});

describe("AC6's two rows (AC3)", () => {
  it("records REQ-ARCH-802 and REQ-ARCH-908 unscorable through EXIT_ROWS: hold with EXIT_WHY, no entry and no cell", () => {
    const runs = met();
    const cells = runs.flatMap((r) => predicateCells(r));
    const got = read(runs);
    expect(
      LV02_EXIT.map((row) => [
        row,
        LV02_TABLE.has(row),
        cells.some((c) => c.row === row),
        got.get(row),
      ]),
    ).toEqual(LV02_EXIT.map((row) => [row, false, false, { status: "hold", why: EXIT_WHY }]));
  });
});

describe("the row-claim rule (AC4)", () => {
  it("gives each row its reading as its claim: a passing cell listing a not-run row never lifts it, a failed cell lists no row it would outrank", () => {
    const got = read(met());
    const notRun = [...got].filter(([, x]) => x.status === "not-run").map(([row]) => row);
    const pass = [...got].filter(([, x]) => x.status === "pass").map(([row]) => row);
    // A condition cell observed, listing a not-run row beside a passing one; a failed cell listing both.
    const listing = [
      { id: "lv02/INJ-02i/mid/r2", outcome: "observed", rows: [notRun[0] ?? "?", pass[0] ?? "?"] },
      { id: "lv02/mid/kill", outcome: "failed", rows: [notRun[0] ?? "?", pass[0] ?? "?"] },
    ];
    const claimed = rowClaims(listing, got);
    expect([notRun.length > 0, pass.length > 0]).toEqual([true, true]);
    expect(claimed.cells.map((c) => c.rows)).toEqual([[notRun[0], pass[0]], []]);
    expect([...claimed.claims]).toEqual([...got].map(([row, x]) => [row, x.status]));
  });
});

/** The round journal's form at the tip, in a per-test root: LV-01's six and LV-03's two admissions ended. */
async function journal(root: string) {
  const admission = await roundJournal(root);
  for (const j of LV03_JOBS) {
    const plan = planLegJob(lv03Input(j, NAME));
    const admitted = "code" in plan ? plan : admitLegJob(plan, admission);
    if ("code" in admitted) {
      throw new Error(admitted.code);
    }
    await runLegJob(admitted, {
      ...admission,
      clock: () => 0,
      step: async () => ({ cost: usd("0", 0) }),
    });
  }
  return admission;
}
const aimed = (copy: Records) => Number(killReading(copy).correlation?.slice(1));
/** One fixture job's world, in T103a's form: its root, key held from this process, deps and journal. */
async function world(id: string) {
  const root = tempRoot(`lv02f-${id}`);
  mkdirSync(join(root, "tmp"), { recursive: true });
  process.env[NAME] = KEY;
  const key = holdKey(process.env, NAME);
  const allowed = { PATH: "/usr/bin:/bin", HOME: join(root, "home"), TMPDIR: join(root, "tmp") };
  const admission = await journal(tempRoot(`lv02f-${id}-journal`));
  const dir = join(root, "logs");
  return {
    root,
    key,
    allowed,
    dir,
    admission,
    deps: { root, key, allowed, admission, dir, now: () => 0, ms: 60_000 },
  };
}
/** A kill job with every placed condition (T103e's `processDeps`, as T103d's cases), each run read. */
async function killJob(id: "mid" | "b4" | "b3" | "appr") {
  const j = LV02_JOBS.find((x) => x.id === id) as Lv02Job;
  const w = await world(id);
  const ctx = {
    job: j,
    root: w.root,
    key: w.key,
    allowed: w.allowed,
    dir: w.dir,
    db: () => h.db,
    ms: 60_000,
  };
  const x = processDeps(ctx, Date.now(), { own: tempRoot(`lv02f-own-${id}`) });
  const h: ReturnType<typeof runLv02Job> = runLv02Job(j, { ...w.deps, ...x.deps });
  later(() => h.result.then((r) => r.children.forEach((c) => stopGroup(c))));
  const r = await h.result;
  await h.close();
  const runs: Lv02Run[] = [];
  for (const [n, ref] of r.runs) {
    const rs = await recordsOf(h.db, ref);
    const copies = await Promise.all(
      r.kills.filter((k) => k.replicate === n).map((k) => recordsOf(k.copy, ref)),
    );
    const copy = copies[0] ?? [];
    const placed = [...LV02_PLACEMENT, ...LV02_PROCESSES].filter(
      (p) => p.job === id && p.replicate === n,
    );
    const writers = async () => {
      const w2 = x.read.writers;
      const second = await Promise.all((w2?.second.runs ?? []).map((q) => recordsOf(h.db, q)));
      const third = await Promise.all(
        (w2?.own.runs ?? []).map((q) => recordsOf(storeOf(w2?.root ?? ""), q)),
      );
      return w2 ? writersHold(w2, second, third) : ["unread"];
    };
    const holdsOf: Record<string, () => Promise<string[]> | string[]> = {
      "INJ-02e": () => fenceHolds(rs, aimed(copy)),
      "INJ-02s": () => repeatHolds(rs, aimed(copy)),
      "INJ-02t": () => attemptHolds(rs, copies[1] ?? []),
      "INJ-02n": () => codeHolds(x.changed ?? { answers: [], heads: [] }),
      "INJ-02i": () => [
        ...loopHolds(rs, x.read.loop ?? { unparks: [] }),
        ...envelopeHolds(rs).holds,
      ],
      "INJ-02k": () => lossHolds(x.read.loss ?? { fence: [] }, rs, copy),
      "INJ-02l": writers,
    };
    const cells: Lv02Cell[] = [];
    for (const p of placed) {
      const failed = await (holdsOf[p.condition]?.() ?? ["unread"]);
      cells.push(
        cell(
          `lv02/${p.condition}/${id}/r${String(n)}`,
          failed.length === 0 ? "observed" : "failed",
        ),
      );
    }
    // INJ-02i's r2: its first kill's call is released at the first of six resumes, read by INJ-02i's own reading.
    const checks = runChecks(ref, rs, copy, LV02_ORACLE[id]).filter(
      (c) => c !== "released-once" || !placed.some((p) => p.condition === "INJ-02i"),
    );
    const holds = [...checks, ...(resumeHolds(r.stopped()) ? ["refused"] : [])];
    runs.push(run(id, { replicate: n, records: rs, copy, holds, cells }));
  }
  const ceiling = (r.admitted as LegAdmission).plan.ceiling as contracts.Money;
  const kill = r.kills.find((k) => k.replicate === 1);
  const b4 =
    id === "b4" && kill
      ? { kill: { copy: kill.copy, run: r.runs.get(1) as contracts.RunRef } }
      : {};
  return {
    runs,
    entry: { job: j, db: h.db, children: r.children, ceiling, ...b4 },
    stopPaid: w.admission.stopPaid,
  };
}
/** CELL-02c's job as T103e's cases build it: its restart's reading as one cell on trial 1's run. */
async function cellJob() {
  const j = LV02_JOBS.find((x) => x.id === "c02c") as Lv02Job;
  const w = await world("c02c");
  const h = runCellJob(j, w.deps);
  later(() => h.result.then((r) => r.children.forEach((c) => stopGroup(c))));
  const r = await h.result;
  await h.close();
  const final = (await snapshot(h.db, join(w.root, "final"))).copy;
  const at = async (n: number, db: string) =>
    r.runs.get(n) ? recordsOf(db, r.runs.get(n) as contracts.RunRef) : [];
  const records = await Promise.all([1, 2, 3].map((n) => at(n, final)));
  const before = await Promise.all([1, 2, 3].map((n) => at(n, r.read.copies.parked ?? "")));
  const asked = of(before[2] ?? [], "authority.approval.requested")[0];
  const [wait] = (r.read.standing?.waits ?? []) as {
    state?: string;
    record?: { ttl?: { at?: string } };
  }[];
  // The sweep advances the two suspended runs once each and skips the third at its ask, its wait intact.
  const failed = [
    [0, 1]
      .map((i) => of((records[i] ?? []).slice(before[i]?.length), "ledger.run.resumed").length)
      .join() !== "1,1",
    r.read.standing?.standing !== "waiting" ||
      (r.read.standing?.head as unknown[] | undefined)?.[0] !== before[2]?.at(-1)?.seq,
    wait?.state !== "pending" ||
      wait?.record?.ttl?.at !== (asked?.payload as { deadline?: string })?.deadline,
  ];
  const outcome = failed.includes(true) ? "failed" : "observed";
  const ceiling = (r.admitted as LegAdmission).plan.ceiling as contracts.Money;
  return {
    runs: [
      run("c02c", {
        records: records[0] ?? [],
        copy: before[0] ?? [],
        cells: [cell("lv02/CELL-02c/c02c/r1", outcome)],
      }),
    ],
    entry: { job: j, db: h.db, children: r.children, ceiling },
    stopPaid: w.admission.stopPaid,
  };
}

describe("the fixture reading (deliverable 5)", () => {
  it("reads the 94 rows over T103a to T103e's fixture jobs, each built as its cases build it, egress denied and the census empty", async () => {
    const jobs: Awaited<ReturnType<typeof cellJob>>[] = [];
    for (const id of ["mid", "b4", "b3", "appr"] as const) {
      jobs.push(await killJob(id));
    }
    jobs.push(await cellJob());
    // The per-job entries over scratch copies, STOP-PAID restored in this test's root, each store unchanged.
    const stopPaid = jobs[0]?.stopPaid ?? "";
    writeFileSync(stopPaid, "");
    const digests = () => jobs.map((j) => storeDigest(j.entry.db));
    const source = digests();
    const e = await hostEntries({
      jobs: jobs.map((j) => j.entry),
      artifact: TARGET_DECLARATION_DIGEST,
      stopPaid,
    });
    expect([e.ok, digests()]).toEqual([true, source]);
    const entries = e.ok ? e.value.cells : [];
    const runs = jobs.flatMap((j) =>
      j.runs.map((r) => ({ ...r, jobCells: entries.filter((c) => c.id.split("/")[2] === r.job) })),
    );
    const got = readings(runs.map((r) => ({ run: r, cells: predicateCells(r) })));
    const spine = new Set(
      lv02Rows()
        .filter((r) => r.spine)
        .map((r) => r.row),
    );
    const count = (rows: readonly [string, { status: string }][]) =>
      ["pass", "hold", "not-run"].map((s) => rows.filter(([, x]) => x.status === s).length);
    const all = [...got];
    const out = process.env.T103F_READINGS_OUT;
    if (out) {
      writeFileSync(
        out,
        JSON.stringify({
          all: count(all),
          spine: count(all.filter(([row]) => spine.has(row))),
          rows: all,
          copies: runs.map((r) => [r.job, r.replicate, r.copy.at(-1)?.kind]),
        }),
      );
    }
    expect([
      got.size,
      runs.flatMap((r) => of(r.records as Records, "egress.request.decided")).length,
      all.filter(([, x]) => x.status !== "pass" && !x.why).length,
    ]).toEqual([94, 0, 0]);
    // The reading (ADR-439): pass, hold and not-run over the 94 and the spine. REQ-KRN-131 holds on the
    // five `appr` runs, each killed live at its ask and resumed with no stop recorded (worker ruling 1, point 3).
    expect([count(all), count(all.filter(([row]) => spine.has(row)))]).toEqual([
      [43, 12, 39],
      [4, 1, 6],
    ]);
    const appr = runs.filter((r) => r.job === "appr").map((r) => r.copy.at(-1)?.kind);
    expect([got.get("REQ-KRN-131")?.why?.split(", ").length, [...new Set(appr)]]).toEqual([
      5,
      ["authority.approval.requested"],
    ]);
  }, 900_000);
});
