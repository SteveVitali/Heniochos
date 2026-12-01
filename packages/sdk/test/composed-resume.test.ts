import "./no-network.js";
// T94f deliverables 1 and 3 to 5 at the sdk layer (ADR-306, ADR-307): a composed run stopped `evicted`
// has its recorded stop's lease released, and `resumeComposedRun` takes it over through T41's resumer over
// the SQLite store, rebuilding everything from the store: the reopened authority, the producers in the
// header's order, the gate over the taken-over writer and the broker's restart. A changed definition is
// refused `resume_code_mismatch` before the takeover, with the head unchanged. Model calls replay the
// scripted exchanges under the run's own route base, never across the broker.
import type { EventEnvelope, RunRef } from "@heniochos/contracts";
import {
  ABLATE_COMPACTION,
  type ComposedRunDeps,
  composedSweeper,
  referenceCodingDefinition,
  resumeComposedRun,
  startComposedRun,
} from "@heniochos/sdk";
import { describe, expect, it } from "vitest";
import {
  type Composed,
  MODEL,
  ROUTE_PATH,
  backend,
  composed,
  depsOf,
  eventsOf,
  exchange,
  requestOf,
  seamsFor,
} from "./composed-support.js";

type Request = ReturnType<typeof requestOf>;
/** Starts run `n` and stops it `evicted` at once: its exit is the recorded stop's suspension. */
async function evicted(
  k: Composed,
  n: number,
  seen: unknown[] = [],
): Promise<{ request: Request; deps: ComposedRunDeps }> {
  k.script([exchange(ROUTE_PATH), exchange(ROUTE_PATH)]);
  const request = requestOf(k.w, n, referenceCodingDefinition({ model: MODEL }));
  const deps = depsOf(k, seamsFor({ history: [] }), backend({ seen }));
  const started = await startComposedRun(request, deps);
  if (!started.ok) {
    throw new Error(JSON.stringify(started.error));
  }
  started.value.handle.stop("evicted");
  const exit = (await started.value.handle.exit) as { kind?: string; stop?: string };
  expect(exit).toMatchObject({ kind: "suspended", stop: "evicted" });
  return { request, deps };
}
const kinds = (events: readonly EventEnvelope[]) => events.map((e) => e.kind);
const resumedOf = (events: readonly EventEnvelope[]) =>
  events.filter((e) => e.kind === "ledger.run.resumed").map((e) => e.payload) as {
    reason: string;
    resume?: { code?: { equal?: boolean } };
  }[];

describe("the composed run's stop and resume (AC3)", () => {
  it("releases a recorded stop's lease, and resumes through T41's resumer: released, code equal, completed with its verification passed", async () => {
    const k = await composed("resume");
    const seen: { request: { fence?: unknown } }[] = [];
    const { request, deps } = await evicted(k, 1, seen);
    const accounting = async () => {
      const store = k.c.store();
      let n = 0;
      if (store.ok) {
        for await (const e of store.value.ledger.reader.events(request.run as RunRef)) {
          n += e.kind.startsWith("budget.") ? 1 : 0;
        }
      }
      return n;
    };
    const before = await eventsOf(k, request.run as RunRef);
    expect(kinds(before).at(-1)).toBe("ledger.run.suspended");
    k.script([exchange(ROUTE_PATH), exchange(ROUTE_PATH)]);
    const resumed = await resumeComposedRun(request, deps);
    expect(resumed.ok ? "resumed" : JSON.stringify(resumed.error)).toBe("resumed");
    const exit = (await (resumed.ok ? resumed.value.handle.exit : undefined)) as {
      outcome?: unknown;
    };
    expect(exit.outcome).toMatchObject({
      kind: "completed",
      verification: { required: true, status: "passed" },
    });
    const after = await eventsOf(k, request.run as RunRef);
    const [takeover] = resumedOf(after);
    expect(takeover?.reason).toBe("released");
    // After the takeover, the verdicts carry `tests-pass`'s instance, as on the header (the producers' order).
    const verdicts = after.slice(before.length).filter((e) => e.kind.startsWith("verify."));
    expect(verdicts.length).toBeGreaterThan(0);
    for (const v of verdicts) {
      expect(v.producer.instance, v.kind).toBeDefined();
    }
    // Every command after the takeover runs at the taker's generation, read from its ledger.run.resumed.
    const taker = after.find((e) => e.kind === "ledger.run.resumed")?.payload as {
      holder: { instance: string };
      fence: number;
    };
    const fences = seen.map((x) => x.request.fence);
    expect(fences.length).toBeGreaterThan(0);
    for (const f of fences) {
      expect(f).toEqual({ holder: taker.holder.instance, generation: taker.fence });
    }
    // The journal continues the account, which is funded once; the broker restarts and binds again.
    expect(await accounting()).toBeGreaterThan(0);
    const fresh = after.slice(before.length);
    const lifecycle = fresh
      .filter((e) => e.kind === "egress.broker.lifecycle")
      .map((e) => (e.payload as { state: string; restarts: number }).state);
    expect(lifecycle).toContain("restarted");
    const rebound = fresh.filter((e) => e.kind === "secrets.bindings.bound");
    expect(rebound.map((e) => e.schema.id)).toEqual(["heniochos/secrets-bindings-bound@2"]);
    expect(resumed.ok && resumed.value.residuals().length).toBeGreaterThan(0);
    // The builder's mediator and revalidator are over the taken-over writer; the workspace is served, not materialised again.
    expect(fresh.filter((e) => e.kind === "sandbox.workspace.materialized")).toHaveLength(0);
  });

  it("refuses a start whose approval wait passes the envelope's earliest bound long_hitl_unsupported, recording nothing (the hitl binding)", async () => {
    const k = await composed("hitl");
    k.script([exchange(ROUTE_PATH)]);
    const coding = referenceCodingDefinition({ model: MODEL });
    const definition = { ...coding, mode: { ...coding.mode, approvalWaitMs: 10 ** 12 } };
    const request = requestOf(k.w, 4, definition as typeof coding);
    const started = await startComposedRun(
      request,
      depsOf(k, seamsFor({ history: [] }), backend()),
    );
    const exit = (await (started.ok ? started.value.handle.exit : undefined)) as {
      refusal?: { code?: string };
    };
    expect(exit?.refusal?.code).toBe("long_hitl_unsupported");
    expect(kinds(await eventsOf(k, request.run as RunRef))).not.toContain("authority.grants.bound");
  });

  it("asks the generation gate first: a run past its retention is refused retention_expired with nothing appended, and the sweep skips it gate_refused", async () => {
    const k = await composed("gate");
    const { request, deps } = await evicted(k, 3);
    const before = await eventsOf(k, request.run as RunRef);
    const later = {
      ...deps,
      clock: { now: () => Date.now() + 400 * 86_400_000 },
    } as ComposedRunDeps;
    const resumed = await resumeComposedRun(request, later);
    expect(resumed.ok ? "resumed" : (resumed.error as { code?: string }).code).toBe(
      "retention_expired",
    );
    expect(await eventsOf(k, request.run as RunRef)).toHaveLength(before.length);
    const sweeper = composedSweeper(later, () => resumeComposedRun(request, later));
    const advanced = sweeper.ok ? await sweeper.value.advance(request.run as RunRef) : undefined;
    expect(JSON.stringify(advanced)).toContain("gate_refused");
    expect(await eventsOf(k, request.run as RunRef)).toHaveLength(before.length);
  });

  it("refuses a definition changed since the start resume_code_mismatch before the takeover, with the head unchanged and no lease taken", async () => {
    const k = await composed("changed");
    const { request, deps } = await evicted(k, 2);
    const before = await eventsOf(k, request.run as RunRef);
    k.script([exchange(ROUTE_PATH)]);
    // The compaction-ablated plan (A1): another plan digest over the same verified task.
    const changed = { ...request, overlay: ABLATE_COMPACTION };
    const resumed = await resumeComposedRun(changed as Request, deps);
    const exit = (await (resumed.ok ? resumed.value.handle.exit : undefined)) as {
      kind?: string;
      refusal?: { code?: string };
    };
    expect([exit?.kind, exit?.refusal?.code]).toEqual(["resume_refused", "resume_code_mismatch"]);
    expect(await eventsOf(k, request.run as RunRef)).toHaveLength(before.length);
  });
});
