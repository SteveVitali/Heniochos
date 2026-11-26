import "./no-network.js";
// T82 AC5, its in-client clauses at fixture layer over the stand-in (REQ-SEC-300, REQ-SEC-338,
// REQ-KRN-441; ruling 1: the real-sandbox clauses are T82a's): the server starts only through the
// placement's seam, with exactly the allowlisted names and the broker's credential routes; a start the
// sandbox refuses refuses the server; no protected root is a working directory or root; a secret never
// rides the environment, the arguments or a frame; and a tool with invalid header annotations is
// excluded on its own.
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fakeCredential, refusal } from "@heniochos/contracts";
import {
  type McpConnection,
  type McpServerConfig,
  connectServer,
  headerAnnotationIssue,
  mcpToolbox,
} from "@heniochos/tools-mcp";
import { describe, expect, it } from "vitest";
import { stub, tempDir, tool, world } from "./support.js";

const LEGACY = { initialize: "2025-11-25", tools: [tool("echo")] };
const SECRET = fakeCredential("anthropic-api-key", 82);
const PLACEHOLDER = "heniochos-ph-aaaaaaaaaaaaaaaaaaaaaaaaaa";
const CREDENTIALS = {
  run: { store: "st-1", run: "run-1" },
  placement: "pl-mcp",
  expiresAt: "2026-12-01T00:00:00.000Z",
  routeToken: "rt-1",
  routes: {
    svc: { baseUrl: "http://127.0.0.1:9/svc", placeholderHeaders: { "x-api-key": PLACEHOLDER } },
  },
  env: { STUB_API_KEY: PLACEHOLDER, STUB_API_URL: "http://127.0.0.1:9/svc" },
} as never;
const header = (name: string, type: string) => ({
  type: "object",
  properties: { v: { type, "x-mcp-header": name } },
});

describe("the placement's environment and secrets (AC5, in-client)", () => {
  it("starts the server with only the allowlisted names and the broker's routes, and no secret anywhere", async () => {
    const state = tempDir();
    writeFileSync(join(state, "env-names"), "");
    const w = world({ credentials: CREDENTIALS });
    const c = (await connectServer(stub("svc", { ...LEGACY, state }), w.deps)) as McpConnection;
    const request = w.child.started[0]?.request;
    expect(request?.environment).toEqual({
      allowlist: { STUB_MODE: "test" },
      exposures: [],
      credentials: CREDENTIALS,
    });
    // macOS adds its text-encoding variable to every process it launches; it is no ambient credential.
    const names = (JSON.parse(readFileSync(join(state, "env-names"), "utf8")) as string[]).filter(
      (n) => n !== "__CF_USER_TEXT_ENCODING",
    );
    expect(names).toEqual(["STUB_API_KEY", "STUB_API_URL", "STUB_MODE"]);
    // The protocol, the records and the request carry neither key material nor a protected root.
    const seen = JSON.stringify([w.frames, w.drafts, w.child.started]);
    expect(seen).not.toContain(SECRET);
    expect(seen).not.toContain("/fake/keystore");
    await c.close();
  });

  it.each([
    [
      "a secret reference in the environment",
      { env: { KEY: { name: "API", class: "api-key" } as never } },
    ],
    [
      "a secret reference among the arguments",
      { args: [{ name: "API", class: "api-key" } as never] },
    ],
  ])("refuses %s, starting nothing", async (_label, over) => {
    const w = world();
    const base = stub("svc", LEGACY);
    const config = { ...base, transport: { ...base.transport, ...over } } as McpServerConfig;
    expect(await connectServer(config, w.deps)).toMatchObject({
      refusal: { code: "secret_export_refused" },
    });
    expect(w.child.started).toEqual([]);
  });

  it("refuses a protected root as a working directory or root, and an allowlist that shadows a route", async () => {
    const w = world({ credentials: CREDENTIALS });
    const base = stub("svc", LEGACY);
    const cases: [McpServerConfig, string][] = [
      [
        { ...base, transport: { ...base.transport, cwd: "/fake/keystore/sub" } } as McpServerConfig,
        "credential_path_forbidden",
      ],
      [{ ...base, roots: ["/fake/custody"] }, "credential_path_forbidden"],
      [stub("svc", LEGACY, {}, { STUB_API_KEY: "plain" }), "env_name_conflict"],
    ];
    for (const [config, code] of cases) {
      expect(await connectServer(config, w.deps)).toMatchObject({ refusal: { code } });
    }
    expect(w.child.started).toEqual([]);
  });

  it("a start the sandbox cannot enforce refuses the server with its typed reason, and a required one the run", async () => {
    const unenforceable = refusal(
      "enforcement_unavailable",
      "the backend cannot enforce the placement's profile",
    );
    const w = world({}, unenforceable);
    expect(await connectServer(stub("svc", LEGACY), w.deps)).toMatchObject({
      refusal: { code: "enforcement_unavailable" },
    });
    expect(w.frames).toEqual([]);
    expect(w.payload("tools.mcp.refused")).toMatchObject({
      server: "svc",
      code: "enforcement_unavailable",
    });
    const box = await mcpToolbox([stub("svc", LEGACY, { required: true })], w.deps);
    expect(box).toMatchObject({ kind: "refused", reason: "unsupported_requirement" });
  });

  it("refuses a stdio server when no interactive seam is bound", async () => {
    const w = world();
    const r = await connectServer(stub("svc", LEGACY), {
      ...w.deps,
      placement: undefined,
    } as never);
    expect(r).toMatchObject({ refusal: { code: "seam_missing" } });
  });
});

describe("header annotations (AC5)", () => {
  it("excludes one of two listed tools with invalid header annotations, keeping the other", async () => {
    const w = world();
    const tools = [
      tool("good", { inputSchema: header("X-Region", "string") }),
      tool("bad", { inputSchema: header("bad header", "string") }),
    ];
    const c = (await connectServer(
      stub("hdr", { initialize: "2025-11-25", tools }),
      w.deps,
    )) as McpConnection;
    expect(c.source().tools.map((t) => t.id)).toEqual(["mcp:hdr:good"]);
    expect(w.payload("tools.mcp.connected").excluded).toEqual([
      { tool: "bad", reason: "header_annotation_invalid" },
    ]);
    await c.close();
  });

  it("states the header rules: a reachable primitive property, a token name, unique ignoring case", () => {
    const nested = {
      type: "object",
      properties: {
        a: { type: "object", properties: { b: { type: "integer", "x-mcp-header": "B" } } },
      },
    };
    const dup = {
      type: "object",
      properties: {
        a: { type: "string", "x-mcp-header": "N" },
        b: { type: "boolean", "x-mcp-header": "n" },
      },
    };
    const items = {
      type: "object",
      properties: { a: { type: "array", items: { type: "string", "x-mcp-header": "I" } } },
    };
    expect(headerAnnotationIssue(header("X-Ok", "string"))).toBeUndefined();
    expect(headerAnnotationIssue(nested)).toBeUndefined();
    for (const bad of [
      header("X", "number"),
      header("X", "object"),
      header("", "string"),
      dup,
      items,
    ]) {
      expect(headerAnnotationIssue(bad)).toBeTypeOf("string");
    }
    expect(headerAnnotationIssue({ type: "object", "x-mcp-header": "Root" })).toBeTypeOf("string");
  });
});
