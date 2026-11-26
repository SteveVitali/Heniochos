import "./no-network.js";
// T82 AC3 (REQ-KRN-437): a server's elicitation request is refused with a typed reason and sampling is
// refused; roots are answered from the workspace manifest on a legacy connection and not otherwise; a
// modern `input_required` answer is never fulfilled by the library.
import { type McpConnection, connectServer } from "@heniochos/tools-mcp";
import { describe, expect, it } from "vitest";
import { prepared, stub, tool, world } from "./support.js";

const ASKING = [tool("roots"), tool("elicit"), tool("sample")];
/** What the stub got back for its request, from the call's text. */
async function answered(c: McpConnection, name: string): Promise<unknown> {
  const run = await c.execute(prepared(c, name), {} as never);
  expect(run.kind).toBe("result");
  const content = (run as unknown as { content: { text: string }[] }).content;
  return JSON.parse(content[0]?.text ?? "null") as unknown;
}

describe("input requests (AC3)", () => {
  it("refuses elicitation and sampling with typed reasons", async () => {
    const w = world();
    const c = (await connectServer(
      stub("asker", { initialize: "2025-11-25", tools: ASKING }),
      w.deps,
    )) as McpConnection;
    expect(await answered(c, "elicit")).toMatchObject({
      error: { code: -32601, data: { reason: "elicitation_unsupported" } },
    });
    expect(await answered(c, "sample")).toMatchObject({
      error: { code: -32601, data: { reason: "sampling_refused" } },
    });
    await c.close();
  });

  it("answers roots from the workspace manifest on a configured legacy connection", async () => {
    const w = world();
    const config = stub(
      "asker",
      { initialize: "2025-11-25", tools: ASKING },
      {
        protocol: "legacy",
        roots: ["/work/repo"],
      },
    );
    const c = (await connectServer(config, w.deps)) as McpConnection;
    expect(await answered(c, "roots")).toEqual({ roots: [{ uri: "file:///work/repo" }] });
    await c.close();
  });

  it("offers no roots on a connection not configured legacy, even one that fell back to legacy", async () => {
    const w = world();
    const config = stub(
      "asker",
      { initialize: "2025-11-25", tools: ASKING },
      { roots: ["/work/repo"] },
    );
    const c = (await connectServer(config, w.deps)) as McpConnection;
    expect(c.era).toBe("legacy");
    const init = w.frames.find((f) => (f.message as { method?: string }).method === "initialize");
    expect(
      (init?.message as unknown as { params: { capabilities: object } }).params.capabilities,
    ).toEqual({});
    expect(await answered(c, "roots")).toMatchObject({
      error: { code: -32601, data: { reason: "roots_unavailable" } },
    });
    await c.close();
  });

  it("never fulfils a modern input_required answer: it is a typed failure", async () => {
    const w = world();
    const c = (await connectServer(
      stub("modern", { discover: ["2026-07-28"], tools: [tool("ask")] }),
      w.deps,
    )) as McpConnection;
    expect(c.era).toBe("modern");
    const run = await c.execute(prepared(c, "ask"), {} as never);
    expect(run).toMatchObject({ kind: "error", errorClass: "execution_failed" });
    expect((run as { message: string }).message).toMatch(/^input_required_unsupported/u);
    await c.close();
  });
});
