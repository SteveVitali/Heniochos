import "./no-network.js";
// T82 AC2 (REQ-KRN-435, -436): a list-change notification between two model requests refreshes the
// cache and records a new surface before the second request; a changed summary is appended and the
// earlier one kept; a cache keyed by another credential identity is not reused; a broken stream
// re-issues a pure, observe or naturally idempotent call once and settles any other class `unknown`.
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import type { ToolsSurfaceRecordedBody } from "@heniochos/contracts/model";
import { compileSurface, createToolRegistry, dispatch, recordSurface } from "@heniochos/tools";
import {
  type McpConnection,
  type McpServerConfig,
  connectServer,
  mappingDigest,
} from "@heniochos/tools-mcp";
import { describe, expect, it } from "vitest";
import { CAPS, prepared, stub, tempDir, tool, world } from "./support.js";

const LEGACY = { initialize: "2025-11-25", listChanged: true, tools: [tool("echo"), tool("flip")] };
const surfaceOf = (c: McpConnection) => {
  const registry = createToolRegistry([c.source()]);
  const s = registry.ok
    ? compileSurface({
        registry: registry.value,
        toolset: "all",
        profileRules: [],
        capabilities: CAPS,
        hydrated: [],
        config: {},
      })
    : undefined;
  if (!s?.ok) {
    throw new Error("the surface was refused");
  }
  return s.value;
};
const calls = (state: string, name: string) =>
  existsSync(join(state, `${name}.calls`))
    ? readFileSync(join(state, `${name}.calls`), "utf8").length
    : 0;

describe("lists, surfaces and summaries (AC2)", () => {
  it("a list change between two model requests records a new surface before the second, appending the summary", async () => {
    const w = world();
    const c = (await connectServer(stub("fs", LEGACY), w.deps)) as McpConnection;
    const first = surfaceOf(c);
    const recorded = recordSurface(undefined, first)?.payload as ToolsSurfaceRecordedBody;
    expect(recorded.reason).toBe("initial");
    // The model's first request runs a call that changes the list.
    expect(await c.execute(prepared(c, "flip"), {} as never)).toMatchObject({ kind: "result" });
    await expect.poll(() => c.stale()).toBe(true);
    // Before the second request: refresh, then the surface differs and is recorded again.
    expect(await c.refresh()).toBe(true);
    const second = surfaceOf(c);
    const again = recordSurface(recorded, second)?.payload as ToolsSurfaceRecordedBody;
    expect(again.reason).toBe("list_changed");
    expect(again.surface).not.toBe(recorded.surface);
    expect(w.methods().filter((m) => m === "tools/list")).toHaveLength(2);
    // The earlier summary stays in the declaration; the changed one is appended for the model.
    const echo = c.source().tools.find((t) => t.id === "mcp:fs:echo");
    expect(echo?.model.description).toBe("the echo tool");
    expect(c.summaries).toEqual([{ tool: "echo", summary: "echoes, changed" }]);
    expect(await c.refresh()).toBe(false);
    expect(c.summaries).toHaveLength(1);
    await c.close();
  });

  it("caches a list per server and credential identity, for its time to live", async () => {
    const w = world();
    const at = (identity: string) =>
      stub("fs", LEGACY, { credentialIdentity: identity, listTtlMs: 5_000 });
    const a = (await connectServer(at("alice"), w.deps)) as McpConnection;
    const b = (await connectServer(at("alice"), w.deps)) as McpConnection;
    expect(w.methods().filter((m) => m === "tools/list")).toHaveLength(1);
    const other = (await connectServer(at("bob"), w.deps)) as McpConnection;
    expect(w.methods().filter((m) => m === "tools/list")).toHaveLength(2);
    expect(a.stale()).toBe(false);
    w.advance(5_000);
    expect(a.stale()).toBe(true);
    expect(await a.refresh()).toBe(false);
    expect(w.methods().filter((m) => m === "tools/list")).toHaveLength(3);
    await Promise.all([a, b, other].map((x) => x.close()));
  });

  it("the modern era's list states its own time to live, which bounds the cache", async () => {
    const w = world();
    const modern = { discover: ["2026-07-28"], ttlMs: 1_000, tools: [tool("echo")] };
    const c = (await connectServer(stub("fs", modern), w.deps)) as McpConnection;
    w.advance(999);
    expect(c.stale()).toBe(false);
    w.advance(1);
    expect(c.stale()).toBe(true);
    await c.close();
  });
});

describe("a broken response stream (AC2)", () => {
  const breaking = (state: string, annotations?: Record<string, boolean>) =>
    stub("fs", {
      initialize: "2025-11-25",
      state,
      tools: [tool("break", annotations ? { annotations } : {})],
    });

  it("settles an irreversible call unknown, with no re-issue", async () => {
    const state = tempDir();
    const w = world();
    const c = (await connectServer(breaking(state), w.deps)) as McpConnection;
    const settled: unknown[] = [];
    const record = await dispatch(prepared(c, "break"), {
      decide: { decide: async () => ({ verdict: "permit" }) as never },
      context: async () => ({}) as never,
      refs: async () => ({}) as never,
      approve: async () => "cancelled",
      reject: async () => undefined,
      effects: { begin: async () => undefined, settle: async (_e, o) => void settled.push(o) },
      execute: c.execute,
      content: async () => ({}) as never,
    });
    expect(record.outcome).toEqual({ kind: "unknown", tool: "mcp:fs:break" });
    expect(settled).toEqual([record.outcome]);
    expect(record.text).toMatch(/outcome is unknown and it is not re-sent/u);
    expect(calls(state, "break")).toBe(1);
    expect(w.child.started).toHaveLength(1);
  });

  it("re-issues an observe call once, on a restarted server", async () => {
    const state = tempDir();
    const w = world();
    const annotations = { readOnlyHint: true };
    const mapping = { server: "fs", tools: [{ name: "break", annotations }] };
    const record = { state: "admitted", admission: "adm-1", mcp: mappingDigest(mapping) };
    const deps = { ...w.deps, admissions: { current: async () => record as never } };
    const base = breaking(state, annotations);
    const binaryDigest = `sha256:${"b".repeat(64)}`;
    const config = {
      ...base,
      mapping,
      transport: { ...base.transport, binaryDigest },
    } as McpServerConfig;
    const c = (await connectServer(config, deps)) as McpConnection;
    expect(await c.execute(prepared(c, "break"), {} as never)).toMatchObject({ kind: "result" });
    expect(calls(state, "break")).toBe(2);
    expect(w.child.started).toHaveLength(2);
    await c.close();
  });
});
