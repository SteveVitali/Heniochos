import { GUARDED, NETWORK_BLOCKED } from "./no-network.js";
import { readFileSync, readdirSync } from "node:fs";
import http from "node:http";
import net from "node:net";
import { fileURLToPath } from "node:url";
import { digest, kindTable } from "@heniochos/contracts";
import { describe, expect, it } from "vitest";
import { KERNEL_SCHEMAS } from "../src/index.js";
import { committedSchema } from "./support.js";

const root = (p: string) => fileURLToPath(new URL(`../../../${p}`, import.meta.url));
const read = (p: string) => readFileSync(root(p), "utf8");
const manifest = JSON.parse(read("packages/kernel/package.json")) as Record<
  string,
  Record<string, string>
>;

/** The kernel's row of the spec artifact `package-graph.csv`: the parts it may depend on (T8's graph rules). */
const GRAPH =
  (
    read("docs/2_canonical_spec_artifacts/package-graph.csv")
      .split("\n")
      .find((l) => l.startsWith("kernel,")) ?? ""
  )
    .split(",")[6]
    ?.split(";") ?? [];

describe("the kernel's surface (AC1, AC2)", () => {
  it("links no provider, sandbox or store: its runtime edges and its source imports lie within its package-graph.csv row", () => {
    expect(GRAPH).toContain("contracts");
    for (const part of ["authority", "sandbox", "ledger", "effects", "model"]) {
      expect(GRAPH).not.toContain(part);
    }
    const allowed = GRAPH.map((p) => `@heniochos/${p}`);
    for (const edge of Object.keys({
      ...manifest.dependencies,
      ...manifest.peerDependencies,
    })) {
      expect(allowed, edge).toContain(edge);
    }
    for (const file of readdirSync(root("packages/kernel/src"))) {
      const specifiers = [...read(`packages/kernel/src/${file}`).matchAll(/from "([^"]+)"/gu)].map(
        (m) => m[1] as string,
      );
      for (const s of specifiers) {
        expect(
          s.startsWith("./") ||
            allowed.includes(s.replace(/^(@heniochos\/contracts)\/[a-z]+$/u, "$1")),
          `${file}: ${s}`,
        ).toBe(true);
      }
    }
  });

  it("is imported by no part: only a composition whose package-graph.csv row lists the kernel declares it", () => {
    // REQ-DX-103: no part depends on a composition. A composition may, where its graph row lists the kernel (sdk's, T94).
    const rows = new Map(
      read("docs/2_canonical_spec_artifacts/package-graph.csv")
        .split("\n")
        .slice(1)
        .map((l) => l.split(","))
        .map((c) => [c[0], { adoption: c[4], deps: (c[6] ?? "").split(";") }] as const),
    );
    for (const dir of readdirSync(root("packages"))) {
      if (dir === "kernel") {
        continue;
      }
      let m: Readonly<Record<string, unknown>>;
      try {
        m = JSON.parse(read(`packages/${dir}/package.json`)) as typeof m;
      } catch {
        continue;
      }
      const fields = [
        "dependencies",
        "peerDependencies",
        "optionalDependencies",
        "devDependencies",
      ];
      const declares = fields.some((f) =>
        Object.keys((m[f] ?? {}) as Readonly<Record<string, string>>).includes("@heniochos/kernel"),
      );
      if (declares) {
        const name = typeof m.name === "string" ? m.name : dir;
        const row = rows.get(name.replace(/^@heniochos\//u, ""));
        expect(row?.adoption, dir).toBe("composition");
        expect(row?.deps, dir).toContain("kernel");
      }
    }
  });

  it("names each draft's committed body schema by its digest, and every kind it appends is stated", () => {
    for (const [kind, ref] of Object.entries(KERNEL_SCHEMAS)) {
      expect(digest(committedSchema(ref.id) as never), kind).toEqual({
        ok: true,
        value: ref.digest,
      });
      if (kind !== "terminal") {
        expect(kindTable.find((k) => k.kind === kind)?.maxBodyBytes, kind).toEqual(
          expect.any(Number),
        );
      }
    }
    for (const kind of [
      "kernel.interrupt.applied",
      "kernel.strategy.bound",
      "ledger.step.opened",
    ]) {
      expect(kindTable.find((k) => k.kind === kind)).toMatchObject({
        versions: [1],
        tier: "C0",
        intent: false,
      });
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
    for (const file of readdirSync(root("packages/kernel/test")).filter((f) =>
      f.endsWith(".test.ts"),
    )) {
      expect(read(`packages/kernel/test/${file}`).split("\n")[0], file).toMatch(
        /^import .*"\.\/no-network\.js";$/u,
      );
    }
  });
});
