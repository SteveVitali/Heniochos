// T73 AC2 (REQ-RUN-306): the hand-rolled loop of `hand-rolled.ts`, which imports only `ledger` and
// `effects`, gets each guarantee the row lists through the six methods, over a memory store in one
// process: durable intents and markers (the record is committed before the tool runs), keys (one per
// effect, from ledger identity, across a takeover), typed unknowns, recovery by class, and the run
// lease (a live holder refuses a takeover; a superseded writer appends nothing). The SIGKILL forms are
// the crash matrix's `hand-rolled` target. Synthetic values only.
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import type { ContentRef, RunRef } from "@heniochos/contracts";
import type { EffectOutcome, EffectSpec } from "@heniochos/contracts/run";
import { effectKey } from "@heniochos/effects";
import {
  type LeaseHost,
  type StoreAdapter,
  createLedger,
  createMemoryStore,
  testKeystore,
} from "@heniochos/ledger";
import type { OracleCheck, Scenario } from "@heniochos/testkit";
import { HEADER, REGISTRY, SCOPE, context, okOf, worldActions } from "./crash/rig.js";
import { fileWorld } from "./crash/world.js";
import { decisionDrafts, decisions, proposal } from "./fixtures/gate.fixture.js";
import { VARIANTS, fence, reservations, revalidator } from "./fixtures/recovery.fixture.js";
import { type LoopDeps, resumeLoop, startLoop } from "./hand-rolled.js";

/** Process `pid` of one host, whose probe reports each pid of `live` running and every other gone. */
const host = (pid: number, live: readonly number[] = [pid]): LeaseHost => ({
  process: { host: "host-1", pid, processStart: "2026-01-01T00:00:00.000Z" },
  probe: (h) => (live.includes(h.pid) ? { kind: "running" } : { kind: "gone" }),
});
const deps = (store: StoreAdapter, h: LeaseHost): LoopDeps => ({
  store,
  host: h,
  keystore: testKeystore(),
  registry: REGISTRY,
  decide: decisions(),
  decisionDrafts,
  recovery: (writer, reader) => ({
    fence: fence("confirmed", () => writer, reader),
    revalidator: revalidator(),
    reservations: reservations(),
  }),
});
const utf8 = (t: string) => new TextEncoder().encode(t);
const check = (name: string, holds: boolean): OracleCheck => ({ name, holds });

async function guarantees(): Promise<readonly OracleCheck[]> {
  const dir = mkdtempSync(join(tmpdir(), "heniochos-t73-adoption-"));
  try {
    const store = createMemoryStore({ scope: SCOPE });
    const world = fileWorld(join(dir, "world.jsonl"));
    const reader = createLedger({}, { store, registry: REGISTRY }).reader;
    const loop = await startLoop(deps(store, host(1)), HEADER);
    const run = loop.writer.run;
    const kinds = async () => {
      const out: string[] = [];
      for await (const e of reader.events(run)) {
        out.push(e.kind);
      }
      return out;
    };
    const ctx = context(run);
    const args = await loop.writer.content.capture({
      bytes: utf8("{}"),
      mediaType: "application/json",
    });
    if (!args.ok) {
      return [check("capture", false)];
    }
    const ref = args.value.ref as ContentRef;
    // run: intent and marker are durable before the tool acts, and the tool is sent the effect's key.
    let durable = false;
    let sent = "";
    const keyed = await loop.call("send", VARIANTS.Ik as EffectSpec, utf8("{}"), ctx, async (p) => {
      const seen = await kinds();
      durable =
        seen.includes("effects.effect.intended") && seen.includes("effects.effect.dispatched");
      sent = p.key;
      world.act(run.run, p.effect, "Ik", p.key);
      return okOf("send", ref);
    });
    const key = effectKey({ runId: run.run, effect: keyed.effect.ordinal } as never);
    // begin, dispatch, settle and resolve: an irreversible call the loop settles `unknown`, then a principal resolves.
    const p = (v: keyof typeof VARIANTS) =>
      proposal(VARIANTS[v], ref, "acme-send", { preview: ref });
    const begun = await loop.gate.begin(p("X"), ctx);
    const permit = begun.ok ? await loop.gate.dispatch(begun.value) : begun;
    const unknown = {
      kind: "unknown",
      tool: "acme-send",
      reason: "stop_unacknowledged",
    } as EffectOutcome;
    const settled = permit.ok ? await loop.gate.settle(permit.value.effect, unknown) : permit;
    const resolved = permit.ok
      ? await loop.gate.resolve(permit.value.effect, { resolution: "applied", by: "principal" })
      : permit;
    // A crash with an irreversible and a keyed call dispatched: in doubt, with nothing settled.
    const inDoubt: number[] = [];
    for (const v of ["X", "Ik"] as const) {
      const b = await loop.gate.begin(p(v), ctx);
      const d = b.ok ? await loop.gate.dispatch(b.value) : b;
      inDoubt.push(d.ok ? d.value.effect : -1);
    }
    const variants = ["Ik", "X", "X", "Ik"] as const;
    const recovery = {
      placements: ["placement-1"] as never,
      context: ctx,
      actions: worldActions(world, run.run, variants),
    };
    const held = await resumeLoop(deps(store, host(2, [1, 2])), run as RunRef, recovery).then(
      () => "taken",
      (e: unknown) => String(e),
    );
    const resumed = await resumeLoop(deps(store, host(2)), run as RunRef, recovery);
    const rows = resumed.recovered?.effects ?? [];
    const row = (e: number) => rows.find((r) => r.effect === e);
    const stale = await loop.gate.settle(inDoubt[0] ?? -1, unknown);
    await resumed.writer.lease.release();
    return [
      check(
        "run: the intent and its marker are durable before the tool acts",
        durable && keyed.state === "settled",
      ),
      check(
        "keys: the tool is sent the effect's key, from the run id and the ordinal",
        key.ok && sent === key.value,
      ),
      check(
        "settle: the loop's own typed unknown",
        settled.ok && settled.value.state === "settled_unknown",
      ),
      check(
        "resolve: a principal resolves the unknown",
        resolved.ok && resolved.value.state === "resolved",
      ),
      check(
        "the lease: a live holder refuses a takeover",
        held === "Error: takeover refused: held",
      ),
      check(
        "recover: an irreversible call in doubt settles a typed unknown",
        row(inDoubt[0] ?? -1)?.state === "settled_unknown",
      ),
      check(
        "recover: a keyed call in doubt is re-executed under its one key",
        row(inDoubt[1] ?? -1)?.state === "settled" &&
          world.seen(run.run, inDoubt[1] ?? -1).keys.every((k) => k === row(inDoubt[1] ?? -1)?.key),
      ),
      check(
        "the lease: the superseded writer appends nothing",
        !stale.ok && stale.error.code === "superseded",
      ),
    ];
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

export const HAND_ROLLED_CASES: readonly Scenario[] = [
  {
    id: "a-hand-rolled-ledger-and-effects-loop-gets-each-guarantee-through-the-six-methods",
    run: guarantees,
  },
];
