// T45 AC5 and AC9 (REQ-KRN-318, REQ-KRN-333's other clause; INJ-09b at the fixture layer): a hand-rolled
// loop adopts the model part from its built packages in a fresh process, with only an in-memory record of
// the events it gets, and the module census of that process shows no ledger, kernel or composer module and
// no `ai` core package; the terminal carries typed usage with provenance and a typed cost. The kit's S2
// runs the same adoption on testkit's bare loop; CI-11a's probe and arch-901 repeat the census over the
// built workspace, and LV-09 (T118) runs it live from the packed tarballs.
import "./no-network.js";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

const DIR = fileURLToPath(new URL("..", import.meta.url));
// The child: record every module loaded, block the network, adopt `model` with the AI SDK backend over a replay, keep events in memory.
const CHILD = `
import { registerHooks } from "node:module";
const loaded = [];
registerHooks({ load: (url, context, next) => (loaded.push(url), next(url, context)) });
globalThis.fetch = async () => { throw new Error("network blocked"); };
const { EXCHANGE_FORMAT, createModelClient, effectiveCost, eventChunks, priceTableDigest, replayExchanges } = await import("@heniochos/model");
const { createAiSdkBackend } = await import("./dist/index.js");
const events = (list) => eventChunks(list.map((data) => ({ event: data.type, data })));
const chunks = events([{ type: "message_start", message: { id: "m", model: "test-model-alpha", usage: { input_tokens: 9, output_tokens: 1 } } }, { type: "content_block_start", index: 0, content_block: { type: "text", text: "" } }, { type: "content_block_delta", index: 0, delta: { type: "text_delta", text: "ok" } }, { type: "content_block_stop", index: 0 }, { type: "message_delta", delta: { stop_reason: "end_turn" }, usage: { output_tokens: 2 } }, { type: "message_stop" }]);
const replay = replayExchanges([{ format: EXCHANGE_FORMAT, dialect: "anthropic-messages", provenance: { kind: "synthetic", basis: "test" }, request: { method: "POST", path: "/v1/messages", headers: {} }, response: { status: 200, headers: { "content-type": "text/event-stream" }, chunks } }]);
const scope = { deployment: "d", tenant: "t", store: "s", storeEpoch: 0 }; const run = { scope, run: "run-1" }; const rec = { stream: { kind: "run", ref: run }, seq: 1, hash: "sha256:" + "1".repeat(64) };
const client = createModelClient({ endpoint: { id: "anthropic", class: "provider", baseUrl: "https://provider.test" }, backend: createAiSdkBackend(), prices: { entries: [], digest: priceTableDigest([]) } }, { fetch: replay.fetch, identify: () => ({ run, charge: { scope, id: "c" }, observation: rec, enforcement: rec, observer: "test" }) });
const sink = [];
for await (const e of client.stream({ call: 1, attempt: 1, purpose: "main", model: { endpoint: "anthropic", model: "test-model-alpha" }, system: [], messages: [{ role: "user", content: [{ type: "text", text: "hi" }] }], output: { maxTokens: 16 } }, { capture: { requestBody: "digest", raw: false }, credentials: { kind: "direct", mode: "standalone", source: { resolve: async () => new TextEncoder().encode("test-only-not-a-key") } } })) sink.push(e);
const t = sink.at(-1);
process.stdout.write(JSON.stringify({ loaded, terminal: t.type, input: t.usage.input.uncached, output: t.usage.output.total, cost: effectiveCost(t.cost) }));
`;

describe("standalone adoption with an in-memory sink (AC5, AC9; REQ-KRN-318)", () => {
  it("loads no ledger, kernel or composer module and no ai core package, and returns typed usage and cost", () => {
    const r = spawnSync(process.execPath, ["--input-type=module", "-e", CHILD], {
      cwd: DIR,
      encoding: "utf8",
      timeout: 60_000,
    });
    expect(r.status, r.stderr).toBe(0);
    const out = JSON.parse(r.stdout) as {
      loaded: string[];
      terminal: string;
      input: { state: string; basis?: string; value?: string };
      output: { state: string; basis?: string; value?: string };
      cost: { state: string };
    };
    expect(
      out.loaded.some((u) => u.includes("/packages/model-aisdk/dist/")) &&
        out.loaded.some((u) => u.includes("/packages/model/dist/")) &&
        out.loaded.some((u) => u.includes("@ai-sdk+anthropic@4.0.81")),
    ).toBe(true);
    expect(
      out.loaded.filter((u) =>
        /\/packages\/(ledger|kernel|compose|server|sdk)\/|\/node_modules\/(\.pnpm\/)?ai[@/]|node:(async_hooks|diagnostics_channel)/u.test(
          u,
        ),
      ),
    ).toEqual([]);
    expect([out.terminal, out.input, out.output.state, out.output.basis, out.output.value]).toEqual(
      [
        "finish",
        expect.objectContaining({ state: "known", basis: "reported", value: "9" }),
        "known",
        "reported",
        "2",
      ],
    );
    expect(["unpriced", "priced", "free"]).toContain(out.cost.state);
  });
});
