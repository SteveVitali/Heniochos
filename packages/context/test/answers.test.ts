import "./no-network.js";
// T94g.1 deliverable 7 (ADR-310): every call is answered in the P-transcript, and `requestParts` renders
// a stored response as its turn with each answer paired on its call. Rejected calls and content-less
// outcomes fold as typed answers; a nested effect folds none; the request rebuilds byte for byte.
import { fakeCredential } from "@heniochos/contracts";
import type { EventDraft } from "@heniochos/contracts/run";
import {
  type Assembled,
  type TranscriptItem,
  checkPrefixStability,
  prepareHistory,
  requestParts,
} from "@heniochos/context";
import { describe, expect, it } from "vitest";
import { LAYOUTS } from "./fixtures/assembly.fixture.js";
import { chainOf, history, must, observe } from "./compaction.js";
import { type Harness, harness, next, record, recorded, textOf } from "./harness.js";
import { type Rig, fx } from "./support.js";

const H = (c: string) => `sha256:${c.repeat(64)}` as const;
const draft = (kind: string, payload: object, scope?: object): EventDraft =>
  ({
    kind,
    schema: { id: `heniochos/fixture/${kind}@1`, digest: H("0") },
    ...(scope ? { scope } : {}),
    payload,
  }) as EventDraft;
type Part =
  | { readonly text: string }
  | { readonly call: string; readonly args?: string }
  | { readonly hidden: true };
/** A stored response as `model`'s `responseOf` builds it: the assistant turn in `ModelRequest`'s parts. */
const stored = (...parts: readonly Part[]): string =>
  JSON.stringify({
    v: "heniochos/model/response@1",
    role: "assistant",
    content: parts.map((p) =>
      "text" in p
        ? { type: "text", text: p.text }
        : "call" in p
          ? { type: "tool_call", call: p.call, name: "read", argumentsJson: p.args ?? "{}" }
          : { type: "reasoning", block: { text: "", visibility: "redacted" } },
    ),
  });
const dispatched = (effect: number) =>
  draft("effects.effect.dispatched", { correlationId: `e${effect}.a1`, attempt: 1 }, { effect });
const outcome = (effect: number, o: object) =>
  draft("effects.effect.settled", { correlationId: `e${effect}`, outcome: o }, { effect });
const rejected = (rejection: string) =>
  draft("tools.call.rejected", {
    surface: H("1"),
    rejection,
    errors: [{ path: ["path"], message: "required" }],
    repairsTried: [],
    call: { digest: H("2"), digestDomain: "keyed-content@1", byteLength: 2 },
  });
/** One main call of `response`, by ordinal, with its answers after it. */
async function turn(r: Rig, call: number, response: string, answers: readonly EventDraft[]) {
  await r.fixture([fx.requested(call, "main")]);
  await r.fixture([fx.completed(call, await r.text(response))]);
  for (const a of answers) {
    await r.fixture([a]);
  }
}
const settledOk = async (r: Rig, effect: number, text: string) => [
  dispatched(effect),
  draft(
    "effects.effect.settled",
    {
      correlationId: `e${effect}`,
      outcome: { kind: "ok", tool: "read", result: { content: await r.text(text) } },
    },
    { effect },
  ),
];
const assembled = async (h: Harness): Promise<Assembled> => {
  const a = await next(h);
  if (!a.ok) {
    throw new Error(a.error.code);
  }
  return a.value;
};
type MessagePart = Assembled["parts"]["messages"][number]["content"][number];
/** One request part as one line: a call, a result with its error flag and text, or text. */
function lineOf(p: MessagePart): string {
  switch (p.type) {
    case "tool_call":
      return `call ${p.call} ${p.argumentsJson}`;
    case "tool_result": {
      const text = p.content.map((c) => ("text" in c ? c.text : "")).join("");
      return `result ${p.call}${p.isError ? " error" : ""}: ${text}`;
    }
    case "text":
      return p.text;
    default:
      return p.type;
  }
}
/** The history after the leading context message and the task, each part as one line. */
const shape = (a: Assembled) =>
  a.parts.messages.slice(2).map((m) => ({
    role: m.role,
    content: m.content.map(lineOf),
  }));
const answersOf = (items: readonly TranscriptItem[]) =>
  items.filter((i) => i.role === "tool").map((i) => i.answer ?? i.source);

describe("the P-transcript's answers (ADR-310)", () => {
  it("folds a rejected call and a denied settle as typed answers, in seq order", async () => {
    const h = await harness(LAYOUTS.append);
    await turn(h.r, 1, stored({ call: "a" }, { call: "b" }), [
      rejected("unknown_tool"),
      outcome(1, { kind: "denied", tool: "read" }),
    ]);
    const items = (await h.r.fold()).transcript.items;
    expect(answersOf(items)).toEqual([
      {
        kind: "rejected",
        rejection: "unknown_tool",
        errors: [{ path: ["path"], message: "required" }],
      },
      { kind: "denied", tool: "read" },
    ]);
    expect(items.filter((i) => i.answer).every((i) => i.source === "context")).toBe(true);
  });

  it("renders a step of two calls as one turn and one tool message of two paired results", async () => {
    const h = await harness(LAYOUTS.append);
    await turn(h.r, 1, stored({ text: "Reading." }, { call: "a" }, { call: "b" }), [
      ...(await settledOk(h.r, 1, "file a")),
      rejected("unparseable"),
    ]);
    expect(shape(await assembled(h))).toEqual([
      { role: "assistant", content: ["Reading.", "call a {}", "call b {}"] },
      {
        role: "tool",
        content: [
          "result a: file a",
          'result b error: {"errors":[{"message":"required","path":["path"]}],"kind":"rejected","rejection":"unparseable"}',
        ],
      },
    ]);
  });

  it("keys the fold and the pairing on call ordinals, with a compaction call between two main steps", async () => {
    const h = await harness(LAYOUTS.append);
    await turn(h.r, 1, stored({ call: "a" }), await settledOk(h.r, 1, "file a"));
    await h.r.fixture([fx.requested(2, "compaction")]);
    await h.r.fixture([fx.completed(2, await h.r.text("## Goal\nNone."))]);
    await turn(h.r, 3, stored({ call: "c" }), [outcome(2, { kind: "denied", tool: "read" })]);
    const items = (await h.r.fold()).transcript.items;
    expect(items.filter((i) => i.source === "model").map((i) => i.call)).toEqual([1, 3]);
    expect(shape(await assembled(h))).toEqual([
      { role: "assistant", content: ["call a {}"] },
      { role: "tool", content: ["result a: file a"] },
      { role: "assistant", content: ["call c {}"] },
      { role: "tool", content: ['result c error: {"kind":"denied","tool":"read"}'] },
    ]);
  });

  it("rebuilds a request holding typed answers byte for byte, and its prefix check finds nothing", async () => {
    const h = await harness(LAYOUTS.append);
    await record(h, await assembled(h), stored({ call: "a" }, { call: "b" }));
    for (const e of [...(await settledOk(h.r, 1, "file a")), rejected("unknown_tool")]) {
      await h.r.fixture([e]);
    }
    const sent = await assembled(h);
    await record(h, sent);
    const [, again] = await recorded(h);
    const rebuilt = again ? requestParts(again.chunks, again.allowedTools) : null;
    expect(rebuilt?.ok && rebuilt.value).toEqual(sent.parts);
    expect(sent.parts.messages.some((m) => m.role === "tool")).toBe(true);
    expect(checkPrefixStability(await recorded(h), await h.r.events())).toEqual([]);
  });

  it("folds no item for an effect dispatched inside another's dispatch", async () => {
    const h = await harness(LAYOUTS.append);
    await turn(h.r, 1, stored({ call: "a" }), [
      dispatched(1),
      dispatched(2),
      draft(
        "effects.effect.settled",
        {
          correlationId: "e2",
          outcome: {
            kind: "ok",
            tool: "workspace.materialize",
            result: { content: await h.r.text("materialized") },
          },
        },
        { effect: 2 },
      ),
      draft(
        "effects.effect.settled",
        {
          correlationId: "e1",
          outcome: { kind: "ok", tool: "read", result: { content: await h.r.text("file a") } },
        },
        { effect: 1 },
      ),
    ]);
    const tools = (await h.r.fold()).transcript.items.filter((i) => i.role === "tool");
    expect(tools.map((i) => i.effect)).toEqual([1]);
    expect(shape(await assembled(h))).toEqual([
      { role: "assistant", content: ["call a {}"] },
      { role: "tool", content: ["result a: file a"] },
    ]);
  });

  it("renders a tool item that answers no call as the user's text, never a tool message", async () => {
    const h = await harness(LAYOUTS.append);
    await turn(h.r, 1, stored({ text: "Done." }), await settledOk(h.r, 1, "1 failed"));
    expect(shape(await assembled(h))).toEqual([
      { role: "assistant", content: ["Done."] },
      { role: "user", content: ["1 failed"] },
    ]);
  });

  it("replays a malformed call with empty arguments and drops a redacted reasoning block", async () => {
    const h = await harness(LAYOUTS.append);
    await turn(h.r, 1, stored({ hidden: true }, { call: "a", args: '{"path":' }), [
      rejected("unparseable"),
    ]);
    const [model] = shape(await assembled(h));
    expect(model).toEqual({ role: "assistant", content: ["call a {}"] });
  });

  it("still pairs a turn whose stored response carries a credential placeholder", async () => {
    const h = await harness(LAYOUTS.append);
    const key = fakeCredential("anthropic-api-key", 7);
    await turn(h.r, 1, stored({ text: `Using ${key} now.` }, { call: "a" }), [
      ...(await settledOk(h.r, 1, "file a")),
    ]);
    const prepared = await prepareHistory((await h.r.fold()).transcript, h.r.store);
    await h.r.append(prepared.ok ? prepared.value.edits : []);
    const [model, tool] = shape(await assembled(h));
    expect(model?.content.at(-1)).toBe("call a {}");
    expect(model?.content[0]).toContain("[placeholder reason=credential_pattern");
    expect(tool).toEqual({ role: "tool", content: ["result a: file a"] });
  });

  it("applies a compaction over a span holding a rejected call and a denied settle", async () => {
    const r = await history("atat");
    await r.fixture([fx.requested(3, "main")]);
    await r.fixture([fx.completed(3, await r.text(stored({ call: "x" }, { call: "y" })))]);
    await r.fixture([rejected("unknown_tool"), outcome(9, { kind: "denied", tool: "read" })]);
    await history("atatat", undefined, r);
    const chain = chainOf(r);
    const obs = await observe(r);
    const need = must(
      chain.explicit(obs, {
        kind: "compact",
        reason: "manual",
        implicit: false,
        target: { fractionOfWindow: 0.25 },
      }),
    );
    const lineage = await r.events();
    const plan = must(chain.plan(obs, need, lineage));
    expect(plan.covered.filter((i) => i.answer).length).toBe(2);
    const done = must(await chain.finish(plan, { lineage }));
    expect(done.body.outcome).toBe("applied");
    await r.append([done.draft]);
    const span = done.body.handles[0];
    const text = span?.content ? await r.store.content(span.content as never) : undefined;
    expect(text?.state === "ok" && textOf(text.bytes)).toContain('"rejection":"unknown_tool"');
  });
});
