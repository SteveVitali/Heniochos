// FIX.12's cases (ADR-405; REQ-RUN-331's dead-holder fast path, R3 §5.3 item 3): the local host's
// probe reads, on macOS, the start time of the process now holding a lease holder's pid. AC1 to AC4 run
// over fake reads and an injected exec; AC5 runs real child processes on macOS only, each spawned by
// `process.execPath` with an empty environment, waited for by its line and its exit, and killed with
// SIGKILL in teardown. Nothing here writes a file, opens a socket or sleeps.
import { type ChildProcessWithoutNullStreams, spawn } from "node:child_process";
import { dirname, join } from "node:path";
import { createInterface } from "node:readline";
import { fileURLToPath } from "node:url";
import type { LeaseHolder } from "@heniochos/contracts/run";
import { type LeaseHost, holderDead } from "@heniochos/ledger";
import { localHost } from "@heniochos/ledger/sqlite";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  type ExecFile,
  type HostReads,
  START_TOLERANCE_MS,
  holderProbe,
  ownStart,
  parseLstart,
  startReader,
} from "../src/host-probe.js";

const HOST = "host-a";
const INSTANCE = "instance-1" as LeaseHolder["instance"];
const OFF_MACOS = process.platform !== "darwin";
const NO_READER = "no start reader off macOS, so the probe answers as before (ADR-405 decision 9)";
const SELF = 100;
const P_SELF = "2026-12-15T15:00:00.000Z";
const P = "2026-12-15T14:00:00.000Z";
const OTHER = 4242;
const at = (instant: string, deltaMs: number): number => Date.parse(instant) + deltaMs;
const iso = (ms: number): string => new Date(ms).toISOString();
const holder = (pid: number, processStart = P): LeaseHolder => ({
  host: HOST,
  pid,
  processStart,
  instance: INSTANCE,
});

/** Start readings by pid, in epoch milliseconds; undefined is unreadable. */
type Starts = Readonly<Record<number, number | undefined>>;

/** A fake `process.kill(pid, 0)`: it throws an error with `code`, or returns when there is none. */
const signalling = (code?: string) => (pid: number) => {
  if (code !== undefined) {
    throw Object.assign(new Error(`kill ${code}`), { code, pid });
  }
};

/** Fake reads: a signal that throws `code` (or returns), and start readings by pid. */
function fake(given: { readonly code?: string; readonly starts?: Starts }) {
  const starts: Starts = { [SELF]: at(P_SELF, -400), ...given.starts };
  const signal = vi.fn(signalling(given.code));
  const readStart = vi.fn((pid: number): number | undefined => starts[pid]);
  const reads: HostReads = { self: { pid: SELF, processStart: P_SELF }, signal, readStart };
  const probe = holderProbe(reads);
  const host: LeaseHost = { process: { host: HOST, pid: SELF, processStart: P_SELF }, probe };
  return { signal, readStart, probe, host };
}
type Fake = Parameters<typeof fake>[0];

const NO_START = { kind: "running" };
const running = (processStart: string) => ({ kind: "running", processStart });
const UNREAD: Starts = { [OTHER]: undefined };

interface Row {
  readonly row: string;
  readonly holder: LeaseHolder;
  readonly reads: Fake;
  readonly answer: object;
  readonly dead: boolean;
  readonly signalled: readonly number[];
  readonly read: readonly number[];
}
const ROWS: readonly Row[] = [
  {
    row: "a. this process",
    holder: holder(SELF, P_SELF),
    reads: {},
    answer: running(P_SELF),
    dead: false,
    signalled: [],
    read: [],
  },
  ...[0, -1, 1.5].map((pid) => ({
    row: `b. pid ${pid}`,
    holder: holder(pid),
    reads: {},
    answer: NO_START,
    dead: false,
    signalled: [],
    read: [],
  })),
  {
    row: "c. ESRCH",
    holder: holder(OTHER),
    reads: { code: "ESRCH" },
    answer: { kind: "gone" },
    dead: true,
    signalled: [OTHER],
    read: [],
  },
  {
    row: "d. EINVAL",
    holder: holder(OTHER),
    reads: { code: "EINVAL" },
    answer: NO_START,
    dead: false,
    signalled: [OTHER],
    read: [],
  },
  ...(
    [
      ["e. alive, start P - 3 s (a floored reading)", -3_000, false],
      ["f. alive, start P + 5,000 ms (the bound)", 5_000, false],
      ["g. alive, start P + 5,001 ms", 5_001, true],
      ["h. alive, start P + 85.4 s (the probe's first reuse)", 85_400, true],
      ["i. alive, start P - 1 h (a late record, as after a host sleep)", -3_600_000, false],
    ] as const
  ).map(([row, deltaMs, dead]) => ({
    row,
    holder: holder(OTHER),
    reads: { starts: { [OTHER]: at(P, deltaMs) } },
    answer: running(dead ? iso(at(P, deltaMs)) : P),
    dead,
    signalled: [OTHER],
    read: [SELF, OTHER],
  })),
  {
    row: "j. EPERM, start P + 600 s",
    holder: holder(OTHER),
    reads: { code: "EPERM", starts: { [OTHER]: at(P, 600_000) } },
    answer: running(iso(at(P, 600_000))),
    dead: true,
    signalled: [OTHER],
    read: [SELF, OTHER],
  },
  {
    row: "j. EPERM, start P - 1 s",
    holder: holder(OTHER),
    reads: { code: "EPERM", starts: { [OTHER]: at(P, -1_000) } },
    answer: running(P),
    dead: false,
    signalled: [OTHER],
    read: [SELF, OTHER],
  },
  {
    row: "j. EPERM, start unreadable",
    holder: holder(OTHER),
    reads: { code: "EPERM", starts: UNREAD },
    answer: NO_START,
    dead: false,
    signalled: [OTHER],
    read: [SELF, OTHER],
  },
  {
    row: "k. alive, start unreadable",
    holder: holder(OTHER),
    reads: { starts: UNREAD },
    answer: NO_START,
    dead: false,
    signalled: [OTHER],
    read: [SELF, OTHER],
  },
  {
    row: "l. a holder at this process's pid, recorded 600 s before it",
    holder: holder(SELF, iso(at(P_SELF, -600_000))),
    reads: {},
    answer: running(iso(at(P_SELF, -400))),
    dead: true,
    signalled: [SELF],
    read: [SELF, SELF],
  },
  ...["garbage", "2026-01-01"].map((processStart) => ({
    row: `m. a holder start that does not parse (${processStart})`,
    holder: holder(OTHER, processStart),
    reads: { starts: { [OTHER]: at(P, 600_000) } },
    answer: NO_START,
    dead: false,
    signalled: [OTHER],
    read: [],
  })),
  ...[at(P_SELF, 5_001), undefined].map((own) => ({
    row: `n. the self-check failing (this process read ${own === undefined ? "unreadable" : "at P_self + 5,001 ms"})`,
    holder: holder(OTHER),
    reads: { starts: { [SELF]: own, [OTHER]: at(P, 5_001) } },
    answer: NO_START,
    dead: false,
    signalled: [OTHER],
    read: [SELF],
  })),
];

describe("AC1: the decision table, over fake reads on darwin", () => {
  it.each(ROWS)("$row", ({ holder: held, reads, answer, dead, signalled, read }) => {
    const probed = fake(reads);
    expect(probed.probe(held)).toStrictEqual(answer);
    expect(probed.signal.mock.calls.map(([pid]) => pid)).toEqual(signalled);
    expect(probed.readStart.mock.calls.map(([pid]) => pid)).toEqual(read);
    expect(holderDead(fake(reads).host, held)).toBe(dead);
  });
});

describe("AC2: the self-check's memory and the kept start", () => {
  const LATER = { starts: { [OTHER]: at(P, 5_001) } };
  const ownReads = (probed: ReturnType<typeof fake>) =>
    probed.readStart.mock.calls.filter(([pid]) => pid === SELF).length;

  it("keeps a passed self-check: two probes of row g's holder read this process's start once", () => {
    const probed = fake(LATER);

    const answers = [probed.probe(holder(OTHER)), probed.probe(holder(OTHER))];

    expect(answers).toStrictEqual([running(iso(at(P, 5_001))), running(iso(at(P, 5_001)))]);
    expect(ownReads(probed)).toBe(1);
  });

  it("keeps no failed self-check: no start, then the later start, reading this process twice", () => {
    const probed = fake(LATER);
    probed.readStart.mockImplementationOnce(() => undefined);

    const answers = [probed.probe(holder(OTHER)), probed.probe(holder(OTHER))];

    expect(answers).toStrictEqual([NO_START, running(iso(at(P, 5_001)))]);
    expect(ownReads(probed)).toBe(2);
  });

  it.each(["darwin", "linux"])(
    "takes this process's start from a finite time origin on %s, never calling the start reader",
    (platform) => {
      const exec = vi.fn<ExecFile>(() => "Tue Dec 15 15:44:52 2026\n");
      const reader = startReader(platform, exec);

      const start = ownStart({
        timeOrigin: at(P_SELF, 0.25),
        now: () => at(P_SELF, 9_000.4),
        uptime: () => 1.5,
      });

      expect(start).toBe(P_SELF);
      expect(reader === undefined).toBe(platform !== "darwin");
      expect(exec).not.toHaveBeenCalled();
    },
  );

  it.each([Number.NaN, Number.POSITIVE_INFINITY])(
    "takes today's formula over the injected clocks when the time origin is %s",
    (timeOrigin) => {
      const start = ownStart({ timeOrigin, now: () => at(P_SELF, 9_000.4), uptime: () => 1.5 });

      expect(start).toBe(iso(at(P_SELF, 7_500)));
    },
  );

  it("records the first real localHost() start no earlier than the real reader's reading of this process, within the tolerance", ({
    skip,
  }) => {
    skip(OFF_MACOS, NO_READER);
    const read = startReader("darwin")?.(process.pid) ?? Number.NaN;

    const recorded = Date.parse(localHost().process.processStart);

    expect(recorded - read).toBeGreaterThanOrEqual(0);
    expect(recorded - read).toBeLessThanOrEqual(START_TOLERANCE_MS);
  });

  it("keeps one start for the process: two localHost() calls agree, and each probe answers the other's holder", () => {
    const [first, second] = [localHost(), localHost()];
    const holderOf = (host: LeaseHost): LeaseHolder => ({ ...host.process, instance: INSTANCE });

    expect(first.process).toStrictEqual(second.process);
    const answer = OFF_MACOS ? NO_START : running(second.process.processStart);
    expect(first.probe(holderOf(second))).toStrictEqual(answer);
    expect(second.probe(holderOf(first))).toStrictEqual(answer);
  });
});

describe("AC3: the lstart parser", () => {
  it.each([
    ["Tue Dec 15 15:44:52 2026", Date.UTC(2026, 11, 15, 15, 44, 52)],
    ["Tue Dec 15 15:44:52 2026    \n", Date.UTC(2026, 11, 15, 15, 44, 52)],
    ["Mon Jan  5 03:04:05 2026", Date.UTC(2026, 0, 5, 3, 4, 5)],
    ["", undefined],
    ["garbage", undefined],
    ["Tue Dec 15 15:44:52 26", undefined],
  ])("reads %j as %s", (text, expected) => {
    expect(parseLstart(text)).toBe(expected);
  });
});

describe("AC4: the reader's bounds and the other platforms, over an injected exec", () => {
  it("runs one /bin/ps on darwin, bounded by exactly the contract's options", () => {
    const exec = vi.fn<ExecFile>(() => "Tue Dec 15 15:44:52 2026    \n");

    const read = startReader("darwin", exec)?.(OTHER);

    expect(read).toBe(Date.UTC(2026, 11, 15, 15, 44, 52));
    expect(exec.mock.calls).toStrictEqual([
      [
        "/bin/ps",
        ["-o", "lstart=", "-p", "4242"],
        {
          encoding: "utf8",
          env: { LC_ALL: "C", TZ: "UTC" },
          timeout: 2_000,
          killSignal: "SIGKILL",
          maxBuffer: 4_096,
          stdio: ["ignore", "pipe", "ignore"],
          shell: false,
        },
      ],
    ]);
  });

  it.each([
    ["a timeout", { code: "ETIMEDOUT", signal: "SIGKILL" }],
    ["a status-1 exit", { status: 1 }],
  ])("reads no start on darwin when the exec throws %s", (_name, fields) => {
    const exec = vi.fn<ExecFile>(() => {
      throw Object.assign(new Error("/bin/ps failed"), fields);
    });

    expect(startReader("darwin", exec)?.(OTHER)).toBeUndefined();
    expect(exec).toHaveBeenCalledTimes(1);
  });

  it.each(["linux", "win32", "freebsd"])(
    "has no start reader on %s, so the probe answers as before, with nothing executed",
    (platform) => {
      const exec = vi.fn<ExecFile>(() => "Tue Dec 15 15:44:52 2026\n");
      const readStart = startReader(platform, exec);
      const probeWith = (code?: string) =>
        holderProbe({
          self: { pid: SELF, processStart: P_SELF },
          signal: signalling(code),
          readStart,
        });

      expect(readStart).toBeUndefined();
      expect(probeWith("ESRCH")(holder(OTHER))).toStrictEqual({ kind: "gone" });
      expect(probeWith()(holder(OTHER, iso(at(P, -600_000))))).toStrictEqual(NO_START);
      expect(probeWith()(holder(SELF, P_SELF))).toStrictEqual(NO_START);
      expect(exec).not.toHaveBeenCalled();
    },
  );
});

describe("AC5: real processes, on macOS only", () => {
  const CHILD = join(dirname(fileURLToPath(import.meta.url)), "fixtures", "host.child.mjs");
  const spawned: {
    readonly child: ChildProcessWithoutNullStreams;
    readonly exited: Promise<void>;
  }[] = [];
  afterEach(async () => {
    const left = spawned.splice(0);
    for (const { child } of left) {
      child.kill("SIGKILL");
    }
    await Promise.all(left.map(({ exited }) => exited));
  });

  /** A fixture child, by its own `localHost().process` line; teardown kills it. */
  async function hostChild() {
    const child = spawn(process.execPath, [CHILD], { env: {}, stdio: ["pipe", "pipe", "pipe"] });
    const exited = new Promise<void>((resolve) => child.once("exit", () => resolve()));
    spawned.push({ child, exited });
    let stderr = "";
    child.stderr.on("data", (chunk: Buffer) => {
      stderr += chunk.toString("utf8");
    });
    const line = await new Promise<string>((resolve, reject) => {
      createInterface({ input: child.stdout }).once("line", resolve);
      child.once("exit", (code) => reject(new Error(`host child exited ${code}: ${stderr}`)));
    });
    const held = { ...(JSON.parse(line) as LeaseHost["process"]), instance: INSTANCE };
    expect(held.pid).toBe(child.pid);
    return { child, exited, held };
  }
  const shifted = (held: LeaseHolder, deltaMs: number): LeaseHolder => ({
    ...held,
    processStart: iso(Date.parse(held.processStart) + deltaMs),
  });

  it("a. answers a live child's own holder running with its start, not dead", async ({ skip }) => {
    skip(OFF_MACOS, NO_READER);
    const { held } = await hostChild();
    const host = localHost();

    expect(host.probe(held)).toStrictEqual(running(held.processStart));
    expect(holderDead(host, held)).toBe(false);
  });

  it("b. finds the child's pid with a record 600 s before its own start dead", async ({ skip }) => {
    skip(OFF_MACOS, NO_READER);
    const { held } = await hostChild();
    const host = localHost();
    const far = shifted(held, -600_000);

    const answer = host.probe(far);

    expect(answer.kind).toBe("running");
    expect(answer).not.toStrictEqual(running(far.processStart));
    expect(holderDead(host, far)).toBe(true);
  });

  it("c. answers the child's pid with a record 600 s after its own start running with that record, not dead", async ({
    skip,
  }) => {
    skip(OFF_MACOS, NO_READER);
    const { held } = await hostChild();
    const host = localHost();
    const later = shifted(held, 600_000);

    expect(host.probe(later)).toStrictEqual(running(later.processStart));
    expect(holderDead(host, later)).toBe(false);
  });

  it("d. finds a child killed with SIGKILL dead after its exit", async ({ skip }) => {
    skip(OFF_MACOS, NO_READER);
    const { child, exited, held } = await hostChild();
    const host = localHost();

    child.kill("SIGKILL");
    await exited;

    expect(holderDead(host, held)).toBe(true);
  });

  it("e. reads pid 1, which answers EPERM, as alive for a record at the test's start and dead for one in 2000", ({
    skip,
  }) => {
    skip(OFF_MACOS, NO_READER);
    const testStart = iso(Date.now());
    let code: unknown;
    try {
      process.kill(1, 0);
    } catch (error) {
      code = (error as { readonly code?: unknown }).code;
    }
    skip(code !== "EPERM", "pid 1 answers this user's signal: no EPERM to read");
    const host = localHost();
    const atOne = (processStart: string): LeaseHolder => ({
      host: host.process.host,
      pid: 1,
      processStart,
      instance: INSTANCE,
    });

    expect(host.probe(atOne(testStart))).toStrictEqual(running(testStart));
    expect(holderDead(host, atOne(testStart))).toBe(false);
    expect(holderDead(host, atOne("2000-01-01T00:00:00.000Z"))).toBe(true);
  });
});
