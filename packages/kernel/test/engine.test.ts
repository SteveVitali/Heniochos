import "./no-network.js";
// The in-process engine (T77; SD-141): the router asks authority for the principal subject before each
// method (REQ-DX-244), the exact method set (REQ-ARCH-221), operationId receipts with replay across a
// restart (REQ-DX-204, REQ-POS-306; Amendment 1's INJ-04h, INJ-04p, INJ-01o and HOST-01p at fixture
// layer), the four result classes (REQ-POS-316), metadata-default presentation (REQ-ARCH-230) and the
// binding conformance over one recorded transcript (REQ-DX-220, REQ-SCOPE-313). Synthetic stand-ins only.
import { readFileSync } from "node:fs";
import { type RecordRef, refusal } from "@heniochos/contracts";
import {
  ENGINE_METHODS,
  EXEMPT_METHODS,
  type EngineCall,
  type EngineHandled,
  type EngineTranscript,
  engineClient,
  replayTranscript,
} from "@heniochos/contracts/engine";
import { createFakeLedger } from "@heniochos/testkit";
import { describe, expect, it } from "vitest";
import { createEngine } from "../src/index.js";
import {
  ALL_ACTIONS,
  CREF,
  OWN,
  PARAMS,
  input,
  rpc,
  send,
  standInEngine,
  standInJournal,
  standInMethods,
  start,
} from "./engine-support.js";
import { RUN, SCOPE } from "./support.js";

const res = (r: unknown) => (r as { result: Record<string, unknown> }).result;
const err = (r: unknown) => (r as { error: { data: Record<string, unknown> } }).error.data;

describe("the router (REQ-DX-244)", () => {
  it("asks authority with a principal subject before each method runs", async () => {
    const { engine, trail, authority } = standInEngine();
    const session = authority.open(ALL_ACTIONS);
    for (const m of ENGINE_METHODS.filter((x) => x.action !== "none")) {
      trail.length = 0;
      const r = await engine.call(session, rpc(m.name, PARAMS[m.name] ?? {}));
      expect("result" in r, m.name).toBe(true);
      expect(trail[0]).toBe(`ask:${m.name}:${m.action}`);
      expect(trail.slice(1)).toEqual(OWN.has(m.name) ? [] : [`ran:${m.name}`]);
    }
  });
  it("runs no method authority denied, and a session never exceeds its ceiling", async () => {
    const { engine, trail, authority } = standInEngine();
    const reader = authority.open(["run.observe"]);
    expect("result" in (await engine.call(reader, rpc("runs/get", { run: RUN })))).toBe(true);
    trail.length = 0;
    const denied = await engine.call(reader, send("op-1"));
    expect(err(denied)).toMatchObject({
      code: "engine/forbidden",
      class: "refused-before-mutation",
      accepted: false,
    });
    expect(trail).toEqual(["ask:runs/send:run.control"]);
    const forged = await engine.call({ kind: "auth-session" }, rpc("runs/get", { run: RUN }));
    expect(err(forged).code).toBe("engine/not_authenticated");
    expect(trail.some((t) => t.startsWith("ran:"))).toBe(false);
  });
  it("admits only exact registered methods, and asks nothing for the discovery methods", async () => {
    const { engine, trail, authority } = standInEngine();
    const session = authority.open(ALL_ACTIONS);
    for (const name of [
      "runs.start",
      "runs/start/",
      "runs/*",
      "runs",
      "RUNS/start",
      "stream/unsubscribe",
    ]) {
      expect(err(await engine.call(session, rpc(name))).code, name).toBe("engine/method_not_found");
    }
    expect(trail).toEqual([]);
    const discovered = res(await engine.call(undefined, rpc("server/discover")));
    expect(discovered.methods).toEqual(ENGINE_METHODS.map((m) => m.name));
    expect(res(await engine.call(undefined, rpc("session/hello"))).protocol).toEqual({
      id: "heniochos/engine@1",
      revision: "1.0",
    });
    const tooNew = rpc("session/hello", { protocol: { min: "1.1", max: "1.4" } });
    expect(err(await engine.call(undefined, tooNew)).code).toBe("engine/protocol_unsupported");
    expect(trail).toEqual([]);
    expect(ENGINE_METHODS.filter((m) => m.action === "none").map((m) => m.name)).toEqual([
      ...EXEMPT_METHODS,
    ]);
  });
  it("takes one JSON-RPC 2.0 request object with params by name, never a batch", async () => {
    const { engine, authority } = standInEngine();
    const session = authority.open(ALL_ACTIONS);
    const bad = [
      [rpc("runs/list")],
      { ...rpc("runs/list"), jsonrpc: "1.0" },
      { method: "runs/list" },
    ];
    for (const b of bad) {
      expect(err(await engine.call(session, b)).code).toBe("engine/invalid_request");
    }
    expect(err(await engine.call(session, { ...rpc("runs/list"), params: [1] })).code).toBe(
      "engine/invalid_request",
    );
    const { jsonrpc: _, ...bare } = rpc("runs/list");
    expect("result" in (await engine.call(session, bare))).toBe(true);
    const extra = rpc("runs/get", { run: RUN, also: 1 });
    expect(err(await engine.call(session, extra)).code).toBe("engine/invalid_params");
    const noId = rpc("runs/send", { run: RUN, input: input("go") });
    expect(err(await engine.call(session, noId))).toMatchObject({
      code: "engine/invalid_params",
      class: "refused-before-mutation",
    });
  });
});

describe("receipts, replay and the result classes (REQ-DX-204, REQ-POS-306, REQ-POS-316)", () => {
  it("records the operationId on the event the operation produces", async () => {
    const ledger = createFakeLedger({ scope: SCOPE });
    const methods = {
      ...standInMethods([]),
      "runs/send": async (c: EngineCall) => {
        const r = await ledger.sink(RUN).append([
          {
            kind: "ledger.input.received",
            schema: { id: "heniochos/ledger/input-received@1", digest: `sha256:${"1".repeat(64)}` },
            payload: { operationId: c.operation?.id, principal: c.operation?.principal },
          },
        ] as never);
        const record = { stream: { kind: "run", ref: RUN }, seq: r.last, hash: r.head.hash };
        return { kind: "accepted", record, target: record.stream } as EngineHandled;
      },
    };
    const { engine, authority } = standInEngine({ methods });
    const out = res(await engine.call(authority.open(ALL_ACTIONS), send("op-produced")));
    const receipt = out.receipt as { accepted: RecordRef; operation: { id: string } };
    expect(out.class).toBe("success");
    const event = await ledger.get({ run: RUN, ...receipt.accepted } as never);
    expect((event?.payload as { operationId: string }).operationId).toBe("op-produced");
    expect(event?.hash).toBe(receipt.accepted.hash);
  });
  it("answers an identical retry with the original receipt and refuses a changed one (INJ-04h, INJ-04p)", async () => {
    const { engine, trail, authority } = standInEngine();
    const session = authority.open(ALL_ACTIONS);
    const first = res(await engine.call(session, send("op-1")));
    // A dropped client re-binds and retries its last mutating call with the same operationId (INJ-04h).
    const again = res(await engine.bind(session)(send("op-1")));
    expect(again).toEqual({ ...first, receipt: { ...(first.receipt as object), replayed: true } });
    expect((first.receipt as { replayed: boolean }).replayed).toBe(false);
    const changed = res(await engine.call(session, send("op-1", "something else")));
    expect(changed).toMatchObject({
      class: "refused-before-mutation",
      accepted: false,
      refusal: { code: "operation_conflict" },
    });
    const answer = { ...PARAMS["approvals/answer"], operationId: "op-a" };
    await engine.call(session, rpc("approvals/answer", answer));
    expect(res(await engine.call(session, rpc("approvals/answer", answer))).class).toBe("success");
    const flipped = res(
      await engine.call(session, rpc("approvals/answer", { ...answer, answer: "approve" })),
    );
    expect(flipped.class).toBe("refused-before-mutation");
    expect(trail.filter((t) => t.startsWith("ran:"))).toEqual([
      "ran:runs/send",
      "ran:approvals/answer",
    ]);
  });
  it("admits a run submission once by its key, while live and across a restart (INJ-01o, HOST-01p)", async () => {
    const receipts = standInJournal();
    const trail: string[] = [];
    let release = () => undefined as void;
    const gate = new Promise<void>((r) => (release = r));
    const methods = {
      ...standInMethods(trail),
      "runs/start": async () => {
        trail.push("ran:runs/start");
        await gate;
        return {
          kind: "accepted",
          record: { stream: { kind: "run", ref: RUN }, seq: 1, hash: `sha256:${"c".repeat(64)}` },
          target: { kind: "run", ref: RUN },
          value: { run: RUN },
        } as EngineHandled;
      },
    };
    const one = standInEngine({ receipts, methods, trail });
    const session = one.authority.open(ALL_ACTIONS);
    const live = [
      one.engine.call(session, start("key-1")),
      one.engine.call(session, start("key-1")),
    ];
    release();
    const [a, b] = (await Promise.all(live)).map(res);
    expect(a?.class).toBe("success");
    expect(b?.receipt).toEqual({ ...(a?.receipt as object), replayed: true });
    const restarted = standInEngine({ receipts, methods, trail, authority: one.authority });
    const after = res(await restarted.engine.call(session, start("key-1")));
    expect(after.receipt).toEqual({ ...(a?.receipt as object), replayed: true });
    expect(trail.filter((t) => t === "ran:runs/start")).toHaveLength(1);
    expect(receipts.receipts).toHaveLength(1);
  });
  it("gives each mutation exactly one of the four classes, and never retries outcome-unknown", async () => {
    let calls = 0;
    const answer = (h: EngineHandled | "throw") => async () => {
      calls += 1;
      if (h === "throw") {
        throw new Error("lost after dispatch");
      }
      return h;
    };
    const refused = refusal("run_ended", "the run has ended");
    const cases = [
      [answer({ kind: "refused", refusal: refused }), "refused-before-mutation"],
      [answer({ kind: "unavailable", refusal: refused }), "unavailable"],
      [answer("throw"), "outcome-unknown"],
      [undefined, "unavailable"],
    ] as const;
    for (const [handler, expected] of cases) {
      calls = 0;
      const methods = { ...standInMethods([]), "runs/cancel": handler };
      const { engine, authority, receipts } = standInEngine({ methods: methods as never });
      const r = res(
        await engine.call(authority.open(ALL_ACTIONS), rpc("runs/cancel", PARAMS["runs/cancel"])),
      );
      expect(r.class).toBe(expected);
      expect(calls).toBe(handler ? 1 : 0);
      expect(receipts.receipts).toHaveLength(0);
      if (expected !== "outcome-unknown") {
        expect(r.accepted).toBe(false);
      }
    }
    const unrecorded = standInEngine({
      receipts: {
        load: () => Promise.resolve([]),
        record: () => Promise.reject(new Error("full")),
      },
    });
    const u = res(
      await unrecorded.engine.call(unrecorded.authority.open(ALL_ACTIONS), send("op-u")),
    );
    expect(u).toMatchObject({ class: "outcome-unknown", refusal: { code: "receipt_unrecorded" } });
    let loads = 0;
    const flaky = standInEngine({
      receipts: {
        load: () => (
          (loads += 1),
          loads === 1 ? Promise.reject(new Error("down")) : Promise.resolve([])
        ),
        record: () => Promise.resolve(),
      },
    });
    const owner = flaky.authority.open(ALL_ACTIONS);
    expect(err(await flaky.engine.call(owner, send("op-f"))).code).toBe("engine/overloaded");
    expect(res(await flaky.engine.call(owner, send("op-f"))).class).toBe("success");
  });
  it("lists a principal's receipts within the horizon, under current authorization", async () => {
    const { engine, authority } = standInEngine({ horizon: 2 });
    const owner = authority.open(ALL_ACTIONS);
    for (const id of ["op-1", "op-2", "op-3"]) {
      await engine.call(owner, send(id));
    }
    const listed = res(await engine.call(owner, rpc("runs/receipts")));
    expect(listed.horizon).toBe(2);
    expect((listed.receipts as { operation: { id: string } }[]).map((r) => r.operation.id)).toEqual(
      ["op-2", "op-3"],
    );
    expect(res(await engine.call(owner, send("op-1")))).toMatchObject({
      class: "outcome-unknown",
      refusal: { code: "receipt_expired" },
    });
    const other = authority.open(ALL_ACTIONS, "someone-else");
    expect(res(await engine.call(other, rpc("runs/receipts"))).receipts).toEqual([]);
    const blind = authority.open(["run.control"]);
    expect(err(await engine.call(blind, rpc("runs/receipts"))).code).toBe("engine/forbidden");
  });
});

describe("presentation and the binding conformance (REQ-ARCH-230, REQ-DX-220, REQ-SCOPE-313)", () => {
  it("presents metadata by default and content only on an explicit, authorized request", async () => {
    const { engine, trail, authority } = standInEngine();
    const owner = authority.open(ALL_ACTIONS);
    const meta = res(await engine.call(owner, rpc("content/read", { ref: CREF })));
    expect(meta).toEqual({ ref: CREF, state: "available" });
    const shown = res(await engine.call(owner, rpc("content/read", { ref: CREF, present: true })));
    expect(shown.data).toBe("aGk=");
    trail.length = 0;
    const noRead = authority.open(["run.observe"]);
    const denied = await engine.call(noRead, rpc("content/read", { ref: CREF, present: true }));
    expect(err(denied).code).toBe("engine/forbidden");
    expect(trail).toEqual(["ask:content/read:content.read"]);
    const leaky = standInEngine({
      methods: {
        "content/read": () =>
          Promise.resolve({
            kind: "value",
            value: { ref: CREF, state: "available", data: "aGk=" },
          }),
      },
    });
    const r = await leaky.engine.call(
      leaky.authority.open(ALL_ACTIONS),
      rpc("content/read", { ref: CREF }),
    );
    expect(err(r).refusal).toMatchObject({ code: "result_invalid" });
    expect(JSON.stringify(r)).not.toContain("aGk=");
  });
  it("passes the recorded transcript in process, and the replay catches a changed response", async () => {
    const transcript = JSON.parse(
      readFileSync(new URL("./fixtures/engine.transcript.json", import.meta.url), "utf8"),
    ) as EngineTranscript;
    const methods = new Set(transcript.exchanges.map((x) => x.request.method));
    expect(ENGINE_METHODS.filter((m) => !methods.has(m.name))).toEqual([]);
    const { engine, authority } = standInEngine();
    const report = await replayTranscript(engine.bind(authority.open(ALL_ACTIONS)), transcript);
    expect(report).toEqual({
      passed: true,
      exchanges: transcript.exchanges.length,
      mismatches: [],
    });
    const fresh = standInEngine();
    const changed = structuredClone(transcript) as unknown as {
      exchanges: { response: { id: number } }[];
    };
    (changed.exchanges[1] as { response: { id: number } }).response.id = -1;
    const bad = await replayTranscript(
      fresh.engine.bind(fresh.authority.open(ALL_ACTIONS)),
      changed as never,
    );
    expect(bad.passed).toBe(false);
    expect(bad.mismatches.map((m) => m.index)).toEqual([1]);
  });
  it("serves the generated client over the in-process binding", async () => {
    const { engine, authority } = standInEngine();
    const client = engineClient(engine.bind(authority.open(ALL_ACTIONS)));
    const sent = await client.runs.send(PARAMS["runs/send"] as never);
    expect(sent.kind === "result" && sent.value.class).toBe("success");
    const missing = await client.runs.get({} as never);
    expect(missing.kind === "error" && missing.error.data.code).toBe("engine/invalid_params");
  });
  it("refuses a configuration that serves an unregistered feature or lacks a seam", () => {
    const deps = {
      authority: standInEngine().authority,
      receipts: standInJournal(),
      commit: () => ({}) as never,
    };
    expect(() => createEngine({ store: SCOPE, features: ["approvals/*"] }, deps)).toThrow(
      /feature/,
    );
    expect(() => createEngine({ store: SCOPE }, { ...deps, receipts: undefined as never })).toThrow(
      /receipts/,
    );
  });
  it("imports only public entry points, and writes to no terminal", () => {
    const text = readFileSync(new URL("../src/engine.ts", import.meta.url), "utf8");
    const specifiers = [...text.matchAll(/from "([^"]+)"/g)].map((m) => m[1]);
    expect(new Set(specifiers)).toEqual(
      new Set([
        "@heniochos/contracts",
        "@heniochos/contracts/engine",
        "@heniochos/contracts/run",
        "@heniochos/budget",
      ]),
    );
    expect(text).not.toMatch(/\bconsole\.|process\.(stdout|stderr|stdin)|from "node:/);
  });
});
