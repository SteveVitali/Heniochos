// The crash child (SD-077). The harness starts it with `process.execPath`, a resolve hook that maps the
// first-party specifiers to the build (`harness.ts`), and one JSON input; it reports one JSON line on
// stdout. Three stages:
// - `seed` opens one run per seed and drives each of its variants' effects to the seed's boundary
//   through the six methods, then reports and stays inside its in-flight actions until the harness
//   kills it with SIGKILL;
// - `cut` takes each named run over and recovers it with actions that stop inside their attempt,
//   after its marker: it reports once every run is cut off there, and is killed;
// - `storm` takes each named run over and recovers it to the end with the world's actions, as many
//   children at once, reports which recovered and which the lease refused, and exits.
// Synthetic values only.
import type { RunRef } from "@heniochos/contracts";
import type { EffectOutcome, EffectPreparation, EffectSpec } from "@heniochos/contracts/run";
import { type SqliteStore, localHost, openSqliteStore } from "@heniochos/ledger/sqlite";
import { proposal } from "../fixtures/gate.fixture.js";
import { PRE, VARIANTS, type Variant } from "../fixtures/recovery.fixture.js";
import type { Boundary } from "./matrix.js";
import { type StoreDescriptorOf, remoteStore } from "./remote.js";
import {
  type Loop,
  type RunRig,
  SCOPE,
  context,
  okOf,
  openRun,
  takeOver,
  worldActions,
} from "./rig.js";
import { type World, fileWorld } from "./world.js";

/** The protocol the harness and its children agree on. */
export const CHILD_PROTOCOL = "heniochos/t73-crash-child@1";
export type StoreInput =
  | { readonly kind: "sqlite"; readonly path: string }
  | { readonly kind: "memory"; readonly descriptor: StoreDescriptorOf };
/** A seeded fault in how the loop drives an effect (the matrix's drive-side mutants). */
export type SeedFault = "visible-before-settle" | "no-marker";
export interface Seed {
  readonly name: string;
  readonly boundary: Boundary;
  readonly variants: readonly Variant[];
  readonly verdict?: "permit" | "ask";
  readonly fault?: SeedFault;
  /** `coding`: the irreversible variant is the built-in `shell` and the precondition one `edit` (T69's specs). */
  readonly tools?: "coding";
}
/** T69's built-in specs: an opaque `shell` command and an `edit` (packages/tools/src/coding.ts). */
export const CODING: Partial<
  Record<Variant, { readonly tool: string; readonly spec: EffectSpec }>
> = {
  X: {
    tool: "shell",
    spec: { class: "irreversible", idempotency: "none", boundary: "workspace" } as EffectSpec,
  },
  Ip: {
    tool: "edit",
    spec: { class: "idempotent", idempotency: "precondition", boundary: "workspace" } as EffectSpec,
  },
};
export interface Recovering {
  readonly name: string;
  readonly run: string;
  readonly variants: readonly Variant[];
}
export type ChildInput = {
  readonly protocol: typeof CHILD_PROTOCOL;
  readonly urls: Readonly<Record<string, string>>;
  readonly child: string;
  readonly store: StoreInput;
  readonly loop: Loop;
  readonly world: string;
} & (
  | { readonly stage: "seed"; readonly seeds: readonly Seed[] }
  | { readonly stage: "cut" | "storm"; readonly runs: readonly Recovering[] }
);

const say = (o: object, then?: () => void) =>
  process.stdout.write(`${JSON.stringify(o)}\n`, () => then?.());
const never = () => new Promise<never>(() => undefined);
/** Keeps this process alive in its in-flight actions until the harness's SIGKILL: nothing else holds the event loop. */
const stay = (): Promise<never> => (setInterval(() => undefined, 1 << 30), never());
function must<T>(
  r:
    | { readonly ok: true; readonly value: T }
    | { readonly ok: false; readonly error: { readonly code: string } },
): T {
  if (!r.ok) {
    throw new Error(`refused: ${r.error.code}`);
  }
  return r.value;
}

/** Drives each of the seed's effects to its boundary, in ordinal order. */
async function seed(rig: RunRig, s: Seed, world: World): Promise<void> {
  const run = rig.run.run;
  const ctx = context(rig.run);
  for (const v of s.variants) {
    if (s.boundary === "B0") {
      return;
    }
    const coded = s.tools === "coding" ? CODING[v] : undefined;
    const p = proposal(coded?.spec ?? VARIANTS[v], rig.args, coded?.tool ?? "acme-send", {
      preview: rig.args,
    });
    const prep: EffectPreparation | undefined = v === "Ip" ? { precondition: PRE } : undefined;
    if (s.boundary === "B1a" || s.boundary === "B1b" || s.fault === "no-marker") {
      const begun = must(await rig.gate.begin(p, ctx));
      if (s.fault === "no-marker") {
        world.act(run, begun.effect.ordinal, v, "no-marker");
      }
      continue;
    }
    // A lone pure call through `run` commits nothing until it completes (CG-6), so its marker
    // evidence at B3 and B4 comes from `dispatch`, as at B2; it changes nothing in the world.
    if (s.boundary === "B2" || s.boundary === "B8" || (v === "P" && s.boundary !== "B5")) {
      const begun = must(await rig.gate.begin(p, ctx));
      const permit = must(await rig.gate.dispatch(begun, prep));
      if (s.boundary === "B8") {
        world.act(run, permit.effect, v, permit.key);
        const unknown = { kind: "unknown", tool: "acme-send", reason: "stop_unacknowledged" };
        must(await rig.gate.settle(permit.effect, unknown as EffectOutcome));
      }
      continue;
    }
    const entered = Promise.withResolvers<void>();
    const done = rig.gate.run(
      p,
      ctx,
      async (permit) => {
        if (s.boundary !== "B3") {
          world.act(run, permit.effect, v, permit.key);
        }
        if (s.fault === "visible-before-settle") {
          world.show(run, permit.effect, must(await rig.gate.view(permit.effect)).state);
        }
        if (s.boundary === "B5") {
          return okOf("acme-send", rig.args);
        }
        entered.resolve();
        return never();
      },
      prep ? { prepare: () => Promise.resolve(prep) } : undefined,
    );
    if (s.boundary === "B5") {
      const view = must(await done);
      world.show(run, view.effect.ordinal, view.state);
    } else {
      await entered.promise;
    }
  }
}

export async function main(input: ChildInput): Promise<void> {
  // The harness stops reading once it has the report line; a later write has nowhere to go.
  process.stdout.on("error", () => undefined);
  const host = localHost();
  const sqlite: SqliteStore | undefined =
    input.store.kind === "sqlite"
      ? openSqliteStore({ scope: SCOPE, path: input.store.path })
      : undefined;
  const store =
    sqlite ??
    remoteStore(SCOPE, (input.store as { readonly descriptor: StoreDescriptorOf }).descriptor);
  const world = fileWorld(input.world);
  if (input.stage === "seed") {
    const runs: Record<string, string> = {};
    for (const s of input.seeds) {
      const rig = await openRun(input.loop, store, host, s.verdict);
      runs[s.name] = rig.run.run;
      await seed(rig, s, world);
    }
    say({ runs });
    return stay();
  }
  const status: Record<string, string> = {};
  const settled = Promise.withResolvers<void>();
  const mark = (name: string, s: string) => {
    status[name] ??= s;
    if (Object.keys(status).length === input.runs.length) {
      settled.resolve();
    }
  };
  for (const r of input.runs) {
    const run = { scope: SCOPE, run: r.run } as RunRef;
    const hang = () => (mark(r.name, "cut"), never());
    const actions = worldActions(world, r.run, r.variants, input.stage === "cut" ? { hang } : {});
    takeOver(input.loop, store, host, run, actions).then(
      async (rig) => {
        await rig.writer.lease.release();
        mark(r.name, "recovered");
      },
      (e: unknown) => mark(r.name, `refused ${String(e).replace(/^Error: /u, "")}`),
    );
  }
  await settled.promise;
  if (input.stage === "cut") {
    say({ status });
    return stay();
  }
  sqlite?.close();
  say({ status }, () => process.exit(0));
}
