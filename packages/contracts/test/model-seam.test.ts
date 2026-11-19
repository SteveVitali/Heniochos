// T12 AC1 and AC2 (REQ-ARCH-214, REQ-KRN-301, REQ-KRN-302; SD-039; ADR-063): the model seam keeps
// the common call options apart from the per-call model options; per-model facts are explicit, an
// unknown is typed, and no capability comes from a vendor or dialect name; `ModelError` and the
// closed `heniochos/model-error@1` are declared once, in `./model`, and equal the registered domain.
import { readFileSync } from "node:fs";
import { describe, expect, expectTypeOf, it } from "vitest";
import {
  type CommonCallOptions,
  type Refusal,
  check,
  seamTypeHomes,
  valueEntries,
} from "../src/index.js";
import {
  DEFAULT_RETRYABLE_CLASSES,
  MODEL_ERROR_CLASSES,
  type ModelCallOptions,
  type ModelCapabilities,
  type ModelClient,
  type ModelErrorClass,
  type ModelEvent,
  type ModelRef,
  type ModelRequest,
  STOP_REASONS,
} from "../src/model/index.js";
import {
  ModelCapabilitiesSchema,
  ModelErrorClassSchema,
  ModelErrorSchema,
  ModelRequestSchema,
  StopReasonSchema,
} from "../src/sources/model.js";
import { PACKAGE_DIR } from "./support/node.js";
import { H, scope } from "./support/values.js";

const valid = (schema: object, value: unknown) =>
  check(schema, JSON.parse(JSON.stringify(value))).ok;
const report = (entry: string) =>
  JSON.parse(readFileSync(`${PACKAGE_DIR}api/${entry}.api.json`, "utf8")) as {
    exports: Record<string, { kind: string }>;
  };
const registry = (domain: string) =>
  valueEntries
    .filter((v) => v.domain === domain)
    .map((v) => v.value)
    .sort();
const consts = (s: { anyOf: readonly { const?: unknown }[] }) => s.anyOf.map((m) => m.const).sort();
const model: ModelRef = { endpoint: "anthropic", model: "claude-haiku-5-5" };
/** A model-facts fixture: native compaction and mid-conversation system support stated explicitly, unknowns typed. */
const facts = {
  model,
  source: { catalogue: H("c") },
  limits: { contextTokens: 200000, maxOutputTokens: "unknown" },
  tools: {
    supported: true,
    parallel: "unknown",
    forcedChoice: true,
    strictSchemas: true,
    deferral: "native",
    freeform: false,
    providerTools: "unknown",
  },
  reasoning: { modes: ["off", "budget"], continuity: "opaque", bindsToModel: "unknown" },
  cache: { mode: "explicit", maxBreakpoints: 4 },
  context: { nativeCompaction: true },
  prompt: { midConversationSystem: false },
  sampling: { temperature: true, topP: "unknown" },
  usageFields: { cacheRead: true, cacheWrite: true, reasoning: true, cost: "none" },
};
const request = {
  call: 1,
  attempt: 1,
  purpose: "main",
  model,
  system: [{ type: "text", text: "Be brief." }],
  messages: [{ role: "user", content: [{ type: "text", text: "hi" }] }],
  output: { maxTokens: 512 },
};

/** Every property name at any depth of a schema. */
function propertyNames(s: unknown, out = new Set<string>()): Set<string> {
  if (s && typeof s === "object") {
    for (const [k, v] of Object.entries(s as Record<string, unknown>)) {
      if (k === "properties" && v && typeof v === "object") {
        for (const p of Object.keys(v)) {
          out.add(p);
        }
      }
      propertyNames(v, out);
    }
  }
  return out;
}

describe("call options (AC1; REQ-ARCH-214)", () => {
  it("CommonCallOptions and ModelCallOptions are separate types with no shared member, and the stream takes each in its own parameter", () => {
    expectTypeOf<keyof CommonCallOptions>().toEqualTypeOf<"signal" | "timeoutMs">();
    expectTypeOf<keyof ModelCallOptions>().toEqualTypeOf<"capture" | "credentials">();
    expectTypeOf<Extract<keyof ModelCallOptions, keyof CommonCallOptions>>().toBeNever();
    expectTypeOf<Parameters<ModelClient["stream"]>>().toEqualTypeOf<
      [ModelRequest, ModelCallOptions, (CommonCallOptions | undefined)?]
    >();
    // @ts-expect-error the common options are not the per-call options
    const merged: ModelCallOptions = { signal: AbortSignal.abort() };
    expect(merged).toBeDefined();
  });
});

describe("per-model facts (AC1; REQ-ARCH-214)", () => {
  it("a model-facts fixture records native compaction and mid-conversation system explicitly and an unknown as a typed unknown", () => {
    expect(valid(ModelCapabilitiesSchema, facts)).toBe(true);
    expect(
      valid(ModelCapabilitiesSchema, {
        ...facts,
        context: { nativeCompaction: "unknown" },
        prompt: { midConversationSystem: "unknown" },
      }),
    ).toBe(true);
    for (const bad of [
      { ...facts, context: {} },
      { ...facts, prompt: { midConversationSystem: null } },
      { ...facts, tools: { ...facts.tools, parallel: undefined } },
    ]) {
      expect(valid(ModelCapabilitiesSchema, bad)).toBe(false);
    }
    const { context: _absent, ...withoutContext } = facts;
    expect(valid(ModelCapabilitiesSchema, withoutContext)).toBe(false);
  });

  it("no capability is derived from a vendor or dialect string: the record has no such member, refuses one, and the lookup takes a model reference", () => {
    const names = propertyNames(ModelCapabilitiesSchema);
    for (const n of ["vendor", "dialect", "provider", "family"]) {
      expect(names.has(n), n).toBe(false);
    }
    expect(
      valid(ModelCapabilitiesSchema, { ...facts, source: { dialect: "anthropic-messages" } }),
    ).toBe(false);
    expect(valid(ModelCapabilitiesSchema, { ...facts, vendor: "anthropic" })).toBe(false);
    expectTypeOf<Parameters<ModelClient["capabilities"]>[0]>().toEqualTypeOf<ModelRef>();
    expectTypeOf<Awaited<ReturnType<ModelClient["capabilities"]>>>().toEqualTypeOf<
      ModelCapabilities | Refusal
    >();
    const client = {} as ModelClient;
    // @ts-expect-error a dialect name is no model reference
    void (() => client.capabilities("anthropic-messages"));
  });

  it("the request validates; an unknown purpose, a zero output cap or an extra member refuses", () => {
    expect(valid(ModelRequestSchema, request)).toBe(true);
    expect(
      valid(ModelRequestSchema, {
        ...request,
        cache: [{ at: "system", ttl: "5m" }],
        toolChoice: { tool: "read" },
        tools: [
          {
            surfaceName: "read",
            description: "Read a file",
            input: { form: "json", schema: { type: "object" }, strict: true },
          },
        ],
      }),
    ).toBe(true);
    for (const bad of [
      { ...request, purpose: "chat" },
      { ...request, output: { maxTokens: 0 } },
      { ...request, credentials: "key" },
    ]) {
      expect(valid(ModelRequestSchema, bad)).toBe(false);
    }
  });

  it("the event union has K4's 13 kinds and three terminals, each terminal with usage", () => {
    expectTypeOf<ModelEvent["type"]>().toEqualTypeOf<
      | "start"
      | "text_delta"
      | "text_end"
      | "reasoning_delta"
      | "reasoning_end"
      | "tool_input_delta"
      | "tool_call"
      | "provider_tool"
      | "warning"
      | "raw"
      | "finish"
      | "error"
      | "aborted"
    >();
    expectTypeOf<
      Extract<ModelEvent, { type: "finish" | "aborted" }>["usage"]
    >().not.toBeUndefined();
  });
});

describe("ModelError and ModelErrorClass@1 (AC2; REQ-KRN-302)", () => {
  it("the class set equals the registered model.error@1 domain, and the stop set model.stop@1 (generated versus registry)", () => {
    expect([...MODEL_ERROR_CLASSES].sort()).toEqual(registry("model.error@1"));
    expect(consts(ModelErrorClassSchema)).toEqual(registry("model.error@1"));
    expect([...STOP_REASONS].sort()).toEqual(registry("model.stop@1"));
    expect(consts(StopReasonSchema)).toEqual(registry("model.stop@1"));
    expect((ModelErrorClassSchema as { $id?: string }).$id).toBe("heniochos/model-error@1");
    expect(
      DEFAULT_RETRYABLE_CLASSES.every((c) =>
        (MODEL_ERROR_CLASSES as readonly string[]).includes(c),
      ),
    ).toBe(true);
    expectTypeOf<ModelErrorClass>().toEqualTypeOf<(typeof MODEL_ERROR_CLASSES)[number]>();
  });

  it("an unknown or extension class is refused; the error records status, provider type, gateway and a redacted body reference", () => {
    for (const c of MODEL_ERROR_CLASSES) {
      expect(check(ModelErrorClassSchema, c).ok).toBe(true);
    }
    for (const c of ["_custom", "server_error", "", "RATE_LIMITED"]) {
      expect(check(ModelErrorClassSchema, c).ok).toBe(false);
    }
    const body = {
      origin: scope,
      erasureScope: "es-1",
      epoch: 0,
      digest: `hmac-sha256:${"a".repeat(64)}`,
      digestDomain: "keyed-content@1",
      byteLength: 40,
    };
    const error = {
      class: "not_found",
      retryable: false,
      status: 400,
      providerType: "invalid_request_error",
      gateway: { product: "openrouter", upstream: "anthropic" },
      body,
    };
    expect(valid(ModelErrorSchema, error)).toBe(true);
    expect(valid(ModelErrorSchema, { ...error, class: "bad_gateway" })).toBe(false);
    expect(valid(ModelErrorSchema, { ...error, body: "raw error text" })).toBe(false);
  });

  it("both are declared once, in ./model: its report exports them and no other entry does", () => {
    for (const name of [
      "ModelError",
      "ModelErrorClass",
      "StopReason",
      "ModelClient",
      "ModelRequest",
      "ModelEvent",
      "ModelCallOptions",
    ]) {
      expect(Object.keys(report("model").exports), name).toContain(name);
      for (const other of [
        "index",
        "run",
        "compute",
        "authority",
        "compose",
        "harness",
        "coordination",
        "measurement",
      ]) {
        expect(Object.keys(report(other).exports), `${other} ${name}`).not.toContain(name);
      }
    }
    expect(seamTypeHomes.ModelClient).toBe("./model");
  });
});
