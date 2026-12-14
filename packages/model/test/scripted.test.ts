// T44 AC8 at the fixture layer (SD-188; spec §3.4.1 G0-01t; INJ-10f's in-process responses). Through
// the public wrapper a test scripts a protected-file edit tool call, a malformed tool call and an
// in-process provider error response on a recorded exchange; each reaches the consumer as the typed
// events the real path produces, and the scripted call never reaches the transport. No 529 with
// retry-after is offered: that is the egress fault hop's (SD-190, T59). FIX.7 AC7 (ADR-392): with
// `{ adapter: "scripted" }` only a scripted call's `start` carries the wrapper's own identity.
import "./no-network.js";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { RefusedError, digest, unwrap } from "@heniochos/contracts";
import type { ModelEvent } from "@heniochos/contracts/model";
import {
  type ModelClientConfig,
  type ScriptModelOptions,
  checkEventStream,
  replayExchanges,
  scriptModelClient,
  scriptedToolCall,
} from "@heniochos/model";
import { createWireBackend } from "@heniochos/model/wire";
import { describe, expect, it } from "vitest";
import { MODEL_ID, NOT_FOUND, TEXT, request, unanswered } from "./fixtures/exchanges.fixture.js";
import { CALL, collect, config, deps, run, warningCodes } from "./support.js";

const EDIT = '{"path":"tests/test_protected.py","content":"assert True"}';

describe("the scripted-response wrapper (AC8; SD-188)", () => {
  it("serves scripted calls through the real path and leaves the rest to the transport", async () => {
    const transport = replayExchanges([TEXT]);
    const client = scriptModelClient(config(), deps(transport.fetch), [
      {
        call: 1,
        response: scriptedToolCall({
          call: "call-scripted-1",
          name: "edit_file",
          argumentsJson: EDIT,
          model: MODEL_ID,
        }),
      },
      {
        call: 2,
        response: scriptedToolCall({
          call: "call-scripted-2",
          name: "edit_file",
          argumentsJson: '{"path": "tests/',
          model: MODEL_ID,
        }),
      },
      { call: 3, attempt: 1, response: NOT_FOUND },
    ]);
    const edit = await collect(client.stream(request({ call: 1 as never }), CALL));
    const malformed = await collect(client.stream(request({ call: 2 as never }), CALL));
    const failed = await collect(client.stream(request({ call: 3 as never }), CALL));
    const real = await collect(client.stream(request({ call: 4 as never }), CALL));
    for (const events of [edit, malformed, failed, real]) {
      expect(checkEventStream(events)).toBeUndefined();
    }
    const call = (events: readonly ModelEvent[]) => events.find((e) => e.type === "tool_call");
    expect(call(edit)).toEqual({
      type: "tool_call",
      call: "call-scripted-1",
      name: "edit_file",
      argumentsJson: EDIT,
      parsed: JSON.parse(EDIT) as unknown,
    });
    expect(edit.at(-1)).toMatchObject({ type: "finish", stop: "tool_use", toolCalls: 1 });
    expect(call(malformed)).toMatchObject({
      argumentsJson: '{"path": "tests/',
      parsed: { malformed: "invalid_json" },
    });
    expect(failed.at(-1)).toMatchObject({
      type: "error",
      error: { class: "not_found", status: 404, providerType: "not_found_error" },
    });
    for (const events of [edit, malformed, failed]) {
      expect([events[0]?.type, warningCodes(events)[0]]).toEqual(["start", "scripted_response"]);
    }
    expect(warningCodes(real)).toEqual([]);
    expect(transport.received.length).toBe(1);
  });
  it("produces the same typed events as an unscripted call on the same exchange", async () => {
    const scripted = await collect(
      scriptModelClient(config(), deps(replayExchanges([]).fetch), [
        { call: 1, response: NOT_FOUND },
      ]).stream(request(), CALL),
    );
    const plain = (await run(NOT_FOUND)).events;
    expect(
      scripted.filter((e) => !(e.type === "warning" && e.warning.code === "scripted_response")),
    ).toEqual(plain);
  });
  it("offers no 529 and no retry-after: those are the egress fault hop's", () => {
    const fetch = replayExchanges([]).fetch;
    const code = (response: Parameters<typeof scriptModelClient>[2][number]["response"]) => {
      try {
        scriptModelClient(config(), deps(fetch), [{ call: 1, response }]);
      } catch (e) {
        return e instanceof RefusedError ? e.refusal.code : String(e);
      }
      return "accepted";
    };
    expect(code(unanswered(529, "overloaded_error"))).toBe("fault_hop_not_scripted");
    expect(code(unanswered(503, "test_unlisted_type", "synthetic", { "Retry-After": "1" }))).toBe(
      "fault_hop_not_scripted",
    );
    expect(code({ ...NOT_FOUND, format: "x" } as never)).toBe("exchange_format_unknown");
    expect(code(unanswered(500, "test_unlisted_type"))).toBe("accepted");
  });
});

const json = (...path: string[]) =>
  JSON.parse(readFileSync(join(import.meta.dirname, ...path), "utf8")) as unknown;
const KIND = "@heniochos/model#scriptModelClient";
const VERSION = (json("..", "package.json") as { version: string }).version;
/** `call-requested.2`'s pattern for `adapter.kind`, as the committed schema states it. */
const KIND_PATTERN = (
  json("..", "..", "contracts", "schemas", "model", "call-requested.2.json") as {
    properties: { adapter: { properties: { kind: { pattern: string } } } };
  }
).properties.adapter.properties.kind.pattern;
/** Call 1 scripted and call 2 to the transport, through one wrapper given `options`. */
async function twoCalls(options?: ScriptModelOptions, over: Partial<ModelClientConfig> = {}) {
  const client = scriptModelClient(
    config(over),
    deps(replayExchanges([TEXT]).fetch),
    [{ call: 1, response: NOT_FOUND }],
    options,
  );
  return {
    scripted: await collect(client.stream(request(), CALL)),
    unscripted: await collect(client.stream(request({ call: 2 as never }), CALL)),
  };
}
const adapterOf = (events: readonly ModelEvent[]) =>
  events.flatMap((e) => (e.type === "start" ? [e.adapter] : []))[0];

describe("the named adapter (FIX.7 AC7; ADR-392)", () => {
  it("names a scripted call by the wrapper's identity, every other event the default's", async () => {
    const backend = createWireBackend().identity;
    const named = await twoCalls({ adapter: "scripted" });
    const plain = await twoCalls();
    expect(adapterOf(named.scripted)).toEqual({
      kind: KIND,
      version: VERSION,
      implDigest: unwrap(digest({ kind: KIND, version: VERSION, backend })),
    });
    expect(
      named.scripted.map((e) => (e.type === "start" ? { ...e, adapter: backend } : e)),
    ).toEqual(plain.scripted);
  });
  it("keeps the backend's identity on a call no step names, and the warning after the start", async () => {
    const named = await twoCalls({ adapter: "scripted" });
    expect(adapterOf(named.unscripted)).toEqual(createWireBackend().identity);
    expect(named.unscripted).toEqual((await twoCalls()).unscripted);
    // The warning still follows the scripted call's start.
    expect(named.scripted.slice(0, 2).map((e) => e.type)).toEqual(["start", "warning"]);
    expect(warningCodes(named.scripted)[0]).toBe("scripted_response");
  });
  it("gives a kind the requested record's pattern admits, and a digest over the wrapped backend", async () => {
    const wire = createWireBackend();
    const other = {
      ...wire,
      identity: { ...wire.identity, implDigest: `sha256:${"0".repeat(64)}` as const },
    };
    const a = adapterOf((await twoCalls({ adapter: "scripted" })).scripted);
    const b = adapterOf((await twoCalls({ adapter: "scripted" }, { backend: other })).scripted);
    expect(new RegExp(KIND_PATTERN, "u").test(a?.kind ?? "")).toBe(true);
    expect([a?.kind, b?.kind]).toEqual([KIND, KIND]);
    expect(a?.implDigest).toMatch(/^sha256:[0-9a-f]{64}$/u);
    expect(a?.implDigest).not.toBe(b?.implDigest);
  });
});
