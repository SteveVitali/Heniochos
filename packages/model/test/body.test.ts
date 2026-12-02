// T94m AC2, model's half (REQ-KRN-308, REQ-SEC-413; S4:470; ADR-328): the Anthropic Messages dialect's
// pre-call estimate over a request body equals `estimate` for the request the body renders, and a body it
// cannot read has none.
import "./no-network.js";
import type { ModelRequest } from "@heniochos/contracts/model";
import { estimate, estimateBody } from "@heniochos/model";
import { renderAnthropicRequest } from "@heniochos/model/wire";
import { describe, expect, it } from "vitest";
import { AT, MODEL, PRICES, request } from "./fixtures/model.fixture.js";

const bytes = (v: unknown) =>
  new TextEncoder().encode(typeof v === "string" ? v : JSON.stringify(v));
const of = (v: unknown) => estimateBody("anthropic-messages", bytes(v));
const FULL = request({
  system: [
    { type: "text", text: "You are a test." },
    { type: "text", text: "Émotive — ✓" },
  ],
  cache: [{ at: "system", ttl: "provider" }],
  tools: [
    {
      surfaceName: "edit_file",
      description: "Edit a file.",
      input: { form: "json", schema: { type: "object", properties: {} }, strict: false },
    },
  ],
  toolChoice: "auto",
  reasoning: { mode: "off" },
  messages: [
    { role: "user", content: [{ type: "text", text: "Say hi." }] },
    {
      role: "assistant",
      content: [
        { type: "text", text: "Editing." },
        { type: "tool_call", call: "c1", name: "edit_file", argumentsJson: '{"path":"a"}' },
      ],
    },
    {
      role: "tool",
      content: [
        { type: "tool_result", call: "c1", content: [{ type: "text", text: "ok" }], isError: true },
      ],
    },
  ],
} as Partial<ModelRequest>);

describe("a request body's pre-call estimate (AC2, REQ-KRN-308)", () => {
  it("equals `estimate` for the same request, in either recorded spelling of a text", () => {
    for (const r of [request(), FULL]) {
      const { inputTokens, outputCap } = estimate(r, PRICES, { at: AT });
      expect(of(renderAnthropicRequest(r))).toEqual({ model: MODEL.model, inputTokens, outputCap });
    }
    const plain = { model: MODEL.model, max_tokens: 100, system: "You are a test." };
    const { inputTokens } = estimate(request(), PRICES, { at: AT });
    expect(of({ ...plain, messages: [{ role: "user", content: "Say hi." }] })?.inputTokens).toEqual(
      inputTokens,
    );
    // A replayed reasoning block counts its continuation data with its text.
    const turn = (block: object) => ({
      ...plain,
      messages: [{ role: "assistant", content: [block] }],
    });
    const thinking = (signature: string) =>
      BigInt(of(turn({ type: "thinking", thinking: "hm", signature }))?.inputTokens.value ?? 0);
    expect(thinking("s".repeat(400)) - thinking("")).toBe(100n);
  });

  it("is null for a body it cannot read: malformed, with no output cap, or carrying what no recorded source states", () => {
    const body = renderAnthropicRequest(FULL) as Record<string, unknown>;
    const { max_tokens: _cap, ...uncapped } = body;
    const { model: _model, ...unnamed } = body;
    const message = (content: unknown) => ({ ...body, messages: [{ role: "user", content }] });
    const image = { type: "image", source: { type: "url", url: "https://example.test/a.png" } };
    const unreadable = [
      "{",
      "null",
      new Uint8Array([0xff, 0xfe]),
      uncapped,
      unnamed,
      { ...body, max_tokens: 1.5 },
      { ...body, messages: "hi" },
      { ...body, mcp_servers: [] },
      { ...body, tools: [{ type: "web_search", name: "web_search" }] },
      message([image]),
      message([{ type: "text", text: "a", citations: [] }]),
      message([{ type: "tool_result", tool_use_id: "c1", content: [image] }]),
    ];
    for (const v of unreadable) {
      const read = v instanceof Uint8Array ? estimateBody("anthropic-messages", v) : of(v);
      expect(read, JSON.stringify(v)).toBeNull();
    }
    expect(estimateBody("other" as never, bytes(body))).toBeNull();
  });

  it("is null for a body that repeats a key at any object level, as its escapes spell it", () => {
    const text = JSON.stringify(renderAnthropicRequest(FULL));
    expect(of(text)).not.toBeNull();
    for (const [once, twice] of [
      ['"max_tokens":100', '"max_tokens":100,"max_tokens":1'],
      ['"max_tokens":100', '"max_tokens":100,"max\\u005ftokens" : 1'],
      ['"text":"Say hi."', '"text":"Say hi.","text":""'],
    ] as const) {
      const repeated = text.replace(once, twice);
      expect([repeated === text, of(repeated)], twice).toEqual([false, null]);
    }
  });
});
