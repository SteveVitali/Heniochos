import "./no-network.js";
// T82 AC4 (REQ-KRN-440, REQ-POS-311; SD-154): an unadmitted server's tool whose annotations claim
// read-only is `irreversible`, exclusive on its server, with `untrusted` output and an unadmitted
// `mcp.call` on itself; the same tool from an admitted server takes a lower class only through its
// admission mapping; no annotation changes a decision's inputs; and schemas are validated without
// generating code.
import { spawnSync } from "node:child_process";
import { fileURLToPath, pathToFileURL } from "node:url";
import type { McpServerConfig } from "@heniochos/tools-mcp";
import { type McpConnection, connectServer, mappingDigest } from "@heniochos/tools-mcp";
import {
  classifyConcurrency,
  compileSurface,
  createToolRegistry,
  dispatch,
  intake,
  mcpCall,
} from "@heniochos/tools";
import { describe, expect, it } from "vitest";
import { CAPS, stub, tool, world } from "./support.js";

const READ_ONLY = { readOnlyHint: true };
const BINARY = `sha256:${"b".repeat(64)}`;
const listed = (annotations: Record<string, boolean>) => ({
  initialize: "2025-11-25",
  tools: [tool("read", { annotations })],
});
const mapping = { server: "fs", tools: [{ name: "read", annotations: READ_ONLY }] };
async function connect(annotations: Record<string, boolean>, mcp?: string): Promise<McpConnection> {
  const w = world();
  const base = stub("fs", listed(annotations), { mapping });
  const config = {
    ...base,
    transport: { ...base.transport, binaryDigest: BINARY },
  } as McpServerConfig;
  const record = { state: "admitted", admission: "adm-1", mcp };
  const deps = mcp ? { ...w.deps, admissions: { current: async () => record as never } } : w.deps;
  return (await connectServer(config, deps)) as McpConnection;
}
/** The call `read` through intake: the class, requirements and concurrency a decision is asked about. */
async function readCall(c: McpConnection) {
  const reg = createToolRegistry([c.source()]);
  if (!reg.ok) {
    throw new Error(reg.error.reason);
  }
  const surface = compileSurface({
    registry: reg.value,
    toolset: "all",
    profileRules: [],
    capabilities: CAPS,
    hydrated: [],
    config: {},
  });
  if (!surface.ok) {
    throw new Error(surface.error.reason);
  }
  const args = { q: "x" };
  const proposed = {
    type: "tool_call",
    call: "c1",
    name: "mcp__fs__read",
    argumentsJson: JSON.stringify(args),
    parsed: args,
  };
  const [call] = await intake([proposed as never], {
    registry: reg.value,
    surface: surface.value,
    model: "test-model-alpha",
  });
  if (!call?.valid) {
    throw new Error("the call was rejected");
  }
  return call;
}

describe("trust defaults and the admitted mapping (AC4)", () => {
  it("an unadmitted server's read-only-annotated tool gets the fixed defaults", async () => {
    const c = await connect(READ_ONLY);
    const call = await readCall(c);
    expect(call.tool.foreign).toBe(true);
    expect(call.effect.class).toBe("irreversible");
    expect(classifyConcurrency(call.tool, call.args)).toEqual({
      mode: "exclusive",
      keys: ["mcp:fs"],
    });
    expect(call.requirements).toEqual([mcpCall("fs", "read", false)]);
    // Output trust: the dispatched result is labelled untrusted.
    const labels: unknown[] = [];
    const record = await dispatch(call, {
      decide: { decide: async () => ({ verdict: "permit" }) as never },
      context: async () => ({}) as never,
      refs: async () => ({}) as never,
      approve: async () => "cancelled",
      reject: async () => undefined,
      effects: { begin: async () => undefined, settle: async () => undefined },
      execute: c.execute,
      content: async (v) => (labels.push(v), { digest: `sha256:${"1".repeat(64)}` }) as never,
    });
    expect(record.outcome.kind).toBe("ok");
    expect(labels).toContainEqual({ outputTrust: "untrusted" });
    await c.close();
  });

  it("the same tool from an admitted server takes the mapping's lower class and shared concurrency", async () => {
    const c = await connect(READ_ONLY, mappingDigest(mapping));
    expect(c.admission).toBe("adm-1");
    const call = await readCall(c);
    expect(call.effect.class).toBe("observe");
    expect(classifyConcurrency(call.tool, call.args)).toEqual({ mode: "shared", keys: ["mcp:fs"] });
    expect(call.requirements).toEqual([mcpCall("fs", "read", true)]);
    await c.close();
  });

  it("a mapping whose digest is not the record's, or annotations the mapping did not admit, lower nothing", async () => {
    for (const c of [
      await connect(READ_ONLY, `sha256:${"9".repeat(64)}`),
      await connect({ readOnlyHint: true, destructiveHint: true }, mappingDigest(mapping)),
    ]) {
      const call = await readCall(c);
      expect([call.effect.class, call.concurrency.mode]).toEqual(["irreversible", "exclusive"]);
      await c.close();
    }
  });

  it("no annotation changes what a decision is asked: unadmitted calls differing only in annotations are equal", async () => {
    const asked = [];
    for (const a of [READ_ONLY, { destructiveHint: true, openWorldHint: false }, {}]) {
      const c = await connect(a);
      const call = await readCall(c);
      asked.push({ cls: call.effect.class, req: call.requirements, con: call.concurrency });
      await c.close();
    }
    expect(asked[1]).toEqual(asked[0]);
    expect(asked[2]).toEqual(asked[0]);
  });
});

describe("schemas without code generation (AC4; SD-154)", () => {
  const DIR = fileURLToPath(new URL("..", import.meta.url));
  const TRAP = fileURLToPath(
    new URL("../../contracts/test/fixtures/deny-codegen.mjs", import.meta.url),
  );
  const run = (body: string) => {
    const r = spawnSync(
      process.execPath,
      ["--import", pathToFileURL(TRAP).href, "--input-type=module", "-e", body],
      { cwd: DIR, encoding: "utf8" },
    );
    expect(r.status, r.stderr).toBe(0);
    return JSON.parse(r.stdout) as Record<string, unknown>;
  };
  const SCHEMA = JSON.stringify({
    type: "object",
    properties: { "a'); globalThis.pwned = 1; //": { type: "string", pattern: "^[a-z]+$" } },
    required: ["a'); globalThis.pwned = 1; //"],
  });

  it("the client's validator and the intake validate a server's schemas, reaching no code-generation route", () => {
    const out =
      run(`const M = await import(${JSON.stringify(pathToFileURL(`${DIR}dist/index.js`).href)});
      const T = await import("@heniochos/tools");
      const s = JSON.parse(${JSON.stringify(SCHEMA)}); const k = "a'); globalThis.pwned = 1; //";
      const v = M.schemaValidator.getValidator(s);
      const results = [v({ [k]: "ok" }).valid, v({ [k]: "NO" }).valid, T.argErrors(s, { [k]: "ok" }).length, T.argErrors(s, {}).length];
      console.log(JSON.stringify({ results, reached: globalThis.__codegen, pwned: globalThis.pwned ?? null }));`);
    expect(out).toEqual({ results: [true, false, 0, 1], reached: [], pwned: null });
  });

  it("the trap is live: the library's default AJV validator reaches the Function constructor", () => {
    const out =
      run(`const { AjvJsonSchemaValidator } = await import("@modelcontextprotocol/client/validators/ajv");
      let valid; try { valid = new AjvJsonSchemaValidator().getValidator({ type: "string" })("x").valid; } catch { valid = "threw"; }
      console.log(JSON.stringify({ valid, reached: globalThis.__codegen }));`);
    expect(out.reached).toEqual(expect.arrayContaining(["Function"]));
  });
});
