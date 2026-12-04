import "./no-network.js";
// T94n.1b AC2 (deliverable 2; REQ-DX-110 as a part; ADR-338): a loss the gate marks severs the custody
// start's view. T94h's engine world, on the SQLite store with T94a's sidecar child. A run ends and its
// tail ends: its exit retires its scope's port only after its broker's and lease's close. Its task is
// then read through the direct reader, which never retires its port, so the scope's port holds the
// key. The test stops its own sidecar (SIGSTOP), and the gate's `call`, or in its own case the gate's
// `verify` of a token minted before the stop, is refused at the call's 15 s bound. The deployment then
// reads `degraded` with custody `lost` while the child lives. The direct read refuses, the engine's
// read presents nothing, and a start is refused. After SIGCONT the gate refuses without calling
// custody, and both reads and the start's own port refuse, so no new key is released. After
// `recover()` the read answers from the restarted custody. No case stops or resumes a run.
import type { JsonValue } from "@heniochos/contracts";
import type { CustodyToken, DeploymentGate } from "@heniochos/deployment";
import { createLiveCoreComposition } from "@heniochos/sdk";
import { describe, expect, it, vi } from "vitest";
import type * as Roles from "../dist/defaults/roles.js";
import { engineWorld, recordsOf, runOf, terminalOf } from "./engine-support.js";
import { TASK, codeOf, start, taskOf } from "./governance-support.js";
import { alive, children, later, until } from "./live-support.js";

const t = vi.hoisted(() => ({ slots: undefined as Roles.RoleSlots | undefined }));
vi.mock("../dist/defaults/roles.js", async (original) => {
  const m = await original<typeof Roles>();
  return {
    ...m,
    custodyPort: ((slots, take, deps) => (
      (t.slots = slots),
      m.custodyPort(slots, take, deps)
    )) as typeof m.custodyPort,
  };
});
const MINT = { op: "mac.mint", purpose: "grant-token", subject: "run-1", data: "grant" };
const LOST = { kind: "refused", code: "custody_unavailable" };
const REFUSED = { state: "unavailable", refusal: { code: "custody_unavailable" } };

describe("a loss the gate marks severs the custody start's view (AC2)", () => {
  it.each(["call", "verify"] as const)(
    "the gate's %s refused with the child alive: no sealed read answers, and no key is released after SIGCONT",
    async (loss) => {
      // The composition's constructor keeps its start's gate.
      const kept: { gate?: DeploymentGate } = {};
      const create: typeof createLiveCoreComposition = (config, deps) => {
        const c = createLiveCoreComposition(config, deps);
        return Object.freeze({
          ...c,
          start: async (...a: Parameters<typeof c.start>) => {
            const h = await c.start(...a);
            if (h.kind === "started") {
              kept.gate = h.gate;
            }
            return h;
          },
        });
      };
      const e = await engineWorld(`gate-${loss}`, { create });
      const [gate, custody, store] = [kept.gate, t.slots?.custody, e.k.c.store()];
      if (!gate || !custody || !store.ok) {
        throw new Error("not started");
      }
      // The run's tail: its exit retires its scope's port after its broker's and lease's close.
      let retired = 0;
      const retire = custody.retire.bind(custody);
      custody.retire = async (scope) => {
        await retire(scope);
        retired += 1;
      };
      const run = runOf(await e.call("runs/start", start(`op-${loss}`, TASK)));
      await terminalOf(e.k, run);
      await until(() => retired === 1);
      const ref = taskOf(await recordsOf(e.k, run));
      const read = () => store.value.ledger.reader.content(ref);
      const presented = () => e.call("content/read", { ref, present: true });
      expect(await read()).toMatchObject({ state: "ok" });
      const minted = await gate.call(MINT);
      if (minted.kind !== "answered") {
        throw new Error(minted.code);
      }
      const token = (minted.answer as { token: CustodyToken & JsonValue }).token;

      const pid = custody.sidecar.pid;
      expect(children()).toEqual([pid]);
      const stopped = { now: false };
      later(() => {
        if (stopped.now) {
          process.kill(pid, "SIGCONT");
        }
      });
      stopped.now = true;
      process.kill(pid, "SIGSTOP");
      expect(await (loss === "call" ? gate.call(MINT) : gate.verify(token))).toEqual(LOST);
      expect(e.k.c.status()).toMatchObject({
        state: "degraded",
        reason: "custody_unavailable",
        roles: { custody: "lost" },
      });
      expect(alive(pid)).toBe(true);
      expect(await read()).toMatchObject(REFUSED);
      const lost = await presented();
      expect(lost).not.toHaveProperty("result.data");
      expect(codeOf(lost)).toBe("engine/overloaded");
      expect(codeOf(await e.call("runs/start", start(`op-${loss}-after`)))).toBe(
        "custody_unavailable",
      );

      // The child could answer again; the engine's read retired the scope's port, so this read is a new port's.
      process.kill(pid, "SIGCONT");
      stopped.now = false;
      expect(await gate.call(MINT)).toEqual(LOST);
      expect(await read()).toMatchObject(REFUSED);
      expect(codeOf(await presented())).toBe("engine/overloaded");
      expect(await custody.keystore.custody()).toMatchObject(LOST);

      expect(await e.k.c.recover()).toMatchObject({ state: "ready" });
      expect(await read()).toMatchObject({ state: "ok" });
    },
  );
});
