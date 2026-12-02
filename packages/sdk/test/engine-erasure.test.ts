import "./no-network.js";
// T94l's erase coordinator and the export reservation on the composed engine (ADR-325; AC5; worker ruling
// 1 for T94l). The reservation runs under the engine's real guarded identity. The erase half is proven
// under the test-only identity of `erasure-support.ts`, since no C0 session carries `data.erase`, and a
// case shows the production identity refusing every erase before any record. Each run is the composed
// coding run over the fixture backend on SQLite under a per-test temporary root, with T94a's sidecar.
import type { PrincipalAuthSession } from "@heniochos/contracts/authority";
import { createEraseCoordinator } from "@heniochos/ledger";
import { describe, expect, it } from "vitest";
import {
  type EngineWorld,
  engineWorld,
  hangingShell,
  recordsOf,
  runOf,
  terminalOf,
} from "./engine-support.js";
import { confirming, erasingIdentity, parkedBeside } from "./erasure-support.js";
import {
  ROOTS,
  TASK,
  codeOf,
  destination,
  scopeOf,
  start,
  systemOf,
  taskOf,
} from "./governance-support.js";
import { world } from "./live-support.js";

/** An engine under the test-only identity, with one configured destination. */
async function erasing(label: string) {
  const ids = erasingIdentity();
  const w = world(label);
  const dest = destination(w.root, "dest-1");
  const e = await engineWorld(label, { w, identity: ids.wrap, exports: [dest] });
  const erasure = e.k.c.erasure();
  if (!erasure.ok) {
    throw new Error(erasure.error.code);
  }
  return { e, dest, session: ids.session, erasure: erasure.value };
}
const request = (operation: string, scope: unknown, session: PrincipalAuthSession) =>
  ({ operation, scope, reason: "user_request", session, rootExclusion: ROOTS }) as never;
const kinds = async (e: EngineWorld) => (await systemOf(e.k)).map((x) => x.kind);
/** A composed run through the engine, ended, with its task ref and scope. */
async function ended(e: EngineWorld, op: string) {
  const run = runOf(await e.call("runs/start", start(op, TASK)));
  await terminalOf(e.k, run);
  return { run, ref: taskOf(await recordsOf(e.k, run)), scope: await scopeOf(e.k, run) };
}

describe("the erase coordinator's bindings (AC5)", () => {
  it("erases a scope with a parked run, a live run that placed compute and an export, each phase in order", async () => {
    const { e, dest, session, erasure } = await erasing("phases");
    // A run the engine drives into a placed, hung command, whose fence observes the stop.
    const hung = hangingShell(e);
    e.backend = confirming(e.backend);
    const live = runOf(await e.call("runs/start", start("op-live", TASK)));
    await hung.reached;
    // A parked run in its scope: T83's form, a header and its park on the store, its lease released.
    const lingering = await parkedBeside(e, live);
    const ref = taskOf(await recordsOf(e.k, live));
    const exported = await e.call("content/export", {
      operationId: "op-x",
      selection: [ref],
      destination: "dest-1",
    });
    expect(exported.result?.class).toBe("success");
    const scope = await scopeOf(e.k, live);
    const who = session();
    // The live run's stop is asked through its held handle; until it is observed the erase is blocked.
    const first = await erasure.erase(request("op-erase", scope, who));
    expect(first.ok && first.value.phase).toBe("blocked");
    expect((await terminalOf(e.k, live)).kind).toBe("ledger.run.cancelled");
    const done = await erasure.erase(request("op-erase", scope, who));
    expect(done.ok, JSON.stringify(done)).toBe(true);
    const receipt = done.ok ? done.value : undefined;
    expect(receipt).toMatchObject({ keys: "destroyed", compute: 1, phase: "residual" });
    expect(receipt?.copies.map((c) => [c.target.kind, c.target.id, c.outcome])).toEqual([
      ["destination", "dest-1", "verified_deleted"],
      ["recipient_copy", "dest-1", "out_of_control"],
    ]);
    expect(dest.erased).toEqual(["op-erase"]);
    expect(await kinds(e)).toEqual([
      "data.copy.reserved",
      "data.copy.published",
      "data.erase.requested",
      "data.erase.frozen",
      "data.erase.blocked",
      "ledger.erasure.applied",
      "data.erase.key_destroyed",
      "data.erase.copy_result",
      "data.erase.copy_result",
      "data.erase.completed",
    ]);
    // The parked run's cancel was recorded before the freeze.
    expect((await terminalOf(e.k, lingering)).kind).toBe("ledger.run.cancelled");
  });

  it("refuses another principal's, a closed, a stale or an under-ceiling session before any record, and a closed session's reservation not_authenticated", async () => {
    const { e, session, erasure } = await erasing("sessions");
    const { scope } = await ended(e, "op-s");
    const closed = session();
    const client = e.engine().connect(closed);
    if (!client.ok) {
      throw new Error(client.error.code);
    }
    expect((await e.call("runs/list", {}, client.value)).result).toBeDefined();
    client.value.close();
    const plain = e.identity.openAuthSession();
    const under = plain.ok ? plain.value : (undefined as never);
    const refused = [];
    for (const [n, s] of [
      session({ principal: "principal-2" }),
      closed,
      session({ generation: 2 }),
      under,
    ].entries()) {
      const r = await erasure.erase(request(`op-${n}`, scope, s));
      refused.push(r.ok ? "erased" : r.error.code);
    }
    expect(refused).toEqual(["forbidden", "not_authenticated", "forbidden", "forbidden"]);
    const reserved = await erasure.reserve({
      reservation: "r-closed",
      class: "export",
      sources: [scope],
      destination: { kind: "external", id: "dest-1" } as never,
      session: closed,
      purpose: "export",
    });
    expect(!reserved.ok && reserved.error.code).toBe("not_authenticated");
    expect(await kinds(e)).toEqual([]);
  });

  it("blocks on an unobserved compute stop and destroys nothing; a mutant answering none for a placed run fails it", async () => {
    /** Erases a scope whose engine-driven run placed compute, under the fixture's fence, which observes no stop. */
    const holds = async (label: string, mutant: boolean) => {
      const { e, session, erasure } = await erasing(label);
      const hung = hangingShell(e);
      const run = runOf(await e.call("runs/start", start("op-h")));
      await hung.reached;
      const scope = await scopeOf(e.k, run);
      const store = e.k.c.store();
      const governance = e.k.c.governance();
      if (!store.ok || !governance.ok) {
        throw new Error("not started");
      }
      const eraser = mutant
        ? createEraseCoordinator(store.value.ledger, governance.value, {
            authorize: async () => ({ ok: true, value: { principal: "principal-1" } }),
            compute: async () => ({ kind: "none" }),
          })
        : erasure;
      const who = session();
      await eraser.erase(request("op-u", scope, who));
      await terminalOf(e.k, run);
      const r = await eraser.erase(request("op-u", scope, who));
      const blocked = r.ok && r.value.phase === "blocked" && r.value.keys === "pending";
      return (
        blocked &&
        (r.ok ? r.value.blocked?.reason : "") === "compute_stop_unobserved" &&
        !(await kinds(e)).includes("ledger.erasure.applied")
      );
    };
    expect(await holds("unobserved", false)).toBe(true);
    expect(await holds("unobserved-mutant", true)).toBe(false);
  });

  it("refuses an export of a frozen scope scope_frozen before its decision, recording nothing", async () => {
    const { e } = await erasing("frozen");
    const { ref, scope } = await ended(e, "op-f");
    const governance = e.k.c.governance();
    if (!governance.ok) {
      throw new Error(governance.error.code);
    }
    const q = await governance.value.quiesce({ scope, reason: "user_request", by: "principal-1" });
    expect(q.ok && q.value.kind).toBe("quiesced");
    const before = await kinds(e);
    const a = await e.call("content/export", {
      operationId: "op-x",
      selection: [ref],
      destination: "dest-1",
    });
    expect(codeOf(a)).toBe("scope_frozen");
    expect(await kinds(e)).toEqual(before);
  });
});

describe("the production identity (AC5; worker ruling 1 for T94l)", () => {
  it("refuses every erase before any record: no host session carries data.erase", async () => {
    const e = await engineWorld("production");
    const { scope } = await ended(e, "op-p");
    const erasure = e.k.c.erasure();
    const host = e.identity.openAuthSession();
    if (!erasure.ok || !host.ok) {
      throw new Error("not started");
    }
    // The host's own session, whose ceiling holds no data.erase; and a copy widened by its client.
    const widened = { ...host.value, ceiling: [...host.value.ceiling, "data.erase"] } as never;
    const answers = [];
    for (const [n, s] of [host.value, widened].entries()) {
      const r = await erasure.value.erase(request(`op-${n}`, scope, s));
      answers.push(r.ok ? "erased" : r.error.code);
    }
    expect(answers).toEqual(["forbidden", "not_authenticated"]);
    expect(e.identity.openAuthSession(["data.erase"]).ok).toBe(false);
    expect(await kinds(e)).toEqual([]);
  });
});
