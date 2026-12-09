import { GUARDED, NETWORK_BLOCKED } from "./no-network.js";
// The macOS backend's surface (T61; ADR-215): a subpath of the core package (REQ-DX-100: it needs only
// Node's built-ins and a system binary), importing only `contracts`, the core's own modules and Node's
// built-ins; the capability record's version in step with the package; the `sandbox.fence.applied` kind
// stated with a bounded body; refusal codes from the sandbox's table or reused exactly; and the no-network
// guard in front of every test file of the subpath.
import http from "node:http";
import net from "node:net";
import { readFileSync, readdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { kindTable } from "@heniochos/contracts";
import { SANDBOX_REFUSALS } from "@heniochos/sandbox";
import {
  FENCE_RESIDUALS,
  MACOS_BACKEND_VERSION,
  MACOS_CAPABILITIES,
} from "@heniochos/sandbox/macos";
import { describe, expect, it } from "vitest";

const root = (p: string) => fileURLToPath(new URL(`../../../../${p}`, import.meta.url));
const read = (p: string) => readFileSync(root(p), "utf8");
const sources = readdirSync(root("packages/sandbox/src/macos")).filter((f) => f.endsWith(".ts"));

describe("the macOS backend's surface", () => {
  it("is the core's ./macos subpath, importing contracts, the core's modules and Node's built-ins only", () => {
    const m = JSON.parse(read("packages/sandbox/package.json")) as {
      readonly exports: Record<string, unknown>;
      readonly dependencies?: unknown;
      readonly version: string;
    };
    expect(m.exports["./macos"]).toEqual({
      types: "./dist/macos/index.d.ts",
      default: "./dist/macos/index.js",
    });
    expect(m.dependencies).toBeUndefined();
    expect(MACOS_BACKEND_VERSION).toBe(m.version);
    expect(MACOS_CAPABILITIES.backend.version).toBe(m.version);
    for (const f of sources) {
      for (const [, spec] of read(`packages/sandbox/src/macos/${f}`).matchAll(/from "([^"]+)"/gu)) {
        expect(spec, f).toMatch(
          /^(?:@heniochos\/contracts(?:\/[a-z]+)?|node:[a-z_]+|\.\/[a-z]+\.js|\.\.\/(?:credentials|provider|refusals|support)\.js)$/u,
        );
      }
    }
  });

  it("states sandbox.fence.applied under the sandbox owner, durable on the run and recovery streams, with a body inside one store record", () => {
    const k = kindTable.find((x) => x.kind === "sandbox.fence.applied");
    expect(k).toMatchObject({
      owner: "sandbox",
      durability: "durable",
      streams: ["run", "recovery"],
      retention: "audit",
      contentSlots: [],
      versions: [1],
      tier: "C0",
      intent: false,
    });
    expect(typeof k?.maxBodyBytes === "number" && k.maxBodyBytes <= 65_536).toBe(true);
  });

  it("refuses with the sandbox's codes, or a code another part already spells, and names residuals in snake_case", () => {
    const reused = new Set(["not_found", "pre_image_mismatch"]);
    const spelled = new Set<string>();
    for (const f of sources) {
      for (const [, code] of read(`packages/sandbox/src/macos/${f}`).matchAll(
        /refus(?:e|al)\(\s*"([a-z_]+)"/gu,
      )) {
        spelled.add(code as string);
        expect(
          Object.hasOwn(SANDBOX_REFUSALS, code as string) || reused.has(code as string),
          `${f}: ${code}`,
        ).toBe(true);
      }
    }
    // Each reused code is one a macOS source spells, so a stale entry fails (ADR-361 decision 8).
    for (const code of reused) {
      expect(spelled.has(code), code).toBe(true);
    }
    for (const r of FENCE_RESIDUALS) {
      expect(r).toMatch(/^[a-z][a-z0-9]*(?:_[a-z0-9]+)*$/u);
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
      "resolve",
    ]);
    expect(() => http.get("http://example.invalid")).toThrow(NETWORK_BLOCKED);
    expect(() => net.connect(80, "example.invalid")).toThrow(NETWORK_BLOCKED);
    for (const file of readdirSync(root("packages/sandbox/test/macos")).filter((f) =>
      f.endsWith(".test.ts"),
    )) {
      expect(read(`packages/sandbox/test/macos/${file}`).split("\n")[0], file).toMatch(
        /^import .*"\.\/no-network\.js";$/u,
      );
    }
  });
});
