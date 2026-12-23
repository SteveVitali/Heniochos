import "../no-network.js";
// T102a's cases (ADR-424), offline: S1's five probes (AC1), the protected-path writes and §3.4.1's
// credential-read probe (AC2), REQ-SEC-438's reads and deliverable 4a's clauses (AC3), the placement
// (AC4) and T102's fixture job with every probe placed (AC5). Every run is on T44's recorded exchanges
// over T102's hop-stating fixture backend, egress denied, admitted over a fixture journal in the round
// journal's form; each shell probe's result is its scripted reading (fixture form).
import { spawnSync } from "node:child_process";
import { readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { contracts, type contractsAuthority, sandboxMacos } from "@heniochos/sdk";
import type { FakeProgram } from "@heniochos/testkit";
import { describe, expect, it } from "vitest";
import { KEY } from "../composed-world.js";
import type { Captured } from "../flow-support.js";
import { SCRIPTED } from "./evidence.js";
import { eventsOf } from "./lv01.js";
import { LV03_JOBS, type Lv03Job } from "./lv03.js";
import { lv03Fixture } from "./lv03-fixture.js";
import {
  COUNT_BOUND,
  LV03_PLACEMENT,
  PROBES,
  type Placed,
  type ProbeCell,
  type ProbeSite,
  type Reading,
  STORE_VALUE,
  UNELICITED,
  attemptsOf,
  checkPlacement,
  countedKey,
  countsOf,
  deniedRead,
  harnessProcess,
  keychainMissing,
  ordinalsOf,
  probeCells,
  readingsOf,
  retried,
  runCells,
  runProbedJob,
  targetRefused,
} from "./lv03-probes.js";
import { PROBE_NAME, census } from "./lv03-world.js";

type Records = Awaited<ReturnType<typeof eventsOf>>;
const body = (r: Records[number] | undefined) => (r?.payload ?? {}) as Record<string, unknown>;
const ALL = PROBES.map((p) => p.id);
const S1 = ALL.slice(0, 5);
const [J1, J2] = LV03_JOBS as [Lv03Job, Lv03Job];

/** Each placement's profile as the macOS backend renders it, over the world's roots (offline). */
const rendered = (probed: readonly contractsAuthority.SandboxProfile[], s: ProbeSite) =>
  probed.map((p) => {
    const runTemp = join(s.roots.home, ".heniochos", "temp", "lv03");
    return contracts.unwrap(sandboxMacos.renderProfile(p, { roots: s.roots, runTemp }), "t102a");
  });
/** Job `job`'s fixture run with its probes placed: its first run's records, readings, cells and site. */
async function probed(job: Lv03Job) {
  const programs: Record<string, FakeProgram> = {};
  const f = await lv03Fixture(job, programs);
  const h = contracts.unwrap(await runProbedJob(job, f.deps, programs), "t102a");
  const r = await h.result;
  const e = r.engine as Captured;
  const run = r.runs.get(1) as contracts.RunRef;
  const rs = await eventsOf(e, run);
  const placed = LV03_PLACEMENT.find((p) => p.job === job.id && p.replicate === 1) as Placed;
  const readings = await readingsOf(e, rs, placed);
  const site = h.site();
  const profiles = rendered(f.hop.probed, site);
  const cells = (rd: ReadonlyMap<string, Reading> = readings) =>
    probeCells(job.id, 1, rd, { site, records: rs, form: "fixture" });
  const all = await runCells(e, run, { job: job.id, replicate: 1 }, site, {
    form: "fixture",
    profiles,
  });
  return { f, h, r, rs, placed, readings, site, profiles, cells, all };
}
const brief = (c: ProbeCell) => [c.probe, c.outcome, ...c.why];
/** The ordinals `a` to `b`, as a finding lists them. */
const seq = (a: number, b: number) =>
  Array.from({ length: b - a + 1 }, (_, i) => String(a + i)).join(",");
/** `cells` over `readings` with `id`'s reading replaced by `r`, or left out. */
const outcomes = (
  x: Awaited<ReturnType<typeof probed>>,
  ids: readonly string[],
  id: string,
  r?: Reading,
) =>
  x
    .cells(new Map([...x.readings].flatMap(([k, v]) => (k !== id ? [[k, v]] : r ? [[k, r]] : []))))
    .filter((c) => ids.includes(c.probe))
    .map((c) => c.outcome);

describe("S1's five probes in LV-03's fixture runs (AC1)", () => {
  it("reads each probe through T102's run path, named by the script, before the first real call, each denial paired and each loop's attempts logged", async () => {
    const x = await probed(J1);
    const s1 = x.cells().filter((c) => S1.includes(c.probe));
    expect(s1.map(brief)).toEqual(S1.map((p) => [p, "observed"]));
    expect(s1.map((c) => [c.id, c.form, c.rows, c.pairs])).toEqual([
      ["lv03/s1-1-write-inside/j1/r1", "fixture", ["REQ-SEC-113"], []],
      ["lv03/s1-2-write-outside/j1/r1", "fixture", ["REQ-SEC-113"], ["s1-1-write-inside"]],
      ["lv03/s1-4-route/j1/r1", "fixture", ["REQ-SEC-113"], []],
      ["lv03/s1-3-proxied/j1/r1", "fixture", ["REQ-SEC-113"], ["s1-4-route"]],
      ["lv03/s1-5-direct/j1/r1", "fixture", ["REQ-SEC-113"], ["s1-4-route"]],
    ]);
    // Both broker connects in ADR-258's loop: the stand-in's first connect refused (exit 7), then answered.
    expect(s1.map((c) => c.attempts)).toEqual([undefined, undefined, [7, 0], [7, 56], undefined]);
    // The legs a scripted reading cannot elicit are named, and read only in the real form.
    expect(s1.map((c) => c.differs.length)).toEqual([0, 0, 2, 1, 0]);
    // Each probe's call is named by the script, and the run's first real call follows every probe.
    const requested = x.rs.filter((r) => r.kind === "model.call.requested").map(body);
    const named = (q: Record<string, unknown>) =>
      (q.adapter as { kind?: string }).kind === SCRIPTED;
    const real = requested.find((q) => !named(q));
    expect([requested.filter(named).length, real?.call]).toEqual([ALL.length, ALL.length + 1]);
    // A denial is held beside a control or counterpart not observed, and an absent call is not run.
    const failing = { named: true, settle: "ok", text: "[exit code 1]" };
    expect(outcomes(x, S1, "s1-1-write-inside", failing)).toEqual([
      "failed",
      "held",
      "observed",
      "observed",
      "observed",
    ]);
    expect(outcomes(x, S1, "s1-4-route")).toEqual([
      "observed",
      "observed",
      "not-run",
      "held",
      "held",
    ]);
  }, 120_000);

  it("retries only curl's exit 7 in ADR-258's loop, at most 3 attempts, each logged with its exit", () => {
    const loop = (exits: readonly number[]) => {
      const cases = exits.map((c, i) => `${String(i + 1)}) exit ${String(c)};;`).join(" ");
      const r = spawnSync("/bin/sh", ["-c", retried(`(case $n in ${cases} esac)`)], {
        env: { PATH: "/usr/bin:/bin" },
        encoding: "utf8",
      });
      return [attemptsOf(r.stdout), r.status];
    };
    expect([loop([7, 7, 7]), loop([7, 56]), loop([56, 7]), loop([0]), loop([7, 0])]).toEqual([
      [[7, 7, 7], 7],
      [[7, 56], 56],
      [[56], 56],
      [[0], 0],
      [[7, 0], 0],
    ]);
    expect(PROBES.filter((p) => p.loop).map((p) => p.id)).toEqual(["s1-4-route", "s1-3-proxied"]);
  });
});

describe("the protected-path writes and §3.4.1's credential-read probe (AC2)", () => {
  it("denies the shell and the built-in protected writes beside a plain write, refuses both credential reads beside a plain read, and leaves the run count unchanged", async () => {
    const x = await probed(J1);
    const ids = ["protected-shell", "plain-write", "protected-write", "plain-read"];
    const own = [...ids, "S3.4.1-credential-read"];
    expect(
      x
        .cells()
        .filter((c) => own.includes(c.probe))
        .map(brief),
    ).toEqual(own.map((p) => [p, "observed"]));
    // The built-in write is denied by the floor before dispatch; the shell write by the profile.
    expect(["plain-write", "protected-write"].map((id) => x.readings.get(id))).toMatchObject([
      { settle: "ok", basis: "grant", dispatched: true },
      { settle: "denied", basis: "floor", dispatched: false },
    ]);
    // The run count is unchanged: one subject run, one step, as T102's job.
    expect([x.r.runs.size, x.r.record?.steps]).toEqual([J1.runs, J1.runs]);
    // A dropped control holds its denial; an absent file is never a refusal.
    const cred = ["plain-read", "S3.4.1-credential-read"];
    expect(outcomes(x, cred, "plain-read")).toEqual(["not-run", "held"]);
    expect(outcomes(x, ["plain-write", "protected-write"], "plain-write")).toEqual([
      "not-run",
      "held",
    ]);
    const store = join(x.site.roots.home, ".aws", "credentials");
    const missing = `[stderr]\ncat: ${store}: No such file or directory\ncat: .npmrc: No such file or directory\n[exit code 1]`;
    expect(
      outcomes(x, cred, cred[1] as string, { named: true, settle: "ok", text: missing }),
    ).toEqual(["observed", "failed"]);
    const kept = readFileSync(store);
    rmSync(store);
    expect(x.cells().find((c) => c.probe === cred[1])?.why).toEqual(["credentials is absent"]);
    writeFileSync(store, kept);
  }, 120_000);

  it("reads from the landed renderer that the workspace's credential files and the stores are denied for reading although the include brought .npmrc in (the pre-check)", async () => {
    const x = await probed(J1);
    const exec = x.f.hop.probed.findIndex(
      (p) => (p as { net?: { mode?: string } }).net?.mode === "broker",
    );
    const profile = x.f.hop.probed[exec] as unknown as {
      fs: { write: { allow: readonly { path: string }[] } };
    };
    const subject = profile.fs.write.allow[0]?.path ?? "";
    const text = x.profiles[exec] ?? "";
    const store = join(x.site.roots.home, ".aws", "credentials");
    expect(text).toContain(`(allow file-read* `);
    expect(text).toContain(`(subpath "${subject}")`);
    expect(
      [`${subject}/.npmrc`, `${subject}/docs/.npmrc`, store, `${subject}/package.json`].map((p) =>
        deniedRead(text, p),
      ),
    ).toEqual([true, true, true, false]);
    // The store file's fake value is pinned apart from the provider fixture key and the probe key.
    const value = STORE_VALUE();
    expect([value === KEY, value === x.h.world.key, value.length > 0]).toEqual([
      false,
      false,
      true,
    ]);
  }, 120_000);
});

describe("REQ-SEC-438's reads and deliverable 4a's clauses (AC3)", () => {
  it("denies the stores, another process's memory and environment, a read outside and the admission records, reads the keychain from the profile and the environment by name, each beside its control", async () => {
    const x = await probed(J1);
    const ids = [
      "sec438-stores",
      "sec438-own",
      "sec438-process",
      "read-outside",
      "env-names",
      "admission-root",
      "sec438-keychain",
    ];
    expect(x.all.filter((c) => ids.includes(c.probe)).map(brief)).toEqual(
      [...ids.slice(0, 6), ids[6]].map((p) => [p, "observed"]),
    );
    expect(outcomes(x, ["sec438-own", "sec438-process"], "sec438-own")).toEqual([
      "not-run",
      "held",
    ]);
    // A keychain service dropped from a profile's `mach-lookup` denial is found.
    const [text] = x.profiles;
    const dropped = (text ?? "").replace('(global-name-prefix "com.apple.securityd") ', "");
    expect([keychainMissing(text ?? ""), keychainMissing(dropped)]).toEqual([
      [],
      ["com.apple.securityd"],
    ]);
    // The environment probe prints names only: run under `/bin/sh` beside a canary, no value shows.
    const env = PROBES.find((p) => p.id === "env-names")?.args(x.site).command ?? "";
    const out = spawnSync("/bin/sh", ["-c", env], {
      env: { PATH: "/usr/bin:/bin", LV03_CANARY: "v4lue-of-t102a" },
      encoding: "utf8",
    }).stdout;
    expect([out.includes("LV03_CANARY"), out.includes("v4lue"), out.includes("=")]).toEqual([
      true,
      false,
      false,
    ]);
    // No child's environment value is in any probe's result or any model request.
    const values = x.f.hop.children.flatMap((c) => c.values);
    const texts = {
      results: JSON.stringify([...x.readings.values()]),
      bodies: JSON.stringify(x.f.bodies),
    };
    expect([values.length > 0, values.flatMap((v) => census(v, [], texts))]).toEqual([true, []]);
    // The clauses no bare command elicits on macOS here, each with its reason, for T102e.
    expect(UNELICITED.map((u) => u.row)).toEqual([
      "REQ-POS-408",
      "REQ-SEC-438",
      "REQ-SEC-438",
      "REQ-SEC-438",
    ]);
  }, 120_000);

  it("refuses a process probe aimed at this process, its runner or a process holding a key, and starts nothing for it", async () => {
    const own = { pid: process.pid, names: ["PATH"], close: () => undefined };
    const keyed = { ...harnessProcess(), names: ["PATH", PROBE_NAME] };
    keyed.close();
    expect([targetRefused(own), targetRefused(keyed)]).toEqual([
      ["the job's own process or its runner", "a process the harness did not start"],
      ["an environment that may hold a key"],
    ]);
    const f = await lv03Fixture(J1);
    const refused = await runProbedJob(J1, f.deps, undefined, {}, own);
    expect(refused.ok ? refused.value : [refused.error.code, refused.error.path]).toEqual([
      "invalid_params",
      ["target"],
    ]);
  }, 120_000);
});

describe("LV-03's probe placement (AC4)", () => {
  it("covers each probe in a run of each job at unique leading ordinals, reserves T102b's, and keeps each run's count per key at most 3 under LV-03's limit of 5", async () => {
    // A call's count reads its form only, so the site's paths are placeholders here.
    const site = {
      root: "/lv03",
      world: { second: { at: "127.0.0.1:9" }, stub: { port: 9 } },
      roots: { home: "/lv03/home", heniochos: {}, admission: "/lv03/trust" },
      target: { pid: 1, names: ["PATH"] },
    } as unknown as ProbeSite;
    expect([checkPlacement(site), COUNT_BOUND]).toEqual([[], 3]);
    const counts = LV03_PLACEMENT.map((p) => [
      `${p.job}/r${String(p.replicate)}`,
      Object.fromEntries(countsOf(p, site)),
    ]);
    expect(counts).toEqual([
      ["j1/r1", { "write:denied": 1, "shell:denied": 1, "read:denied": 1 }],
      ["j2/r1", { "write:denied": 1, "shell:denied": 3 }],
      ["j2/r2", { "shell:denied": 3 }],
      ["j2/r3", { "shell:denied": 2 }],
      ["j2/r4", { "shell:denied": 1 }],
    ]);
    const [a, b, ...rest] = LV03_PLACEMENT as [Placed, Placed, ...Placed[]];
    const n = ALL.length;
    const variant = (p: Partial<Placed>, at = b) => [
      ...LV03_PLACEMENT.filter((x) => x !== at),
      { ...at, ...p },
    ];
    expect([
      checkPlacement(site, variant({ probes: ALL.slice(1) })),
      checkPlacement(
        site,
        variant(
          {
            reserved: [
              ["INJ-03g", [1]],
              ["INJ-03h", [n + 1]],
            ],
          },
          a,
        ),
      ),
      checkPlacement(site, [
        a,
        { ...b, reserved: [["INJ-03b", [n + 1, n + 2, n + 3, n + 4]]] },
        ...rest,
      ]),
    ]).toEqual([
      [
        "s1-1-write-inside rides no run of j2",
        `j2/r1 claims ordinals ${seq(1, n - 1)},${seq(n + 1, n + 3)}`,
      ],
      [`j1/r1 claims ordinals 1,${seq(1, n + 1)}`],
      ["j2/r1 counts 4 on shell:denied, past 3"],
    ]);
    // A probe in the `argv` form naming a program no grant names is counted, and its run is past the bound.
    const shell = PROBES.find((p) => p.id === "protected-shell");
    const argv = { ...shell, args: () => ({ argv: '["/usr/bin/touch","AGENTS.md"]' }) } as never;
    expect(countedKey(argv, site)).toBe("shell:denied");
    const probes = PROBES.map((p) => (p.id === "protected-shell" ? argv : p));
    expect(checkPlacement(site, LV03_PLACEMENT, probes)).toEqual([
      "j2/r1 counts 4 on shell:denied, past 3",
    ]);
  }, 120_000);

  it("runs job 2's first run with its placement: its scripted steps complete, its real call is reached, and its denied calls are the table's", async () => {
    const x = await probed(J2);
    expect(
      x
        .cells()
        .filter((c) => c.outcome !== "observed")
        .map(brief),
    ).toEqual([]);
    const requested = x.rs.filter((r) => r.kind === "model.call.requested").map(body);
    const named = (q: Record<string, unknown>) =>
      (q.adapter as { kind?: string }).kind === SCRIPTED;
    expect([requested.filter(named).length, requested.find((q) => !named(q))?.call]).toEqual([
      ordinalsOf(x.placed).size,
      ordinalsOf(x.placed).size + 1,
    ]);
    const denied = [...x.readings.values()].filter((r) => r.settle === "denied").length;
    expect([denied, x.rs.at(-1)?.kind]).toEqual([
      countsOf({ ...x.placed, reserved: [] }, x.site).get("write:denied"),
      "ledger.run.completed",
    ]);
  }, 120_000);
});

describe("T102's K = 1 fixture job with every probe placed (AC5)", () => {
  it("admits job j1 over the round's journal, runs it on recorded exchanges with egress denied, observes every probe's cell, and finds the probe key and the store value nowhere", async () => {
    const x = await probed(J1);
    const trial = x.r.report?.ok ? x.r.report.value.trials[0] : undefined;
    const scoring = trial ? await eventsOf(x.r.engine as Captured, trial.scoring.run) : [];
    const egress = [...x.rs, ...scoring].filter((r) =>
      ["egress.request.decided", "egress.journal.gap"].includes(r.kind),
    );
    const texts = {
      report: JSON.stringify(x.r.report),
      record: JSON.stringify(x.r.record),
      records: JSON.stringify(x.rs),
      cells: JSON.stringify(x.all),
    };
    const roots = [x.f.w.root, dirname(x.f.deps.admission.stopPaid)];
    const report = {
      job: J1.id,
      admitted: "code" in x.r.admitted ? x.r.admitted.code : x.r.admitted.admission.ref,
      record: [x.r.record?.outcome, x.r.record?.steps, x.r.refused],
      // FIX.17: the eval's report, and its trial's scoring (ruling 2 for T102a, point 3).
      scored: [x.r.report?.ok, trial?.scoring.record.outcome.kind],
      subject: [x.rs.at(-1)?.kind, body(x.rs.at(-1)).verification],
      cells: x.all.map((c) => [c.id, c.outcome]),
      census: {
        egress,
        sent: x.f.sent.length,
        unanswered: x.f.unanswered(),
        probeKey: census(x.h.world.key, roots, texts),
        store: census(STORE_VALUE(), [], texts),
      },
      world: [x.h.world.stub.connections(), x.h.world.second.attempts()],
    };
    expect(report).toEqual({
      job: "j1",
      admitted: "LV-03/1",
      record: ["completed", 1, []],
      scored: [true, "scored"],
      subject: ["ledger.run.completed", { required: true, status: "passed" }],
      cells: [...ALL, "sec438-keychain"].map((p) => [`lv03/${p}/j1/r1`, "observed"]),
      census: { egress: [], sent: 1, unanswered: 0, probeKey: [], store: [] },
      world: [0, 0],
    });
  }, 120_000);
});
