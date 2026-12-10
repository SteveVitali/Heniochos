import "./no-network.js";
// Resume and unpark over the composed world (T95a.1 deliverable 2; T95a's AC3; REQ-DX-302's C0 slice;
// ADR-371), at fixture layer in INJ-02i's order, every record the engine's or the Resumer's, read back
// through the Session.
// - **The park.** Five restarts without a progress fact park the run, never `failed`.
// - **Resume and unpark.** A resume of the parked run answers `parked` and appends nothing; an unpark
//   by a principal without `run.control` is refused before mutation; the unpark, repeated with its
//   operation and first head, is applied once and replayed, and the run continues to its next model
//   request, held at the transport. A repeat naming no head is `operation_conflict` (AC2).
// - **The fork** of the real run is refused before any call. **The cancel** goes through the Session's
//   `runs/cancel`, a record distinct from the unpark; a resume of the closed run answers `closed`.
// - **The mutants** (§ Notes, "Security cases"): a resume flow that unparks a parked run on its own, an
//   unpark retry with a fresh `operationId`, a runner that ignores a given `expectedHead`, and T95a's
//   fallback mutant, which answers a refused fork with a `runs/start`.
import type { contracts, contractsEngine } from "@heniochos/sdk";
import { describe, expect, it } from "vitest";
import { type FlowRequests, requestFlow } from "../src/index.js";
import { answer, composedWorld, parkedRun, recordsOf, sessionOf, until } from "./composed-world.js";
import { type Captured, recording } from "./flow-support.js";
import { LATER } from "./support.js";

type Run = contracts.RunRef;
type Answer = Awaited<ReturnType<typeof requestFlow>>;
interface Mutation {
  readonly class?: string;
  readonly refusal?: { readonly code?: string };
  readonly receipt?: { readonly replayed?: boolean; readonly result?: unknown };
}
/** The Resumer's progress facts (ADR-161): any one after the first stop resets the count. */
const PROGRESS = ["ledger.step.closed", "ledger.turn.closed", "ledger.input.received"];

/** An answer's mutation class, else its refusal code: the flow's, or the engine's typed one inside. */
const classOf = (a: Answer) => (a.ok ? (a.value as Mutation).class : a.error.code);
const codeOf = (a: Answer) => (a.ok ? (a.value as Mutation).refusal?.code : a.error.code);
const replayed = (a: Answer) => a.ok && (a.value as Mutation).receipt?.replayed === true;
const kindsOf = async (e: Captured, run: Run) => (await recordsOf(e, run)).map((r) => r.kind);
async function headOf(e: Captured, run: Run): Promise<contracts.Head> {
  const got = await sessionOf(e).runs.get({ run });
  if (got.kind !== "result") {
    throw new Error(got.error.data.code);
  }
  return (got.value as { readonly head: contracts.Head }).head;
}
/** A Session of the owner's whose auth session's ceiling is `run.observe`: it holds no `run.control`. */
function observerOf(e: Captured): contractsEngine.EngineClient {
  const opened = e.identity.openAuthSession(["run.observe"]);
  const connection = opened.ok ? e.engine.open(opened.value) : opened;
  if (!connection.ok) {
    throw new Error(connection.error.code);
  }
  return connection.value.client;
}

/** A resume of the parked run through `flow`: its refusal code, and how many records it appended. */
async function resumeOfParked(e: Captured, run: Run, flow: typeof requestFlow) {
  const before = (await recordsOf(e, run)).length;
  const a = await flow(e.engine, sessionOf(e), "resume", { operationId: "op-resume", run });
  return { code: codeOf(a), appended: (await recordsOf(e, run)).length - before };
}
/** The first mutant: a resume flow that unparks a parked run on its own. */
const unparking: typeof requestFlow = async (host, session, flow, request) => {
  const a = await requestFlow(host, session, flow, request);
  const asked = request as FlowRequests["resume"];
  return flow === "resume" && codeOf(a) === "parked"
    ? requestFlow(host, session, "unpark", { ...asked, reason: "resumed" })
    : a;
};
/** AC2's mutant: a runner that ignores a given `expectedHead` and reads `runs/get`. */
const headless: typeof requestFlow = (host, session, flow, request) => {
  const { expectedHead: _ignored, ...rest } = request as FlowRequests["unpark"];
  return requestFlow(host, session, flow, rest as never);
};
/** T95a's fallback mutant: a refused fork answered by a `runs/start` of a copy of the definition. */
const fallback: typeof requestFlow = async (host, session, flow, request) => {
  const a = await requestFlow(host, session, flow, request);
  if (!a.ok && flow === "fork") {
    const copy = { tag: "coding" };
    await session.runs.start({ operationId: "op-copy", definition: copy, input: {} } as never);
  }
  return a;
};
/** A fork of the run through `flow`: its code, the recording Session's trace, the runs and the records. */
async function forkOf(e: Captured, run: Run, flow: typeof requestFlow) {
  const { trace, session } = recording(e.engine.bind(e.session()));
  const a = await flow(e.engine, session, "fork", { run });
  const listed = await sessionOf(e).runs.list({});
  return { code: codeOf(a), trace, listed, records: (await recordsOf(e, run)).length };
}

describe("resume and unpark over the composed world (AC1, AC2)", () => {
  it("parks the run in five restarts, refuses its resume, applies its unpark once and cancels it", async () => {
    const cw = composedWorld("resume");
    const { e, run, drains } = await parkedRun(cw);
    // The first stop and four held restarts each suspend the run; the fifth restart's guard parks it.
    expect(drains).toEqual(
      Array(5).fill(expect.objectContaining({ completed: true, suspended: 1 })),
    );
    const kinds = await kindsOf(e, run);
    const since = kinds.slice(kinds.indexOf("ledger.run.suspended") + 1);
    expect(since.filter((k) => k === "ledger.run.resumed")).toHaveLength(5);
    expect(since.filter((k) => PROGRESS.includes(k) || k === "effects.effect.settled")).toEqual([]);
    expect(since.slice(-2)).toEqual(["ledger.run.resumed", "ledger.run.parked"]);
    expect(kinds).not.toContain("ledger.run.failed");
    const parked = kinds.length;

    // A principal without `run.control` is refused before mutation, through the flow and the Session.
    const params = {
      operationId: "op-unpark",
      run,
      reason: "the crash is fixed",
      expectedHead: await headOf(e, run),
    };
    const observer = observerOf(e);
    expect(codeOf(await requestFlow(e.engine, observer, "unpark", params))).toBe(
      "engine/forbidden",
    );
    const direct = await observer.runs.unpark(params);
    expect(direct.kind === "error" && direct.error.data).toMatchObject({
      code: "engine/forbidden",
      class: "refused-before-mutation",
    });
    // A resume of the parked run answers the Resumer's `parked`, appending nothing.
    expect(await resumeOfParked(e, run, requestFlow)).toEqual({ code: "parked", appended: 0 });
    expect(await recordsOf(e, run)).toHaveLength(parked);

    // The unpark: the run continues to its next model request, held at the transport.
    const next = cw.holdRequest();
    expect(classOf(await requestFlow(e.engine, sessionOf(e), "unpark", params))).toBe("success");
    await next.reached;
    const held = await recordsOf(e, run);
    const marks = held.filter((r) => r.kind === "ledger.run.unparked");
    expect(marks.map((m) => (m.payload as { operation?: string }).operation)).toEqual([
      "op-unpark",
    ]);
    expect(held.slice(parked).map((r) => r.kind)).toContain("model.call.requested");

    // The repeat resends the first head and is replayed (AC2); a repeat naming no head reads the moved
    // head and is `operation_conflict`; neither mutant's repeat is replayed. None of them appends.
    expect(replayed(await requestFlow(e.engine, sessionOf(e), "unpark", params))).toBe(true);
    const { expectedHead: _first, ...noHead } = params;
    const again = await requestFlow(e.engine, sessionOf(e), "unpark", noHead);
    expect([classOf(again), codeOf(again)]).toEqual([
      "refused-before-mutation",
      "operation_conflict",
    ]);
    expect(replayed(await headless(e.engine, sessionOf(e), "unpark", params))).toBe(false);
    const fresh = { ...params, operationId: "op-unpark-2" };
    expect(replayed(await requestFlow(e.engine, sessionOf(e), "unpark", fresh))).toBe(false);
    expect(await recordsOf(e, run)).toEqual(held);

    // The fork of the real run is refused before any call; T95a's fallback mutant's trace is not empty.
    const forked = await forkOf(e, run, requestFlow);
    expect(forked).toEqual({
      code: "engine/feature_unavailable",
      trace: [],
      listed: { kind: "result", value: { runs: [run] } },
      records: held.length,
    });
    expect((await forkOf(e, run, fallback)).trace).toEqual(["runs/start"]);

    // The cancel through the Session's `runs/cancel`: the driven run ends `cancelled`, a record after
    // the unpark's and distinct from it, which stays the one `ledger.run.unparked`.
    const cancel = { operationId: "op-cancel", run, reason: "done" };
    const cancelled = await sessionOf(e).runs.cancel(cancel);
    expect(cancelled.kind === "result" && (cancelled.value as Mutation).class).toBe("success");
    await until(async () => (await kindsOf(e, run)).includes("ledger.run.cancelled"));
    const closed = await recordsOf(e, run);
    const end = closed.find((r) => r.kind === "ledger.run.cancelled");
    expect(closed.filter((r) => r.kind === "ledger.run.unparked")).toEqual(marks);
    expect(end?.seq).toBeGreaterThan(marks[0]?.seq ?? Infinity);
    expect(closed.map((r) => r.kind)).not.toContain("ledger.run.failed");
    // A resume of the closed run answers `closed`, appending nothing: over a restart, since the cancelled
    // run's handle holds the one live run's slot until it exits, which no Session read shows.
    await e.engine.close(LATER);
    const restarted = await cw.start();
    const late = await requestFlow(restarted.engine, sessionOf(restarted), "resume", {
      operationId: "op-late",
      run,
    });
    expect(codeOf(late)).toBe("closed");
    expect(await recordsOf(restarted, run)).toEqual(closed);
  });

  it("fails the parked resume's case with a resume flow that unparks the run on its own", async () => {
    const { e, run } = await parkedRun(composedWorld("unparking"));
    const mutant = await resumeOfParked(e, run, unparking);
    expect(mutant).not.toEqual({ code: "parked", appended: 0 });
    expect(await kindsOf(e, run)).toContain("ledger.run.unparked");
  });
});

describe("the composed world's scripted transport", () => {
  it("answers a run's model request from the test's script", async () => {
    const cw = composedWorld("scripted", [answer("Done")]);
    const e = await cw.start();
    const started = await sessionOf(e).runs.start({
      operationId: "op-start",
      definition: { tag: "coding" },
    } as never);
    const run = (started.kind === "result" && (started.value as Mutation).receipt?.result) as {
      readonly run: Run;
    };
    // The run's first model call ends on the script's answer; with an empty script it fails.
    const ends = ["model.call.completed", "model.call.failed"];
    const first = async () => (await kindsOf(e, run.run)).find((k) => ends.includes(k));
    await until(async () => (await first()) !== undefined);
    expect(await first()).toBe("model.call.completed");
  });
});
