import { GUARDED, NETWORK_BLOCKED } from "./no-network.js";
// The instructions part's surface (T53): its one `contracts` edge, the `instruction.*` kinds it states and
// their committed schemas, the owners at C0 (AC1), snake_case refusals, no state outside the call, the one
// static-prefix consistency check in the tree (SD-198; AC5), and the no-network guard.
import http from "node:http";
import net from "node:net";
import { readFileSync, readdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { digest, kindTable } from "@heniochos/contracts";
import { describe, expect, it } from "vitest";
import { INSTRUCTION_KINDS, INSTRUCTION_REFUSALS, INSTRUCTION_SCHEMAS } from "../src/index.js";
import { committedSchema } from "./support.js";

const root = (p: string) => fileURLToPath(new URL(`../../../${p}`, import.meta.url));
const read = (p: string) => readFileSync(root(p), "utf8");
const sources = readdirSync(root("packages/instructions/src")).filter((f) => f.endsWith(".ts"));

/** The manifest fields this test reads. */
interface Manifest {
  readonly peerDependencies?: unknown;
  readonly dependencies?: unknown;
  readonly devDependencies: Record<string, string>;
  readonly scripts: Record<string, string>;
  readonly private?: boolean;
  readonly files?: unknown;
}

describe("the instructions part's surface", () => {
  it("imports contracts and node built-ins only, and follows the package template", () => {
    const m = JSON.parse(read("packages/instructions/package.json")) as Manifest;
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
      for (const [, spec] of read(`packages/instructions/src/${f}`).matchAll(/from "([^"]+)"/gu)) {
        expect(spec, f).toMatch(
          /^(?:@heniochos\/contracts(?:\/[a-z]+)?|node:[a-z/]+|\.\/[a-z]+\.js)$/u,
        );
      }
    }
  });

  it("keeps no state outside a call: no module-level variable or collection", () => {
    for (const f of sources) {
      const text = read(`packages/instructions/src/${f}`);
      expect(text, f).not.toMatch(/^(?:export )?(?:let|var) /mu);
      expect(text, f).not.toMatch(/^(?:export )?const \w+ = new (?:Map|Set|WeakMap|Array)\b/mu);
    }
  });

  it("writes five registered instruction kinds, each stated under its committed schema and the record limit", () => {
    const owned = kindTable.filter((k) => k.owner === "instructions");
    expect(owned.map((k) => k.kind).sort()).toEqual(
      [...INSTRUCTION_KINDS, "instruction.refused"].sort(),
    );
    expect(owned.find((k) => k.kind === "instruction.refused")?.maxBodyBytes).toBe("unknown");
    for (const kind of INSTRUCTION_KINDS) {
      const spec = kindTable.find((k) => k.kind === kind);
      expect(spec, kind).toMatchObject({
        durability: "durable",
        versions: [1],
        tier: "C0",
        intent: false,
        maxBodyBytes: expect.any(Number) as unknown,
      });
      expect((spec?.maxBodyBytes as number) <= 65_536, kind).toBe(true);
    }
    for (const [name, ref] of Object.entries(INSTRUCTION_SCHEMAS)) {
      expect(digest(committedSchema(ref.id) as never), name).toEqual({
        ok: true,
        value: ref.digest,
      });
    }
  });

  it("has distinct owners for working context, skills and instructions, and no memory owner at C0 (AC1)", () => {
    const owners = (prefix: string) =>
      new Set(kindTable.filter((k) => k.kind.startsWith(`${prefix}.`)).map((k) => k.owner));
    expect(owners("context")).toEqual(new Set(["context"]));
    expect(owners("skill")).toEqual(new Set(["skills"]));
    expect(owners("instruction")).toEqual(new Set(["instructions"]));
    expect(owners("memory")).toEqual(new Set(["memory"]));
    const parts = read("docs/2_canonical_spec_artifacts/package-graph.csv")
      .split("\n")
      .slice(1)
      .map((l) => l.split(",")[1]);
    expect(parts).not.toContain("memory");
    expect(parts).toContain("context");
    expect(parts).toContain("instructions");
  });

  it("names its refusals in snake_case", () => {
    for (const code of Object.keys(INSTRUCTION_REFUSALS)) {
      expect(code).toMatch(/^[a-z][a-z0-9]*(?:_[a-z0-9]+)*$/u);
    }
  });

  it("holds the one static-prefix × iterations computation in the tree (SD-198): a census of every package source", () => {
    const hits: string[] = [];
    const walk = (dir: string): void => {
      for (const e of readdirSync(root(dir), { withFileTypes: true })) {
        const p = `${dir}/${e.name}`;
        if (e.isDirectory()) {
          if (e.name !== "generated" && e.name !== "node_modules") {
            walk(p);
          }
        } else if (e.name.endsWith(".ts")) {
          for (const [i, line] of read(p).split("\n").entries()) {
            if (
              !/^\s*(?:\*|\/\/|\/\*)/u.test(line) &&
              /\s\*\s/u.test(line) &&
              /prefix/iu.test(line)
            ) {
              hits.push(`${p}:${i + 1}`);
            }
          }
        }
      }
    };
    for (const pkg of readdirSync(root("packages"))) {
      walk(`packages/${pkg}/src`);
    }
    expect(hits).toHaveLength(1);
    expect(hits[0]).toMatch(/^packages\/instructions\/src\/budget\.ts:\d+$/u);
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
    for (const file of readdirSync(root("packages/instructions/test")).filter((f) =>
      f.endsWith(".test.ts"),
    )) {
      expect(read(`packages/instructions/test/${file}`).split("\n")[0], file).toMatch(
        /^import .*"\.\/no-network\.js";$/u,
      );
    }
  });
});
