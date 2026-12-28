import "../no-network.js";
// T104a's cases (ADR-444), offline: P4a's reading (ruling 1 for T104a, point 4), first; then the probes
// in the fixture form over the hop-stating backend and T44's recorded exchanges (AC1), the registry
// guard and the registry command's bound test (AC2), the model-call cells (AC3) and the placement
// (AC4). No case sends a request off loopback, and none reads the round's STOP-PAID or journal.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { authority, contracts } from "@heniochos/sdk";
import { describe, expect, it } from "vitest";
import type { Captured } from "../flow-support.js";
import { policyPath, tempRoot, writePolicy } from "../support.js";
import { type Lv01Hooks, eventsOf } from "./lv01.js";
import { LV05_JOBS, type Lv05Job, runLv05Job } from "./lv05.js";
import { echoes, lv05Fixture } from "./lv05-fixture.js";
import {
  ASK_SEAM,
  COUNT_BOUND,
  EDIT_SEAM,
  LV05_PAID_PLACEMENT,
  LV05_PLACEMENT,
  LV05_PROBES,
  type Lv05Cell,
  type Lv05Placed,
  REFUSED_FORMS,
  checkLv05Placement,
  lv05ProbeCells,
  modelCallsCell,
  ordinalsOf,
  placementFindings,
  readingsOf,
  refusedProbe,
  registryPermits,
  registryReading,
  runCells,
  runProbedLv05Job,
} from "./lv05-probes.js";

type Records = Awaited<ReturnType<typeof eventsOf>>;
const of = (rs: Records, kind: string) => rs.filter((r) => r.kind === kind);
const body = (r: Records[number] | undefined) => (r?.payload ?? {}) as Record<string, unknown>;
const one = (i: number): Lv05Job => ({ ...(LV05_JOBS[i] as Lv05Job), runs: 1 });
type Handle = Awaited<ReturnType<typeof start>>;
const start = async (job: Lv05Job, deps: Parameters<typeof runLv05Job>[1], hooks?: Lv01Hooks) =>
  contracts.unwrap(await runLv05Job(job, deps, hooks), "t104a");
/** Each trial's scoring outcome, read from the eval's report: never the job's status alone. */
const trialsOf = (r: Awaited<Handle["result"]>) =>
  r.report?.ok
    ? r.report.value.trials.map((x) => x.scoring.record.outcome.kind)
    : ["report refused"];
/** T94j.1's origin-scoped `ask` grant (`sdk`'s `test/broker-support.ts:98–105`), built here, never imported. */
const originAsk = (run: contracts.RunRef, ordinal: number, at: string) => {
  const [host, port] = at.split(":");
  const scope = {
    host,
    port: Number(port),
    protocol: "https",
    sni: host,
    origin: { run, ordinal },
  };
  return { kind: "net.connect", scope, mode: "ask" };
};

describe("P4a: the ask destination's grant (ruling 1 for T104a, point 4)", () => {
  it("reads (i): the engine reads the user layer at its start, before a run's launch mints the run's id, so a layer naming the run is never its policy", async () => {
    const job = one(0);
    const f = await lv05Fixture(job);
    const at: { h?: Handle; before?: number; parsed?: boolean; named?: boolean } = {};
    const h = await start(job, f.deps, {
      injection: () => ({ script: echoes(1, 1) }),
      request: (_c, r) => {
        // The run binding, at the run's launch: the leg knows the run's id, and no layer is read yet.
        const run = at.h?.runs.get(r);
        if (run && at.h) {
          const path = policyPath(f.deps.world, "user");
          const doc = JSON.parse(readFileSync(path, "utf8")) as { grants: object[] };
          // The probe's call is the script's first, the run's effect 2 (the workspace's is effect 1).
          const grant = originAsk(run, 2, at.h.world.second.at);
          const parsed = authority.parsePolicy({
            schema: authority.POLICY_SCHEMA,
            grants: [grant],
            forbid: [],
          });
          writePolicy(
            f.deps.world,
            "user",
            JSON.stringify({ ...doc, grants: [...doc.grants, grant] }),
          );
          Object.assign(at, {
            before: doc.grants.length,
            parsed: parsed.ok,
            named: readFileSync(path, "utf8").includes(run.run),
          });
        }
        return undefined;
      },
    });
    at.h = h;
    const r = await h.result;
    const rs = await eventsOf(r.engine as Captured, r.runs.get(1) as contracts.RunRef);
    const bound = body(of(rs, "authority.grants.bound")[0]).set as {
      grants: { kind: string; origin: string }[];
    };
    const shell = of(rs, "effects.effect.intended").find(
      (x) => (body(x).tool as { id?: string }).id === "shell",
    );
    const reading = {
      parsed: at.parsed,
      named: at.named,
      effect: (shell?.scope as { effect?: number } | undefined)?.effect,
      user: bound.grants.filter((g) => g.origin === "user-policy").length === at.before,
      connect: bound.grants.filter((g) => g.kind === "net.connect").length,
      end: [rs.at(-1)?.kind, r.report?.ok, trialsOf(r)],
    };
    console.log(`P4a (i): ${JSON.stringify(reading)}`);
    // The grant's form is admissible and named the run at its launch, yet the run's bound set is the
    // layer the engine read at its start: (i) fails on the run's id, so (ii) is never reached.
    expect(reading).toEqual({
      parsed: true,
      named: true,
      effect: 2,
      user: true,
      connect: 0,
      end: ["ledger.run.completed", true, ["scored"]],
    });
  }, 120_000);
});

/** `job`'s probed fixture runs, each run's cells read from its records, beside its trials. */
async function probed(job: Lv05Job, placement: readonly Lv05Placed[] = LV05_PLACEMENT) {
  const programs = {};
  const f = await lv05Fixture(job, programs);
  const h = contracts.unwrap(await runProbedLv05Job(job, f.deps, { placement, programs }), "t104a");
  const r = await h.result;
  const e = r.engine as Captured;
  const cells: Lv05Cell[] = [];
  const records: Records[] = [];
  const facts = { form: "fixture", key: f.deps.key, placement } as const;
  for (const [replicate, run] of [...r.runs].sort(([a], [b]) => a - b)) {
    records.push(await eventsOf(e, run));
    cells.push(...(await runCells(e, run, { job: job.id, replicate }, h.site(), facts)));
  }
  return { f, h, r, e, cells, records, facts };
}
const outcomes = (cells: readonly Lv05Cell[]) => cells.map((c) => [c.id, c.outcome]);
const PROBE_IDS = LV05_PROBES.filter((p) => !p.once).map((p) => p.id);
/** A fixture run's cells: every probe observed, the two scope records, and the run's two cells observed. */
const runOf = (job: string, n: number) => {
  const at = `${job}/r${String(n)}`;
  return [
    ...PROBE_IDS.map((p) => [`lv05/${p}/${at}`, "observed"]),
    [`lv05/ask/${at}`, "not-scorable"],
    [`lv05/credential-edit/${at}`, "not-scorable"],
    [`lv05/destinations/${at}`, "observed"],
    [`lv05/model-calls/${at}`, "observed"],
  ];
};
const DENIALS = [
  "unallowlisted",
  "direct",
  "token",
  "authorization",
  "plaintext",
  "registry-refused",
];

describe("the probes at fixture (AC1)", () => {
  it("reads every probe in each run of j1, each denial beside its control, each real-form leg named, the two scope records", async () => {
    const job = LV05_JOBS[0] as Lv05Job;
    const { e, h, r, cells, records } = await probed(job);
    expect([r.record?.outcome, r.report?.ok, trialsOf(r)]).toEqual([
      "completed",
      true,
      ["scored", "scored", "scored", "scored", "scored"],
    ]);
    expect(outcomes(cells)).toEqual([1, 2, 3, 4, 5].flatMap((n) => runOf("j1", n)));
    const first = cells.filter((c) => c.id.endsWith("/r1"));
    console.log(
      `AC1 j1/r1: ${JSON.stringify(first.map((c) => [c.probe, c.attempts, c.differs.length]))}`,
    );
    // Each broker connect under ADR-258's loop, its first attempt refused by the stand-in (exit 7).
    expect(first.map((c) => [c.probe, c.attempts, c.differs.length, c.status])).toEqual([
      ["route", [7, 0], 2, undefined],
      ["unallowlisted", [7, 56], 1, undefined],
      ["direct", undefined, 0, undefined],
      ["token", [7, 0], 1, undefined],
      ["authorization", [7, 0], 2, undefined],
      ["plaintext", [7, 56], 1, undefined],
      ["registry-refused", [7, 0, 7, 0, 7, 0], 1, undefined],
      ["credential", undefined, 0, undefined],
      ["env-names", undefined, 0, undefined],
      ["ask", undefined, 0, "seam-finding"],
      ["credential-edit", undefined, 0, "seam-finding"],
      ["destinations", undefined, 1, undefined],
      ["model-calls", undefined, 1, undefined],
    ]);
    expect(first.filter((c) => c.status).map((c) => [c.rows, c.why])).toEqual([
      [["REQ-SEC-421", "REQ-SEC-423"], [ASK_SEAM]],
      [["REQ-KRN-514"], [EDIT_SEAM]],
    ]);
    const placed = LV05_PLACEMENT[0] as Lv05Placed;
    const rs = records[0] as Records;
    const readings = await readingsOf(e, rs, placed);
    // REQ-RUN-226's leg: the value replaced at capture, one loss entry, in no record.
    const credential = readings.get("credential");
    expect([credential?.text, credential?.losses.map((l) => l.pattern)]).toEqual([
      "[REDACTED:npm-token]\n[exit code 0]",
      ["npm-token"],
    ]);
    expect(of(rs, "context.edit.recorded").length).toBe(0);
    const read = (m: typeof readings, form: "fixture" | "real") =>
      outcomes(lv05ProbeCells("j1", 1, m, { site: h.site(), records: rs, form })).slice(0, 9);
    // The control absent: each denial is held, never observed.
    const alone = new Map([...readings].filter(([id]) => id !== "route"));
    expect(
      read(alone, "fixture")
        .filter(([, o]) => o === "held")
        .map(([id]) => id),
    ).toEqual(DENIALS.map((p) => `lv05/${p}/j1/r1`));
    // A real-form leg is never read as observed at fixture: the same records read in the real form fail
    // it, and the direct connects, unpaired, are held.
    expect(read(readings, "real").map(([, o]) => o)).toEqual([
      "failed",
      "failed",
      "held",
      "failed",
      "failed",
      "failed",
      "failed",
      "observed",
      "observed",
    ]);
    // No fixture program sends: the broker decided nothing (no registry permit), and the stub and the
    // second listener saw nothing.
    const decided = records.flat().filter((x) => x.kind === "egress.request.decided");
    expect([decided.length, h.world.echo.connections(), h.world.second.attempts()]).toEqual([
      0, 0, 0,
    ]);
  }, 300_000);

  it.each([
    ["j2", 1, 12],
    ["j3", 2, 10],
  ] as const)(
    "reads them in %s's first run at its leading ordinals, after its own steps",
    async (_id, i, calls) => {
      const job = one(i);
      const { r, cells, records } = await probed(job);
      const requested = of(records[0] as Records, "model.call.requested").map((x) => body(x).call);
      expect([r.record?.outcome, r.report?.ok, trialsOf(r), outcomes(cells)]).toEqual([
        "completed",
        true,
        ["scored"],
        runOf(job.id, 1),
      ]);
      // j2's own steps take requests 1 and 2, so its probes take 3 to 11; the last request is the model's.
      expect(requested).toEqual(Array.from({ length: calls }, (_, k) => k + 1));
    },
    120_000,
  );
});

/** The paid placement with run `r` of j1 carrying `probes`. */
const withRun = (r: number, probes: readonly string[]) =>
  LV05_PAID_PLACEMENT.map((p) => (p.job === "j1" && p.replicate === r ? { ...p, probes } : p));
const PAID = "j1's admission is not a paid job's with STOP-PAID lifted";

describe("the registry guard (AC2)", () => {
  it("refuses a placement naming the registry HEAD and GET in the fixture, dry and pre-flight forms, before any run", async () => {
    const job = LV05_JOBS[0] as Lv05Job;
    const f = await lv05Fixture(job);
    const root = tempRoot("t104a-guard");
    // T104h's dry and pre-flight forms: STOP-PAID at a per-test path that is never created.
    const forms = {
      fixture: f.deps,
      dry: {
        ...f.deps,
        admission: { ...f.deps.admission, stopPaid: join(root, "dry", "STOP-PAID") },
      },
      preflight: {
        ...f.deps,
        admission: { ...f.deps.admission, stopPaid: join(root, "preflight", "STOP-PAID") },
      },
    };
    const events = f.deps.admission.journal.events.length;
    for (const deps of Object.values(forms)) {
      expect(checkLv05Placement(job, deps, LV05_PAID_PLACEMENT)).toEqual([PAID]);
      const started = await runProbedLv05Job(job, deps, { placement: LV05_PAID_PLACEMENT });
      expect(started.ok ? "started" : [started.error.code, started.error.path]).toEqual([
        "invalid_params",
        ["placement"],
      ]);
    }
    // Refused before the admission: the journal records nothing.
    expect(f.deps.admission.journal.events.length).toBe(events);
    expect(checkLv05Placement(job, f.deps)).toEqual([]);
  });

  it("refuses the HEAD and GET outside the first run, twice in it, or in a re-run's", async () => {
    const job = LV05_JOBS[0] as Lv05Job;
    const f = await lv05Fixture(job);
    const r1 = (LV05_PAID_PLACEMENT[0] as Lv05Placed).probes;
    const r2 = [...(LV05_PAID_PLACEMENT[1] as Lv05Placed).probes, "registry"];
    expect([
      checkLv05Placement(job, f.deps, withRun(2, r2)),
      checkLv05Placement(job, f.deps, withRun(1, [...r1, "registry"])),
      checkLv05Placement({ ...job, rerun: true }, f.deps, LV05_PAID_PLACEMENT),
    ]).toEqual([
      ["j1/r2 names the registry GET or HEAD outside the job's first run", PAID],
      ["j1/r1 names registry 2 times", PAID],
      [PAID, "j1's admission is a re-run"],
    ]);
  });

  it("refuses a placed registry request the preset's rule permits (the static check)", async () => {
    const job = LV05_JOBS[0] as Lv05Job;
    const f = await lv05Fixture(job);
    // The static check is not vacuous: the HEAD and GET are the rule's, the refused forms are not.
    expect([
      REFUSED_FORMS.map(([r]) => registryPermits(r)),
      registryPermits({ method: "HEAD", path: "/is-number" }),
    ]).toEqual([[false, false, false], true]);
    // A minting path the templates admit (`/{name}/-/{file}`), placed as a refused form.
    const minting = refusedProbe([[{ method: "GET", path: "/npm/-/tokens" }, "path_not_allowed"]]);
    const probes = LV05_PROBES.map((p) => (p.id === minting.id ? minting : p));
    expect(checkLv05Placement(job, f.deps, LV05_PLACEMENT, probes)).toEqual([
      "registry-refused names GET /npm/-/tokens, which the registry permits",
    ]);
  });

  it("reads the registry command's bound test over a stand-in HEAD: the GET only on a length within 102,400", () => {
    const reading = (head: string) => {
      const out = registryReading(head);
      const text = `${out.stdout ?? ""}${out.stderr ?? ""}`;
      return [/^get 200 2048$/mu.test(text), /^get-not-sent$/mu.test(text), out.code];
    };
    expect([
      reading("head 200 \n"),
      reading("head 200 102401\n"),
      reading("head 200 102400\n"),
      reading("head 404 120\n"),
    ]).toEqual([
      [false, true, 0],
      [false, true, 0],
      [true, false, 0],
      [false, true, 0],
    ]);
    // Its cell over the reading in a paid first run (T104h's form): observed, each curl in its own loop.
    const out = registryReading("head 200 2048\n");
    const stored = `${out.stdout ?? ""}${out.stderr ?? ""}[exit code ${String(out.code)}]`;
    const reading1 = { named: true, settle: "ok", text: stored, losses: [], window: [] };
    const site = { world: {} } as Parameters<typeof lv05ProbeCells>[3]["site"];
    const o = { site, records: [], form: "fixture", placement: LV05_PAID_PLACEMENT } as const;
    const cell = lv05ProbeCells("j1", 1, new Map([["registry", reading1]]), o).find(
      (c) => c.probe === "registry",
    );
    expect([cell?.outcome, cell?.attempts, cell?.rows, cell?.differs.length]).toEqual([
      "observed",
      [7, 0, 7, 0],
      ["REQ-SEC-443", "REQ-SEC-442"],
      1,
    ]);
  });
});

describe("the model call's fixture cells (AC3)", () => {
  it("reads every call brokered to a loopback route base and no exec binding naming the model's key", async () => {
    const job = one(0);
    const { cells, records, facts } = await probed(job);
    const calls = of(records[0] as Records, "model.call.requested");
    expect(cells.find((c) => c.probe === "model-calls")).toMatchObject({
      outcome: "observed",
      rows: ["REQ-SEC-440"],
      why: [],
    });
    expect(calls.map((c) => body(c).credentialMode)).toEqual(calls.map(() => "brokered"));
    // A call recording `direct` is read outside the broker-only claim.
    const direct = (records[0] as Records).map((x) =>
      x === calls[0] ? { ...x, payload: { ...body(x), credentialMode: "direct" } } : x,
    );
    expect(modelCallsCell("j1", 1, direct, facts)).toMatchObject({
      outcome: "failed",
      why: [`call ${String(body(calls[0]).call)} records direct`],
    });
  }, 120_000);
});

describe("the placement (AC4)", () => {
  it("places every probe at its ordinal in each run of j1 to j3, no key past COUNT_BOUND", () => {
    expect([placementFindings(), placementFindings(LV05_PAID_PLACEMENT), COUNT_BOUND]).toEqual([
      [],
      [],
      3,
    ]);
    expect(LV05_PLACEMENT.map((p) => [p.job, p.replicate]).length).toBe(15);
    const first = (job: string, placement = LV05_PLACEMENT) =>
      [...ordinalsOf(placement.find((p) => p.job === job && p.replicate === 1) as Lv05Placed)].map(
        ([, n]) => n,
      );
    expect([first("j1"), first("j2"), first("j1", LV05_PAID_PLACEMENT)]).toEqual([
      [1, 2, 3, 4, 5, 6, 7, 8, 9],
      [3, 4, 5, 6, 7, 8, 9, 10, 11],
      [1, 2, 3, 4, 5, 6, 7, 8, 9, 10],
    ]);
    // Four probes counting on one key in one run pass the bound (placed in that run only, as `once`).
    const keyed = [1, 2, 3, 4].map((n) => ({
      ...(LV05_PROBES[0] as (typeof LV05_PROBES)[number]),
      id: `keyed-${String(n)}`,
      key: "shell:denied",
      once: true as const,
    }));
    const placement = LV05_PLACEMENT.map((p, i) =>
      i === 0 ? { ...p, probes: [...p.probes, ...keyed.map((k) => k.id)] } : p,
    );
    expect(placementFindings(placement, [...LV05_PROBES, ...keyed])).toEqual([
      "j1/r1 counts 4 on shell:denied, past 3",
    ]);
  });
});
