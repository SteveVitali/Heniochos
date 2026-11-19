// T34 AC6 (REQ-OBS-328) and AC7 (REQ-OBS-329; SD-065; ADR-146). Interval vectors: each interval kind
// is its own value, a missing interval stays missing, and overlapping intervals or two clock domains
// are never summed into a total. Request parameters, the endpoint and `firstChunkMs` stay within their
// metadata bounds; a content-derived string or label and a raw receipt are routed to captured content
// (T33's `ContentInput`) and never kept inline.
import { describe, expect, it } from "vitest";
import {
  type RecordRef,
  TIMING_INTERVALS,
  type TimingInterval,
  check,
  elapsedTotal,
  intervalDuration,
  knownValue,
  missingValue,
  timingOf,
  unknownValue,
} from "../src/index.js";
import { callMetadata, callTiming, captureReceipt } from "../src/model/index.js";
import {
  ModelCallParamsSchema,
  ModelCallTimingSchema,
  ModelEndpointSchema,
} from "../src/sources/bodies.js";
import { H, runRef } from "./support/values.js";

const ref = (seq: number): RecordRef =>
  ({ stream: { kind: "run", ref: runRef }, seq, hash: H("b") }) as RecordRef;
const at = (
  kind: TimingInterval["kind"],
  fromMs: number,
  toMs: number,
  clock = "proc-1",
): TimingInterval => ({
  kind,
  clock,
  fromMs: String(fromMs),
  toMs: String(toMs),
  evidence: [ref(fromMs)],
});
const valid = (schema: object, value: unknown) =>
  check(schema, JSON.parse(JSON.stringify(value))).ok;
const decode = (bytes: Uint8Array): unknown => JSON.parse(new TextDecoder().decode(bytes));

describe("timing intervals (AC6; REQ-OBS-328)", () => {
  it("keeps each of the six interval kinds distinct", () => {
    expect(TIMING_INTERVALS).toEqual([
      "queue",
      "first_chunk",
      "first_text",
      "terminal",
      "approval",
      "active_resource",
    ]);
    const call = [
      at("queue", 0, 40),
      at("first_chunk", 40, 340),
      at("first_text", 40, 520),
      at("terminal", 40, 2040),
    ];
    const t = timingOf(call);
    expect(
      Object.fromEntries(
        Object.entries(t).map(([kind, v]) => [kind, v.state === "known" ? v.value : v.state]),
      ),
    ).toEqual({
      queue: "40",
      first_chunk: "300",
      first_text: "480",
      terminal: "2000",
      approval: "missing",
      active_resource: "missing",
    });
    expect(t.first_chunk).toMatchObject({ basis: "measured", evidence: [ref(40)] });
    expect(timingOf([at("approval", 0, 5), at("approval", 9, 12)]).approval).toMatchObject({
      state: "unknown",
      reason: "inconsistent",
    });
  });
  it("a missing interval stays missing, never 0, and a reversed or malformed one is unknown", () => {
    expect(intervalDuration(undefined)).toEqual(missingValue("not_captured", []));
    expect(intervalDuration(at("terminal", 50, 10))).toMatchObject({
      state: "unknown",
      reason: "inconsistent",
    });
    expect(intervalDuration({ ...at("terminal", 0, 10), toMs: "1.5" })).toMatchObject({
      state: "unknown",
      reason: "inconsistent",
    });
    expect(
      intervalDuration({ ...at("terminal", 0, 10), kind: "backoff" as TimingInterval["kind"] }),
    ).toMatchObject({ state: "unknown" });
    expect(elapsedTotal([at("queue", 0, 40), undefined])).toMatchObject({ state: "missing" });
    expect(callTiming(missingValue("not_captured", []))).toEqual({ firstChunkMs: "unknown" });
    expect(callTiming(unknownValue("aborted", []))).toEqual({ firstChunkMs: "unknown" });
    expect(callTiming(knownValue("measured", "300", []))).toEqual({ firstChunkMs: 300 });
    expect(valid(ModelCallTimingSchema, callTiming(missingValue("not_captured", [])))).toBe(true);
  });
  it("sums disjoint intervals on one clock, and never sums overlapping intervals or two clocks", () => {
    expect(
      elapsedTotal([at("queue", 0, 40), at("terminal", 40, 2040), at("approval", 3000, 3500)]),
    ).toMatchObject({ state: "known", value: "2540", basis: "measured" });
    // first_chunk and first_text lie inside terminal: their sum would count the same milliseconds twice.
    expect(elapsedTotal([at("first_chunk", 40, 340), at("terminal", 40, 2040)])).toMatchObject({
      state: "unknown",
      reason: "unsupported",
    });
    expect(
      elapsedTotal([at("active_resource", 0, 100), at("active_resource", 50, 150)]),
    ).toMatchObject({ state: "unknown", reason: "unsupported" });
    expect(
      elapsedTotal([at("queue", 0, 40, "proc-1"), at("terminal", 40, 2040, "proc-2")]),
    ).toMatchObject({ state: "unknown", reason: "unsupported" });
    expect(elapsedTotal([at("queue", 0, 40), at("terminal", 30, 10)])).toMatchObject({
      state: "unknown",
      reason: "inconsistent",
    });
  });
});

describe("request-parameter provenance (AC7; REQ-OBS-329)", () => {
  const input = {
    maxTokens: 1024,
    temperature: 0.7,
    topP: 0.9,
    stream: true,
    endpoint: { host: "api.example.test", port: 443 },
  };
  it("keeps the C0 parameters and the endpoint as bounded metadata within their schemas", () => {
    const m = callMetadata({ ...input, reasoningLevel: "high", declaredLevels: ["low", "high"] });
    expect(m).toEqual({
      ok: true,
      value: {
        params: {
          stream: true,
          maxTokens: 1024,
          temperature: 0.7,
          topP: 0.9,
          reasoningLevel: "high",
        },
        endpoint: { host: "api.example.test", port: 443 },
      },
    });
    if (!m.ok) {
      return;
    }
    expect(valid(ModelCallParamsSchema, m.value.params)).toBe(true);
    expect(valid(ModelEndpointSchema, m.value.endpoint)).toBe(true);
  });
  it("routes stop strings and an undeclared label to captured content, never inline: only their count stays", () => {
    const m = callMetadata({
      ...input,
      stop: ["</answer>", "STOP NOW"],
      reasoningLevel: "think about the user's secret plan",
      declaredLevels: ["low", "high"],
    });
    expect(m.ok).toBe(true);
    if (!m.ok) {
      return;
    }
    expect(m.value.params).toEqual({
      stream: true,
      maxTokens: 1024,
      temperature: 0.7,
      topP: 0.9,
      stopSequences: 2,
    });
    expect(JSON.stringify(m.value.params) + JSON.stringify(m.value.endpoint)).not.toMatch(
      /answer|STOP|secret/u,
    );
    expect(m.value.captured?.class).toBe("content");
    expect(m.value.captured?.mediaType).toBe("application/json");
    expect(decode(m.value.captured?.bytes as Uint8Array)).toEqual({
      reasoningLevel: "think about the user's secret plan",
      stop: ["</answer>", "STOP NOW"],
    });
    expect(valid(ModelCallParamsSchema, m.value.params)).toBe(true);
  });
  it("refuses a value outside its metadata bound rather than clipping it", () => {
    for (const bad of [
      { temperature: 2.5 },
      { topP: -0.1 },
      { maxTokens: 1.5 },
      { temperature: Number.NaN },
      { endpoint: { host: "has space", port: 443 } },
      { endpoint: { host: "h", port: 70000 } },
      { stop: [""] },
      { stream: "yes" as unknown as boolean },
    ]) {
      expect(callMetadata({ ...input, ...bad }), JSON.stringify(bad)).toMatchObject({
        ok: false,
        error: { code: "metadata_out_of_bound" },
      });
    }
  });
  it("a raw receipt is captured content, as canonical JSON or as its bytes", () => {
    const receipt = captureReceipt({ usage: { input_tokens: 12, output_tokens: 3 }, id: "msg_1" });
    expect(receipt.ok && receipt.value.class).toBe("content");
    expect(receipt.ok && new TextDecoder().decode(receipt.value.bytes)).toBe(
      '{"id":"msg_1","usage":{"input_tokens":12,"output_tokens":3}}',
    );
    const bytes = new Uint8Array([1, 2, 3]);
    expect(captureReceipt(bytes, "application/x-ndjson")).toEqual({
      ok: true,
      value: { bytes, mediaType: "application/x-ndjson", class: "content" },
    });
    expect(captureReceipt({ n: Number.NaN } as never).ok).toBe(false);
  });
});
