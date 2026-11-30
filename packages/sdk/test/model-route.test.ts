import "./no-network.js";
// T94b AC6 (deliverable 6; D-T59-5's brokered-handle clause for the sdk model route, T94b ruling 0,
// item 3; REQ-SEC-440; REQ-DX-110 as a part; ADR-299), over the real sidecar, `replayExchanges` and
// a fake key the orchestrator imports at start-up.
// - **The route.** The model placement loads the Anthropic Messages preset, and with no policy loaded
//   it has no route base. Its minted credentials give the brokered handle, and the run's client of the
//   `anthropic-messages` dialect over model-aisdk's backend sends its call under the placement's
//   route base, with the placeholder in the key's slot and no key value, whatever handle the caller
//   passed. The handle the route gives the kernel, whose `model.call.requested` records its kind, is
//   `brokered`. (The client's gate refusing a destination outside the base is `model`'s test.)
// - **The scans.** No `sdk` source builds a `direct` handle or reaches an ambient `fetch`, and none
//   commits a real model id; a mutant of each fails.
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { type RunRef, fakeCredential } from "@heniochos/contracts";
import type { ModelEvent } from "@heniochos/contracts/model";
import type { EventDraft } from "@heniochos/contracts/run";
import { EGRESS_PRESET_IDS, PLACEHOLDER_PATTERN, compileBindings } from "@heniochos/egress";
import {
  EXCHANGE_FORMAT,
  type RecordedExchange,
  eventChunks,
  replayExchanges,
} from "@heniochos/model";
import { MODEL_ROUTE, modelRoutePolicy } from "@heniochos/sdk";
import ts from "typescript";
import { describe, expect, it } from "vitest";
import { PROFILE, SCOPE, compose, world } from "./live-support.js";

const KEY = fakeCredential("anthropic-api-key", 194);
const NAME = "FIXTURE_PROVIDER_KEY";
const PLACEMENT = "model-t94b";
const RUN = { scope: SCOPE, run: "run-t94b" } as RunRef;
const H = (c: string) => `sha256:${c.repeat(64)}` as const;
const REF = (seq: number) => ({ stream: { kind: "run", ref: RUN }, seq, hash: H(String(seq)) });
const IDENTIFY = () =>
  ({
    run: RUN,
    charge: { scope: SCOPE, id: "charge-1" },
    observation: REF(2),
    enforcement: REF(1),
    observer: "sdk.t94b",
  }) as never;
const CONTENT = { origin: SCOPE, digest: `hmac-sha256:${"1".repeat(64)}` } as never;
/** One synthetic Messages exchange answering "Hello", at `path` (T45's fixture events). */
function exchange(path: string): RecordedExchange {
  const events = [
    {
      type: "message_start",
      message: {
        id: "msg-t94b-1",
        model: "fixture-model-snapshot",
        usage: {
          input_tokens: 3,
          cache_read_input_tokens: 0,
          cache_creation_input_tokens: 0,
          output_tokens: 1,
        },
      },
    },
    { type: "content_block_start", index: 0, content_block: { type: "text", text: "" } },
    { type: "content_block_delta", index: 0, delta: { type: "text_delta", text: "Hello" } },
    { type: "content_block_stop", index: 0 },
    { type: "message_delta", delta: { stop_reason: "end_turn" }, usage: { output_tokens: 2 } },
    { type: "message_stop" },
  ];
  return {
    format: EXCHANGE_FORMAT,
    dialect: "anthropic-messages",
    provenance: { kind: "synthetic", basis: "hand-built from T45's fixture events (T94b)" },
    request: { method: "POST", path, headers: {} },
    response: {
      status: 200,
      headers: { "content-type": "text/event-stream" },
      chunks: eventChunks(events.map((data) => ({ event: data.type, data }))),
    },
  } as RecordedExchange;
}

describe("the model route on a brokered handle (AC6)", () => {
  it("loads the preset, sends under the route base with the placeholder only, and gives the kernel a brokered handle", async () => {
    const w = world("route");
    w.env[NAME] = KEY;
    const sent: { url: string; slot: string | null }[] = [];
    let replay = replayExchanges([]);
    const transport = (async (input: string | URL | Request, init?: RequestInit) => {
      const url = input instanceof Request ? input.url : input instanceof URL ? input.href : input;
      sent.push({ url, slot: new Headers(init?.headers).get("x-api-key") });
      return replay.fetch(input, init);
    }) as typeof fetch;
    const c = compose(w, { importedSecrets: [NAME] }, transport);
    expect((await c.start(PROFILE)).kind).toBe("started");
    const drafts: EventDraft[] = [];
    const broker = await c.egress(
      {},
      {
        append: (d) => Promise.resolve(void drafts.push(...d)),
        keyed: () => Promise.resolve(`hmac-sha256:${"0".repeat(64)}` as const),
        content: () => Promise.resolve(CONTENT),
      },
    );
    if (!broker.ok) {
      throw new Error(broker.error.code);
    }
    const handle = broker.value;
    expect(handle.routeBase(PLACEMENT, MODEL_ROUTE)).toMatchObject({ ok: false });

    const policy = modelRoutePolicy(PLACEMENT, H("a"));
    if (!policy.ok) {
      throw new Error(policy.error.code);
    }
    const grant = {
      id: "grant-1",
      secret: { name: NAME, class: "provider-key" },
      destination: ["api.anthropic.com:443"],
      exposure: "header",
    } as const;
    const compiled = compileBindings([grant], policy.value);
    if (!compiled.ok) {
      throw new Error(compiled.error.code);
    }
    expect((await handle.load({ id: PLACEMENT }, compiled.value.policy)).ok).toBe(true);
    const loaded = drafts.find((d) => d.kind === "egress.policy.loaded")?.payload as {
      presets: readonly { id: string }[];
    };
    expect(loaded.presets.map((p) => p.id)).toEqual([EGRESS_PRESET_IDS.anthropicMessages]);
    expect((await handle.bind(compiled.value.bindings)).ok).toBe(true);
    const minted = await handle.mint({
      id: PLACEMENT,
      run: RUN,
      expiresAt: "2999-01-01T00:00:00.000Z",
    });
    if (!minted.ok) {
      throw new Error(minted.error.code);
    }
    const base = handle.routeBase(PLACEMENT, MODEL_ROUTE);
    const route = c.model({
      endpoint: "fixture-endpoint",
      credentials: minted.value,
      identify: IDENTIFY,
    });
    if (!route.ok || !base.ok) {
      throw new Error("no route");
    }
    expect(route.value.credentials).toMatchObject({ kind: "brokered", baseUrl: base.value });

    replay = replayExchanges([exchange(`${new URL(base.value).pathname}/v1/messages`)]);
    const events: ModelEvent[] = [];
    const call = {
      capture: { requestBody: "digest", raw: false },
      // A caller's other handle is not the one the route sends with.
      credentials: {
        kind: "direct",
        mode: "standalone",
        source: { resolve: () => Promise.reject(new Error("unused")) },
      },
    } as const;
    const request = {
      call: 1,
      attempt: 1,
      purpose: "main",
      model: { endpoint: "fixture-endpoint", model: "fixture-model" },
      system: [{ type: "text", text: "You are a test." }],
      messages: [{ role: "user", content: [{ type: "text", text: "Say hello." }] }],
      output: { maxTokens: 16 },
    } as never;
    for await (const e of route.value.client.stream(request, call)) {
      events.push(e);
    }
    const start = events.find((e) => e.type === "start");
    expect([start?.type === "start" && start.dialect, events.at(-1)?.type]).toEqual([
      "anthropic-messages",
      "finish",
    ]);
    expect(start?.type === "start" && start.adapter.kind).toMatch(/model-aisdk/u);
    expect(replay.mismatches).toEqual([]);
    expect(sent).toHaveLength(1);
    expect(sent[0]?.url).toBe(`${base.value}/v1/messages`);
    expect(sent[0]?.slot).toMatch(new RegExp(PLACEHOLDER_PATTERN, "u"));
    expect(JSON.stringify([sent, replay.received]).includes(KEY)).toBe(false);
    await handle.close();
  });

  it("refuses minted credentials that carry no model route", () => {
    const c = compose(world("no-route"));
    const credentials = {
      placement: PLACEMENT,
      run: RUN,
      routeToken: "token",
      routes: {},
      env: {},
      expiresAt: "2999-01-01T00:00:00.000Z",
    } as never;
    expect(
      c.model({ endpoint: "fixture-endpoint", credentials, identify: IDENTIFY }),
    ).toMatchObject({
      ok: false,
      error: { code: "config_invalid", path: ["route"] },
    });
  });
});

// The scans over sdk's source.
const SRC = fileURLToPath(new URL("../src", import.meta.url));
const files = (dir: string): string[] =>
  readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
    e.isDirectory() ? files(join(dir, e.name)) : e.name.endsWith(".ts") ? [join(dir, e.name)] : [],
  );
/** Each `direct` handle built, ambient `fetch` reached or real model name written in `text`. */
function routeFindings(file: string, text: string): string[] {
  const out: string[] = [];
  const visit = (node: ts.Node): void => {
    if (ts.isStringLiteralLike(node) && node.text === "direct") {
      out.push("direct handle");
    }
    if (ts.isStringLiteralLike(node) && /claude|haiku|sonnet|opus/iu.test(node.text)) {
      out.push("model name");
    }
    const p = node.parent;
    const ambient =
      ts.isIdentifier(node) &&
      node.text === "fetch" &&
      ((ts.isCallExpression(p) && p.expression === node) ||
        ts.isShorthandPropertyAssignment(p) ||
        (ts.isPropertyAccessExpression(p) &&
          p.name === node &&
          ts.isIdentifier(p.expression) &&
          ["globalThis", "window", "self"].includes(p.expression.text)) ||
        (ts.isVariableDeclaration(p) && p.initializer === node) ||
        (ts.isPropertyAssignment(p) && p.initializer === node));
    if (ambient) {
      out.push("ambient fetch");
    }
    ts.forEachChild(node, visit);
  };
  visit(ts.createSourceFile(file, text, ts.ScriptTarget.Latest, true));
  return out;
}

describe("the model route's scans (AC6)", () => {
  it("finds no direct handle, no ambient fetch and no real model name in sdk's source", () => {
    const all = files(SRC);
    expect(all.length).toBeGreaterThan(10);
    expect(all.flatMap((f) => routeFindings(f, readFileSync(f, "utf8")))).toEqual([]);
  });

  it("fails on a direct handle, an ambient fetch and a real model name put into the model route", () => {
    const file = join(SRC, "defaults/model-route.ts");
    const text = readFileSync(file, "utf8");
    for (const [line, finding] of [
      ['export const d = { kind: "direct", mode: "standalone" };', "direct handle"],
      ['export const f = () => fetch("https://api.anthropic.com/v1/messages");', "ambient fetch"],
      ["export const g = globalThis.fetch;", "ambient fetch"],
      ['export const m = "claude-haiku-5-5";', "model name"],
    ] as const) {
      expect(routeFindings(file, `${text}\n${line}\n`)).toContain(finding);
    }
  });
});
