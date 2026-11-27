// T85 AC3 (REQ-PLAT-310, REQ-PLAT-323; SD-017; L5 §3.3 and §5.1): `start` over fake custody, store and
// engine ports calls them in the order custody, store, engine, and starts no engine while custody is
// not ready (HOST-05h's shape: refused first, then started once custody is ready). After custody's
// loss the next brokered call fails closed, no plaintext secret file under the run's root is opened (a
// file-system census of the run, over a per-test temporary root holding a fake decoy), and a token of
// the earlier custody generation is refused; `status` reads `degraded` with its reason and the limits
// as admitted. `drain` stops admission, drains the engine, stops custody last and reports completion.
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { RefusedError } from "@heniochos/contracts";
import {
  type DeploymentDeps,
  type DeploymentHandle,
  createDeploymentSupervisor,
} from "@heniochos/deployment";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { type FakeDeployment, fakeDeployment, fsCensus } from "./fakes.js";
import { LOCAL_PROFILE } from "./fixtures/profiles.fixture.js";

const DEADLINE = "2026-01-01T00:10:00.000Z";
let root = "";
let home = "";
let fake: FakeDeployment;
beforeEach(() => {
  root = mkdtempSync(join(tmpdir(), "heniochos-t85-supervisor-"));
  home = join(root, "home", "fixture-user");
  fake = fakeDeployment({ home });
});
afterEach(() => rmSync(root, { recursive: true, force: true }));

const supervise = () => createDeploymentSupervisor({ deployment: "local" }, fake.deps);
const starts = () => fake.log.filter((l) => l.endsWith(".start"));
const started = async (supervisor = supervise()) => {
  const handle = (await supervisor.start(LOCAL_PROFILE)) as DeploymentHandle;
  expect(handle.kind).toBe("started");
  return { supervisor, handle, gate: handle.gate };
};

describe("start order and custody readiness (AC3)", () => {
  it("starts custody, then the store, then the engine, each with only its own paths, and is ready", async () => {
    const custodyStart = vi.spyOn(fake.deps.custody, "start");
    const storeStart = vi.spyOn(fake.deps.store, "start");
    const { supervisor, gate } = await started();
    expect(starts()).toEqual(["custody.start", "store.start", "engine.start"]);
    const at = `${home}/.heniochos`;
    expect(custodyStart.mock.calls[0]?.[1]).toEqual({
      keys: `${at}/keys`,
      keysDb: `${at}/keys/keys.db`,
      custodyRoot: `${at}/custody/root`,
    });
    expect(storeStart.mock.calls[0]?.[1]).toEqual({
      dataRoot: `${at}/data`,
      ledger: `${at}/data/ledger.db`,
      trust: `${at}/trust`,
    });
    expect(fake.engineStart).toMatchObject({
      limits: { activeRuns: 4, gcBatch: 256 },
      storeId: "store-1",
    });
    expect(supervisor.status()).toMatchObject({ state: "ready", custodyGeneration: 1 });
    expect(gate.admit()).toEqual({ kind: "admitted" });
    expect(await supervisor.start(LOCAL_PROFILE)).toMatchObject({ code: "already_started" });
  });

  it("admits no engine while custody is not ready, then starts once custody is (HOST-05h's shape)", async () => {
    fake.ready.custody = false;
    const supervisor = supervise();
    expect(await supervisor.start(LOCAL_PROFILE)).toMatchObject({
      kind: "refused",
      code: "custody_unavailable",
    });
    expect(starts()).toEqual(["custody.start"]);
    expect(supervisor.status()).toMatchObject({ state: "refused", reason: "custody_unavailable" });
    fake.ready.custody = true;
    await started(supervisor);
    expect(starts()).toEqual(["custody.start", "custody.start", "store.start", "engine.start"]);
  });

  it("starts no engine when custody is lost while the store starts, and stops what started", async () => {
    const storeStart = fake.deps.store.start.bind(fake.deps.store);
    vi.spyOn(fake.deps.store, "start").mockImplementation(async (binding, roots) => {
      fake.live.custody?.kill();
      return storeStart(binding, roots);
    });
    const supervisor = supervise();
    expect(await supervisor.start(LOCAL_PROFILE)).toMatchObject({ code: "custody_unavailable" });
    expect(fake.log).not.toContain("engine.start");
    expect(fake.log.slice(-2)).toEqual(["store.stop", "custody.stop"]);
  });

  it("refuses a store that does not start, starting no engine and stopping custody", async () => {
    fake.ready.store = false;
    const supervisor = supervise();
    expect(await supervisor.start(LOCAL_PROFILE)).toMatchObject({ code: "store_unavailable" });
    expect(fake.log).not.toContain("engine.start");
    expect(fake.log.at(-1)).toBe("custody.stop");
    expect(supervisor.status().roles).toEqual({
      custody: "stopped",
      store: "stopped",
      engine: "stopped",
    });
  });
  it("runs two concurrent starts one after the other: each role starts once, and the second is refused", async () => {
    const supervisor = supervise();
    expect(supervise().status()).toEqual({
      state: "idle",
      roles: { custody: "stopped", store: "stopped", engine: "stopped" },
    });
    const [first, second] = await Promise.all([
      supervisor.start(LOCAL_PROFILE),
      supervisor.start(LOCAL_PROFILE),
    ]);
    expect([first.kind, second]).toEqual([
      "started",
      expect.objectContaining({ code: "already_started" }),
    ]);
    expect(starts()).toEqual(["custody.start", "store.start", "engine.start"]);
  });

  it("refuses to start when the host port fails, reporting no host detail", async () => {
    vi.spyOn(fake.deps.host, "facts").mockImplementation(() => {
      throw new Error(`no home at ${home}`);
    });
    const result = await supervise().start(LOCAL_PROFILE);
    expect(result).toMatchObject({
      code: "profile_invalid",
      issues: [{ code: "host_unavailable" }],
    });
    expect(JSON.stringify(result)).not.toContain(home);
    expect(starts()).toEqual([]);
  });
});

describe("custody loss fails closed (AC3)", () => {
  it("refuses the next brokered call, token check and admission, opens no file under the run's root, and reads degraded with the limits as admitted", async () => {
    // A fake decoy where a plaintext server-secret fallback would look: it holds no real secret.
    mkdirSync(join(home, ".heniochos", "custody", "root"), { recursive: true });
    writeFileSync(join(home, ".heniochos", "server-secret"), "fixture-not-a-secret\n");
    writeFileSync(join(home, ".heniochos", "custody", "root", "kek"), "fixture-not-a-key\n");
    const profile = structuredClone(LOCAL_PROFILE);
    const census = fsCensus(root);
    try {
      const { supervisor, handle, gate } = await started();
      expect(await gate.call({ op: "sign" })).toEqual({
        kind: "answered",
        answer: { answered: { op: "sign" } },
      });
      const token = fake.token();
      expect(await gate.verify(token)).toEqual({ kind: "valid" });
      const calls = fake.log.length;

      fake.live.custody?.kill();
      expect(await gate.call({ op: "sign" })).toEqual({
        kind: "refused",
        code: "custody_unavailable",
      });
      expect(await gate.verify(token)).toEqual({ kind: "refused", code: "custody_unavailable" });
      expect(gate.admit()).toEqual({ kind: "refused", code: "custody_unavailable" });
      expect(fake.log.slice(calls)).toEqual([]);
      expect(fake.reached).toEqual([{ op: "sign" }]);
      expect(supervisor.status()).toMatchObject({
        state: "degraded",
        reason: "custody_unavailable",
        roles: { custody: "lost", store: "ready", engine: "ready" },
        limits: handle.report.limits,
      });
      expect(handle.report.limits).toEqual({ activeRuns: 4, gcBatch: 256 });
      expect(LOCAL_PROFILE).toEqual(profile);
      expect(census.opened()).toEqual([]);
    } finally {
      census.restore();
    }
    // The census is live: it records a read under the root.
    const check = fsCensus(root);
    try {
      expect(readFileSync(join(home, ".heniochos", "server-secret"), "utf8")).toContain("fixture");
      expect(check.opened()).toEqual([`readFileSync ${join(home, ".heniochos", "server-secret")}`]);
    } finally {
      check.restore();
    }
  });

  it("treats a call that custody cannot answer as its loss: refused, degraded, and the next call never reaches it", async () => {
    const { supervisor, gate } = await started();
    fake.live.custody?.die();
    expect(await gate.call({ op: "sign" })).toEqual({
      kind: "refused",
      code: "custody_unavailable",
    });
    expect(supervisor.status()).toMatchObject({ state: "degraded", reason: "custody_unavailable" });
    const calls = fake.log.filter((l) => l === "custody.call").length;
    expect(await gate.call({ op: "sign" })).toMatchObject({ code: "custody_unavailable" });
    expect(fake.log.filter((l) => l === "custody.call").length).toBe(calls);
  });

  it("refuses a token of the earlier custody generation after recovery, without asking custody", async () => {
    const { supervisor, gate } = await started();
    const stale = fake.token();
    fake.live.custody?.kill();
    expect(await supervisor.recover()).toMatchObject({ state: "ready", custodyGeneration: 2 });
    const asked = fake.log.filter((l) => l === "custody.verify").length;
    expect(await gate.verify(stale)).toEqual({ kind: "refused", code: "token_stale" });
    expect(fake.log.filter((l) => l === "custody.verify").length).toBe(asked);
    expect(await gate.verify(fake.token())).toEqual({ kind: "valid" });
    expect(await gate.verify({ generation: 2, value: "forged" })).toEqual({
      kind: "refused",
      code: "token_invalid",
    });
    expect(await supervisor.recover()).toMatchObject({ code: "not_degraded" });
  });

  it("stays degraded when custody does not come back", async () => {
    const { supervisor, gate } = await started();
    fake.live.custody?.kill();
    fake.ready.custody = false;
    expect(await supervisor.recover()).toMatchObject({ code: "custody_unavailable" });
    expect(supervisor.status()).toMatchObject({ state: "degraded", reason: "custody_unavailable" });
    expect(gate.admit()).toMatchObject({ code: "custody_unavailable" });
  });
});

describe("drain (AC3)", () => {
  it("stops admission, drains the engine, stops the roles custody last and reports completion", async () => {
    fake.drain = { completed: true, suspended: 2 };
    const { supervisor, gate } = await started();
    expect(await supervisor.drain(DEADLINE)).toEqual({
      kind: "drained",
      completed: true,
      suspended: 2,
      stopped: ["engine", "store", "custody"],
    });
    expect(fake.admissionDuringDrain).toBe("draining");
    expect(fake.log.slice(-4)).toEqual([
      "engine.drain",
      "engine.stop",
      "store.stop",
      "custody.stop",
    ]);
    expect(supervisor.status()).toMatchObject({ state: "stopped" });
    expect(gate.admit()).toMatchObject({ kind: "refused" });
    expect(await gate.call({ op: "sign" })).toMatchObject({ code: "custody_unavailable" });
  });

  it("reports a drain that fails as forced, never as complete, and still stops every role", async () => {
    fake.drain = "throws";
    const { supervisor } = await started();
    expect(await supervisor.drain(DEADLINE)).toMatchObject({
      completed: false,
      stopped: ["engine", "store", "custody"],
    });
  });

  it("drains a degraded deployment, and refuses to drain one that never started", async () => {
    expect(await supervise().drain(DEADLINE)).toMatchObject({ code: "not_started" });
    const { supervisor } = await started();
    fake.live.store?.kill();
    expect(supervisor.status()).toMatchObject({ state: "degraded", reason: "store_unavailable" });
    expect(await supervisor.drain(DEADLINE)).toMatchObject({ kind: "drained", completed: true });
  });
});

describe("construction", () => {
  it("refuses a missing seam or deployment id with a typed refusal, and calls no port", () => {
    const { custody: _custody, ...noCustody } = fake.deps;
    const refusalOf = (f: () => unknown) => {
      try {
        f();
      } catch (e) {
        return e instanceof RefusedError ? [e.refusal.code, e.refusal.path] : "untyped";
      }
      return "constructed";
    };
    expect(
      refusalOf(() =>
        createDeploymentSupervisor({ deployment: "local" }, noCustody as DeploymentDeps),
      ),
    ).toEqual(["seam_missing", ["deps", "custody"]]);
    expect(
      refusalOf(() => createDeploymentSupervisor({} as { deployment: string }, fake.deps)),
    ).toEqual(["config_invalid", ["config"]]);
    expect(fake.log).toEqual([]);
  });
});
