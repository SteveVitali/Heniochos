// T94g.1 deliverable 7 (ADR-310): a completed call's stored response, built from the attempt's
// normalized events as the assistant turn in `ModelRequest`'s message parts, in block order.
import "./no-network.js";
import type { ModelEvent, ReasoningBlock } from "@heniochos/contracts/model";
import { responseOf } from "@heniochos/model";
import { describe, expect, it } from "vitest";

const reasoning = {
  text: "Read the test first.",
  visibility: "summary",
  continuation: {
    ref: { digest: `sha256:${"c".repeat(64)}`, digestDomain: "keyed-content@1", byteLength: 9 },
    dialect: "anthropic-messages",
    bytes: 9,
  },
} as unknown as ReasoningBlock;
const call = (id: string, name: string, args: string): ModelEvent =>
  ({
    type: "tool_call",
    call: id,
    name,
    argumentsJson: args,
    parsed: JSON.parse(args) as object,
  }) as ModelEvent;

describe("responseOf (ADR-310)", () => {
  it("holds a stream's text, reasoning and two tool calls in block order, each call on its provider id", () => {
    const events = [
      { type: "reasoning_delta", block: 0, delta: "Read" },
      { type: "reasoning_end", block: 0, reasoning },
      { type: "text_delta", block: 1, delta: "I will read " },
      { type: "text_delta", block: 1, delta: "both files." },
      { type: "text_end", block: 1 },
      { type: "tool_input_delta", call: "toolu_01", name: "read", delta: '{"path":' },
      call("toolu_01", "read", '{"path":"a.ts"}'),
      call("toolu_02", "read", '{"path":"b.ts"}'),
      { type: "finish", stop: "tool_use", toolCalls: 2, reasoningBlocks: 1 },
    ] as unknown as ModelEvent[];
    expect(responseOf(events)).toEqual({
      v: "heniochos/model/response@1",
      role: "assistant",
      content: [
        { type: "reasoning", block: reasoning },
        { type: "text", text: "I will read both files." },
        { type: "tool_call", call: "toolu_01", name: "read", argumentsJson: '{"path":"a.ts"}' },
        { type: "tool_call", call: "toolu_02", name: "read", argumentsJson: '{"path":"b.ts"}' },
      ],
    });
  });
  it("keeps a malformed call's arguments as sent, and a text block the stream never ended last", () => {
    const events = [
      { type: "text_delta", block: 0, delta: "Partial" },
      {
        type: "tool_call",
        call: "toolu_03",
        name: "edit",
        argumentsJson: '{"path":',
        parsed: { malformed: '{"path":' },
      },
    ] as unknown as ModelEvent[];
    expect(responseOf(events).content).toEqual([
      { type: "tool_call", call: "toolu_03", name: "edit", argumentsJson: '{"path":' },
      { type: "text", text: "Partial" },
    ]);
  });
});
