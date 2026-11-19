// T44 AC5 at the fixture layer (REQ-KRN-316). A seeded fake credential, built at run time by the T3
// convention (`fakeCredential`; no committed file holds a credential-shaped string), is used as a
// direct handle through a run of calls, one of whose provider error bodies echoes it. A byte scan of
// everything the run outputs (events, records and their artifacts, stored content, the recorder's
// exchanges and the request bodies) finds neither the value nor any credential shape. A static check
// holds that no source loads a login flow or sets a header beyond the declared ones.
import "./no-network.js";
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { fakeCredential, findCredentials } from "@heniochos/contracts";
import {
  type RecordedExchange,
  createModelClient,
  recordExchanges,
  replayExchanges,
} from "@heniochos/model";
import { ANTHROPIC_WIRE } from "@heniochos/model/wire";
import { describe, expect, it } from "vitest";
import {
  MODEL_ID,
  REASONING,
  TEXT,
  TOOL,
  directHandle,
  memoryContent,
  request,
  unanswered,
} from "./fixtures/exchanges.fixture.js";
import { AT } from "./fixtures/model.fixture.js";
import { CALL, collect, config, deps, recordsOf } from "./support.js";

const SRC = join(import.meta.dirname, "..", "src");

describe("credentials never leave their handle (AC5; REQ-KRN-316)", () => {
  it("a seeded fake credential appears in no request body, event, record, artifact, stored content or recording", async () => {
    const secret = fakeCredential("anthropic-api-key", 44);
    const content = memoryContent();
    const echo = unanswered(401, "authentication_error", `invalid x-api-key ${secret}`);
    const recordings: RecordedExchange[] = [];
    const source = replayExchanges([TEXT, TOOL, REASONING, echo]);
    const fetch = recordExchanges(source.fetch, {
      dialect: "anthropic-messages",
      model: MODEL_ID,
      now: () => AT,
      onExchange: (x) => recordings.push(x),
    });
    const client = createModelClient(config(), deps(fetch, { content }));
    const call = {
      capture: { requestBody: "digest+artifact" as const, raw: true },
      credentials: directHandle(secret),
    };
    const outputs: unknown[] = [];
    for (let n = 1; n <= 4; n++) {
      const req = request({
        call: n as never,
        ...(n === 3 ? { reasoning: { mode: "effort", effort: "high", display: "summary" } } : {}),
      });
      const events = await collect(client.stream(req, call));
      outputs.push(events, recordsOf(events, req, "direct"));
    }
    await new Promise((r) => setTimeout(r, 0));
    expect(recordings.length).toBe(4);
    expect(source.received.map((r) => r.credentialHeaders)).toEqual([
      ["x-api-key"],
      ["x-api-key"],
      ["x-api-key"],
      ["x-api-key"],
    ]);
    const stored = [...content.items.values()].map((b) => new TextDecoder().decode(b));
    expect(stored.some((s) => s.includes("[credential]"))).toBe(true); // the echoed error body, stored redacted
    const bodies = source.received.map((r) => new TextDecoder().decode(r.body));
    const scanned = JSON.stringify([outputs, stored, recordings, bodies]);
    expect(scanned.includes(secret)).toBe(false);
    expect(findCredentials(scanned)).toEqual([]);
    expect(JSON.stringify(outputs).includes(`"credentialMode":"direct"`)).toBe(true);
  });

  it("no source loads a login flow or sends a header beyond the dialect's declared ones and the credential slot (static)", () => {
    const files = readdirSync(SRC).filter((f) => f.endsWith(".ts"));
    for (const f of files) {
      const text = readFileSync(join(SRC, f), "utf8");
      const imports = [...text.matchAll(/^import[^;]*?from\s+"([^"]+)"/gmu)].map((m) => m[1]);
      expect(
        imports.every(
          (m) =>
            m === "node:crypto" || m?.startsWith("@heniochos/contracts") || m?.startsWith("./"),
        ),
        f,
      ).toBe(true);
      expect(
        /oauth|login|subscription|refresh[_-]?token|user-agent/iu.test(
          text.replace(/\/\/.*$|\/\*[\s\S]*?\*\//gmu, ""),
        ),
        f,
      ).toBe(false);
    }
    expect([...Object.keys(ANTHROPIC_WIRE.headers), ANTHROPIC_WIRE.credentialSlot].sort()).toEqual([
      "anthropic-version",
      "content-type",
      "x-api-key",
    ]);
    const wire = readFileSync(join(SRC, "wire.ts"), "utf8");
    expect([...wire.matchAll(/headers:\s*\{\s*\.\.\.ANTHROPIC_WIRE\.headers\s*\}/gu)].length).toBe(
      1,
    );
  });
});
