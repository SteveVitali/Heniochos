// The crash-matrix harness (SD-077; ADR-248). It starts each crash child (`child.ts`) as a fresh Node
// process with a resolve hook that maps the first-party specifiers to the build (so it runs the same
// way from the package suite and from CI-11a's transpiled copy of the kit), kills it with SIGKILL at
// its boundary, and recovers in this process. A SQLite store is a file every process opens; the
// memory store lives here and is lent to each child (`remote.ts`). After recovery it reads back what
// the ledger recorded and what the world saw, for the oracle in `matrix.ts`. Every directory it makes
// is a per-run temporary directory, removed when the run ends, and every child is gone by then.
import { type ChildProcess, spawn } from "node:child_process";
import { copyFileSync, existsSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { basename, join } from "node:path";
import { createInterface } from "node:readline";
import type { RunRef } from "@heniochos/contracts";
import type { RecoveryActions, RecoveryReport } from "@heniochos/contracts/run";
import { type EffectTable, foldEvent, stateOf } from "@heniochos/effects";
import { type StoreAdapter, checkLedger, createLedger, createMemoryStore } from "@heniochos/ledger";
import { localHost, openSqliteStore, storeFiles } from "@heniochos/ledger/sqlite";
import type { OracleCheck } from "@heniochos/testkit";
import { proposal } from "../fixtures/gate.fixture.js";
import { PRE, VARIANTS } from "../fixtures/recovery.fixture.js";
import { CHILD_PROTOCOL, type Recovering, type Seed, type StoreInput } from "./child.js";
import {
  type Boundary,
  type CellObservation,
  type EffectRecords,
  type Variant,
  checkCell,
  checkRecords,
} from "./matrix.js";
import { serveStore } from "./remote.js";
import {
  type ActionFault,
  type Loop,
  REGISTRY,
  type ReaderFault,
  type RunRig,
  SCOPE,
  context,
  okOf,
  takeOver,
  worldActions,
} from "./rig.js";
import { type World, fileWorld } from "./world.js";

const SPECIFIERS = [
  "@heniochos/contracts",
  "@heniochos/contracts/authority",
  "@heniochos/contracts/compute",
  "@heniochos/contracts/run",
  "@heniochos/effects",
  "@heniochos/effects/replay",
  "@heniochos/ledger",
  "@heniochos/ledger/sqlite",
  "@heniochos/testkit",
];
const CHILD = new URL("./child.js", import.meta.url).href;
// The child's prelude: the build's entries by specifier, and a `.ts` source where no `.js` was emitted
// (the package suite runs the kit from source, which Node strips of its types).
const PRELUDE = `
import { registerHooks } from "node:module";
const input = JSON.parse(process.argv[1]);
registerHooks({
  resolve(s, c, next) {
    if (Object.hasOwn(input.urls, s)) return { url: input.urls[s], shortCircuit: true };
    try { return next(s, c); } catch (e) {
      if (s.endsWith(".js")) return next(s.slice(0, -3) + ".ts", c);
      throw e;
    }
  },
});
const { main } = await import(input.child);
await main(input);
`;

/** One store a matrix run uses, with the world beside it, in its own temporary directory. */
export interface Bench {
  readonly dir: string;
  readonly loop: Loop;
  readonly worldPath: string;
  readonly world: World;
  readonly input: StoreInput;
  /** The store this process recovers on: the memory store it lends, or its own handle on the file. */
  store(): StoreAdapter;
  close(): void;
}
export function bench(kind: "memory" | "sqlite", loop: Loop, dir: string): Bench {
  const worldPath = join(dir, "world.jsonl");
  const path = join(dir, "ledger.db");
  const memory = kind === "memory" ? createMemoryStore({ scope: SCOPE }) : undefined;
  let sqlite: ReturnType<typeof openSqliteStore> | undefined;
  return {
    dir,
    loop,
    worldPath,
    world: fileWorld(worldPath),
    input: memory ? { kind: "memory", descriptor: memory.describe() } : { kind: "sqlite", path },
    store: () => memory ?? (sqlite ??= openSqliteStore({ scope: SCOPE, path })),
    close: () => sqlite?.close(),
  };
}

/** A crash child's stage and its input. */
export type Stage =
  | { readonly stage: "seed"; readonly seeds: readonly Seed[] }
  | { readonly stage: "cut" | "storm"; readonly runs: readonly Recovering[] };
/** What a child reported: the runs it opened (`seed`), or each run's status (`cut`, `storm`). */
export interface ChildReport {
  readonly runs: Readonly<Record<string, string>>;
  readonly status: Readonly<Record<string, string>>;
}
/** Runs one crash child to its report: killed with SIGKILL there (`seed`, `cut`), or to its exit (`storm`). */
export async function crashChild(b: Bench, stage: Stage): Promise<ChildReport> {
  const input = {
    protocol: CHILD_PROTOCOL,
    urls: Object.fromEntries(SPECIFIERS.map((s) => [s, import.meta.resolve(s)])),
    child: CHILD,
    store: b.input,
    loop: b.loop,
    world: b.worldPath,
    ...stage,
  };
  const c: ChildProcess = spawn(
    process.execPath,
    ["--input-type=module", "-e", PRELUDE, JSON.stringify(input)],
    { stdio: ["ignore", "pipe", "inherit", "ipc"], serialization: "advanced" },
  );
  if (b.input.kind === "memory") {
    serveStore(c, b.store());
  }
  const exited = new Promise<void>((resolve) => c.once("exit", () => resolve()));
  try {
    const line = await new Promise<string | undefined>((resolve) => {
      createInterface({ input: c.stdout as NodeJS.ReadableStream }).once("line", resolve);
      c.once("exit", () => resolve(undefined));
    });
    // Each throw carries a content-free `code` (how the child ended), which the kit's reason names.
    const ended = () => c.signalCode ?? `status_${c.exitCode}`;
    if (line === undefined) {
      throw Object.assign(new Error(`crash child (${stage.stage}) exited before it reported`), {
        code: `crash_child_${stage.stage}_exited_${ended()}`,
      });
    }
    if (stage.stage !== "storm") {
      c.kill("SIGKILL");
    }
    await exited;
    if (stage.stage !== "storm" && c.signalCode !== "SIGKILL") {
      throw Object.assign(new Error(`crash child (${stage.stage}) was not killed by SIGKILL`), {
        code: `crash_child_${stage.stage}_not_sigkilled_${ended()}`,
      });
    }
    return { runs: {}, status: {}, ...(JSON.parse(line) as Partial<ChildReport>) };
  } finally {
    if (c.exitCode === null && c.signalCode === null) {
      c.kill("SIGKILL");
    }
  }
}

/** Copies a crashed SQLite bench (its store files and its world) into `dir`, a fresh bench's directory. */
export function snapshot(b: Bench, dir: string): void {
  for (const f of [...storeFiles(join(b.dir, "ledger.db")), { path: b.worldPath }]) {
    if (existsSync(f.path)) {
      copyFileSync(f.path, join(dir, basename(f.path)));
    }
  }
}

/** The id of the run a seed child opened for `name`. */
export function runOf(runs: Readonly<Record<string, string>>, name: string): string {
  const id = runs[name];
  if (id === undefined) {
    throw Object.assign(new Error(`no run was seeded for ${name}`), { code: "no_run_seeded" });
  }
  return id;
}
/** A seed with the cell it stands for (B6 and B7 are seeded at B4 and then cut off). */
export interface CellSeed extends Seed {
  readonly cell: Boundary;
}
/** The effect records of `run`, by ordinal, from the store. */
async function records(store: StoreAdapter, run: RunRef): Promise<EffectRecords[]> {
  const reader = createLedger({}, { store, registry: REGISTRY }).reader;
  const table: EffectTable = new Map();
  const seen = new Map<number, { records: [string, number][]; attempts: number[] }>();
  for await (const e of reader.events(run)) {
    foldEvent(table, e);
    const effect = (e.scope as { readonly effect?: number } | undefined)?.effect;
    if (effect !== undefined && e.kind.startsWith("effects.effect.")) {
      const s = seen.get(effect) ?? { records: [], attempts: [] };
      seen.set(effect, s);
      s.records.push([e.kind, e.seq as number]);
      if (e.kind === "effects.effect.dispatched") {
        s.attempts.push((e.payload as { readonly attempt: number }).attempt);
      }
    }
  }
  return [...seen.entries()]
    .sort(([a], [b]) => a - b)
    .map(([effect, s]) => {
      const r = table.get(effect);
      const outcome = r?.settled?.outcome as { kind: string; reason?: string } | undefined;
      return {
        effect,
        ...(r?.intent ? { intent: r.intent } : {}),
        records: s.records,
        attempts: s.attempts,
        ...(outcome
          ? {
              settled: {
                kind: outcome.kind,
                ...(outcome.reason ? { reason: outcome.reason } : {}),
              },
            }
          : {}),
        ...(r?.resolved ? { resolution: r.resolved.resolution } : {}),
        state: r ? stateOf(r, false) : "absent",
      };
    });
}

/** A resumed run: its writer and gate, the arguments it captured, and what its recovery reported. */
export type Resumed = RunRig & { readonly recovered: RecoveryReport };
/** What one matrix run observed: each cell, each run's records, and the store's checker report. */
export interface MatrixObservation {
  readonly cells: readonly CellObservation[];
  readonly runs: readonly (readonly [string, readonly EffectRecords[]])[];
  readonly violations: number;
  readonly reports: readonly string[];
}
/**
 * Recovers every seeded run in this process, then lets the resumed loop finish each B0 run (the crash
 * came before its first intent) and act on every outcome, and reads back each cell.
 */
export async function recoverAll(
  b: Bench,
  label: string,
  seeds: readonly CellSeed[],
  runs: Readonly<Record<string, string>>,
  o: {
    readonly reader?: ReaderFault;
    readonly action?: ActionFault;
    /** How this process resumes a run (default: the bench loop's takeover and recovery). */
    readonly resume?: (
      store: StoreAdapter,
      run: RunRef,
      actions: RecoveryActions,
    ) => Promise<Resumed>;
  } = {},
): Promise<MatrixObservation> {
  const store = b.store();
  const host = localHost();
  const cells: CellObservation[] = [];
  const out: (readonly [string, readonly EffectRecords[]])[] = [];
  const reports: string[] = [];
  for (const s of seeds) {
    const run = { scope: SCOPE, run: runOf(runs, s.name) } as RunRef;
    const actions = worldActions(b.world, run.run, s.variants, o.action ? { fault: o.action } : {});
    const rig = o.resume
      ? await o.resume(store, run, actions)
      : await takeOver(b.loop, store, host, run, actions, o.reader);
    const report: RecoveryReport = rig.recovered;
    reports.push(`${s.name} ${report.stop.kind}`);
    if (s.cell === "B0") {
      for (const v of s.variants) {
        await rig.gate.run(
          proposal(VARIANTS[v], rig.args, "acme-send", { preview: rig.args }),
          context(run),
          async (permit) => (
            b.world.act(run.run, permit.effect, v, permit.key),
            okOf("acme-send", rig.args)
          ),
          v === "Ip" ? { prepare: () => Promise.resolve({ precondition: PRE }) } : undefined,
        );
      }
    }
    for (const [i] of s.variants.entries()) {
      const view = await rig.gate.view(i + 1);
      if (view.ok && view.value.state !== "pending_approval" && view.value.state !== "permitted") {
        b.world.show(run.run, i + 1, view.value.state);
      }
    }
    await rig.writer.lease.release();
    const recs = await records(store, run);
    out.push([`${label} ${s.name}`, recs]);
    s.variants.forEach((v: Variant, i) => {
      const r = recs.find((x) => x.effect === i + 1) ?? {
        effect: i + 1,
        records: [],
        attempts: [],
        state: "absent",
      };
      const row = report.effects.find((x) => x.effect === i + 1);
      cells.push({
        name: `${label} ${s.cell} ${v}`,
        boundary: s.cell,
        variant: v,
        ...(row
          ? {
              row: {
                found: row.found,
                action: row.action,
                ...(row.reason ? { reason: row.reason } : {}),
              },
            }
          : {}),
        state: r.state,
        records: r,
        world: b.world.seen(run.run, i + 1),
      });
    });
  }
  const checked = await checkLedger(store, { registry: REGISTRY });
  return { cells, runs: out, violations: checked.violations.length, reports };
}

/** The oracle over one matrix observation: every cell, every run's records, and the ledger. */
export function oracle(o: MatrixObservation, label: string): readonly OracleCheck[] {
  return [
    ...o.cells.flatMap(checkCell),
    ...o.runs.flatMap(([run, recs]) => checkRecords(run, recs)),
    { name: `${label} the ledger verifies`, holds: o.violations === 0 },
    {
      name: `${label} every stop is confirmed`,
      holds: o.reports.every((r) => r.endsWith(" confirmed")),
    },
  ];
}

/** Runs `body` over a fresh bench in its own temporary directory, removed afterwards. */
export async function withBench<T>(
  kind: "memory" | "sqlite",
  loop: Loop,
  body: (b: Bench) => Promise<T>,
): Promise<T> {
  const dir = mkdtempSync(join(tmpdir(), "heniochos-t73-crash-"));
  const b = bench(kind, loop, dir);
  try {
    return await body(b);
  } finally {
    b.close();
    rmSync(dir, { recursive: true, force: true });
  }
}
