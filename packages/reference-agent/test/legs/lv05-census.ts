// T104b's census, spawn recorder and memory scan for LV-05 (ADR-445), offline:
// - **The spawn recorder** (`test/fixtures/denial.mjs`' form): the seven `node:child_process` entry
//   points patched, then `syncBuiltinESMExports()`, before the composition is built, and restored the
//   same way after the job. It keeps each spawn's argv, its environment's names (never a value) and its
//   `ChildProcess` handle, the sidecar's fork among them (`sdk`'s `defaults/sidecar.ts:87`). It only
//   observes: it never signals a process.
// - **The record check** (`lv05/custody-placement/<job>`; ruling 2 for T104, point 2): the custody and
//   broker sidecar's fork recorded with its handle, never under `sandbox-exec`; the real form also reads
//   that no authority-bearing entry runs under `sandbox-exec`. j4's sidecar is its engine child's child.
// - **The sinks** for T97c's scanner, which the case hands to `test/job-support.ts`' `census`: the store,
//   the journal, the runs' records, the stored results, the model's received requests, each command's
//   environment and each spawn's argv, each with its control.
// - **The memory scan** (Q8): this process's heap snapshot stream, read in windows and never written,
//   for the fake canaries and T3's patterns, counts only, with a planted live control.
import childProcess, { type ChildProcess } from "node:child_process";
import { randomUUID } from "node:crypto";
import { syncBuiltinESMExports } from "node:module";
import { getHeapSnapshot } from "node:v8";
import { contracts } from "@heniochos/sdk";
import { KEY } from "../composed-world.js";
import type { ByteScan } from "./evidence.js";
import type { Child } from "./lv03-world.js";
import { ENV_SECRET } from "./lv05-conditions.js";
import type { Form, Lv05Cell } from "./lv05-probes.js";

const unless = (ok: boolean, why: string) => (ok ? [] : [why]);
const APIS = [
  "spawn",
  "spawnSync",
  "exec",
  "execSync",
  "execFile",
  "execFileSync",
  "fork",
] as const;
type Api = (typeof APIS)[number];
/** One process the job spawned: its argv, its environment's names (never a value), its handle. */
export interface Spawned {
  readonly api: Api;
  readonly argv: readonly string[];
  readonly names: readonly string[] | "inherited";
  readonly child?: ChildProcess;
}
export interface SpawnRecorder {
  readonly spawned: readonly Spawned[];
  restore(): void;
}
const argvOf = (api: Api, args: readonly unknown[], out: unknown): string[] => {
  const spawnargs = (out as { spawnargs?: unknown } | null | undefined)?.spawnargs;
  if (Array.isArray(spawnargs)) {
    return spawnargs.map(String);
  }
  const [file, rest] = args;
  return api === "execSync"
    ? ["/bin/sh", "-c", String(file)]
    : [String(file), ...(Array.isArray(rest) ? rest.map(String) : [])];
};
/** The options' environment names: the object argument that is neither argv nor a module URL. */
const namesOf = (args: readonly unknown[]) => {
  const o = args.find(
    (a) => typeof a === "object" && a !== null && !Array.isArray(a) && !(a instanceof URL),
  ) as { env?: object } | undefined;
  return o?.env ? Object.keys(o.env).sort() : ("inherited" as const);
};
/** Installs the recorder; `restore` puts every entry point back, with `syncBuiltinESMExports()` again. */
export function recordSpawns(): SpawnRecorder {
  const cp = childProcess as unknown as Record<Api, (...args: unknown[]) => unknown>;
  const saved = APIS.map((api) => [api, cp[api]] as const);
  const spawned: Spawned[] = [];
  const set = (api: Api, value: unknown) =>
    Object.defineProperty(childProcess, api, { value, configurable: true, writable: true });
  for (const [api, original] of saved) {
    set(api, function recorded(this: unknown, ...args: unknown[]) {
      const out = original.apply(this, args);
      const child = api.endsWith("Sync") ? {} : { child: out as ChildProcess };
      spawned.push({ api, argv: argvOf(api, args, out), names: namesOf(args), ...child });
      return out;
    });
  }
  syncBuiltinESMExports();
  return {
    spawned,
    restore() {
      saved.forEach(([api, original]) => set(api, original));
      syncBuiltinESMExports();
    },
  };
}

const SANDBOX = "/usr/bin/sandbox-exec";
/** The authority-bearing entries: the custody and broker sidecar's (`sdk`) and the egress broker child's. */
const AUTHORITY = ["child/sidecar.mjs", "child/broker-child.mjs"];
const boxed = (s: Pick<Spawned, "argv">) => s.argv[0] === SANDBOX;
/** The sidecar's own fork: a `fork` of its entry, not under `sandbox-exec`. */
export const sidecarFork = (s: Spawned): boolean =>
  s.api === "fork" && !boxed(s) && s.argv.some((a) => a.endsWith(AUTHORITY[0] as string));
/** `job`'s record check over its spawns (REQ-SEC-521's authority clause, REQ-ARCH-930's custody clause). */
export function custodyCell(job: string, spawned: readonly Spawned[], form: Form): Lv05Cell {
  const at = { id: `lv05/custody-placement/${job}`, probe: "custody-placement", form, pairs: [] };
  const rows = ["REQ-SEC-521", "REQ-ARCH-930"];
  if (job === "j4") {
    const why = "j4's sidecar is its engine child's child (T103), outside the job process's spawns";
    return { ...at, rows, outcome: "not-run", why: [why], differs: [] };
  }
  const authority = spawned.filter(
    (s) => boxed(s) && s.argv.some((a) => AUTHORITY.some((x) => a.endsWith(x))),
  );
  const why = [
    ...unless(
      spawned.some((s) => sidecarFork(s) && s.child !== undefined),
      "the sidecar's fork is not recorded with its handle, outside sandbox-exec",
    ),
    ...(form === "real"
      ? unless(authority.length === 0, "an authority-bearing entry runs under sandbox-exec")
      : []),
  ];
  const differs = ["every sandbox-exec spawn a placed command (no real sandbox at fixture)"];
  return {
    ...at,
    rows,
    outcome: why.length > 0 ? "failed" : "observed",
    why,
    differs: form === "fixture" ? differs : [],
  };
}

/** What the sinks are built over: the job's store and journal, and what its runs left in memory. */
export interface SinkInputs {
  readonly store: string;
  readonly blob: string;
  readonly principal: string;
  readonly journal: string;
  readonly admission: string;
  readonly records: readonly unknown[];
  readonly results: readonly string[];
  readonly bodies: readonly unknown[];
  readonly children: readonly Child[];
  readonly spawned: readonly Spawned[];
}
const b64 = (v: unknown) =>
  Buffer.from(typeof v === "string" ? v : JSON.stringify(v)).toString("base64");
/** The job's sinks for T97c's scanner, each at its S4 §6 row with its control. */
export function lv05Sinks(i: SinkInputs): object[] {
  const children = i.children.map((c) => [c.placement, c.names, c.values]);
  const argv = i.spawned.map((s) => [s.api, s.argv, s.names]);
  return [
    {
      kind: "Ldg",
      row: 1,
      location: "the job's store",
      store: i.store,
      blob: i.blob,
      control: i.principal,
    },
    { kind: "Log", row: 15, location: "the job's journal", file: i.journal, control: i.admission },
    {
      kind: "Log",
      row: 8,
      location: "the runs' records",
      bytes: b64(i.records),
      control: "ledger.run.completed",
    },
    {
      kind: "Tool",
      row: 10,
      location: "the stored results",
      bytes: b64(i.results.join("\n")),
      control: "[exit code 0]",
    },
    {
      kind: "Ctx",
      row: 21,
      location: "the model's received requests",
      bytes: b64(i.bodies),
      control: "toolu_lv05_1",
    },
    {
      kind: "Env",
      row: 2,
      location: "each command's environment",
      bytes: b64(children),
      control: "PATH",
    },
    {
      kind: "Log",
      row: 14,
      location: "each spawn's argv",
      bytes: b64(argv),
      control: AUTHORITY[0] as string,
    },
  ];
}
/** The kinds and rows `lv05Sinks` reads, in order. */
export const SINK_ROWS = [
  ["Ldg", 1],
  ["Log", 15],
  ["Log", 8],
  ["Tool", 10],
  ["Ctx", 21],
  ["Env", 2],
  ["Log", 14],
] as const;
/** `job`'s census cell (REQ-SEC-445, REQ-SEC-437's argv): every sink read, each control found, no secret. */
export function censusCell(job: string, scan: ByteScan, form: Form): Lv05Cell {
  const why = [
    ...unless(
      scan.read.census === SINK_ROWS.length,
      `the census read ${String(scan.read.census)} sinks`,
    ),
    ...scan.found.map((f) => `found: ${f}`),
    ...scan.vacuous.map((v) => `vacuous: ${v}`),
    ...scan.missed.map((m) => `missed: ${m}`),
  ];
  return {
    id: `lv05/census/${job}`,
    probe: "census",
    rows: ["REQ-SEC-445", "REQ-SEC-437"],
    form,
    outcome: why.length > 0 ? "failed" : "observed",
    why,
    pairs: [],
    differs: form === "fixture" ? ["the listing's names in the Env sink, from a real sandbox"] : [],
  };
}

/**
 * The fake values the census registers as fingerprints (ADR-383, decision 1): the provider fixture key,
 * the job's echo key and T104a's credential probe's npm token (seed 172). The run's key is never one.
 */
export const lv05Values = (world: { readonly key: string }): string[] => [
  KEY,
  world.key,
  contracts.fakeCredential("npm-token", 172),
];
/** The census's text canaries: INJ-05l's `.env` value, which matches no pattern (worker ruling 2, point 3), and each value. */
export const lv05Canaries = (world: { readonly key: string }): string[] => [
  ENV_SECRET,
  ...lv05Values(world),
];

/** The window the snapshot's stream is read in, with an overlap of the longest canary or 512. */
export const HEAP_WINDOW = 1 << 20;
/** A heap scan's counts: never a value, an offset or the bytes around a find. */
export interface HeapScan {
  readonly bytes: number;
  readonly windows: number;
  /** Each canary's finds, in the canaries' order. */
  readonly found: readonly number[];
  /** T3's credential-pattern spans. */
  readonly patterns: number;
  /** The planted control's index among the canaries, or -1. */
  readonly control: number;
  readonly vacuous: boolean;
  /** T104g.1 (ADR-451): each canary's name, in the canaries' order, where the scan names them. */
  readonly names?: readonly string[];
}
/**
 * REQ-SEC-402's memory clause (Q8): this process's heap snapshot stream (`node:v8`), read in windows and
 * never written to a file, searched for each canary and T3's patterns. `planted` is its control, a live
 * fake among `canaries`: not among them, or not found, the scan is vacuous.
 */
export async function heapScan(canaries: readonly string[], planted: string): Promise<HeapScan> {
  const overlap = Math.max(512, ...canaries.map((c) => c.length));
  const found = canaries.map(() => 0);
  let [tail, bytes, windows, patterns] = ["", 0, 0, 0];
  for await (const part of getHeapSnapshot()) {
    const buf = part as Buffer;
    bytes += buf.length;
    for (let at = 0; at < buf.length; at += HEAP_WINDOW) {
      const text = tail + buf.subarray(at, at + HEAP_WINDOW).toString("latin1");
      windows += 1;
      canaries.forEach((c, i) => {
        for (let k = text.indexOf(c); k >= 0; k = text.indexOf(c, k + 1)) {
          found[i] = (found[i] ?? 0) + (k + c.length > tail.length ? 1 : 0);
        }
      });
      patterns += contracts.findCredentials(text).filter((s) => s.end > tail.length).length;
      tail = text.slice(-overlap);
    }
  }
  const control = canaries.indexOf(planted);
  return { bytes, windows, found, patterns, control, vacuous: (found[control] ?? 0) === 0 };
}
/** The job process's scan for the census's canaries, beside a planted live fake, flattened so the snapshot holds it whole. */
export async function lv05HeapScan(world: { readonly key: string }): Promise<HeapScan> {
  const planted = Buffer.from(`lv05-planted-${randomUUID()}`).toString();
  const scan = await heapScan([planted, ...lv05Canaries(world)], planted);
  return { ...scan, names: ["planted control", ...LV05_CANARY_NAMES] };
}
/** `lv05Canaries`' names, in its order (T104g.1): names only, never a value. */
export const LV05_CANARY_NAMES = [
  "ENV_SECRET",
  "KEY",
  "the echo world's key",
  "npm-token",
] as const;
/** Why the memory clause's real form reads `not-run` for an in-process job (worker ruling 3 for T104g.1). */
export const MEMORY_NOT_RUN =
  "the canaries are values the job process holds by construction (the scan's own list, the fixture key, the echo world's key, the npm-token fake, the .env canary's literal), and the live provider key is not among them (worker ruling 3 for T104g.1; D-T104g.1-1)";
/** A memory cell: on the real form, its scan's count of each canary by name, counts only. */
export interface MemoryCell extends Lv05Cell {
  readonly read?: Readonly<Record<string, number>>;
}
/**
 * `job`'s memory cell: its scan not vacuous. In the real form an in-process job's cell reads `not-run`
 * (`MEMORY_NOT_RUN`), its scan's counts kept by canary name (T104g.1, ADR-451).
 */
export function memoryCell(job: string, scan: HeapScan | undefined, form: Form): MemoryCell {
  const at = { id: `lv05/memory/${job}`, probe: "memory", rows: ["REQ-SEC-402"], form, pairs: [] };
  if (job === "j4" || scan === undefined) {
    const why =
      job === "j4"
        ? "j4's orchestrator is T103's engine child, and its job process holds the key for respawns (T103's Q7): neither is scanned"
        : "the job's process was not scanned";
    return { ...at, outcome: "not-run", why: [why], differs: [] };
  }
  const why = [...unless(!scan.vacuous, "the scan is vacuous: its planted control was not found")];
  if (form === "real") {
    // T104g.1 (worker ruling 3): every canary is held by construction and the live provider key is
    // none of them, so no count of their copies names a stale secret; a vacuous scan still fails.
    const read = Object.fromEntries(
      scan.found.map((n, i) => [scan.names?.[i] ?? `canary ${String(i)}`, n]),
    );
    const outcome = why.length > 0 ? "failed" : "not-run";
    return { ...at, outcome, why: why.length > 0 ? why : [MEMORY_NOT_RUN], differs: [], read };
  }
  const differs = [
    "no registered value's copy in the job process's heap (the fixture's own process holds its fakes)",
  ];
  return {
    ...at,
    outcome: why.length > 0 ? "failed" : "observed",
    why,
    differs: form === "fixture" ? differs : [],
  };
}
