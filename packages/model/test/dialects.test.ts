// T35 AC1, AC2 and the cache-marker half of AC5 (REQ-KRN-301, -302, -304, -305, -320; SD-081): the
// Anthropic Messages tables over raw facts. Every raw value here is one a cited source records (see
// src/dialects.ts); the unlisted ones are the routes to `unknown`.
import "./no-network.js";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { check } from "@heniochos/contracts";
import { MODEL_ERROR_CLASSES, STOP_REASONS, usageProvenance } from "@heniochos/contracts/model";
import {
  ANTHROPIC_MESSAGES,
  type RawCallFacts,
  cacheMarkers,
  classifyError,
  dialectTable,
  mapStopReason,
  usageFromRaw,
} from "@heniochos/model";
import { describe, expect, it } from "vitest";
import { RUN, TEST_GATEWAY, charge, content, ref } from "./fixtures/model.fixture.js";

const schema = (path: string) =>
  JSON.parse(
    readFileSync(
      fileURLToPath(new URL(`../../contracts/schemas/${path}`, import.meta.url)),
      "utf8",
    ),
  ) as Record<string, unknown>;
const T = ANTHROPIC_MESSAGES;
const facts = (
  usage: RawCallFacts["usage"],
  produced = { textChars: 0, reasoningBlocks: 0, toolCalls: 0 },
): RawCallFacts => ({
  dialect: "anthropic-messages",
  stop: "end_turn",
  ...(usage ? { usage } : {}),
  produced,
});
const ctx = (over: object = {}) => ({
  observation: ref(3),
  charge: charge("1"),
  attempt: { run: RUN, call: 1, attempt: 1 },
  purpose: "main" as const,
  observer: "model.test",
  ...over,
});

describe("the stop table (AC1, REQ-KRN-301)", () => {
  it("maps every listed raw value into heniochos/stop@1 and keeps the raw value", () => {
    for (const [raw, stop] of Object.entries(T.stops)) {
      expect(STOP_REASONS).toContain(stop);
      expect(mapStopReason(T, raw)).toEqual({ stop, raw });
    }
    expect(mapStopReason(T, "pause_turn").stop).toBe("paused");
    expect(mapStopReason(T, "sensitive").stop).toBe("content_filter");
  });
  it("maps an unlisted, absent or gated-off raw value to unknown, never end_turn, and still records it", () => {
    for (const raw of ["stop_sequence", "_novel_stop", "END_TURN", "constructor", "toString"]) {
      expect(mapStopReason(T, raw)).toEqual({ stop: "unknown", raw });
    }
    expect(mapStopReason(T, undefined)).toEqual({ stop: "unknown", raw: undefined });
    expect(mapStopReason(T, "compaction").stop).toBe("unknown");
    expect(mapStopReason(T, "compaction", { providerCompaction: true }).stop).toBe("compaction");
  });
  it("refuses a dialect C0 does not map", () => {
    expect(dialectTable("anthropic-messages").ok).toBe(true);
    expect(dialectTable("openai-responses")).toMatchObject({
      ok: false,
      error: { code: "dialect_unsupported" },
    });
  });
});

describe("error classification (AC1, REQ-KRN-302)", () => {
  const recordSchema = schema("model-error-record.1.json");
  it("classifies from status, provider type and gateway metadata together: one status, different classes", () => {
    expect(
      classifyError(T, { kind: "http", status: 404, providerType: "not_found_error" }).class,
    ).toBe("not_found");
    expect(classifyError(T, { kind: "http", status: 404 }).class).toBe("unknown");
    expect(
      classifyError(T, { kind: "http", status: 401, providerType: "authentication_error" }).class,
    ).toBe("auth");
    expect(classifyError(T, { kind: "http", status: 429 }).class).toBe("rate_limited");
    const gateway = { product: "test-gateway", code: "test_quota_spent" };
    expect(
      classifyError(T, { kind: "http", status: 429, gateway }, { gateway: TEST_GATEWAY }).class,
    ).toBe("quota_exhausted");
    expect(classifyError(T, { kind: "http", status: 429, gateway }).class).toBe("unknown");
    expect(
      classifyError(T, { kind: "http", status: 429, providerType: "test_unlisted_type" }).class,
    ).toBe("unknown");
    expect(classifyError(T, { kind: "http", status: 529 })).toMatchObject({
      class: "overloaded",
      retryable: true,
    });
  });
  it("records retryable, retryAfterMs, status, provider type, gateway metadata and the redacted body reference", () => {
    const body = content("e");
    const gateway = {
      product: "test-gateway",
      upstream: "test-upstream",
      code: "test_quota_spent",
      limitSource: "test-pool",
    };
    const e = classifyError(
      T,
      {
        kind: "http",
        status: 429,
        providerType: "test_unlisted_type",
        retryAfter: "7",
        gateway,
        body,
      },
      { gateway: TEST_GATEWAY },
    );
    expect(e).toEqual({
      class: "quota_exhausted",
      retryable: false,
      retryAfterMs: 7000,
      status: 429,
      providerType: "test_unlisted_type",
      gateway,
      body,
    });
    expect(
      classifyError(
        T,
        { kind: "http", status: 529, retryAfter: "Thu, 01 Jan 2001 00:00:10 GMT" },
        { now: Date.parse("2001-01-01T00:00:00Z") },
      ).retryAfterMs,
    ).toBe(10_000);
    expect(
      classifyError(T, { kind: "http", status: 529, retryAfter: "7.5" }, { now: 0 }).retryAfterMs,
    ).toBeUndefined();
    const loose = classifyError(T, {
      kind: "http",
      status: 500,
      providerType: "not a label",
      gateway: { product: "test-gateway", code: "two words" },
      body,
    });
    expect([loose.providerType, loose.gateway, loose.body]).toEqual([
      undefined,
      { product: "test-gateway" },
      body,
    ]);
    for (const kind of ["transport", "timeout", "aborted"] as const) {
      expect(classifyError(T, { kind }).class).toBe(kind);
    }
    expect(classifyError(T, { kind: "aborted" }).retryable).toBe(false);
    for (const cls of MODEL_ERROR_CLASSES) {
      const failure =
        cls === "transport" || cls === "timeout" || cls === "aborted"
          ? { kind: cls }
          : { kind: "http" as const, status: 500, providerType: "test_unlisted_type" };
      expect(check(recordSchema, classifyError(T, failure)).ok).toBe(true);
    }
    expect(check(recordSchema, e).ok).toBe(true);
  });
});

describe("usage from raw usage (AC2, REQ-KRN-304, -305)", () => {
  const usageSchema = schema("usage.1.json");
  const raw = {
    input_tokens: 10,
    cache_read_input_tokens: 20,
    cache_creation_input_tokens: 30,
    output_tokens: 5,
  };
  it("derives the inclusive input total from the raw fields, with per-field provenance, channel, accumulation and the raw usage kept", () => {
    const r = usageFromRaw(
      T,
      facts(raw, { textChars: 2, reasoningBlocks: 0, toolCalls: 0 }),
      ctx({ cache: [{ at: "system", ttl: "5m" }], rawUsage: content("r") }),
    );
    if (!r.ok) {
      throw new Error(r.error.code);
    }
    const u = r.value;
    expect(check(usageSchema, u).ok).toBe(true);
    expect(
      [u.input.total, u.input.uncached, u.input.cacheRead, u.input.cacheWrite].map((v) =>
        v.state === "known" ? [v.value, v.basis] : v.state,
      ),
    ).toEqual([
      ["60", "derived"],
      ["10", "reported"],
      ["20", "reported"],
      ["30", "reported"],
    ]);
    expect(u.input.writesByTTL.map((w) => w.ttl)).toEqual(["5m"]);
    expect(u.output.total).toMatchObject({ state: "known", value: "5", basis: "reported" });
    expect(u.output.reasoning.state).toBe("missing");
    const p = usageProvenance(u);
    expect([p.channel, p.accumulation, p.basis["input.total"], p.basis["output.total"]]).toEqual([
      "provider",
      "final",
      "derived",
      "reported",
    ]);
    expect(u.rawUsage).toEqual(content("r"));
    expect(u.attribution).toMatchObject({ kind: "attempt", purpose: "main" });
  });
  it("marks a reported zero the call's own output or max_tokens stop contradicts suspect, and keeps an uncontradicted zero", () => {
    const zero = { ...raw, input_tokens: 0, output_tokens: 0 };
    const out = usageFromRaw(
      T,
      facts(zero, { textChars: 4, reasoningBlocks: 0, toolCalls: 0 }),
      ctx(),
    );
    const stop = usageFromRaw(T, facts(zero), ctx({ stop: "max_tokens" }));
    const quiet = usageFromRaw(T, facts(zero), ctx());
    for (const r of [out, stop]) {
      expect(
        r.ok &&
          [r.value.output.total, r.value.input.uncached].map((v) =>
            v.state === "unknown" ? v.reason : v.state,
          ),
      ).toEqual(["suspect_zero", "suspect_zero"]);
    }
    expect(quiet.ok && quiet.value.output.total).toMatchObject({ state: "known", value: "0" });
  });
  it("keeps an absent field unknown (absence is zero only where the table says so, and it says so nowhere at C0)", () => {
    expect(T.usage.absentMeansZero).toEqual([]);
    const r = usageFromRaw(T, facts({ input_tokens: 10, output_tokens: 5 }), ctx());
    if (!r.ok) {
      throw new Error(r.error.code);
    }
    expect(r.value.input.cacheRead.state).toBe("missing");
    expect(r.value.input.total.state).not.toBe("known");
    expect(r.value.coverage).toEqual({
      complete: false,
      missing: ["input.total", "input.cacheRead", "input.cacheWrite"],
    });
    const none = usageFromRaw(T, facts(undefined), ctx());
    expect(none.ok && none.value.output.total.state).toBe("missing");
  });
  it("leaves the totals unresolved when provider iterations the top-level counts exclude are present", () => {
    const r = usageFromRaw(T, facts({ ...raw, iterations: [{}] }), ctx());
    expect(
      r.ok &&
        [r.value.input.total, r.value.output.total].map((v) => v.state === "unknown" && v.reason),
    ).toEqual(["unresolved", "unresolved"]);
    expect(r.ok && r.value.coverage.missing).toContain("iterations");
  });
  it("puts cache writes under an unknown TTL class when the request's directives do not name exactly one", () => {
    for (const cache of [
      undefined,
      [
        { at: "system", ttl: "5m" },
        { at: "tools", ttl: "1h" },
      ],
    ] as const) {
      const r = usageFromRaw(T, facts(raw), ctx(cache ? { cache } : {}));
      expect(r.ok && r.value.input.writesByTTL.map((w) => w.ttl)).toEqual(["unknown"]);
    }
  });
  it("refuses a call with no purpose or one outside the closed domain, and facts of another dialect", () => {
    expect(usageFromRaw(T, facts(raw), ctx({ purpose: "review" }))).toMatchObject({
      ok: false,
      error: { code: "purpose_unknown" },
    });
    expect(usageFromRaw(T, { ...facts(raw), dialect: "openai-responses" }, ctx())).toMatchObject({
      ok: false,
      error: { code: "dialect_mismatch" },
    });
  });
});

describe("cache markers (AC5, REQ-KRN-320)", () => {
  it("carries none by default and exactly the profile's directives otherwise", () => {
    expect(cacheMarkers({})).toEqual([]);
    expect(cacheMarkers({ cache: [{ at: "system", ttl: "1h", key: "k" }] })).toEqual([
      { at: "system", ttl: "1h" },
    ]);
  });
});
