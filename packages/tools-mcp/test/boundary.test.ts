import "./no-network.js";
// T82 START rule 3 as ruling 1 restates it (REQ-SEC-300, REQ-KRN-441; ADR-270), one test per point:
// 1. no HTTP, SSE or OAuth object is ever constructed;
// 2. `jose` and the library's `./stdio` entry, with `cross-spawn`, never load;
// 3. nothing in tools-mcp or the library closure it loads reaches `node:child_process`, `node:net`,
//    `node:http` or `node:https`;
// 4. the library loads only at the first connect, after the HTTP refusal.
// Points 1 and 3 are held statically over the source and at run time under a module-load probe;
// points 2 and 4 at run time.
import { spawnSync } from "node:child_process";
import { readFileSync, readdirSync } from "node:fs";
import { fileURLToPath, pathToFileURL } from "node:url";
import { describe, expect, it } from "vitest";

const DIR = fileURLToPath(new URL("..", import.meta.url));
const SRC = `${DIR}src/`;
const FORBIDDEN = ["node:child_process", "node:net", "node:http", "node:https", "cross-spawn"];
const sources = readdirSync(SRC).map((f) => [f, readFileSync(`${SRC}${f}`, "utf8")] as const);

describe("the process, socket and HTTP boundary", () => {
  it("no source module imports a process, socket or HTTP module, or the library's stdio entry", () => {
    for (const [file, text] of sources) {
      const specifiers = [...text.matchAll(/(?:from|import\()\s*"([^"]+)"/gu)].map((m) => m[1]);
      expect(
        specifiers.filter((s) => FORBIDDEN.includes(s as string) || s?.endsWith("/stdio")),
        file,
      ).toEqual([]);
    }
  });

  it("names no HTTP, SSE or OAuth class or function of the library, and loads the library by one dynamic import", () => {
    const names =
      /StreamableHTTPClientTransport|SSEClientTransport|StdioClientTransport|OAuth|withDpop|auth\(|fetchToken/u;
    for (const [file, text] of sources) {
      expect(names.test(text), file).toBe(false);
      const value = [
        ...text.matchAll(/^import (?!type )[^;]*from "@modelcontextprotocol\/client"/gmu),
      ];
      expect(value, file).toEqual([]);
    }
    const dynamic = sources.flatMap(([, t]) => [
      ...t.matchAll(/import\("@modelcontextprotocol\/client"\)/gu),
    ]);
    expect(dynamic).toHaveLength(1);
  });

  it("at run time: the library loads at the first connect, after the HTTP refusal, without jose, stdio or a socket module", () => {
    const probe = pathToFileURL(
      fileURLToPath(new URL("./fixtures/load-probe.mjs", import.meta.url)),
    ).href;
    const script = `const M = await import(${JSON.stringify(pathToFileURL(`${DIR}dist/index.js`).href)});
      const lib = () => globalThis.__loaded.filter((u) => u.includes("@modelcontextprotocol"));
      const drafts = [];
      const deps = { cache: M.createListCache(), content: async () => ({}), record: async (d) => void drafts.push(d.kind), now: () => 0,
        placement: { exec: globalThis.__memoryExec, fence: { holder: "h", generation: 1 }, stop: "hard", lifetimeMs: 1000, protectedRoots: [] } };
      const atImport = lib().length;
      const http = await M.connectServer({ id: "remote", transport: { kind: "http", url: "https://mcp.invalid/" } }, deps);
      const afterHttp = lib().length;
      const c = await M.connectServer({ id: "mem", transport: { kind: "stdio", command: "server" } }, deps);
      await c.close();
      console.log(JSON.stringify({ atImport, http: http.refusal.code, afterHttp, connected: c.kind, revision: c.revision,
        loaded: globalThis.__loaded, fetches: globalThis.__fetches, drafts }));`;
    const r = spawnSync(
      process.execPath,
      ["--import", probe, "--input-type=module", "-e", script],
      {
        cwd: DIR,
        encoding: "utf8",
      },
    );
    expect(r.status, r.stderr).toBe(0);
    const out = JSON.parse(r.stdout) as {
      atImport: number;
      http: string;
      afterHttp: number;
      connected: string;
      revision: string;
      loaded: string[];
      fetches: number;
      drafts: string[];
    };
    expect([out.atImport, out.http, out.afterHttp]).toEqual([0, "feature_unavailable", 0]);
    expect([out.connected, out.revision]).toEqual(["connected", "2025-11-25"]);
    expect(out.drafts).toEqual(["tools.mcp.refused", "tools.mcp.connected"]);
    expect(out.loaded.some((u) => u.includes("@modelcontextprotocol/client/dist/index.mjs"))).toBe(
      true,
    );
    const bad = out.loaded.filter(
      (u) =>
        FORBIDDEN.includes(u) ||
        /\/(?:jose|cross-spawn)@|\/client\/dist\/stdio\.mjs$/u.test(u) ||
        /^node:(?:child_process|net|http|https)$/u.test(u),
    );
    expect(bad).toEqual([]);
    // The probe sees built-ins: contracts' `node:crypto` is among the loads.
    expect(out.loaded).toContain("node:crypto");
    // No HTTP request was attempted: the global fetch was never called.
    expect(out.fetches).toBe(0);
  });
});
