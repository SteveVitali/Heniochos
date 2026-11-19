// The Anthropic Messages wire backend's own rules (SD-088; REQ-KRN-314): it renders only what its
// recorded sources state and refuses the rest before anything is sent, frames server-sent events as
// the spike's own layer did, and states its identity with an implementation digest.
import "./no-network.js";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import ts from "typescript";
import type { ModelRequest } from "@heniochos/contracts/model";
import {
  ANTHROPIC_WIRE,
  WIRE_VERSION,
  checkAnthropicRequest,
  createWireBackend,
  renderAnthropicRequest,
  serverSentEvents,
} from "@heniochos/model/wire";
import { describe, expect, it } from "vitest";
import { request } from "./fixtures/exchanges.fixture.js";

const tool = {
  surfaceName: "edit_file",
  description: "Edit a file.",
  input: { form: "json", schema: { type: "object" }, strict: false },
} as const;

describe("the wire backend renders what its sources state (REQ-KRN-312, -314)", () => {
  it("renders the request's own fields and nothing else", () => {
    const r = request({
      tools: [tool],
      toolChoice: "auto",
      reasoning: { mode: "off" },
      cache: [{ at: "system", ttl: "provider" }],
      messages: [
        { role: "user", content: [{ type: "text", text: "Hi." }] },
        {
          role: "assistant",
          content: [{ type: "tool_call", call: "c1", name: "edit_file", argumentsJson: "{}" }],
        },
        {
          role: "tool",
          content: [
            {
              type: "tool_result",
              call: "c1",
              content: [{ type: "text", text: "ok" }],
              isError: true,
            },
          ],
        },
      ],
    } as Partial<ModelRequest>);
    expect(renderAnthropicRequest(r)).toEqual({
      model: "test-model-alpha",
      max_tokens: 64,
      stream: true,
      system: [{ type: "text", text: "You are a test.", cache_control: { type: "ephemeral" } }],
      messages: [
        { role: "user", content: [{ type: "text", text: "Hi." }] },
        {
          role: "assistant",
          content: [{ type: "tool_use", id: "c1", name: "edit_file", input: {} }],
        },
        {
          role: "user",
          content: [{ type: "tool_result", tool_use_id: "c1", content: "ok", is_error: true }],
        },
      ],
      thinking: { type: "disabled" },
      tools: [{ name: "edit_file", description: "Edit a file.", input_schema: { type: "object" } }],
      tool_choice: { type: "auto" },
    });
    expect(
      renderAnthropicRequest(
        request({ reasoning: { mode: "effort", effort: "low", display: "summary" } }),
      ),
    ).toMatchObject({
      thinking: { type: "adaptive", display: "summarized" },
      output_config: { effort: "low" },
    });
  });
  it("refuses what no recorded source states, each with its own code", () => {
    const cases: [Partial<ModelRequest>, string][] = [
      [{ output: { maxTokens: 1, stop: ["x"] } }, "stop_sequences_unrecorded"],
      [
        { output: { maxTokens: 1, format: { id: "s", digest: "sha256:0" } as never } },
        "output_format_unrecorded",
      ],
      [{ toolChoice: "required" }, "tool_choice_unrecorded"],
      [{ reasoning: { mode: "budget", budgetTokens: 10 } }, "reasoning_mode_unrecorded"],
      [
        { reasoning: { mode: "effort", effort: "low", display: "full" } },
        "reasoning_mode_unrecorded",
      ],
      [{ tools: [{ ...tool, input: { form: "text" } }] }, "tool_form_unrecorded"],
      [{ tools: [{ ...tool, providerOptions: { x: {} } }] }, "knob_undeclared"],
      [{ cache: [{ at: "tools", ttl: "provider" }] }, "cache_directive_unrecorded"],
      [{ cache: [{ at: "system", ttl: "1h" }] }, "cache_directive_unrecorded"],
      [
        { messages: [{ role: "user", content: [{ type: "media", media: {} as never }] }] },
        "media_unrecorded",
      ],
      [
        {
          messages: [
            {
              role: "user",
              content: [{ type: "tool_result", call: "c", content: [], isError: false }],
            },
          ],
        },
        "tool_message_invalid",
      ],
      [
        {
          messages: [
            {
              role: "assistant",
              content: [{ type: "tool_call", call: "c", name: "n", argumentsJson: "[]" }],
            },
          ],
        },
        "tool_call_arguments_invalid",
      ],
    ];
    for (const [over, code] of cases) {
      expect(checkAnthropicRequest(request(over))?.code, code).toBe(code);
    }
    expect(checkAnthropicRequest(request())).toBeUndefined();
  });
  it("frames server-sent events as blank-line blocks of event and data lines", async () => {
    const enc = new TextEncoder();
    const body = new ReadableStream<Uint8Array>({
      start(c) {
        for (const part of [
          'event: a\ndata: {"x":',
          "1}\n\nevent: b\n",
          "data: 2\ndata: 3\n\n: no data\n\n",
        ]) {
          c.enqueue(enc.encode(part));
        }
        c.close();
      },
    });
    const got: { event: string; data: string }[] = [];
    for await (const e of serverSentEvents(body)) {
      got.push(e);
    }
    expect(got).toEqual([
      { event: "a", data: '{"x":1}' },
      { event: "b", data: "2\n3" },
    ]);
  });
  it("states its identity with an implementation digest, at the package's version, and declares no knobs", () => {
    const b = createWireBackend();
    const pkg = JSON.parse(
      readFileSync(join(import.meta.dirname, "..", "package.json"), "utf8"),
    ) as { version: string };
    expect([
      b.identity.kind,
      b.identity.version,
      /^sha256:[0-9a-f]{64}$/u.test(b.identity.implDigest ?? ""),
      WIRE_VERSION,
    ]).toEqual(["@heniochos/model#wire-anthropic-messages", pkg.version, true, pkg.version]);
    expect([b.dialect, b.headers, b.credentialSlot, b.knobs.knobs]).toEqual([
      "anthropic-messages",
      Object.keys(ANTHROPIC_WIRE.headers),
      "x-api-key",
      [],
    ]);
  });
  it("cites a recorded source for every wire table value", () => {
    const text = readFileSync(join(import.meta.dirname, "..", "src", "wire.ts"), "utf8");
    // Each property of the table cites its source in a comment attached to it: the JSDoc above it, or the
    // comment after its comma. They are read from the syntax tree, so the table's layout does not matter.
    const source = ts.createSourceFile("wire.ts", text, ts.ScriptTarget.Latest, true);
    const declaration = source.statements
      .filter(ts.isVariableStatement)
      .flatMap((s) => [...s.declarationList.declarations])
      .find((d) => d.name.getText(source) === "ANTHROPIC_WIRE");
    const frozen = declaration?.initializer;
    const table =
      frozen !== undefined && ts.isCallExpression(frozen) ? frozen.arguments[0] : undefined;
    if (table === undefined || !ts.isObjectLiteralExpression(table)) {
      throw new Error("ANTHROPIC_WIRE is not a frozen object literal");
    }
    expect(table.properties.length).toBeGreaterThan(0);
    for (const property of table.properties) {
      const comma = /^\s*,?/u.exec(text.slice(property.end))?.[0].length ?? 0;
      const ranges = [
        ...(ts.getLeadingCommentRanges(text, property.getFullStart()) ?? []),
        ...(ts.getTrailingCommentRanges(text, property.end + comma) ?? []),
      ];
      const cited = ranges.some((r) => /run\.mjs|sheet|S4/u.test(text.slice(r.pos, r.end)));
      expect(cited, property.getText(source).slice(0, 40)).toBe(true);
    }
  });
});
