import "./no-network.js";
// FIX.7 (ADR-392; REQ-ARCH-1301 as a part): SD-188's `ModelClient` wrapper slot on the composed run,
// `ModelRouteRequest.wrapper`, carried by `ComposedRunSeams.model`, bound to `model`'s
// `scriptModelClient` with `{ adapter: "scripted" }`, so a scripted call's `model.call.requested` names
// the script by its adapter identity. Each run is T94h's engine over T94c's world (the SQLite store,
// T94a's sidecar child, the fixture backend), its other calls T94e's scripted exchanges at the route path:
// - AC1: a run started through `runs/start` names its scripted call 2 and no other, dispatches the
//   scripted tool call through its tools plane, and commits what the same run's transport form commits;
// - AC2: the option unset, and no wrapper: every call keeps the backend's identity;
// - AC3: a run drained inside its first call's command and swept by a fresh engine names its first
//   call after the takeover; AC4: the kernel's retried attempt; AC5: an eval subject's call.
// Fake credentials only; no network; every root is temporary; each child is stopped by its drain.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { type EventEnvelope, type RunRef, digest, ok, unwrap } from "@heniochos/contracts";
import type { LocalTaskReport } from "@heniochos/evals";
import {
  type RecordedExchange,
  type ScriptModelOptions,
  type ScriptStep,
  scriptModelClient,
  scriptedToolCall,
} from "@heniochos/model";
import { createAiSdkBackend } from "@heniochos/model-aisdk";
import {
  type ComposedRunSeams,
  createLiveCoreComposition,
  referenceCodingDefinition,
} from "@heniochos/sdk";
import { describe, expect, it } from "vitest";
import {
  CAPABILITIES,
  MODEL,
  ROUTE_PATH,
  type ScriptOptions,
  backend,
  composed,
  exchange,
  install,
  ofKind,
  runScripted,
} from "./composed-support.js";
import {
  LATER,
  engineWorld,
  hangingShell,
  recordsOf,
  runOf,
  terminalOf,
} from "./engine-support.js";
import { EVAL_CHECK, ONE, evalWorld } from "./eval-support.js";
import { talk, windowed } from "./flow-support.js";

type Wrapper = NonNullable<ComposedRunSeams["model"]["wrapper"]>;
/** The fixture program each run's `shell` calls name: the fixture backend answers it, counting each run. */
const SLOT = "/fixture/bin/slot";
const KIND = "@heniochos/model#scriptModelClient";
const VERSION = (
  JSON.parse(
    readFileSync(join(import.meta.dirname, "..", "..", "model", "package.json"), "utf8"),
  ) as { version: string }
).version;
const BACKEND = createAiSdkBackend().identity;
const KINDS = referenceCodingDefinition({ model: MODEL }).plan.components.map(
  (c) => c.declaration.kind,
);
/** The retried form's two fixture programs (`composed-request-attempts.test.ts`). */
const TALK = ["/fixture/bin/talk-1", "/fixture/bin/talk-2"];
/** The scripted identity: the wrapper's kind at `model`'s version, its digest over the backend's identity. */
const SCRIPTED = {
  kind: KIND,
  version: VERSION,
  implDigest: unwrap(digest({ kind: KIND, version: VERSION, backend: BACKEND })),
};
const shell = (id: string) => ({ tool: "shell", id, input: { argv: [SLOT] } });
/** A scripted `shell` call of `argv`, with its declared usage. */
const shellCall = (call: string, argv: readonly string[]) =>
  scriptedToolCall({
    call,
    name: "shell",
    argumentsJson: JSON.stringify({ argv }),
    model: "fixture-model-snapshot",
    usage: {
      input_tokens: 3,
      cache_read_input_tokens: 0,
      cache_creation_input_tokens: 0,
      output_tokens: 2,
    },
  });
/** Call 2's answer: a `shell` call of the fixture program. */
const CALL_2 = shellCall("toolu_2", [SLOT]);
/** The slot bound to `scriptModelClient` over `steps`, given `options`. */
const scripting =
  (steps: readonly ScriptStep[], options?: ScriptModelOptions): Wrapper =>
  (config, deps) =>
    scriptModelClient(config, deps, steps, options);
const NAMED = scripting([{ call: 2, response: CALL_2 }], { adapter: "scripted" });
/** The run's model seam, `seamsFor`'s, with `wrapper` when one is given. */
const modelWith = (wrapper?: Wrapper) => ({
  endpoint: MODEL.endpoint,
  capabilities: [CAPABILITIES],
  ...(wrapper ? { wrapper } : {}),
});
type Requested = { call: number; attempt: number; adapter: unknown };
const requested = (events: readonly EventEnvelope[]) =>
  ofKind(events, "model.call.requested").map((e) => e.payload as Requested);
const adapters = (events: readonly EventEnvelope[]) =>
  requested(events).map((r) => [r.call, r.attempt, r.adapter]);
/** The terminal records of `call`, each attempt's, in order. */
const terminals = (events: readonly EventEnvelope[], call: number) =>
  events
    .filter((e) => e.kind === "model.call.completed" || e.kind === "model.call.failed")
    .filter((e) => (e.payload as { call: number }).call === call)
    .map((e) => e.kind);
/** The settle outcomes of each `shell` intent, by its tool call. */
const shells = (events: readonly EventEnvelope[]) =>
  ofKind(events, "effects.effect.intended").flatMap((i) =>
    (i.payload as { tool: { id: string } }).tool.id === "shell"
      ? ofKind(events, "effects.effect.settled")
          .filter(
            (x) =>
              (x.scope as { effect?: number }).effect === (i.scope as { effect?: number }).effect,
          )
          .map((x) => (x.payload as { outcome: { kind: string } }).outcome.kind)
      : [],
  );
/**
 * The model records' payloads less the named fields: the references keyed by the run's scope or chained
 * to its hashes, and the run's own broker route port (worker ruling 1 for FIX.7); the host stays.
 */
const comparable = (events: readonly EventEnvelope[], named: number) =>
  events.flatMap((e): [string, unknown][] => {
    const p = e.payload as Record<string, unknown> & { call?: number; endpoint?: { host: string } };
    if (e.kind === "model.call.requested") {
      const { request: _r, assembly: _a, adapter, endpoint, ...rest } = p;
      const at = { ...rest, endpoint: { host: endpoint?.host } };
      return [[e.kind, p.call === named ? at : { ...at, adapter }]];
    }
    if (e.kind === "model.call.completed") {
      const { usage: _u, cost: _c, response: _s, ...rest } = p;
      return [[e.kind, rest]];
    }
    return [];
  });

/** One run started through `runs/start` in its own world, the transport answering `answers`, the slot `wrapper`. */
async function started(label: string, answers: readonly RecordedExchange[], wrapper?: Wrapper) {
  const ran: string[] = [];
  const e = await engineWorld(label, {
    host: { programs: [SLOT] },
    backend: backend({
      programs: { [SLOT]: async (_o, _r, echo) => (ran.push(SLOT), echo?.("slot")) },
    }),
  });
  e.seams = { model: modelWith(wrapper) };
  e.k.script(answers);
  const run = runOf(
    await e.call("runs/start", { operationId: `op-${label}`, definition: { tag: "coding" } }),
  );
  const end = await terminalOf(e.k, run);
  return { ran, end: end.kind, events: await recordsOf(e.k, run) };
}

describe("the composed run's wrapper slot names the script (FIX.7 AC1)", () => {
  it("names call 2 by the scripted identity, dispatches its tool call, and commits what the transport form commits", async () => {
    const first = exchange(ROUTE_PATH, [shell("toolu_1")]);
    const slot = await started("wrapper-slot-a", [first, exchange(ROUTE_PATH)], NAMED);
    const transport = await started("wrapper-wire-a", [first, CALL_2, exchange(ROUTE_PATH)]);
    // The scripted call's terminal record: its exchange completes over model-aisdk (worker ruling 1).
    expect(terminals(slot.events, 2)).toEqual(["model.call.completed"]);
    expect([slot.end, transport.end]).toEqual(["ledger.run.completed", "ledger.run.completed"]);
    expect(SCRIPTED.implDigest).toMatch(/^sha256:[0-9a-f]{64}$/u);
    expect(adapters(slot.events)).toEqual([
      [1, 1, BACKEND],
      [2, 1, SCRIPTED],
      [3, 1, BACKEND],
    ]);
    expect(adapters(transport.events).map(([, , a]) => a)).toEqual([BACKEND, BACKEND, BACKEND]);
    // The scripted tool call is intended, dispatched and settled through the run's tools plane.
    for (const r of [slot, transport]) {
      expect([r.ran, shells(r.events)]).toEqual([
        [SLOT, SLOT],
        ["ok", "ok"],
      ]);
    }
    expect(slot.events.map((e) => e.kind)).toEqual(transport.events.map((e) => e.kind));
    expect(comparable(slot.events, 2)).toEqual(comparable(transport.events, 2));
  });
});

describe("an unused option or slot changes nothing (FIX.7 AC2)", () => {
  it("keeps the backend's identity on every call, the option unset or no wrapper, and dispatches call 2's tool call", async () => {
    const first = exchange(ROUTE_PATH, [shell("toolu_1")]);
    const unset = await started(
      "wrapper-unset",
      [first, exchange(ROUTE_PATH)],
      scripting([{ call: 2, response: CALL_2 }]),
    );
    const none = await started("wrapper-none", [first, CALL_2, exchange(ROUTE_PATH)]);
    for (const r of [unset, none]) {
      expect(r.end).toBe("ledger.run.completed");
      expect(adapters(r.events)).toEqual([
        [1, 1, BACKEND],
        [2, 1, BACKEND],
        [3, 1, BACKEND],
      ]);
      expect([r.ran, shells(r.events)]).toEqual([
        [SLOT, SLOT],
        ["ok", "ok"],
      ]);
    }
  });
});

describe("a resumed run sees the slot (FIX.7 AC3)", () => {
  it("names the swept run's first call after the takeover, and no record before the drain", async () => {
    const wrapper = scripting([{ call: 2, response: exchange(ROUTE_PATH) }], {
      adapter: "scripted",
    });
    const e = await engineWorld("wrapper-drain");
    const hung = hangingShell(e);
    e.seams = { model: modelWith(wrapper) };
    const run = runOf(
      await e.call("runs/start", {
        operationId: "op-wrapper-drain",
        definition: { tag: "coding" },
      }),
    );
    await hung.reached;
    await e.k.c.drain(LATER);
    // A fresh engine over the same world, its run binding carrying the same wrapper, sweeps the run.
    const create: typeof createLiveCoreComposition = (config, deps) =>
      createLiveCoreComposition(config, {
        ...deps,
        runs: {
          ...deps.runs,
          run: (launch) => {
            const i = deps.runs.run(launch);
            return { ...i, seams: { ...i.seams, model: { ...i.seams.model, wrapper } } };
          },
        },
      });
    const next = await engineWorld("wrapper-drain", { w: e.k.w, create });
    const end = await terminalOf(next.k, run);
    const events = await recordsOf(next.k, run);
    await next.k.c.drain(LATER);
    expect(end.kind).toBe("ledger.run.completed");
    const takeover = events.findLast((x) => x.kind === "ledger.run.resumed")?.seq ?? Infinity;
    const [before, after] = [
      events.filter((x) => x.seq < takeover),
      events.filter((x) => x.seq > takeover),
    ];
    // The drain stopped the run inside call 1's command; nothing before it names the script.
    expect(before.at(-1)?.payload).toMatchObject({ driverStop: "host_shutdown" });
    expect(adapters(before)).toEqual([[1, 1, BACKEND]]);
    expect(before.filter((x) => JSON.stringify(x.payload).includes(KIND))).toEqual([]);
    expect(adapters(after)[0]).toEqual([2, 1, SCRIPTED]);
  });
});

describe("a retry sees the slot (FIX.7 AC4)", () => {
  it("names the retried attempt its step keys, and leaves attempt 1 the backend's", async () => {
    const k = await composed("wrapper-retried");
    install(k.w, KINDS);
    const wrapper = scripting([{ call: 3, attempt: 2, response: exchange(ROUTE_PATH) }], {
      adapter: "scripted",
    });
    const r = await runScripted(
      k,
      37,
      [
        [{ tool: "shell", id: "toolu_1", input: { argv: [TALK[0] as string] } }],
        [{ tool: "shell", id: "toolu_2", input: { argv: [TALK[1] as string] } }],
        { blocks: [{ text: "Too long." }], stop: "model_context_window_exceeded" },
      ],
      {
        backend: {
          programs: Object.fromEntries(TALK.map((p, i) => [p, talk(9_000, "ab"[i] ?? "c")])),
        },
        host: { programs: TALK },
        seams: {
          model: { endpoint: MODEL.endpoint, capabilities: windowed(30_000), wrapper },
        },
      } as ScriptOptions,
    );
    expect(r.exit?.outcome).toMatchObject({ kind: "completed" });
    const events = r.events ?? [];
    expect(
      ofKind(events, "kernel.retry.scheduled").map(
        (e) => (e.payload as { errorClass: string }).errorClass,
      ),
    ).toEqual(["context_overflow"]);
    expect(adapters(events)).toEqual([
      [1, 1, BACKEND],
      [2, 1, BACKEND],
      [3, 1, BACKEND],
      [3, 2, SCRIPTED],
    ]);
  });
});

describe("an eval subject sees the slot (FIX.7 AC5)", () => {
  it("names the subject's first call by the scripted identity, and its scoring run requests no call", async () => {
    const e = await evalWorld("wrapper-eval");
    const wrapper = scripting(
      [{ call: 1, response: shellCall("toolu_1", [EVAL_CHECK, "tests/a.test.ts"]) }],
      { adapter: "scripted" },
    );
    // The host's run binding carries the wrapper: its inputs, asked past this ask, with the slot bound.
    e.ask = (launch) => {
      const asked = e.ask;
      e.ask = undefined;
      try {
        const i = e.runs.run(launch);
        return ok({ ...i, seams: { ...i.seams, model: { ...i.seams.model, wrapper } } });
      } finally {
        e.ask = asked;
      }
    };
    const report = await e.k.c.eval(e.request({ version: ONE.version }));
    if (!report.ok) {
      throw new Error(JSON.stringify(report.error));
    }
    const t = report.value.trials[0] as LocalTaskReport["trials"][number];
    const subject = await recordsOf(e.k, t.attempts.at(-1)?.run as RunRef);
    expect(subject.at(-1)?.kind).toBe("ledger.run.completed");
    expect(adapters(subject)[0]).toEqual([1, 1, SCRIPTED]);
    expect(
      adapters(subject)
        .slice(1)
        .map(([, , a]) => a),
    ).toEqual(
      adapters(subject)
        .slice(1)
        .map(() => BACKEND),
    );
    expect(ofKind(await recordsOf(e.k, t.scoring.run), "model.call.requested")).toEqual([]);
  });
});
