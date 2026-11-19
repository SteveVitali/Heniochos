// T44 AC6 at the fixture layer (REQ-KRN-314, REQ-PLAT-412): the recorder records an exchange as it
// passes, and replaying the recording through injected fetch reproduces the same events and records;
// the cross-check lists what an exchange holds that the tables do not map. The "provider" here is an
// in-process replay of a synthetic exchange: nothing reaches a network.
import "./no-network.js";
import {
  ANTHROPIC_MESSAGES,
  type RecordedExchange,
  checkExchange,
  createModelClient,
  recordExchanges,
  replayExchanges,
  tableGaps,
} from "@heniochos/model";
import { ANTHROPIC_WIRE_EVENTS } from "@heniochos/model/wire";
import { describe, expect, it } from "vitest";
import {
  BASE,
  MODEL_ID,
  NOT_FOUND,
  REASONING,
  STALL,
  TEXT,
  TOOL,
  UNLISTED_STOP,
  request,
  unanswered,
} from "./fixtures/exchanges.fixture.js";
import { AT } from "./fixtures/model.fixture.js";
import { CALL, collect, config, deps, recordsOf, run } from "./support.js";

async function recordOne(source: RecordedExchange) {
  let done!: (x: RecordedExchange) => void;
  const recorded = new Promise<RecordedExchange>((r) => (done = r));
  const fetch = recordExchanges(replayExchanges([source]).fetch, {
    dialect: "anthropic-messages",
    model: MODEL_ID,
    now: () => AT,
    onExchange: (x) => done(x),
  });
  const events = await collect(createModelClient(config(), deps(fetch)).stream(request(), CALL));
  return { events, recorded: await recorded };
}

describe("the wire recorder and injected-fetch replay (AC6; REQ-KRN-314)", () => {
  it("records an exchange whose replay reproduces the same events and records", async () => {
    for (const source of [TEXT, TOOL, NOT_FOUND]) {
      const first = await recordOne(source);
      expect(checkExchange(first.recorded)).toBeUndefined();
      expect(first.recorded).toMatchObject({
        provenance: { kind: "recorded", recordedAt: AT, model: MODEL_ID },
        request: { method: "POST", path: "/v1/messages" },
        response: { status: source.response.status, end: "complete" },
      });
      const again = await run(first.recorded);
      expect(again.replay.mismatches).toEqual([]);
      expect(again.events).toEqual(first.events);
      expect(recordsOf(again.events, request(), "direct")).toEqual(
        recordsOf(first.events, request(), "direct"),
      );
    }
  });
  it("records no credential header, no request body, and only the declared response headers", async () => {
    const { recorded } = await recordOne(TEXT);
    expect(Object.keys(recorded.request.headers).sort()).toEqual([
      "anthropic-version",
      "content-type",
    ]);
    expect(Object.keys(recorded.request)).not.toContain("body");
    expect(Object.keys(recorded.response.headers)).toEqual(["content-type"]);
  });
  it("checks an exchange's format, provenance and status, and refuses one holding a credential header", () => {
    expect(checkExchange({ ...TEXT, format: "x" } as never)?.code).toBe("exchange_format_unknown");
    expect(checkExchange({ ...TEXT, provenance: undefined } as never)?.code).toBe(
      "exchange_provenance_missing",
    );
    expect(checkExchange(unanswered(600 as never, "x"))?.code).toBe("exchange_status_invalid");
    expect(
      checkExchange({
        ...TEXT,
        request: { ...TEXT.request, headers: { "X-Api-Key": "test-only-not-a-key" } },
      })?.code,
    ).toBe("exchange_holds_credential");
  });
  it("replay reports a request that does not match its exchange, and one with no exchange left", async () => {
    const replay = replayExchanges([
      { ...TEXT, request: { ...TEXT.request, bodyDigest: "sha256:00" } },
    ]);
    await collect(createModelClient(config(), deps(replay.fetch)).stream(request(), CALL));
    await expect(
      replay.fetch("https://provider.test/v1/messages", { method: "POST" }),
    ).rejects.toThrow("no recorded exchange left");
    expect(replay.mismatches).toEqual(["request 0: body digest", "request 1: no exchange left"]);
  });

  it("rejects a stalled body, aborted with a reason that is not an error, with an error that carries the reason", async () => {
    const replay = replayExchanges([STALL]);
    const ac = new AbortController();
    const response = await replay.fetch(`${BASE}/v1/messages`, {
      method: "POST",
      signal: ac.signal,
    });
    const read = response.text().then(
      () => undefined,
      (e: unknown) => e,
    );
    // Reading the recorded chunks takes microtasks only, so the body has stalled by the timer.
    await new Promise((resolve) => setTimeout(resolve, 20));
    ac.abort("stop");
    const rejection = await read;
    expect(rejection).toBeInstanceOf(Error);
    expect((rejection as Error).cause).toBe("stop");
  });
});

describe("the oracle's table cross-check (AC6; REQ-KRN-314, D-T35-2)", () => {
  it("finds nothing unmapped in exchanges built from the tables, and lists what the tables lack", () => {
    expect(
      tableGaps([TEXT, TOOL, REASONING, NOT_FOUND], ANTHROPIC_MESSAGES, ANTHROPIC_WIRE_EVENTS),
    ).toEqual({ stops: [], errorTypes: [], statuses: [], usageFields: [], events: [] });
    const odd = {
      ...TEXT,
      response: {
        ...TEXT.response,
        chunks: [
          ...TEXT.response.chunks,
          'event: test_event\ndata: {"type":"test_event","usage":{"test_field":1}}\n\n',
        ],
      },
    };
    const untyped = {
      ...NOT_FOUND,
      response: { ...NOT_FOUND.response, status: 418, chunks: ["not json"] },
    };
    expect(
      tableGaps(
        [UNLISTED_STOP, odd, unanswered(418, "test_type"), untyped],
        ANTHROPIC_MESSAGES,
        ANTHROPIC_WIRE_EVENTS,
      ),
    ).toEqual({
      stops: ["test_unlisted_stop"],
      errorTypes: ["test_type"],
      statuses: [418],
      usageFields: ["test_field"],
      events: ["test_event"],
    });
  });
});
