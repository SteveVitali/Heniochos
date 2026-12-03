import "./no-network.js";
// T94l's governance on the composed engine (ADR-325; AC4, AC6): T71's module over custody's per-scope
// ports, keystore's `erasureAppliedBody`, the held handle's cancel and the release's `covers`. An erase
// after a run exits destroys through the scope's port and records the real receipt; a main-port mutant
// is blocked while the scope's port holds its lease; a live run is asked to stop through the host; with
// custody lost nothing is destroyed. The composition exposes the module and the coordinator once the
// engine starts over the store, and refuses every policy change at C0, as T94m.3's `authorize` does.
import type { RunRef } from "@heniochos/contracts";
import { erasureAppliedBody } from "@heniochos/keystore";
import { createGovernance, systemStream } from "@heniochos/ledger";
import { describe, expect, it } from "vitest";
import {
  type EngineWorld,
  engineWorld,
  hangingShell,
  recordsOf,
  runOf,
  terminalOf,
} from "./engine-support.js";
import { factsOf } from "./custody-support.js";
import { ROOTS, TASK, scopeOf, start, systemOf, taskOf } from "./governance-support.js";
import { PROFILE, SCOPE, children, compose, runInputs, world } from "./live-support.js";

const ERASE = { reason: "user_request", by: "principal-1", rootExclusion: ROOTS };
/** The started composition's governance module and store. */
function bound(e: EngineWorld) {
  const governance = e.k.c.governance();
  const store = e.k.c.store();
  if (!governance.ok || !store.ok) {
    throw new Error("not started");
  }
  return { governance: governance.value, store: store.value };
}
/** One composed run, ended, with its task ref and erasure scope. */
async function ended(e: EngineWorld, op: string) {
  const run = runOf(await e.call("runs/start", start(op, TASK)));
  await terminalOf(e.k, run);
  return { run, ref: taskOf(await recordsOf(e.k, run)), scope: await scopeOf(e.k, run) };
}
const kinds = async (e: EngineWorld) => (await systemOf(e.k)).map((x) => x.kind);

describe("governance over the scope's port (AC4)", () => {
  it("erases an exited run's scope through its port, recording the real receipt, and the content reads erased with the chain verifying", async () => {
    const e = await engineWorld("erase");
    const { run, ref, scope } = await ended(e, "op-e");
    const { governance, store } = bound(e);
    // T94m.1 (ADR-329): the store's commits in order, its custody stream's and its system stream's.
    const wakes: string[] = [];
    const off = store.ledger.onCommit((w) =>
      wakes.push(w.stream.kind === "control" ? (w.stream.ref as { domain: string }).domain : "run"),
    );
    const erased = await governance.erase({ ...ERASE, scope });
    off();
    expect(erased.ok && erased.value.kind, JSON.stringify(erased)).toBe("erased");
    expect(await kinds(e)).toEqual(["data.erase.frozen", "ledger.erasure.applied"]);
    // The body is keystore's over custody's own receipt: its digest, the ratchet and the new KEK epoch.
    const applied = (await systemOf(e.k)).at(-1)?.payload as Record<string, unknown>;
    expect(applied).toMatchObject({ scope, reason: "user_request", by: "principal-1" });
    expect(applied.receipt).toMatch(/^sha256:[0-9a-f]{64}$/u);
    expect(applied.ratchet).toBeDefined();
    expect(applied.kekEpoch).toBeGreaterThan(0);
    // T94m.1: the destruction's custody facts, through the scope's port, once each and before the erasure.
    const facts = await factsOf(e.k);
    expect(facts.map((f) => f.kind)).toEqual(["keystore.scope.destroyed", "keystore.kek.rotated"]);
    expect(facts[0]?.payload).toMatchObject({ scope, by: "principal-1", digest: applied.receipt });
    expect(facts[1]?.payload).toEqual({ ...(applied.ratchet as object), cause: "erasure" });
    expect(wakes.filter((w) => w !== "run").slice(-2)).toEqual(["custody", "operations"]);
    expect((await e.call("content/read", { ref, present: true })).result).toMatchObject({
      state: "erased",
    });
    const stream = { kind: "run", ref: run } as const;
    expect((await store.ledger.verify(stream as never)).kind).toBe("verified");
    expect((await store.ledger.verify(systemStream(SCOPE))).kind).toBe("verified");
  });

  it("is blocked scope_in_use through the main port while the scope's port holds its lease; the scope's port destroys", async () => {
    const e = await engineWorld("ports");
    const { ref, scope } = await ended(e, "op-p");
    const { governance, store } = bound(e);
    // The run's exit retired its port; a direct store read opens it again, and it holds the lease.
    expect((await store.ledger.reader.content(ref)).state).toBe("ok");
    const main = e.k.c.keystore();
    if (!main.ok) {
      throw new Error(main.error.code);
    }
    const mutant = createGovernance(store.ledger, {
      keystore: main.value,
      erasureBody: erasureAppliedBody,
    });
    const blocked = await mutant.erase({ ...ERASE, scope });
    expect(blocked.ok ? blocked.value : blocked.error.code).toBe("scope_in_use");
    expect(await kinds(e)).not.toContain("ledger.erasure.applied");
    const erased = await governance.erase({ ...ERASE, scope });
    expect(erased.ok && erased.value.kind).toBe("erased");
  });

  it("asks a live run to stop through its held handle: the quiesce is blocked until the stop is observed", async () => {
    const e = await engineWorld("stop");
    const hung = hangingShell(e);
    const run = runOf(await e.call("runs/start", start("op-s")));
    await hung.reached;
    const { governance } = bound(e);
    const scope = await scopeOf(e.k, run);
    const q = { scope, reason: "user_request", by: "principal-1", cancelRuns: true };
    const first = await governance.quiesce(q);
    expect(first.ok && first.value).toMatchObject({ kind: "blocked", unresolved: [run] });
    // The held handle's cancel ends the run; its stop is then observed.
    expect((await terminalOf(e.k, run)).kind).toBe("ledger.run.cancelled");
    const second = await governance.quiesce(q);
    expect(second.ok && second.value.kind).toBe("quiesced");
    expect(
      second.ok && second.value.kind === "quiesced" && second.value.stops.map((s) => s.run),
    ).toEqual([run] as RunRef[]);
  });

  it("refuses an erase with custody lost, and destroys nothing", async () => {
    const e = await engineWorld("lost");
    const { scope } = await ended(e, "op-l");
    const { governance } = bound(e);
    const [pid] = children();
    process.kill(pid as number, "SIGKILL");
    const r = await governance.erase({ ...ERASE, scope });
    expect(["custody_unavailable", "keystore_unavailable"]).toContain(!r.ok && r.error.code);
    expect(await kinds(e)).not.toContain("ledger.erasure.applied");
  });
});

describe("the composition's surface (AC6)", () => {
  it("exposes the bound governance and coordinator only once the store and engine start, refusing policy changes until C1's data namespace", async () => {
    const c = compose(world("surface"), {}, undefined, runInputs());
    expect([c.governance(), c.erasure()].map((r) => !r.ok && r.error.code)).toEqual([
      "store_unavailable",
      "store_unavailable",
    ]);
    expect((await c.start(PROFILE)).kind).toBe("started");
    const governance = c.governance();
    const erasure = c.erasure();
    if (!governance.ok || !erasure.ok) {
      throw new Error("not exposed");
    }
    expect(c.governance()).toEqual(governance);
    // Each is bound over the started store: the policy is the store's, and the inventory reads its system stream.
    expect((await governance.value.policy()).version).toMatch(/^sha256:/u);
    const scope = { scope: SCOPE, erasureScope: "conversation:none" } as never;
    expect(await erasure.value.inventory(scope)).toEqual({ ok: true, value: [] });
    const store = c.store();
    const head = async () =>
      store.ok ? (await store.value.store.state(systemStream(SCOPE))).head.seq : -1;
    const before = await head();
    const session = { session: "s-x", generation: 1, ceiling: ["data.policy"] } as never;
    const override = await governance.value.override({
      session,
      class: "content",
      days: 7,
    } as never);
    const restrict = await governance.value.restrict({
      session,
      scope,
      until: "2026-02-01T00:00:00Z",
    } as never);
    const hold = await governance.value.holdRestored({ session });
    // The identity refuses the session its client built (T94m.3); the fresh store binds no restore ports.
    expect([override, restrict, hold].map((r) => !r.ok && r.error.code)).toEqual([
      "not_authenticated",
      "not_authenticated",
      "seam_missing",
    ]);
    expect(await head()).toBe(before);
  });
});
