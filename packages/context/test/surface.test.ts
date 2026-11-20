import { GUARDED, NETWORK_BLOCKED } from "./no-network.js";
// The context part's surface (T52): its one `contracts` edge, its family 9 kinds and their committed
// schemas, refusal codes in snake_case, no state outside the folds, and the no-network guard.
import http from "node:http";
import net from "node:net";
import { readFileSync, readdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { digest, kindTable } from "@heniochos/contracts";
import { describe, expect, it } from "vitest";
import {
  CONTEXT_KINDS,
  CONTEXT_REFUSALS,
  CONTEXT_SCHEMAS,
  HANDLE_KIND_OWNERS,
} from "@heniochos/context";
import { committedSchema } from "./support.js";

const root = (p: string) => fileURLToPath(new URL(`../../../${p}`, import.meta.url));
const read = (p: string) => readFileSync(root(p), "utf8");
const sources = readdirSync(root("packages/context/src")).filter((f) => f.endsWith(".ts"));

/** The manifest fields this test reads. */
interface Manifest {
  readonly peerDependencies?: unknown;
  readonly dependencies?: unknown;
  readonly devDependencies: Record<string, string>;
  readonly scripts: Record<string, string>;
  readonly private?: boolean;
  readonly files?: unknown;
}

describe("the context part's surface", () => {
  it("imports contracts only, and follows the package template", () => {
    const m = JSON.parse(read("packages/context/package.json")) as Manifest;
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
    expect(m.files).toEqual(expect.arrayContaining(["LICENSE", "NOTICE"]));
    for (const f of sources) {
      for (const [, spec] of read(`packages/context/src/${f}`).matchAll(/from "([^"]+)"/gu)) {
        expect(spec, f).toMatch(/^(?:@heniochos\/contracts(?:\/[a-z]+)?|\.\/[a-z]+\.js)$/u);
      }
    }
  });

  it("keeps no state outside its folds: no module-level variable or collection", () => {
    for (const f of sources) {
      const text = read(`packages/context/src/${f}`);
      expect(text, f).not.toMatch(/^(?:export )?(?:let|var) /mu);
      expect(text, f).not.toMatch(/^(?:export )?const \w+ = new (?:Map|Set|WeakMap|Array)\b/mu);
    }
  });

  it("writes family 9's three kinds only, each durable; each it states keeps replay retention under its committed schema", () => {
    expect(
      kindTable
        .filter((k) => k.owner === "context")
        .map((k) => k.kind)
        .sort(),
    ).toEqual([...CONTEXT_KINDS].sort());
    for (const kind of CONTEXT_KINDS) {
      expect(
        kindTable.find((k) => k.kind === kind),
        kind,
      ).toMatchObject({ durability: "durable", streams: ["run"] });
    }
    // All three family 9 kinds are stated, each under its committed schema (D-T52-1).
    expect(Object.keys(CONTEXT_SCHEMAS).sort()).toEqual([...CONTEXT_KINDS].sort());
    for (const [kind, ref] of Object.entries(CONTEXT_SCHEMAS)) {
      expect(digest(committedSchema(ref.id) as never), kind).toEqual({
        ok: true,
        value: ref.digest,
      });
      expect(
        kindTable.find((k) => k.kind === kind),
        kind,
      ).toMatchObject({
        retention: "replay",
        versions: [1],
        tier: "C0",
        intent: false,
        maxBodyBytes: expect.any(Number) as unknown,
      });
      expect((kindTable.find((k) => k.kind === kind)?.maxBodyBytes as number) <= 65_536, kind).toBe(
        true,
      );
    }
  });

  it("names its refusals in snake_case and registers each first-party handle kind to an owning part", () => {
    for (const code of Object.keys(CONTEXT_REFUSALS)) {
      expect(code).toMatch(/^[a-z][a-z0-9]*(?:_[a-z0-9]+)*$/u);
    }
    expect(Object.keys(HANDLE_KIND_OWNERS).sort()).toEqual(["hist", "in", "out", "proc"]);
    expect(new Set(Object.values(HANDLE_KIND_OWNERS))).toEqual(new Set(["tools", "context"]));
  });

  it("holds no static-prefix × iterations computation: SD-198's injected helper decides (D-T53-4)", () => {
    // T53's census line rule (instructions' surface.test.ts), over this part's sources and tests.
    const hits: string[] = [];
    const walk = (dir: string): void => {
      for (const e of readdirSync(root(dir), { withFileTypes: true })) {
        const p = `${dir}/${e.name}`;
        if (e.isDirectory()) {
          walk(p);
          continue;
        }
        for (const [i, line] of read(p).split("\n").entries()) {
          const isCode = !/^\s*(?:\*|\/\/|\/\*)/u.test(line);
          if (isCode && /\s\*\s/u.test(line) && /prefix|iteration/iu.test(line)) {
            hits.push(`${p}:${i + 1}`);
          }
        }
      }
    };
    walk("packages/context/src");
    walk("packages/context/test");
    expect(hits).toEqual([]);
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
    for (const file of readdirSync(root("packages/context/test")).filter((f) =>
      f.endsWith(".test.ts"),
    )) {
      expect(read(`packages/context/test/${file}`).split("\n")[0], file).toMatch(
        /^import .*"\.\/no-network\.js";$/u,
      );
    }
  });
});
