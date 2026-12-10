import "./no-network.js";
// FIX.3 (ADR-374; D-T95a.1-2): the composed engine's one live-run slot, the run's broker, the parked
// cancel's taken lease and the resume's held handle, released on every way out of a claiming path. A
// request the build refuses (a coding start without verify's test command, a conversation definition
// given one, a test-command configuration outside its schema, a resume without one) is answered
// `refused-before-mutation`, appending nothing (AC1, AC2). A throw after the claim on the launch (before
// and after the broker's connect), the resume and the parked cancel (before and after its takeover) is
// answered `outcome-unknown` (`handler_fault`), and the same engine then completes a verified run (AC3
// to AC6). Each throw is the case's own, with no timing: a throwing getter on the world's request, a
// throwing tariff seam (called after the broker's connect), or the host identity's answer to the
// recovery operation's own call. Each run is the composed coding run over the fixture backend and the
// scripted exchanges, on the scope's SQLite store under a per-test temporary root; no host port is
// built, no host is read, and every composition is drained after its test.
import { type EventEnvelope, type RunRef, digest } from "@heniochos/contracts";
import type { LocalIdentity } from "@heniochos/authority";
import { referenceConversationDefinition, startComposedRun } from "@heniochos/sdk";
import { describe, expect, it } from "vitest";
import {
  MODEL,
  backend,
  composed,
  depsOf,
  eventsOf,
  requestOf,
  seamsFor,
} from "./composed-support.js";
import { startRun } from "../src/defaults/composed-run.js";
import {
  type Answer,
  CODING,
  type EngineWorld,
  LATER,
  engineWorld,
  recordsOf,
  runOf,
  runsOf,
  terminalOf,
} from "./engine-support.js";

/** A mutation's refusal, as the Session answers it. */
const refusalOf = (a: Answer) =>
  (a.result as { refusal?: { code?: string; path?: unknown } } | undefined)?.refusal;
const kinds = (es: readonly EventEnvelope[]) => es.map((e) => e.kind);
const start = (operationId: string, tag = "coding") => ({ operationId, definition: { tag } });
const cancel = (operationId: string, run: RunRef) => ({ operationId, run, reason: "not needed" });
/** A host that gives the run no test command: the spread puts the member over the binding's own. */
const UNVERIFIED = { verification: undefined } as unknown as EngineWorld["request"];
/** The coding request's own `verification` over `e`'s workspace: verify's test command and the task. */
function verificationOf(e: EngineWorld) {
  const { verification } = requestOf(e.k.w, 0, CODING);
  if (!verification) {
    throw new Error("the coding request carries verification");
  }
  return verification;
}
/** The case's own fault, thrown by a seam or a host binding. */
const fault = () => new Error("the case's injected fault");
/** A request whose spread throws, so the world's `run` binding, and with it `inputsOf`, throws. */
const throwing = (): EngineWorld["request"] =>
  Object.defineProperty({}, "verification", {
    enumerable: true,
    get: () => {
      throw fault();
    },
  });
/** Seams whose tariff throws: `buildRun` reads it after the run's broker has connected. */
const failingTariff = () => ({
  tariff: () => {
    throw fault();
  },
});
/** The answer to a handler's throw, as the kernel gives it, which nothing retries. */
function expectFault(a: Answer): void {
  expect(a.result?.class).toBe("outcome-unknown");
  expect(refusalOf(a)?.code).toBe("handler_fault");
}
/** The same engine starts a coding run that completes with its verification passed: its slot and broker are free. */
async function completes(e: EngineWorld, operationId: string): Promise<void> {
  const a = await e.call("runs/start", start(operationId));
  expect(a.result?.class, refusalOf(a)?.code).toBe("success");
  const end = await terminalOf(e.k, runOf(a));
  expect(end.kind).toBe("ledger.run.completed");
  expect(end.payload).toMatchObject({ verification: { required: true, status: "passed" } });
}
/**
 * A composed run of the stored coding definition, stopped `evicted` at once outside the engine, so it is
 * suspended and held by none (`engine-resume.test.ts`' form).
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
async function resume(e: EngineWorld, run: RunRef, operationId: string): Promise<Answer> {
  const store = e.k.c.store();
  const expectedHead = store.ok ? await store.value.ledger.reader.head(run) : undefined;
  return e.call("runs/resume", { operationId, run, expectedHead });
}
/** The host's identity, whose answer to the recovery operation's own call throws while `armed.on`. */
const failing =
  (armed: { on: boolean }) =>
  (base: LocalIdentity): LocalIdentity => ({
    ...base,
    authorize: (credential, call) => {
      if (armed.on && call.method === "runs.cancel") {
        throw fault();
      }
      return base.authorize(credential, call);
    },
  });

describe("a request the build refuses, answered typed (AC1, AC2)", () => {
  it("refuses a coding start without verification config_invalid at the validator filler, appending nothing, then completes a verified run", async () => {
    const e = await engineWorld("claim-unverified", { request: UNVERIFIED });
    const before = await runsOf(e.k);
    const a = await e.call("runs/start", start("op-unverified"));
    expect(a.result?.class).toBe("refused-before-mutation");
    expect(refusalOf(a)).toMatchObject({ code: "config_invalid", path: ["fillers", "validator"] });
    expect(await runsOf(e.k)).toEqual(before);
    e.request = {};
    await completes(e, "op-verified");
  });

  it("resolves startComposedRun's refusal of a start without verification as a value, its broker closed and nothing appended", async () => {
    const k = await composed("claim-unverified-entry");
    const { verification: _, ...request } = requestOf(k.w, 1, CODING);
    const r = await startComposedRun(request, depsOf(k, seamsFor({ history: [] }), backend()));
    expect(r).toMatchObject({
      ok: false,
      error: { code: "config_invalid", path: ["fillers", "validator"] },
    });
    expect(await k.brokers[0]?.fingerprints([])).toMatchObject({
      ok: false,
      error: { code: "egress_unavailable" },
    });
    expect(await eventsOf(k, request.run)).toEqual([]);
  });

  it("refuses a conversation definition given verification config_invalid at its stopOn, appending nothing, then completes a verified run", async () => {
    const e = await engineWorld("claim-conversation", {
      definitions: { conversation: referenceConversationDefinition({ model: MODEL }) },
    });
    e.request = { verification: verificationOf(e) };
    const before = await runsOf(e.k);
    const a = await e.call("runs/start", start("op-conversation", "conversation"));
    expect(a.result?.class).toBe("refused-before-mutation");
    expect(refusalOf(a)).toMatchObject({
      code: "config_invalid",
      path: ["definition", "verify", "stopOn"],
    });
    expect(await runsOf(e.k)).toEqual(before);
    e.request = {};
    await completes(e, "op-verified");
  });

  it("refuses a test-command configuration outside its schema config_invalid at its member, appending nothing, then completes a verified run", async () => {
    const e = await engineWorld("claim-schema");
    const verification = verificationOf(e);
    // `minExecuted` is an integer of at least 1 in the command's schema.
    e.request = {
      verification: { ...verification, config: { ...verification.config, minExecuted: 0 } },
    };
    const before = await runsOf(e.k);
    const a = await e.call("runs/start", start("op-schema"));
    expect(a.result?.class).toBe("refused-before-mutation");
    expect(refusalOf(a)).toMatchObject({ code: "config_invalid", path: ["config", "minExecuted"] });
    expect(await runsOf(e.k)).toEqual(before);
    e.request = {};
    await completes(e, "op-verified");
  });

  it("refuses a resume without verification config_invalid at the validator filler before any takeover, the run's records unchanged, then completes a verified run", async () => {
    const e = await engineWorld("claim-resume-unverified");
    const run = await evicted(e, 1);
    const before = await recordsOf(e.k, run);
    e.request = UNVERIFIED;
    const a = await resume(e, run, "op-resume");
    expect(a.result?.class).toBe("refused-before-mutation");
    expect(refusalOf(a)).toMatchObject({ code: "config_invalid", path: ["fillers", "validator"] });
    expect(await recordsOf(e.k, run)).toEqual(before);
    e.request = {};
    await completes(e, "op-verified");
  });
});

describe("a throw on the launch after the claim (AC3)", () => {
  it("answers a throw in the launch's inputs, before the broker, handler_fault, appending nothing, then completes a verified run", async () => {
    const e = await engineWorld("claim-inputs");
    e.request = throwing();
    const before = await runsOf(e.k);
    expectFault(await e.call("runs/start", start("op-inputs")));
    expect(await runsOf(e.k)).toEqual(before);
    e.request = {};
    await completes(e, "op-after");
  });

  it("answers a throw at the tariff, after the broker's connect, handler_fault, appending nothing, then completes a verified run", async () => {
    const e = await engineWorld("claim-tariff");
    e.seams = failingTariff();
    const before = await runsOf(e.k);
    expectFault(await e.call("runs/start", start("op-tariff")));
    expect(await runsOf(e.k)).toEqual(before);
    e.seams = {};
    await completes(e, "op-after");
  });

  it("rejects startComposedRun with the tariff's own error, the run's broker closed", async () => {
    const k = await composed("claim-tariff-entry");
    const thrown = fault();
    const seams = seamsFor(
      { history: [] },
      {
        tariff: () => {
          throw thrown;
        },
      },
    );
    const r = startComposedRun(requestOf(k.w, 1, CODING), depsOf(k, seams, backend()));
    await expect(r).rejects.toBe(thrown);
    expect(await k.brokers[0]?.fingerprints([])).toMatchObject({
      ok: false,
      error: { code: "egress_unavailable" },
    });
  });
});

describe("a throw on the resume and the parked cancel after the claim (AC4 to AC6)", () => {
  it("answers a resume's throw at the tariff handler_fault, the run's records unchanged; the same engine then completes a run, cancels the evicted run through its takeover and drains", async () => {
    const e = await engineWorld("claim-resume");
    const run = await evicted(e, 1);
    const before = await recordsOf(e.k, run);
    e.seams = failingTariff();
    expectFault(await resume(e, run, "op-resume"));
    expect(await recordsOf(e.k, run)).toEqual(before);
    e.seams = {};
    await completes(e, "op-after");
    // The host holds no handle of the failed resume, so the cancel is the parked cancel's takeover.
    const c = await e.call("runs/cancel", cancel("op-cancel", run));
    expect(c.result).toMatchObject({
      class: "success",
      receipt: { result: { terminal: "cancelled" } },
    });
    expect(kinds((await recordsOf(e.k, run)).slice(before.length))).toEqual(
      expect.arrayContaining(["ledger.run.resumed", "ledger.run.cancelled"]),
    );
    expect(await e.k.c.drain(LATER)).toMatchObject({ completed: true });
  });

  it("answers a parked cancel's throw before its takeover handler_fault, the run's records unchanged; the same engine then completes a run and cancels the run", async () => {
    const e = await engineWorld("claim-cancel");
    const run = await evicted(e, 1);
    const before = await recordsOf(e.k, run);
    e.seams = failingTariff();
    expectFault(await e.call("runs/cancel", cancel("op-cancel", run)));
    expect(await recordsOf(e.k, run)).toEqual(before);
    e.seams = {};
    await completes(e, "op-after");
    const c = await e.call("runs/cancel", cancel("op-cancel-2", run));
    expect(c.result).toMatchObject({
      class: "success",
      receipt: { result: { terminal: "cancelled" } },
    });
    expect((await recordsOf(e.k, run)).at(-1)?.kind).toBe("ledger.run.cancelled");
  });

  it("answers a parked cancel's throw after its takeover handler_fault and releases its lease: the same engine completes a run, and a second cancel takes the run over released", async () => {
    const armed = { on: false };
    const e = await engineWorld("claim-taken", { identity: failing(armed) });
    const run = await evicted(e, 1);
    const before = await recordsOf(e.k, run);
    armed.on = true;
    e.asked.length = 0;
    const a = await e.call("runs/cancel", cancel("op-cancel", run));
    armed.on = false;
    // The Session's authorization of the call, then the recovery operation's own, which threw.
    expect(e.asked).toEqual(["runs/cancel", "runs.cancel"]);
    expectFault(a);
    const first = (await recordsOf(e.k, run)).slice(before.length);
    expect(kinds(first)).toContain("ledger.run.resumed");
    expect(kinds(first)).not.toContain("ledger.run.cancelled");
    await completes(e, "op-after");
    const c = await e.call("runs/cancel", cancel("op-cancel-2", run));
    expect(c.result).toMatchObject({
      class: "success",
      receipt: { result: { terminal: "cancelled" } },
    });
    const second = (await recordsOf(e.k, run)).slice(before.length + first.length);
    // Released, not `lease_expired`: the store's stepped clock has passed an unreleased lease by now.
    expect(second[0]).toMatchObject({
      kind: "ledger.run.resumed",
      payload: { reason: "released" },
    });
    expect(second.at(-1)?.kind).toBe("ledger.run.cancelled");
  });
});
