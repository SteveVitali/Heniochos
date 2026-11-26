import "./no-network.js";
// T82 AC1 and AC6 (OBS-003; REQ-ARCH-1103, REQ-KRN-433, -434, -441, REQ-POS-419, -616): negotiation
// against stdio stubs offering 2026-07-28, each accepted older revision and only an unaccepted one,
// with the revision recorded per server and on every MCP tool; `protocol` modes; the required-server
// refusal and the optional drop; and the HTTP and HTTP+SSE refusals before anything starts.
import { createToolRegistry } from "@heniochos/tools";
import {
  ACCEPTED_REVISIONS,
  LEGACY_REVISIONS,
  type McpConnection,
  connectServer,
  mcpToolbox,
} from "@heniochos/tools-mcp";
import { SUPPORTED_PROTOCOL_VERSIONS } from "@modelcontextprotocol/client";
import { describe, expect, it } from "vitest";
import { stub, tool, world } from "./support.js";

const MODERN = { discover: ["2026-07-28"], tools: [tool("echo")] };
const legacy = (revision: string) => ({ initialize: revision, tools: [tool("echo")] });
const connected = (r: unknown): McpConnection => {
  expect((r as { kind: string }).kind).toBe("connected");
  return r as McpConnection;
};

describe("revision negotiation (AC1)", () => {
  it("probes server/discover first and selects 2026-07-28 on the modern era", async () => {
    const w = world();
    const c = connected(await connectServer(stub("modern", MODERN), w.deps));
    expect(w.methods()[0]).toBe("server/discover");
    expect(w.methods()).not.toContain("initialize");
    expect([c.era, c.revision]).toEqual(["modern", "2026-07-28"]);
    expect(w.payload("tools.mcp.connected")).toMatchObject({
      server: "modern",
      transport: "stdio",
      era: "modern",
      revision: "2026-07-28",
    });
    await c.close();
  });

  it.each(LEGACY_REVISIONS)(
    "falls back to the initialize handshake for a server on %s",
    async (rev) => {
      const w = world();
      const c = connected(await connectServer(stub("old", legacy(rev)), w.deps));
      expect(w.methods().slice(0, 2)).toEqual(["server/discover", "initialize"]);
      expect([c.era, c.revision]).toEqual(["legacy", rev]);
      expect(w.payload("tools.mcp.connected")).toMatchObject({ era: "legacy", revision: rev });
      await c.close();
    },
  );

  it("records the negotiated revision on every MCP tool, so every effect intent and surface carries it", async () => {
    const w = world();
    const c = connected(await connectServer(stub("old", legacy("2025-06-18")), w.deps));
    const reg = createToolRegistry([c.source()]);
    expect(reg.ok).toBe(true);
    const tools = reg.ok ? reg.value.tools : [];
    expect(tools.map((t) => [t.definition.id, t.definition.version])).toEqual([
      ["mcp:old:echo", "0.0.0-2025-06-18"],
    ]);
    expect(tools[0]?.definition.provenance).toMatchObject({ kind: "mcp", revision: "2025-06-18" });
    await c.close();
  });

  it("refuses a server offering only an unaccepted revision, naming what each side offered", async () => {
    const w = world();
    const r = await connectServer(
      stub("future", { discover: ["2099-01-01"], initialize: "2024-10-07", tools: [] }),
      w.deps,
    );
    expect(r).toMatchObject({ kind: "refused", refusal: { code: "no_common_revision" } });
    expect(w.kinds()).toEqual(["tools.mcp.refused"]);
    const body = w.payload("tools.mcp.refused");
    expect(body.offered).toEqual([...ACCEPTED_REVISIONS]);
    expect(body.supported).toEqual(expect.arrayContaining(["2099-01-01", "2024-10-07"]));
    expect(body.code).toBe("no_common_revision");
  });

  it("is unchanged when the library's default revision constant is changed in this module", async () => {
    const saved = [...SUPPORTED_PROTOCOL_VERSIONS];
    SUPPORTED_PROTOCOL_VERSIONS.splice(0, SUPPORTED_PROTOCOL_VERSIONS.length, "2024-10-07");
    try {
      const results = [];
      for (const s of [stub("modern", MODERN), stub("old", legacy("2025-06-18"))]) {
        const c = connected(await connectServer(s, world().deps));
        results.push(c.revision);
        await c.close();
      }
      expect(results).toEqual(["2026-07-28", "2025-06-18"]);
    } finally {
      SUPPORTED_PROTOCOL_VERSIONS.splice(0, SUPPORTED_PROTOCOL_VERSIONS.length, ...saved);
    }
  });
});

describe("protocol modes and required servers (AC1)", () => {
  it("legacy runs the initialize handshake with no probe and records legacy", async () => {
    const w = world();
    const both = { discover: ["2026-07-28"], initialize: "2025-11-25", tools: [tool("echo")] };
    const c = connected(await connectServer(stub("dual", both, { protocol: "legacy" }), w.deps));
    expect(w.methods()).not.toContain("server/discover");
    expect([c.era, c.revision]).toEqual(["legacy", "2025-11-25"]);
    expect(w.payload("tools.mcp.connected")).toMatchObject({
      era: "legacy",
      revision: "2025-11-25",
    });
    await c.close();
  });

  it("a pinned 2026-07-28 server with no modern revision is refused, never fallen back", async () => {
    const w = world();
    const r = await connectServer(
      stub("pinned", legacy("2025-11-25"), { protocol: "2026-07-28" }),
      w.deps,
    );
    expect(r).toMatchObject({ kind: "refused", refusal: { code: "no_common_revision" } });
    expect(w.methods()).not.toContain("initialize");
    expect(w.payload("tools.mcp.refused").offered).toEqual(["2026-07-28"]);
  });

  it("a required server whose negotiation fails refuses the run with unsupported_requirement", async () => {
    const w = world();
    const box = await mcpToolbox(
      [stub("modern", MODERN), stub("none", { tools: [] }, { required: true })],
      w.deps,
    );
    expect(box).toMatchObject({
      kind: "refused",
      reason: "unsupported_requirement",
      server: "none",
      cause: { code: "connect_failed" },
    });
  });

  it("an optional server with no overlap is dropped and the run proceeds", async () => {
    const w = world();
    const box = await mcpToolbox(
      [stub("modern", MODERN), stub("future", { discover: ["2099-01-01"], tools: [] })],
      w.deps,
    );
    expect(box.kind).toBe("ready");
    if (box.kind === "ready") {
      expect(box.connections.map((c) => c.server)).toEqual(["modern"]);
      expect(box.dropped.map((d) => [d.server, d.refusal.code])).toEqual([
        ["future", "no_common_revision"],
      ]);
      await Promise.all(box.connections.map((c) => c.close()));
    }
    expect(w.kinds()).toEqual(["tools.mcp.connected", "tools.mcp.refused"]);
  });
});

describe("HTTP MCP servers at C0 (AC6, A-16)", () => {
  it.each([
    ["http", "feature_unavailable"],
    ["sse", "transport_unsupported"],
  ] as const)("a %s server is refused with %s before anything starts", async (kind, code) => {
    const w = world();
    const r = await connectServer(
      { id: "remote", transport: { kind, url: "https://mcp.invalid/" } },
      w.deps,
    );
    expect(r).toMatchObject({ kind: "refused", refusal: { code } });
    expect(w.child.started).toEqual([]);
    expect(w.frames).toEqual([]);
    expect(w.payload("tools.mcp.refused")).toEqual({
      server: "remote",
      transport: "http",
      offered: [],
      supported: [],
      code,
    });
  });
});
