import { GUARDED, NETWORK_BLOCKED } from "./no-network.js";
// The tools part's surface (T54): its one `contracts` edge, the four `tools.*` kinds it states and their
// committed schemas (D-T21-5), the surface bound equal to the committed one, no other `tools.*` kind
// written at C0 (AC6), snake_case refusals, no state outside the call, and the no-network guard.
import http from "node:http";
import net from "node:net";
import { readFileSync, readdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { digest, kindTable } from "@heniochos/contracts";
import { describe, expect, it } from "vitest";
import { SURFACE_TOOL_LIMIT, TOOLS_KINDS, TOOLS_REFUSALS, TOOLS_SCHEMAS } from "../src/index.js";
import { committedSchema } from "./support.js";

const root = (p: string) => fileURLToPath(new URL(`../../../${p}`, import.meta.url));
const read = (p: string) => readFileSync(root(p), "utf8");
const sources = readdirSync(root("packages/tools/src")).filter((f) => f.endsWith(".ts"));

/** The manifest fields this test reads. */
interface Manifest {
  readonly peerDependencies?: unknown;
  readonly dependencies?: unknown;
  readonly devDependencies: Record<string, string>;
  readonly scripts: Record<string, string>;
  readonly private?: boolean;
  readonly files?: unknown;
}

describe("the tools part's surface", () => {
  it("imports contracts and node built-ins only, and follows the package template", () => {
    const m = JSON.parse(read("packages/tools/package.json")) as Manifest;
    // The peer covers exactly contracts' compatibility unit, 0.y before 1.0 (ADR-052), derived from its version, never pinned.
    const unit = (
      JSON.parse(read("packages/contracts/package.json")) as { version: string }
    ).version
      .split(".")
      .slice(0, 2)
      .join(".");
    expect(m.peerDependencies).toEqual({ "@heniochos/contracts": `^${unit}.0` });
    expect(m.dependencies).toBeUndefined();
    expect(Object.keys(m.devDependencies).sort()).toEqual([
      "@heniochos/contracts",
      "@heniochos/testkit",
    ]);
    expect(m.scripts.test).toBe("vitest run");
    expect(m.private).toBe(true);
    expect(m.files).toEqual(expect.arrayContaining(["LICENSE", "NOTICE"]));
    for (const f of sources) {
      for (const [, spec] of read(`packages/tools/src/${f}`).matchAll(/from "([^"]+)"/gu)) {
        expect(spec, f).toMatch(/^(?:@heniochos\/contracts(?:\/[a-z]+)?|\.\/[a-z]+\.js)$/u);
      }
    }
  });

  it("keeps no state outside a call: no module-level variable or collection", () => {
    for (const f of sources) {
      const text = read(`packages/tools/src/${f}`);
      expect(text, f).not.toMatch(/^(?:export )?(?:let|var) /mu);
      expect(text, f).not.toMatch(/^(?:export )?const \w+ = new (?:Map|Set|WeakMap|Array)\b/mu);
    }
  });

  it("states the four C0 tools.* kinds under their committed schemas and the record limit (D-T21-5)", () => {
    const owned = kindTable.filter((k) => k.owner === "tools");
    expect(owned.map((k) => k.kind).sort()).toEqual([...TOOLS_KINDS, "tools.task.status"].sort());
    expect(owned.find((k) => k.kind === "tools.task.status")?.maxBodyBytes).toBe("unknown");
    for (const kind of TOOLS_KINDS) {
      const spec = kindTable.find((k) => k.kind === kind);
      expect(spec, kind).toMatchObject({
        durability: "durable",
        streams: ["run"],
        versions: [1],
        tier: "C0",
        intent: false,
        maxBodyBytes: expect.any(Number) as unknown,
      });
      expect((spec?.maxBodyBytes as number) <= 65_536, kind).toBe(true);
    }
    for (const [kind, ref] of Object.entries(TOOLS_SCHEMAS)) {
      expect(digest(committedSchema(ref.id) as never), kind).toEqual({
        ok: true,
        value: ref.digest,
      });
    }
    const surface = committedSchema("heniochos/tools/surface-recorded@1") as {
      properties: Record<string, { maxItems?: number }>;
    };
    for (const field of ["tools", "added", "removed"]) {
      expect(surface.properties[field]?.maxItems, field).toBe(SURFACE_TOOL_LIMIT);
    }
  });

  it("composes K3's otelType per declared tool in the surface record (REQ-OBS-118; D-T21-5)", () => {
    const s = committedSchema("heniochos/tools/surface-recorded@1") as {
      properties: {
        tools: { items: { required: string[]; properties: { observability: unknown } } };
      };
    };
    const tool = s.properties.tools.items;
    expect(tool.required).toContain("observability");
    const {
      $schema: _s,
      $id: _i,
      ...shape
    } = committedSchema("heniochos/tools/observability@1") as Record<string, unknown>;
    expect(tool.properties.observability).toEqual(shape);
  });

  it("writes no tools.* kind but the four C0 ones (AC6)", () => {
    const named = sources.flatMap((f) =>
      [...read(`packages/tools/src/${f}`).matchAll(/"(tools\.[a-z_]+\.[a-z_]+)"/gu)].map(
        (m) => m[1],
      ),
    );
    expect(named.length).toBeGreaterThan(0);
    for (const k of named) {
      expect(TOOLS_KINDS as readonly string[], k).toContain(k);
    }
  });

  it("names its refusals in snake_case", () => {
    for (const code of Object.keys(TOOLS_REFUSALS)) {
      expect(code).toMatch(/^[a-z][a-z0-9]*(?:_[a-z0-9]+)*$/u);
    }
  });

  it("runs every test file behind the no-network guard", () => {
    expect(GUARDED).toEqual([
      "request",
      "get",
      "request",
      "get",
      "connect",
      "createConnection",
      "connect",
    ]);
    expect(() => http.get("http://example.invalid")).toThrow(NETWORK_BLOCKED);
    expect(() => net.connect(80, "example.invalid")).toThrow(NETWORK_BLOCKED);
    for (const file of readdirSync(root("packages/tools/test")).filter((f) =>
      f.endsWith(".test.ts"),
    )) {
      expect(read(`packages/tools/test/${file}`).split("\n")[0], file).toMatch(
        /^import .*"\.\/no-network\.js";$/u,
      );
    }
  });
});
