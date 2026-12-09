import "./no-network.js";
// T94h's composed engine, its access and its run control (ADR-311): the router's credential, the host's
// close and the byte scan (AC5); the input port in `buildRun`, an input admitted once and a steer applied
// from its record, a driven run's cancel, and the request key held stable across restarts (AC6, AC1);
// the approval methods over each run's mediator, and the content read through custody (AC7); the
// principal's listing and a subscription's frames (AC8). Each run is the composed coding run over the
// fixture backend and T94e's scripted exchanges, on SQLite under a per-test temporary root.
import type { ContentRef, EventEnvelope } from "@heniochos/contracts";
import type { EngineFrame, EngineRequest } from "@heniochos/contracts/engine";
import { erasureAppliedBody } from "@heniochos/keystore";
import { createEraseCoordinator, createGovernance, createLedger } from "@heniochos/ledger";
import { startComposedRun } from "@heniochos/sdk";
import { describe, expect, it } from "vitest";
import {
  CHECK,
  ROUTE_PATH,
  backend,
  depsOf,
  exchange,
  requestOf,
  seamsFor,
} from "./composed-support.js";
import {
  type Answer,
  CODING,
  type EngineWorld,
  LATER,
  engineWorld,
  exitOf,
  hangingShell,
  hold,
  recordsOf,
  runOf,
  runsOf,
  terminalOf,
} from "./engine-support.js";
import { SCOPE, children, until } from "./live-support.js";

const TASK = { parts: [{ kind: "text", text: "make the tests pass" }] };
const STEER = { parts: [{ kind: "text", text: "also keep the change small" }] };
const start = (operationId: string, task?: object) => ({
  operationId,
  definition: { tag: "coding" },
  ...(task ? { task } : {}),
});
const codeOf = (a: Answer) =>
  (a.result as { refusal?: { code?: string } } | undefined)?.refusal?.code ??
  (a.error?.data as { code?: string } | undefined)?.code ??
  a.error?.code;
const kinds = (es: readonly EventEnvelope[]) => es.map((e) => e.kind);
/** A session the host's identity opens within `ceiling`, and its client. */
function session(e: EngineWorld, ceiling?: readonly string[]) {
  const opened = e.identity.openAuthSession(ceiling);
  const client = opened.ok ? e.engine().connect(opened.value) : undefined;
  if (!opened.ok || !client?.ok) {
    throw new Error("no session");
  }
  return { credential: opened.value, client: client.value };
}
/** Every frame of a subscription until it ends, or `stop` holds. */
async function framesOf(
  e: EngineWorld,
  id: string,
  stop: (f: EngineFrame[]) => boolean = () => false,
) {
  const out: EngineFrame[] = [];
  for await (const f of e.engine().frames(id)) {
    out.push(f);
    if (stop(out)) {
      break;
    }
  }
  return out;
}
const taskOf = (es: readonly EventEnvelope[]) =>
  (es.find((x) => x.kind === "ledger.run.created")?.payload as { task: ContentRef }).task;

describe("the router's credential and the host's close (AC5)", () => {
  it("asks the identity once per call, and refuses a session whose ceiling lacks the action before any handler", async () => {
    const e = await engineWorld("router");
    e.asked.length = 0;
    expect((await e.call("runs/list", {})).result).toEqual({ runs: [] });
    expect(e.asked).toEqual(["runs/list"]);
    const narrow = session(e, ["run.observe"]);
    e.asked.length = 0;
    const refused = await e.call("runs/start", start("op-narrow"), narrow.client);
    expect(codeOf(refused)).toBe("engine/forbidden");
    expect(e.asked).toEqual(["runs/start"]);
    const send = await e.call(
      "runs/send",
      { operationId: "op-send", run: { scope: SCOPE, run: "none" }, input: STEER },
      narrow.client,
    );
    expect(codeOf(send)).toBe("engine/forbidden");
    expect(await runsOf(e.k)).toEqual([]);
  });

  it("refuses a closed client's credential not_authenticated before the identity is asked", async () => {
    const e = await engineWorld("closed");
    const { credential, client } = session(e);
    expect((await e.call("runs/list", {}, client)).result).toEqual({ runs: [] });
    client.close();
    e.asked.length = 0;
    const again = (await e.engine().engine.call(credential, {
      jsonrpc: "2.0",
      id: 1,
      method: "runs/list",
      params: {},
    } as EngineRequest)) as Answer;
    expect(codeOf(again)).toBe("engine/not_authenticated");
    expect(e.asked).toEqual([]);
  });

  it("carries no credential in a composed run's frames, event bodies, receipts or errors", async () => {
    const e = await engineWorld("scan");
    const { credential, client } = session(e);
    const a = await e.call("runs/start", start("op-scan", TASK), client);
    const run = runOf(a);
    const sub = await e.call("runs/subscribe", { runs: [run] }, client);
    const frames = await framesOf(e, sub.result?.subscription as string);
    const errors = [
      await e.call("runs/get", {}, client),
      await e.call("runs/send", { operationId: "op-x", run, input: {} }, client),
      await e.call(
        "content/read",
        { ref: { ...taskOf(await recordsOf(e.k, run)), digest: "x" } },
        client,
      ),
    ];
    const receipts = await e.call("runs/receipts", {}, client);
    const all = JSON.stringify([a, frames, errors, receipts, await recordsOf(e.k, run)]);
    expect(all).not.toContain((credential as { session: string }).session);
    expect(all).not.toContain(JSON.stringify(credential));
  });

  it("fails closed with custody lost: a sealed read presents nothing, and a start is refused", async () => {
    const e = await engineWorld("sealed");
    const run = runOf(await e.call("runs/start", start("op-sealed", TASK)));
    await terminalOf(e.k, run);
    const ref = taskOf(await recordsOf(e.k, run));
    const read = await e.call("content/read", { ref, present: true });
    const data = (read.result as { data?: string }).data ?? "";
    expect(Buffer.from(data, "base64").toString()).toContain("make the tests pass");
    // The test process's one child is the composition's sidecar (T94n.1b).
    const kids = children();
    expect(kids).toHaveLength(1);
    const [pid] = kids;
    process.kill(pid as number, "SIGKILL");
    await until(() => {
      const { state, roles } = e.k.c.status();
      return state === "degraded" && roles.custody === "lost";
    });
    const store = e.k.c.store();
    const sealed = store.ok ? await store.value.ledger.reader.content(ref) : undefined;
    expect(sealed).toMatchObject({
      state: "unavailable",
      refusal: { code: "custody_unavailable" },
    });
    const lost = await e.call("content/read", { ref, present: true });
    expect(JSON.stringify(lost)).not.toContain(data);
    expect(codeOf(lost)).toBe("engine/overloaded");
    expect(codeOf(await e.call("runs/start", start("op-after")))).toBe("custody_unavailable");
  });
});

describe("run control: the input port (AC6)", () => {
  it("admits an input sent twice with one operation once, and applies the steer from its record before the next model request", async () => {
    const e = await engineWorld("steer");
    e.k.script([
      exchange(ROUTE_PATH, [{ tool: "shell", id: "toolu_1", input: { argv: [CHECK] } }]),
      ...Array.from({ length: 6 }, () => exchange(ROUTE_PATH)),
    ]);
    const held = hold(e.k);
    const run = runOf(await e.call("runs/start", start("op-steer")));
    await held.reached;
    const params = { operationId: "op-in", run, input: STEER, whenBusy: "steer" };
    const first = await e.call("runs/send", params);
    const second = await e.call("runs/send", params);
    expect([first.result?.class, second.result?.class]).toEqual(["success", "success"]);
    expect((second.result?.receipt as { replayed?: boolean }).replayed).toBe(true);
    e.k.before = undefined;
    held.release();
    expect((await terminalOf(e.k, run)).kind).toBe("ledger.run.completed");
    const records = kinds(await recordsOf(e.k, run));
    expect(records.filter((k) => k === "ledger.input.received")).toHaveLength(1);
    const steered = records.indexOf("ledger.input.steered");
    expect(steered).toBeGreaterThan(records.indexOf("ledger.input.received"));
    expect(records.indexOf("model.call.requested", steered)).toBeGreaterThan(steered);
  });

  it("cancels a driven run with its reason captured", async () => {
    const e = await engineWorld("cancel");
    const hung = hangingShell(e);
    const run = runOf(await e.call("runs/start", start("op-run")));
    await hung.reached;
    const cancelled = await e.call("runs/cancel", { operationId: "op-c", run, reason: "stop it" });
    expect(cancelled.result?.receipt?.result).toEqual({ terminal: "cancelled" });
    const end = await terminalOf(e.k, run);
    expect(end.kind).toBe("ledger.run.cancelled");
    const reason = (end.payload as { reason?: ContentRef }).reason;
    const store = e.k.c.store();
    const text = store.ok && reason ? await store.value.ledger.reader.content(reason) : undefined;
    expect(text?.state === "ok" && new TextDecoder().decode(text.bytes)).toBe("stop it");
  });

  it("ends a cancel during an in-flight model call cancelled, with its reason captured (T94m.2; ADR-330, D-T94h-1)", async () => {
    // The aborted call is charged at its bound and its `budget_unpriced` verdict set aside for the
    // cancel's end (ADR-330); until T94m.2 the run failed budget_unpriced.
    const e = await engineWorld("in-flight");
    const held = hold(e.k);
    const run = runOf(await e.call("runs/start", start("op-run")));
    await held.reached;
    const cancelled = await e.call("runs/cancel", { operationId: "op-c", run, reason: "stop it" });
    held.release();
    expect(cancelled.result?.receipt?.result).toEqual({ terminal: "cancelled" });
    const end = await terminalOf(e.k, run);
    expect(end.kind).toBe("ledger.run.cancelled");
    const reason = (end.payload as { reason?: ContentRef }).reason;
    const store = e.k.c.store();
    const text = store.ok && reason ? await store.value.ledger.reader.content(reason) : undefined;
    expect(text?.state === "ok" && new TextDecoder().decode(text.bytes)).toBe("stop it");
  });

  it("commits inputs under one store-scoped request key: stable across engine and custody restarts, and not a constant", async () => {
    const commitment = async (e: EngineWorld, n: string) => {
      const held = hold(e.k);
      const run = runOf(await e.call("runs/start", start(`op-${n}`)));
      await held.reached;
      await e.call("runs/send", {
        operationId: `op-in-${n}`,
        run,
        input: STEER,
        whenBusy: "steer",
      });
      const received = (await recordsOf(e.k, run)).find((r) => r.kind === "ledger.input.received");
      // Ended before the drain: a drained run suspends, and the restart's sweep would resume it (T94m.2).
      await e.call("runs/cancel", { operationId: `op-c-${n}`, run, reason: "set-up" });
      const drained = e.k.c.drain(LATER);
      held.release();
      await drained;
      return JSON.stringify((received?.payload as { request?: unknown }).request);
    };
    const e = await engineWorld("key");
    const before = await commitment(e, "1");
    const after = await commitment(await engineWorld("key", { w: e.k.w }), "2");
    const other = await commitment(await engineWorld("key-other"), "3");
    expect(after).toBe(before);
    expect(other).not.toBe(before);
  });
});

describe("approvals and the content read (AC7)", () => {
  it("lists no approval after asking each run's mediator with the principal's own credential, and pushes none", async () => {
    const e = await engineWorld("approvals");
    const run = runOf(await e.call("runs/start", start("op-a")));
    await terminalOf(e.k, run);
    e.asked.length = 0;
    expect((await e.call("approvals/list", {})).result).toEqual({ approvals: [] });
    expect(e.asked).toEqual(["approvals/list", "approvals.list"]);
    const watch = await e.call("approvals/watch", {});
    const frames = await framesOf(e, watch.result?.subscription as string, (f) => f.length > 0);
    e.owner.close();
    const listed = frames.flatMap((f) =>
      f.type === "delta" ? (f.delta as { approvals: unknown[] }).approvals : [],
    );
    expect(listed).toEqual([]);
  });

  it("reads the owner's captured item through custody, presented only on request; erased and missing items read so; no export leaves", async () => {
    const e = await engineWorld("content");
    const run = runOf(await e.call("runs/start", start("op-c", TASK)));
    await terminalOf(e.k, run);
    const ref = taskOf(await recordsOf(e.k, run));
    expect((await e.call("content/read", { ref })).result).toEqual({ ref, state: "available" });
    const presented = await e.call("content/read", { ref, present: true });
    expect((presented.result as { data?: string }).data).toBeTruthy();
    const missing = { ...ref, digest: `hmac-sha256:${"0".repeat(64)}` };
    expect((await e.call("content/read", { ref: missing })).result).toMatchObject({
      state: "missing",
    });
    const before = (await recordsOf(e.k, run)).length;
    const exported = await e.call("content/export", {
      operationId: "op-x",
      selection: [ref],
      destination: "anywhere",
    });
    expect(codeOf(exported)).toBe("export_unconfigured");
    expect((await recordsOf(e.k, run)).length).toBe(before);
    // The next run is admitted once the first has exited, so its scope's content port is closed.
    await terminalOf(e.k, runOf(await e.call("runs/start", start("op-next"))));
    // The run's erasure scope erased through the ledger's erase coordinator: the item reads `erased`.
    const store = e.k.c.store();
    const keystore = e.k.c.keystore();
    if (!store.ok || !keystore.ok) {
      throw new Error("not started");
    }
    // T89a's form: the eraser's own ledger over the same store, sealing through custody's main port.
    const ledger = createLedger(
      {},
      { store: store.value.store, keystore: keystore.value as never },
    );
    const governance = createGovernance(ledger, {
      keystore: keystore.value as never,
      erasureBody: erasureAppliedBody as never,
    });
    const session = {
      subject: { ...SCOPE, principal: "principal-1" },
      session: "as-1",
      kind: "human",
      generation: 1,
      ceiling: ["data.erase"],
    };
    const erased = await createEraseCoordinator(ledger, governance, {
      authorize: async () => ({ ok: true, value: { principal: "principal-1" } }) as never,
      compute: async () => ({ kind: "none" }),
    }).erase({
      operation: "op-erase",
      scope: await ledger.reader.erasureScope(run),
      reason: "user_request",
      session: session as never,
      rootExclusion: {
        observed: true,
        evidence: [
          {
            stream: {
              kind: "control",
              ref: { scope: SCOPE, partition: "p-1", domain: "custody", stream: "c-1" },
            },
            seq: 1,
            hash: `sha256:${"9".repeat(64)}`,
          },
        ],
      } as never,
    });
    expect(erased.ok, JSON.stringify(erased.ok ? null : erased.error)).toBe(true);
    expect((await e.call("content/read", { ref, present: true })).result).toMatchObject({
      state: "erased",
    });
  });
});

describe("the listing, the wake-up and the streams (AC8)", () => {
  it("lists the principal's composed runs and no other principal's", async () => {
    const e = await engineWorld("listing");
    const mine = runOf(await e.call("runs/start", start("op-l")));
    await terminalOf(e.k, mine);
    // Its broker closes at its exit, after the terminal, and the sidecar serves one run's broker at a time
    // (ADR-305 decision 13): the next start waits for that exit (worker ruling 3 for T94n.9).
    await exitOf(e, mine);
    // Another principal's run in the same store, started without the engine.
    const other = requestOf(e.k.w, 7, CODING);
    const deps = depsOf(e.k, seamsFor({ history: [] }), backend());
    const theirs = await startComposedRun(
      { ...other, spec: { ...other.spec, principal: "principal-2" } as never },
      deps,
    );
    if (!theirs.ok) {
      throw new Error(JSON.stringify(theirs.error));
    }
    await theirs.value.handle.exit;
    expect(await runsOf(e.k)).toHaveLength(2);
    expect((await e.call("runs/list", {})).result).toEqual({ runs: [mine] });
  });

  it("delivers a composed run's committed events, then replay_complete, then end after its terminal", async () => {
    const e = await engineWorld("frames");
    const held = hold(e.k);
    const run = runOf(await e.call("runs/start", start("op-f")));
    await held.reached;
    const sub = await e.call("runs/subscribe", { runs: [run] });
    const reading = framesOf(e, sub.result?.subscription as string);
    e.k.before = undefined;
    held.release();
    const frames = await reading;
    const types = frames.map((f) => f.type);
    expect(types.indexOf("replay_complete")).toBeGreaterThan(types.indexOf("event"));
    expect(types.at(-1)).toBe("end");
    const events = frames.flatMap((f) =>
      f.type === "event" ? [(f.event as EventEnvelope).kind] : [],
    );
    expect(events).toEqual(kinds(await recordsOf(e.k, run)));
    expect(events).toContain("model.call.requested");
    expect(events.at(-1)).toBe("ledger.run.completed");
  });
});
