import "./no-network.js";
// T94b AC2 (deliverable 2; T94 AC2 (moved), its start-up clause; D-T85-3; REQ-DX-110 as a part;
// ADR-299): the composition starts through T85's supervisor, custody, then the store, then the
// engine, over a per-test temporary home and T94a's real sidecar child.
// - **The order.** Custody's KEK is made before `<home>/.heniochos/data/ledger.db` is opened, and the
//   engine serves the store's scope. With custody held not ready, `start` refuses
//   `custody_unavailable`, no `ledger.db` exists, no engine is created and `status` reads `refused`.
// - **Custody's loss.** After the test kills the child it started, the gate's `call`, `verify` and
//   `admit`, and the composition's run admission, are refused `custody_unavailable`, and `status`
//   reads `degraded` with its reason.
// - **Recovery.** The restarted custody has a new generation, and an earlier token is `token_stale`.
// - **The hand-over.** A failed imported-secret hand-over leaves custody not ready.
// - **The drain** stops custody last, and the child is gone.
import { existsSync, readdirSync, statSync, writeFileSync, mkdirSync } from "node:fs";
import { join } from "node:path";
import type { JsonValue } from "@heniochos/contracts";
import type { CustodyToken, DeploymentGate } from "@heniochos/deployment";
import { describe, expect, it } from "vitest";
import { PROFILE, alive, compose, until, world } from "./live-support.js";

const CONTENT = { origin: {}, digest: `hmac-sha256:${"1".repeat(64)}` } as never;
const stand = {
  append: () => Promise.resolve(),
  keyed: () => Promise.resolve(`hmac-sha256:${"0".repeat(64)}` as const),
  content: () => Promise.resolve(CONTENT),
};
const MINT = { op: "mac.mint", purpose: "grant-token", subject: "run-1", data: "grant" };
/** A token minted through the gate, as the engine's brokered call would mint it. */
async function minted(gate: DeploymentGate): Promise<CustodyToken> {
  const r = await gate.call(MINT);
  if (r.kind !== "answered") {
    throw new Error(r.code);
  }
  return (r.answer as { token: CustodyToken & JsonValue }).token;
}

describe("the start order through T85's supervisor (AC2)", () => {
  it("starts the sidecar, then opens the scope's ledger.db, then the engine on the store's scope", async () => {
    const w = world("order");
    const c = compose(w);
    const ledger = join(w.home, ".heniochos/data/ledger.db");
    expect(existsSync(ledger)).toBe(false);
    const h = await c.start(PROFILE);
    expect(h.kind).toBe("started");
    expect(c.status()).toMatchObject({
      state: "ready",
      roles: { custody: "ready", store: "ready", engine: "ready" },
      custodyGeneration: 1,
    });
    const kek = readdirSync(join(w.home, ".heniochos/custody/root")).map((f) =>
      statSync(join(w.home, ".heniochos/custody/root", f)),
    );
    // Custody's KEK was made by the child before the store opened the ledger file.
    expect(kek.length).toBeGreaterThan(0);
    expect(Math.max(...kek.map((s) => s.birthtimeMs))).toBeLessThanOrEqual(
      statSync(ledger).birthtimeMs,
    );
    const [store, engine] = [c.store(), c.engine()];
    if (!store.ok || !engine.ok) {
      throw new Error("not started");
    }
    expect(store.value.store.scope).toEqual(engine.value.scope);
    expect(store.value.store.settings().journalMode).toBe("wal");
  });

  it("refuses custody_unavailable with custody held not ready: no ledger.db, no engine, status refused", async () => {
    const w = world("not-ready");
    // A file where custody's directory belongs: the child cannot open custody's root.
    mkdirSync(join(w.home, ".heniochos"), { recursive: true });
    writeFileSync(join(w.home, ".heniochos/custody"), "not a directory");
    const c = compose(w);
    const refused = await c.start(PROFILE);
    expect(refused).toMatchObject({ kind: "refused", code: "custody_unavailable" });
    expect(existsSync(join(w.home, ".heniochos/data/ledger.db"))).toBe(false);
    expect([c.engine().ok, c.store().ok, c.keystore().ok]).toEqual([false, false, false]);
    expect(c.status()).toMatchObject({ state: "refused", reason: "custody_unavailable" });
    expect(c.admit()).toEqual({ kind: "refused", code: "not_ready" });
  });

  it("fails closed on custody's loss, and recovers with a new generation that refuses an earlier token", async () => {
    const w = world("loss");
    const c = compose(w);
    const h = await c.start(PROFILE);
    if (h.kind !== "started") {
      throw new Error(h.code);
    }
    const { gate } = h;
    const broker = await c.egress({}, stand);
    if (!broker.ok) {
      throw new Error(broker.error.code);
    }
    const pid = broker.value.pid;
    const before = await minted(gate);
    expect(before.generation).toBe(1);
    expect(await gate.verify(before)).toEqual({ kind: "valid" });
    expect(c.admit()).toEqual({ kind: "admitted" });

    process.kill(pid, "SIGKILL");
    await until(() => c.status().state === "degraded");
    expect(c.status()).toMatchObject({ state: "degraded", reason: "custody_unavailable" });
    expect(await gate.call(MINT)).toEqual({ kind: "refused", code: "custody_unavailable" });
    expect(await gate.verify(before)).toEqual({ kind: "refused", code: "custody_unavailable" });
    expect(gate.admit()).toEqual({ kind: "refused", code: "custody_unavailable" });
    expect(c.admit()).toEqual({ kind: "refused", code: "custody_unavailable" });
    expect(c.keystore()).toMatchObject({ ok: false, error: { code: "custody_unavailable" } });
    expect(await c.egress({}, stand)).toMatchObject({ ok: false });

    expect(await c.recover()).toMatchObject({ state: "ready", custodyGeneration: 2 });
    expect(await gate.verify(before)).toEqual({ kind: "refused", code: "token_stale" });
    const after = await minted(gate);
    expect(after.generation).toBe(2);
    expect(await gate.verify(after)).toEqual({ kind: "valid" });
    // A forged value of the current generation is no token.
    expect(await gate.verify({ ...after, value: before.value })).toEqual({
      kind: "refused",
      code: "token_invalid",
    });
  });

  it("does not answer ready when the imported secrets' hand-over fails", async () => {
    const w = world("handover");
    // The holder refuses an empty value, so the starter stops its child before it is ready.
    w.env.FIXTURE_IMPORTED = "";
    const c = compose(w, { importedSecrets: ["FIXTURE_IMPORTED"] });
    expect(await c.start(PROFILE)).toMatchObject({ kind: "refused", code: "custody_unavailable" });
    expect("FIXTURE_IMPORTED" in w.env).toBe(false);
    expect(c.status()).toMatchObject({ state: "refused", reason: "custody_unavailable" });
    expect(existsSync(join(w.home, ".heniochos/data/ledger.db"))).toBe(false);
  });

  it("drains with custody stopped last, and the child gone", async () => {
    const w = world("drain");
    const c = compose(w);
    expect((await c.start(PROFILE)).kind).toBe("started");
    const broker = await c.egress({}, stand);
    if (!broker.ok) {
      throw new Error(broker.error.code);
    }
    const { pid } = broker.value;
    await broker.value.close();
    expect(await c.drain(new Date(Date.UTC(2026, 0, 2)).toISOString())).toEqual({
      kind: "drained",
      completed: true,
      suspended: 0,
      stopped: ["engine", "store", "custody"],
    });
    expect(alive(pid)).toBe(false);
    expect(c.status().state).toBe("stopped");
    expect(c.admit()).toEqual({ kind: "refused", code: "not_ready" });
  });
});
