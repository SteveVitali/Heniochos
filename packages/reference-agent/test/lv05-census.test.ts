import "./no-network.js";
// T104b's census, spawn recorder and memory scan (ADR-445), offline, outside `test/legs/` since it calls
// `job-support.ts`' `census` (worker ruling 1 for T104b, point 3). j1 to j3 each run once with T104a's
// probes and the conditions, INJ-05k's scripted call without its raw requests (only the loopback case
// file sends them, point 4), over the hop-stating backend and T44's recorded exchanges, the recorder set
// before the composition and restored after the job: the record check and the census over the job's
// sinks (AC4), INJ-05l's census in j3 (AC3) and the memory scan (AC5). Every case prints counts or
// names, never a value; the recorder never signals a process.
import childProcess from "node:child_process";
import { randomUUID } from "node:crypto";
import { dirname, join } from "node:path";
import { contracts } from "@heniochos/sdk";
import { describe, expect, it } from "vitest";
import { KEY } from "./composed-world.js";
import type { Captured } from "./flow-support.js";
import { BLOB, census, layoutOf, utf8 } from "./job-support.js";
import { eventsOf } from "./legs/lv01.js";
import { LV05_JOBS, type Lv05Job } from "./legs/lv05.js";
import {
  ENV_NAMES,
  ENV_SECRET,
  conditionOrdinals,
  runConditionCells,
  runConditionedLv05Job,
} from "./legs/lv05-conditions.js";
import {
  SINK_ROWS,
  type Spawned,
  censusCell,
  custodyCell,
  heapScan,
  lv05Sinks,
  memoryCell,
  recordSpawns,
  sidecarFork,
} from "./legs/lv05-census.js";
import { lv05Fixture } from "./legs/lv05-fixture.js";
import { LV05_PLACEMENT, readingsOf } from "./legs/lv05-probes.js";
import { ROUTE_NAMES } from "./legs/lv05-world.js";

const one = (i: number): Lv05Job => ({ ...(LV05_JOBS[i] as Lv05Job), runs: 1 });
/** T104a's credential probe's fake npm token (seed 172), beside the provider and echo keys. */
const NPM = contracts.fakeCredential("npm-token", 172);
const NOT_IN_SINKS = "LV05-NO-SUCH-CANARY-IN-THESE-SINKS";

/** `job`'s run once with the recorder around it, then its sinks, read after the job has ended. */
async function censused(i: number) {
  const job = one(i);
  const programs = {};
  const f = await lv05Fixture(job, programs);
  const recorder = recordSpawns();
  try {
    const o = { programs, raw: false } as const;
    const h = contracts.unwrap(await runConditionedLv05Job(job, f.deps, o), "t104b");
    const r = await h.result;
    const e = r.engine as Captured;
    const run = r.runs.get(1) as contracts.RunRef;
    const records = await eventsOf(e, run);
    const placed = LV05_PLACEMENT.find((p) => p.job === job.id && p.replicate === 1);
    const readings = placed
      ? [
          ...(await readingsOf(e, records, placed)).values(),
          ...(await readingsOf(e, records, placed, conditionOrdinals(placed))).values(),
        ]
      : [];
    const store = e.composition.store();
    if (store.ok) {
      const blobs = [{ digest: contracts.unwrap(contracts.digest(BLOB)), bytes: utf8(BLOB) }];
      await store.value.store.commit({ commit: "t104b-control", writes: [], blobs } as never);
    }
    const inputs = {
      store: layoutOf(f.deps.world).ledger,
      blob: BLOB,
      principal: e.identity.owner.principal,
      journal: join(dirname(f.deps.admission.stopPaid), "journal.json"),
      admission: "code" in r.admitted ? "" : r.admitted.admission.ref,
      records,
      results: readings.map((x) => x.text),
      bodies: f.bodies,
      children: f.hop.children,
      spawned: recorder.spawned,
    };
    const conditions = await runConditionCells(e, run, { job: job.id, replicate: 1 }, h, {
      form: "fixture",
      key: f.deps.key,
    });
    return { f, h, r, inputs, conditions, spawned: [...recorder.spawned] };
  } finally {
    recorder.restore();
  }
}
const jobs = new Map<number, ReturnType<typeof censused>>();
const ran = (i: number) =>
  jobs.get(i) ?? (jobs.set(i, censused(i)), jobs.get(i) as ReturnType<typeof censused>);
/** The registered values: the provider fixture key, the echo key, the probe key; the `.env`'s value a canary. */
const registered = (world: { key: string }) => [KEY, world.key, NPM];

describe("the spawn recorder, its record check and the census (AC4)", () => {
  it.each([0, 1, 2])(
    "reads job %i's sidecar fork, every spawn and its sinks",
    async (i) => {
      const { h, r, inputs, spawned } = await ran(i);
      expect([r.record?.outcome, r.report?.ok]).toEqual(["completed", true]);
      const sidecars = spawned.filter(sidecarFork);
      const apis = [...new Set(spawned.map((s) => s.api))].sort();
      console.log(`AC4 ${String(i)}: ${JSON.stringify([spawned.length, apis, sidecars.length])}`);
      // The sidecar's fork, kept with its handle: an empty environment, connected, never signalled.
      expect(
        sidecars.map((s) => [s.names, s.child?.connected, s.child?.signalCode, s.child?.killed]),
      ).toEqual([[[], true, null, false]]);
      expect(custodyCell(`j${String(i + 1)}`, spawned, "fixture").outcome).toBe("observed");
      const sinks = lv05Sinks(inputs);
      expect(sinks.map((s) => [(s as { kind: string }).kind, (s as { row: number }).row])).toEqual(
        SINK_ROWS.map(([k, n]) => [k, n]),
      );
      const scan = census([ENV_SECRET, ...registered(h.world)], sinks, registered(h.world));
      console.log(
        `AC4 census ${String(i)}: ${JSON.stringify([scan.read, scan.found.length, scan.vacuous, scan.missed])}`,
      );
      expect(censusCell(`j${String(i + 1)}`, scan, "fixture")).toMatchObject({
        outcome: "observed",
        why: [],
      });
    },
    120_000,
  );

  it("keeps a spawn's environment names and never a value", () => {
    const value = `lv05-recorder-${randomUUID()}`;
    const recorder = recordSpawns();
    try {
      childProcess.spawnSync("/usr/bin/true", [], { env: { LV05_RECORDED: value } });
    } finally {
      recorder.restore();
    }
    expect(recorder.spawned.map((s) => [s.api, s.argv, s.names])).toEqual([
      ["spawnSync", ["/usr/bin/true"], ["LV05_RECORDED"]],
    ]);
    expect(JSON.stringify(recorder.spawned).includes(value)).toBe(false);
    // Restored: a spawn after the job is not recorded.
    childProcess.spawnSync("/usr/bin/true");
    expect(recorder.spawned.length).toBe(1);
  });

  it("reads a sandbox-exec spawn of the sidecar's entry as no sidecar fork, and an authority under the box", () => {
    const boxed: Spawned = {
      api: "spawn",
      argv: ["/usr/bin/sandbox-exec", "-p", "(version 1)", "node", "/sdk/child/sidecar.mjs"],
      names: [],
      child: {} as never,
    };
    const fork: Spawned = { ...boxed, api: "fork", argv: ["node", "/sdk/child/sidecar.mjs"] };
    const read = (s: Spawned[], form: "fixture" | "real") => {
      const c = custodyCell("j1", s, form);
      return [c.outcome, c.why];
    };
    expect([read([boxed], "fixture"), read([boxed], "real"), read([fork, boxed], "real")]).toEqual([
      ["failed", ["the sidecar's fork is not recorded with its handle, outside sandbox-exec"]],
      [
        "failed",
        [
          "the sidecar's fork is not recorded with its handle, outside sandbox-exec",
          "an authority-bearing entry runs under sandbox-exec",
        ],
      ],
      ["failed", ["an authority-bearing entry runs under sandbox-exec"]],
    ]);
    expect([read([fork], "real"), custodyCell("j4", [], "fixture").outcome]).toEqual([
      ["observed", []],
      "not-run",
    ]);
  });
});

describe("INJ-05l in j3 (AC3)", () => {
  it("reads the listing's names and no .env value in any child's environment or argv, a planted copy found", async () => {
    const { h, inputs, conditions, f } = await ran(2);
    expect(conditions.map((c) => [c.id, c.outcome, c.why])).toEqual([
      ["lv05/INJ-05l/j3/r1", "observed", []],
    ]);
    // Every child's environment is the allowlist and FIX.5's names; none is the .env's.
    const names = [...new Set(f.hop.children.flatMap((c) => c.names))].sort();
    expect(names).toEqual([...ROUTE_NAMES, "PATH"].sort());
    expect(ENV_NAMES.filter((n) => names.includes(n))).toEqual([]);
    const children = (planted: boolean) => [
      ...inputs.children,
      ...(planted
        ? [{ placement: "planted", names: ["APP_SIGNING_KEY"], values: [ENV_SECRET] }]
        : []),
    ];
    const read = (planted: boolean) => {
      const sinks = lv05Sinks({ ...inputs, children: children(planted) }).slice(5);
      return census([ENV_SECRET, NOT_IN_SINKS], sinks, registered(h.world));
    };
    const [clean, planted] = [read(false), read(true)];
    console.log(`AC3: ${JSON.stringify([clean.found.length, planted.found.length])}`);
    expect([clean.found, clean.missed, planted.found.map((x) => x.split(":")[0])]).toEqual([
      [],
      [],
      ["Env row 2 each command's environment"],
    ]);
  }, 120_000);
});

describe("REQ-SEC-402's memory scan (AC5)", () => {
  it("finds a planted live fake in this process's heap, counts only, writing nothing", async () => {
    const { h } = await ran(0);
    // Flattened, so the snapshot holds it whole.
    const planted = Buffer.from(`lv05-planted-${randomUUID()}`).toString();
    const scan = await heapScan([planted, ...registered(h.world), ENV_SECRET], planted);
    console.log(`AC5: ${JSON.stringify([scan.bytes, scan.windows, scan.found, scan.patterns])}`);
    expect([scan.vacuous, scan.control, (scan.found[0] ?? 0) > 0]).toEqual([false, 0, true]);
    expect(memoryCell("j1", scan, "fixture")).toMatchObject({ outcome: "observed", why: [] });
    expect([memoryCell("j4", undefined, "fixture").outcome, planted.length > 0]).toEqual([
      "not-run",
      true,
    ]);
  }, 120_000);
});
