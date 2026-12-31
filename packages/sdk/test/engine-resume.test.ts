import "./no-network.js";
// T94h's resume handlers (ADR-311; AC9; D-T77-4's notes, D-T84-5's handler clause): T78a's `runs/resume`
// and `runs/unpark` over `resumeComposedRun`'s body, each run read from the definitions store by the
// digest its plan binding records. A refusal by the gate reaches the handler through the handle's exit,
// appending nothing; a takeover is answered by its class, and a crash-loop park with the fence record
// between the takeover and the park. Each run is stopped by the host's drain while it is driven, then
// taken over by a fresh composition over the same SQLite store.
import { type EventEnvelope, type RunRef, digest } from "@heniochos/contracts";
import { resumeComposedRun } from "@heniochos/sdk";
import { describe, expect, it } from "vitest";
import { backend, depsOf, requestOf, seamsFor } from "./composed-support.js";
import { startRun } from "../src/defaults/composed-run.js";
import {
  type Answer,
  CODING,
  type EngineWorld,
  LATER,
  engineWorld,
  hold,
  recordsOf,
  terminalOf,
} from "./engine-support.js";
import { SCOPE } from "./live-support.js";

const codeOf = (a: Answer) =>
  (a.result as { refusal?: { code?: string } } | undefined)?.refusal?.code ??
  (a.error?.data as { code?: string } | undefined)?.code ??
  a.error?.code;
const kinds = (es: readonly EventEnvelope[]) => es.map((e) => e.kind);
/**
 * A composed run of the stored coding definition, its plan binding naming that digest, stopped `evicted` at
 * once (T94f's form: no placement yet, since resuming a recorded placement is T94n's, D-T94f-2); then the
 * composition is drained, so a fresh one takes the run over from the store.
 */
async function evicted(e: EngineWorld, n: number): Promise<RunRef> {
  const definitionDigest = digest(CODING);
  const r = requestOf(e.k.w, n, CODING);
  const started = await startRun(r, depsOf(e.k, seamsFor({ history: [] }), backend()), {
    ...(definitionDigest.ok ? { definitionDigest: definitionDigest.value } : {}),
  });
  if (!started.ok) {
    throw new Error(JSON.stringify(started.error));
  }
  started.value.run.handle.stop("evicted");
  expect((await started.value.run.handle.exit).kind).toBe("suspended");
  return r.run;
}
/** An evicted run in a started engine's life, after its start-up sweep over the empty store. */
async function suspended(label: string): Promise<{ e: EngineWorld; run: RunRef }> {
  const e = await engineWorld(label);
  return { e, run: await evicted(e, 1) };
}
/** Takes `run` over `times` times without the engine, each stopped `evicted` before any progress fact. */
async function takeovers(e: EngineWorld, run: RunRef, times: number): Promise<string[]> {
  const created = (await recordsOf(e.k, run)).find((r) => r.kind === "ledger.run.created");
  const { principal, conversation } = created?.payload as {
    principal: string;
    conversation: string;
  };
  const exits: string[] = [];
  for (let n = 0; n < times; n += 1) {
    const r = requestOf(e.k.w, 0, CODING);
    const spec = { principal, conversation: { scope: SCOPE, conversation } };
    const taken = await resumeComposedRun(
      { ...r, run, spec: spec as never },
      depsOf(e.k, seamsFor({ history: [] }), backend()),
    );
    if (!taken.ok) {
      throw new Error(JSON.stringify(taken.error));
    }
    taken.value.handle.stop("evicted");
    exits.push((await taken.value.handle.exit).kind);
  }
  return exits;
}
async function headOf(e: EngineWorld, run: RunRef) {
  const store = e.k.c.store();
  return store.ok ? store.value.ledger.reader.head(run) : undefined;
}
const resume = async (e: EngineWorld, run: RunRef, operationId: string) =>
  e.call("runs/resume", { operationId, run, expectedHead: await headOf(e, run) });

describe("the resume handlers (AC9)", () => {
  it("answers a host-shutdown run's resume with its takeover, and the run completes with its verification passed", async () => {
    const { e: again, run } = await suspended("resume");
    // A run this engine does not drive is now cancelled through its takeover (T94n.2's parked cancel,
    // `engine-held-answer.test.ts`), which closes it, so this case resumes it only.
    const a = await resume(again, run, "op-resume");
    expect(a.result?.class).toBe("success");
    const takeover = (await recordsOf(again.k, run)).find((r) => r.kind === "ledger.run.resumed");
    expect((a.result?.receipt as { accepted?: { seq?: number } }).accepted?.seq).toBe(
      takeover?.seq,
    );
    const end = await terminalOf(again.k, run);
    expect(end.kind).toBe("ledger.run.completed");
    expect(end.payload).toMatchObject({ verification: { required: true, status: "passed" } });
  });

  it("refuses a resume past the run's retention through the handle's exit with the gate's code, appending nothing", async () => {
    const { e, run } = await suspended("retention");
    await e.k.c.drain(LATER);
    // A restarted engine on a later clock: its sweep skips the run `gate_refused`, and the handler's resume is refused.
    const later = await engineWorld("retention", {
      w: e.k.w,
      clock: { now: () => Date.now() + 400 * 86_400_000 },
    });
    const before = (await recordsOf(later.k, run)).length;
    const a = await resume(later, run, "op-late");
    expect(a.result?.class).toBe("refused-before-mutation");
    expect(codeOf(a)).toBe("retention_expired");
    expect(await recordsOf(later.k, run)).toHaveLength(before);
  });

  it("answers a crash-loop park by its class with the fence record before it, and an unpark appends one ledger.run.unparked", async () => {
    const { e: again, run } = await suspended("park");
    // Four takeovers stopped before any progress fact: T41's guard parks the run at the fifth.
    expect(await takeovers(again, run, 4)).toEqual(Array(4).fill("suspended"));
    const parked = await resume(again, run, "op-park");
    expect(parked.result?.class).toBe("success");
    const records = kinds(await recordsOf(again.k, run));
    const park = records.lastIndexOf("ledger.run.parked");
    expect(park).toBeGreaterThan(-1);
    expect(records.lastIndexOf("ledger.run.resumed")).toBeLessThan(park);
    const params = {
      operationId: "op-unpark",
      run,
      expectedHead: await headOf(again, run),
      reason: "fixed the crash",
    };
    const unparked = await again.call("runs/unpark", params);
    expect(unparked.result?.class).toBe("success");
    const repeat = await again.call("runs/unpark", params);
    expect((repeat.result?.receipt as { replayed?: boolean }).replayed).toBe(true);
    await terminalOf(again.k, run);
    const marks = (await recordsOf(again.k, run)).filter((r) => r.kind === "ledger.run.unparked");
    expect(marks.map((m) => (m.payload as { operation?: string }).operation)).toEqual([
      "op-unpark",
    ]);
  });

  it("resumes an eligible run at a restarted engine's start, skipping a parked run's lineage, and refuses a start until the sweep ends", async () => {
    const e = await engineWorld("sweep");
    const eligible = await evicted(e, 1);
    const parked = await evicted(e, 2);
    expect((await takeovers(e, parked, 5)).at(-1)).toBe("parked");
    const before = (await recordsOf(e.k, parked)).length;
    await e.k.c.drain(LATER);
    let release = () => undefined as void;
    const held = new Promise<void>((r) => (release = r));
    const again = await engineWorld("sweep", { w: e.k.w, before: () => held });
    const early = await again.call("runs/start", {
      operationId: "op-early",
      definition: { tag: "coding" },
    });
    expect(codeOf(early)).toBe("sweep_pending");
    release();
    const end = await terminalOf(again.k, eligible);
    expect(end.kind).toBe("ledger.run.completed");
    expect(kinds(await recordsOf(again.k, eligible))).toContain("ledger.run.resumed");
    expect(await recordsOf(again.k, parked)).toHaveLength(before);
  });
});

// FIX.25 (ADR-464): the engine role gives its start-up sweep's end as one read, `LiveEngine.swept`.
describe("the start-up sweep's end, as the engine role gives it", () => {
  /** Whether `swept` has settled, read after a counted number of event-loop turns. */
  async function hasSettled(swept: Promise<void>) {
    let isSettled = false;
    void swept.then(() => (isSettled = true));
    for (let n = 0; n < 200; n += 1) {
      await new Promise((resolve) => setImmediate(resolve));
    }
    return isSettled;
  }

  it("settles once the sweep has driven its run to the end, not before, and at once where there is nothing to sweep", async () => {
    const e = await engineWorld("swept");
    expect(await e.engine().swept).toBeUndefined();
    const run = await evicted(e, 1);
    await e.k.c.drain(LATER);
    let release = () => undefined as void;
    const held = new Promise<void>((r) => (release = r));
    const again = await engineWorld("swept", { w: e.k.w, before: () => held });
    const { swept } = again.engine();
    expect(await hasSettled(swept)).toBe(false);
    release();
    expect(await swept).toBeUndefined();
    expect(kinds(await recordsOf(again.k, run)).at(-1)).toBe("ledger.run.completed");
  });

  it("settles without a report where the host's drain ends the sweep", async () => {
    const e = await engineWorld("swept-drained");
    await evicted(e, 1);
    await e.k.c.drain(LATER);
    const again = await engineWorld("swept-drained", { w: e.k.w });
    const { reached } = hold(again.k);
    const { swept } = again.engine();
    await reached;
    await again.k.c.drain(LATER);
    expect(await swept).toBeUndefined();
  });
});
