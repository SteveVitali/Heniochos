import "./no-network.js";
// T99b deliverable 3 (REQ-ARCH-910, NFT-3 and NFT-4; X3 §9; ADR-390): cold start to Engine ready and
// resident memory per role, on T95c's packed box (`packed-box.ts`). Each start is a fresh offline `node`
// running `fixtures/cold-start.mjs` from the box under T95c's denial, on one state root per condition,
// which the first warm-up start creates, so every later start opens the existing ledger and unlocks the
// existing keystore. A sample is the fixture's own `performance.now()` at the engine's ready, on T20's
// timing record (condition `nft3.warm`); each role's ready instant and the test's spawn-to-line time
// stand beside it. NFT-4 reads the kernel process's memory from the fixture's own report and the custody
// child's with `/bin/ps` while the fixture holds, its parent the fixture. The committed record comes from
// the one case that runs only when `T99B_NFT34_OUT` names its absolute path, run alone by `COMMAND`; it
// holds no verdict (`nft-lines.ts --insert T99b` judges it). No case asserts a figure or sleeps.
import { execFileSync, spawn } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { loadavg } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { digest, unwrap } from "@heniochos/contracts";
import {
  type TimingCollection,
  type TimingIteration,
  type TimingRecord,
  checkTimingClaim,
  monotonicClock,
  timingHost,
  timingRecord,
} from "@heniochos/testkit";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { NODE, type PackedBox, alive, env, fill, newBox } from "./packed-box.js";

const REPORT = fileURLToPath(
  new URL("../../../docs/build/reports/T99b-nft34-macos.json", import.meta.url),
);
const OUT = process.env.T99B_NFT34_OUT;
/** The one line that writes the committed record on the named Mac, on the toolchain's Node 26, from `packages/reference-agent`. */
export const COMMAND =
  'PATH="$PWD/../../.toolchain/node-v26/bin:$PATH" T99B_NFT34_OUT="$PWD/../../docs/build/reports/T99b-nft34-macos.json" ../../node_modules/.bin/vitest run test/nft34.test.ts -t "writes the committed record" --testTimeout=1800000 --hookTimeout=120000';
/** A start's bound: a fixture not exited by it is killed, and its case fails. */
const BOUND = 90_000;
const ROLES = ["custody", "store", "engine"] as const;
const SIDECAR = "@heniochos/sdk/child/sidecar.mjs";

/** The fixture's one line (`fixtures/cold-start.mjs`): instants in ms from its time origin, memory in bytes. */
export interface ColdStart {
  readonly pid: number;
  readonly existed: { readonly ledger: boolean; readonly custody: boolean };
  readonly start: Readonly<Record<string, unknown>>;
  readonly roles: Readonly<Partial<Record<(typeof ROLES)[number], number>>>;
  readonly ready: number | null;
  readonly memory: {
    readonly ready: number | null;
    readonly steady: number;
    readonly peak: number;
    readonly turns: number;
  };
  readonly durability: string | null;
  readonly custody: number | null;
  readonly attempts: unknown;
  readonly processes: readonly { readonly api: string; readonly helper: string | null }[];
}
/** One start: the fixture's line, its spawn-to-line time, the custody child read while it held, its exit. */
interface Start {
  readonly line: ColdStart;
  readonly lineMs: number;
  readonly pid: number | undefined;
  readonly custody: { readonly rss: number; readonly ppid: number };
  readonly exit: { readonly code: number | null; readonly signal: string | null };
  /** The sidecar, alive once the fixture had exited: killed, and the case fails. */
  readonly left: readonly number[];
}

/** One `/bin/ps` column of `pid` as a number; NaN when `ps` finds no such process. */
function ps(column: "rss" | "ppid", pid: number): number {
  try {
    const out = execFileSync("/bin/ps", ["-o", `${column}=`, "-p", String(pid)], {
      encoding: "utf8",
      env: {},
    });
    return Number(out.trim());
  } catch {
    return Number.NaN;
  }
}

/** One bounded cold start from the box on the state root `home`. */
async function startOnce(b: PackedBox, home: string): Promise<Start> {
  const t0 = monotonicClock.now();
  const child = spawn(process.execPath, [...NODE, "cold-start.mjs"], {
    cwd: b.consumer,
    env: env(home),
    stdio: ["pipe", "pipe", "pipe"],
    timeout: BOUND,
    killSignal: "SIGKILL",
  });
  const exited = new Promise<Start["exit"]>((resolve) => {
    child.once("exit", (code, signal) => resolve({ code, signal }));
  });
  let err = "";
  child.stderr.setEncoding("utf8").on("data", (d: string) => (err += d));
  const raw = await new Promise<string>((resolve, reject) => {
    let out = "";
    child.stdout.setEncoding("utf8").on("data", (d: string) => {
      out += d;
      if (out.includes("\n")) {
        resolve(out.slice(0, out.indexOf("\n")));
      }
    });
    void exited.then((e) => {
      reject(new Error(`the fixture exited ${JSON.stringify(e)} before its line: ${err}`));
    });
  });
  const lineMs = monotonicClock.now() - t0;
  const line = JSON.parse(raw) as ColdStart;
  // Read while the fixture holds: the custody child's resident set (KiB) and its parent.
  const pid = line.custody ?? 0;
  const custody = { rss: 1024 * ps("rss", pid), ppid: ps("ppid", pid) };
  child.stdin.end("hand-off\n");
  const exit = await exited;
  const left = line.custody !== null && alive(line.custody) ? [line.custody] : [];
  for (const p of left) {
    process.kill(p, "SIGKILL");
  }
  return { line, lineMs, pid: child.pid, custody, exit, left };
}

/**
 * NFT-3's and NFT-4's record: `warmups` starts, then `samples` starts, sequential, each a fresh process
 * on one state root that the first warm-up start creates. One condition, `nft3.warm`.
 */
export async function runNft34(o: {
  readonly box: PackedBox;
  readonly warmups?: number;
  readonly samples?: number;
  readonly collection?: TimingCollection;
}) {
  const { box, warmups = 3, samples = 20, collection = "isolated" } = o;
  const home = mkdtempSync(join(box.box, "home-nft3-"));
  const starts: Start[] = [];
  for (let n = 0; n < warmups + samples; n += 1) {
    starts.push(await startOnce(box, home));
  }
  const at = (n: number) =>
    ({ iteration: n + 1, phase: n < warmups ? "warmup" : "sample" }) as const;
  const iterations = starts.map((s, n): TimingIteration => ({ ...at(n), ms: s.line.ready ?? -1 }));
  const condition = {
    name: "nft3.warm",
    collection,
    warmups: iterations.slice(0, warmups),
    samples: iterations.slice(warmups),
  };
  const [first] = starts;
  const record = timingRecord(
    {
      claim:
        "REQ-ARCH-910 (NFT-3): cold start to Engine ready, a fresh offline node process's time origin to the supervisor reading ready, the packed reference agent's C0 local composition on an existing state root",
      subjectDigest: unwrap(digest({ part: "reference-agent", benchmark: "nft3-start@1" }), "t99b"),
      qualification: {
        host: timingHost(),
        durability: { store: "sqlite", mode: first?.line.durability ?? "none" },
        workload: {
          name: "nft3-cold-start",
          parameters: { samples, warmups, idleTurns: first?.line.memory.turns ?? 0 },
        },
      },
    },
    [{ basis: monotonicClock.basis, condition }],
  );
  const ready = starts.map((s, n) => ({ ...at(n), ...s.line.roles, line: s.lineMs }));
  const memory = starts.map((s, n) => {
    const { ready: atReady, steady, peak } = s.line.memory;
    return { ...at(n), kernel: { ready: atReady, steady, peak }, custody: s.custody.rss };
  });
  return {
    record,
    ready: { unit: "ms", starts: ready },
    memory: { unit: "bytes", starts: memory },
    starts,
  };
}

/** Holds each start's checks: offline, each role from its own process, ready in order, warm, its exit. */
function held(starts: readonly Start[]) {
  const each = <T>(f: (s: Start, n: number) => T) => starts.map(f);
  expect(
    each((s) => s.line.start),
    "each start answers ready",
  ).toEqual(each(() => ({ ok: true, health: "ready" })));
  expect(
    each((s) => s.line.attempts),
    "the denial records no network attempt",
  ).toEqual(each(() => []));
  expect(
    each((s) => s.line.processes.map((p) => [p.api, p.helper])),
    "the only process started is the sidecar's fork",
  ).toEqual(each(() => [["fork", SIDECAR]]));
  expect(
    each((s) => ROLES.every((k) => (s.line.roles[k] ?? Infinity) <= (s.line.ready ?? -Infinity))),
    "each role reads ready at or before the engine's ready",
  ).toEqual(each(() => true));
  expect(
    each((s) => [s.line.pid === s.pid, Object.values(s.line.memory).every((v) => (v ?? 0) > 0)]),
    "the kernel process's memory is its own report",
  ).toEqual(each(() => [true, true]));
  expect(
    each((s) => [s.custody.ppid === s.line.pid, s.custody.rss > 0]),
    "the custody child's parent is the fixture",
  ).toEqual(each(() => [true, true]));
  expect(
    each((s) => s.line.existed),
    "the state root's files exist before every start but the first",
  ).toEqual(each((_s, n) => ({ ledger: n > 0, custody: n > 0 })));
  expect(
    each((s) => [s.exit, s.left]),
    "each fixture exits on its stdin line, leaving no sidecar",
  ).toEqual(each(() => [{ code: 0, signal: null }, []]));
}
/** Each condition's name, collection, warm-ups and samples, and whether each phase is in place. */
const shapeOf = (record: TimingRecord) =>
  record.conditions.map((c) => [
    c.name,
    c.collection,
    c.warmups.length,
    c.samples.length,
    [...c.warmups, ...c.samples].every(
      (x, n) => x.iteration === n + 1 && x.phase === (n < c.warmups.length ? "warmup" : "sample"),
    ),
  ]);
/** The host's swap, as `sysctl` reads it. */
const swap = () =>
  execFileSync("/usr/sbin/sysctl", ["-n", "vm.swapusage"], { encoding: "utf8", env: {} }).trim();

describe("NFT-3's and NFT-4's driver on the packed box (T99b deliverable 3)", () => {
  const b = newBox("heniochos-t99b-nft34-");
  beforeAll(() => void fill(b, ["denial.mjs", "cold-start.mjs"]), 300_000);
  afterAll(() => rmSync(b.box, { recursive: true, force: true }));

  // Run alone, by `COMMAND`, on the named Mac: skipped, and named as skipped, in every suite run.
  it.runIf(OUT?.startsWith("/") === true)(
    "writes the committed record: 20 starts after 3 warm-ups, isolated, each a fresh offline process on one state root, with the load and swap around it",
    async () => {
      const [startLoad, startSwap] = [loadavg(), swap()];
      const run = await runNft34({ box: b });
      const report = {
        recordedAt: new Date().toISOString(),
        load: { start: startLoad, end: loadavg() },
        swap: { start: startSwap, end: swap() },
        record: run.record,
        ready: run.ready,
        memory: run.memory,
      };
      held(run.starts);
      expect(checkTimingClaim(run.record).ok).toBe(true);
      writeFileSync(OUT ?? "", `${JSON.stringify(report, null, 2)}\n`);
    },
  );

  it("yields an admitted record from a short run (3 warm-ups, N = 5): warm-ups apart, each role ready at or before the engine and read from its own process, offline, warm after the first start, each exiting on its stdin line", async () => {
    const run = await runNft34({ box: b, samples: 5, collection: "parallel-suite" });
    expect(checkTimingClaim(run.record).ok).toBe(true);
    expect(shapeOf(run.record), "the warm-ups are apart from the samples").toEqual([
      ["nft3.warm", "parallel-suite", 3, 5, true],
    ]);
    held(run.starts);
  });

  // The committed record is a frozen, dated artifact of this ticket's run on the named Mac.
  it("holds the committed record: 20 starts after 3 warm-ups, isolated, on Node 26, each start's role instants, spawn-to-line time and memory per role beside it", () => {
    const report = JSON.parse(readFileSync(REPORT, "utf8")) as {
      readonly record: TimingRecord;
      readonly swap: { readonly start: string; readonly end: string };
      readonly ready: { readonly unit: string; readonly starts: readonly object[] };
      readonly memory: { readonly unit: string; readonly starts: readonly object[] };
    };
    expect(Object.keys(report)).toEqual([
      "recordedAt",
      "load",
      "swap",
      "record",
      "ready",
      "memory",
    ]);
    expect(checkTimingClaim(report.record).ok).toBe(true);
    expect(shapeOf(report.record)).toEqual([["nft3.warm", "isolated", 3, 20, true]]);
    expect([report.record.qualification.host.node, report.swap.start, report.swap.end]).toEqual([
      expect.stringMatching(/^26\./u),
      expect.stringMatching(/^total = .+ used = .+ free = /u),
      expect.stringMatching(/^total = .+ used = .+ free = /u),
    ]);
    const kept = (report.record.conditions[0]?.warmups ?? []).concat(
      report.record.conditions[0]?.samples ?? [],
    );
    const slots = (s: { readonly starts: readonly object[] }) =>
      s.starts.map((x) => ({ ...x }) as Record<string, unknown>);
    expect([report.ready.unit, report.memory.unit]).toEqual(["ms", "bytes"]);
    for (const per of [slots(report.ready), slots(report.memory)]) {
      expect(per.map((x) => [x.iteration, x.phase])).toEqual(
        kept.map((k) => [k.iteration, k.phase]),
      );
    }
    expect(
      slots(report.ready).every((x, n) =>
        ROLES.every((k) => (x[k] as number) <= (kept[n]?.ms ?? -1)),
      ),
    ).toBe(true);
    expect(JSON.stringify(report)).not.toMatch(/verdict|judgement/u);
  });
});
