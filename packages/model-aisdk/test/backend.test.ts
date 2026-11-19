// T45 AC1 and AC2 (REQ-KRN-313, REQ-KRN-303) at the fixture layer: the AI SDK backend calls only
// `doStream()`, maps the stop, the usage and the message-start facts from their raw fields, refuses a
// second provider-spec major and any rendering the oracle would not send, and makes exactly one HTTP
// attempt per stream on 429, 5xx and network errors; a provider-layer retry would show at the gate.
import "./no-network.js";
import { readFileSync } from "node:fs";
import { createAnthropic } from "@ai-sdk/anthropic";
import type { LanguageModelV4, LanguageModelV4StreamPart } from "@ai-sdk/provider";
import type { ModelEvent } from "@heniochos/contracts/model";
import { replayExchanges } from "@heniochos/model";
import {
  AISDK_ADOPTION,
  AISDK_BACKEND_VERSION,
  type LanguageModelFactory,
  createAiSdkBackend,
} from "@heniochos/model-aisdk";
import { describe, expect, it } from "vitest";
import {
  CUT,
  OVERLOADED,
  RATE_LIMITED,
  SERVER_ERROR,
  TEXT,
  TOOL,
  request,
} from "./fixtures/kit.fixture.js";
import { streamOn } from "./parity.js";

const real = ({ modelId, baseURL, fetch }: Parameters<LanguageModelFactory>[0]): LanguageModelV4 =>
  createAnthropic({ baseURL, apiKey: "test-placeholder", fetch }).languageModel(modelId);
const warnings = (events: readonly ModelEvent[]) =>
  events.flatMap((e) => (e.type === "warning" ? [e.warning.code] : []));
const last = (events: readonly ModelEvent[]) => events[events.length - 1] as ModelEvent;
/** A factory whose model's stream parts pass through `edit`. */
const editing =
  (edit: (p: LanguageModelV4StreamPart) => LanguageModelV4StreamPart): LanguageModelFactory =>
  (s) => {
    const m = real(s);
    return {
      specificationVersion: m.specificationVersion,
      provider: m.provider,
      modelId: m.modelId,
      supportedUrls: m.supportedUrls,
      doGenerate: (o) => m.doGenerate(o),
      doStream: async (o) =>
        ((r) => ({
          ...r,
          stream: r.stream.pipeThrough(
            new TransformStream<LanguageModelV4StreamPart, LanguageModelV4StreamPart>({
              transform: (p, c) => c.enqueue(edit(p)),
            }),
          ),
        }))(await m.doStream(o)),
    };
  };

describe("the provider layer through doStream only, mapped from raw fields (AC1; REQ-KRN-313)", () => {
  it("calls no LanguageModelV4 method but doStream", async () => {
    const called: string[] = [];
    const spy: LanguageModelFactory = (s) =>
      new Proxy(real(s), {
        get: (t, k, r) =>
          ((v) =>
            typeof v === "function"
              ? (...a: unknown[]) => (
                  called.push(String(k)),
                  (v as (...x: unknown[]) => unknown).apply(t, a)
                )
              : v)(Reflect.get(t, k, r) as unknown),
      });
    for (const x of [TEXT, TOOL, SERVER_ERROR]) {
      await streamOn(createAiSdkBackend({ languageModel: spy }), [x]);
    }
    expect([...new Set(called)]).toEqual(["doStream"]);
  });
  it("maps the stop and the usage from finishReason.raw and usage.raw, never from the provider layer's normalized values", async () => {
    const misleading = editing((p) =>
      p.type === "finish"
        ? {
            ...p,
            finishReason: { unified: "length", raw: p.finishReason.raw },
            usage: {
              inputTokens: { total: 999, noCache: 999, cacheRead: 999, cacheWrite: 999 },
              outputTokens: { total: 999, text: 999, reasoning: 999 },
              ...(p.usage.raw ? { raw: p.usage.raw } : {}),
            },
          }
        : p,
    );
    const t = last(
      (await streamOn(createAiSdkBackend({ languageModel: misleading }), [TEXT])).events,
    );
    expect(
      t.type === "finish" && [
        t.stop,
        t.rawStop,
        t.usage.input.uncached.state === "known" && t.usage.input.uncached.value,
        t.usage.output.total.state === "known" && t.usage.output.total.value,
      ],
    ).toEqual(["end_turn", "end_turn", "12", "7"]);
  });
  it("keeps the message-start usage from the provider metadata when the stream is cut", async () => {
    const t = last((await streamOn(createAiSdkBackend(), [CUT])).events);
    expect(
      t.type === "error" && [
        t.usage?.input.uncached.state,
        t.usage?.output.total.state === "unknown" && t.usage.output.total.reason,
      ],
    ).toEqual(["known", "aborted"]);
  });
  it("refuses a second provider-spec major before anything is sent", async () => {
    for (const specificationVersion of ["v3", "v5"]) {
      const other: LanguageModelFactory = (s) =>
        ({ ...real(s), specificationVersion }) as unknown as LanguageModelV4;
      const r = await streamOn(createAiSdkBackend({ languageModel: other }), [TEXT]);
      expect(
        [warnings(r.events)[0], last(r.events).type, r.attempts],
        specificationVersion,
      ).toEqual(["provider_spec_unsupported", "error", 0]);
    }
  });
  it("refuses, before dispatch, a body the provider layer renders differently from the oracle (its default tool-input streaming flag)", async () => {
    const injecting: LanguageModelFactory = (s) =>
      ((m) => ({
        ...m,
        specificationVersion: m.specificationVersion,
        doStream: (o: Parameters<LanguageModelV4["doStream"]>[0]) =>
          m.doStream({ ...o, providerOptions: { anthropic: { toolStreaming: true } } }),
      }))(real(s));
    const tools = request({
      tools: [
        {
          surfaceName: "edit_file",
          description: "test",
          input: { form: "json", schema: { type: "object" }, strict: false },
        },
      ],
    });
    const r = await streamOn(createAiSdkBackend({ languageModel: injecting }), [TOOL], {
      request: tools,
    });
    expect([warnings(r.events)[0], r.attempts]).toEqual(["request_rendering_diverged", 0]);
    const plain = await streamOn(createAiSdkBackend(), [TOOL], { request: tools });
    expect([
      last(plain.events).type,
      new TextDecoder().decode(plain.sent[0]).includes("eager_input_streaming"),
    ]).toEqual(["finish", false]);
  });
  it("depends on the two exact pins and no ai core package, past the release-age floor", () => {
    const pkg = JSON.parse(readFileSync(new URL("../package.json", import.meta.url), "utf8")) as {
      version: string;
      dependencies: Record<string, string>;
    };
    expect([pkg.dependencies, AISDK_BACKEND_VERSION, AISDK_ADOPTION.specificationVersion]).toEqual([
      AISDK_ADOPTION.packages,
      pkg.version,
      "v4",
    ]);
    for (const v of Object.values(pkg.dependencies)) {
      expect(v).toMatch(/^\d+\.\d+\.\d+$/u);
    }
    const src = readFileSync(new URL("../src/index.ts", import.meta.url), "utf8");
    // Static imports, and the provider package loaded at the first attempt (no import-time effect, REQ-DX-120).
    expect([...src.matchAll(/^import [^"]*"([^"]+)";$/gmu)].map((m) => m[1]).sort()).toEqual([
      "@ai-sdk/provider",
      "@heniochos/contracts",
      "@heniochos/contracts/model",
      "@heniochos/model",
      "@heniochos/model/wire",
    ]);
    expect([...src.matchAll(/\bimport\("([^"]+)"\)/gu)].map((m) => m[1])).toEqual([
      "@ai-sdk/anthropic",
    ]);
    const times = JSON.parse(
      readFileSync(
        new URL("../../../tooling/release-age/lock-times.json", import.meta.url),
        "utf8",
      ),
    ) as { resolvedAt: string; published: Record<string, string> };
    for (const [name, version] of Object.entries(AISDK_ADOPTION.packages)) {
      expect(
        Date.parse(times.resolvedAt) - Date.parse(times.published[`${name}@${version}`] ?? ""),
        name,
      ).toBeGreaterThanOrEqual(7 * 86_400_000);
    }
    expect(Object.keys(times.published).some((k) => k.startsWith("ai@"))).toBe(false);
  });
});

describe("exactly one HTTP attempt per stream (AC2; REQ-KRN-303)", () => {
  it("makes one attempt on 429, 5xx and a network error, leaving the retry decision to the policy", async () => {
    for (const x of [RATE_LIMITED, SERVER_ERROR, OVERLOADED]) {
      const r = await streamOn(createAiSdkBackend(), [x]);
      expect([r.attempts, last(r.events).type], String(x.response.status)).toEqual([1, "error"]);
    }
    let calls = 0;
    const down = (async () => (
      calls++,
      Promise.reject(
        new TypeError("fetch failed", { cause: new Error("ECONNREFUSED (synthetic)") }),
      )
    )) as typeof fetch;
    const t = last((await streamOn(createAiSdkBackend(), [], { fetch: down })).events);
    expect([calls, t.type === "error" && t.error.class]).toEqual([1, "transport"]);
  });
  it("shows a provider-layer retry as a refused second attempt, never a silent one", async () => {
    const retrying: LanguageModelFactory = (s) =>
      real({
        ...s,
        fetch: (async (u, i) => (
          await s.fetch(u, i).catch(() => undefined),
          s.fetch(u, i)
        )) as typeof fetch,
      });
    const replay = replayExchanges([SERVER_ERROR, TEXT]);
    const r = await streamOn(
      createAiSdkBackend({ languageModel: retrying }),
      [SERVER_ERROR, TEXT],
      { fetch: replay.fetch },
    );
    expect([replay.received.length, warnings(r.events)[0], last(r.events).type]).toEqual([
      1,
      "attempt_exceeded",
      "error",
    ]);
  });
});
