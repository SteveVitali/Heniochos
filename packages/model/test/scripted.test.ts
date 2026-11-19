// T44 AC8 at the fixture layer (SD-188; spec §3.4.1 G0-01t; INJ-10f's in-process responses). Through
// the public wrapper a test scripts a protected-file edit tool call, a malformed tool call and an
// in-process provider error response on a recorded exchange; each reaches the consumer as the typed
// events the real path produces, and the scripted call never reaches the transport. No 529 with
// retry-after is offered: that is the egress fault hop's (SD-190, T59).
import "./no-network.js";
import { RefusedError } from "@heniochos/contracts";
import type { ModelEvent } from "@heniochos/contracts/model";
import {
  checkEventStream,
  replayExchanges,
  scriptModelClient,
  scriptedToolCall,
} from "@heniochos/model";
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
