// T73 AC4 (REQ-RUN-360) and AC2's graph check (REQ-RUN-306): the effects docs page carries the
// hand-rolled adoption example as `test/hand-rolled.ts` is, the class and delivery table and the crash matrix as `matrix.ts` renders it; the adoption loads only
// `ledger` and `effects`; and its snippet runs here against the kit's fixtures.
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { DELIVERY } from "@heniochos/effects";
import { describe, expect, it } from "vitest";
import { HAND_ROLLED_CASES } from "./adoption-cases.js";
import { DEVIATIONS, matrixTable } from "./crash/matrix.js";

const read = (path: string) => readFileSync(fileURLToPath(new URL(path, import.meta.url)), "utf8");
const PAGE = read("../README.md");
const LOOP = read("./hand-rolled.ts");

describe("the effects docs page (T73)", () => {
  it("shows the hand-rolled adoption as it is", () => {
    const section = PAGE.slice(PAGE.indexOf("## Adopting `ledger` and `effects` by hand"));
    expect(/```ts\n([\s\S]*?)```/u.exec(section)?.[1]).toBe(LOOP);
  });

  it("loads only ledger and effects, with types alone from contracts (no kernel or composition)", () => {
    const imports = [...LOOP.matchAll(/^import (type )?[^;]*? from "(@heniochos\/[^"]+)";$/gmsu)];
    expect(imports.length).toBeGreaterThan(0);
    for (const [, typeOnly, from] of imports) {
      expect(
        ["@heniochos/ledger", "@heniochos/effects"].includes(from ?? "") ||
          (typeOnly !== undefined && from?.startsWith("@heniochos/contracts")),
        from,
      ).toBe(true);
    }
  });

  it("carries the class and delivery table and the crash matrix with its deviations", () => {
    // The table words each value as prose: `at-least-once` reads "at least once".
    const words = (v: string) => v.replaceAll("-", " ");
    for (const [cls, d] of Object.entries(DELIVERY)) {
      const row = [cls, d.dispatch, d.worldChange, d.observation].map(words);
      expect(PAGE, cls).toContain(`| \`${row[0]}\` | ${row.slice(1).join(" | ")} |`);
    }
    expect(PAGE).toContain(matrixTable());
    for (const [cell, d] of Object.entries(DEVIATIONS)) {
      const [b, v] = cell.split(" ");
      expect(PAGE, cell).toMatch(
        new RegExp(`\\*\\*${b} [^*]*\`${v}\`[^*]*\\*\\* \\(${d.adr}\\)`, "u"),
      );
    }
  });

  it("runs the snippet against the kit's fixtures", async () => {
    for (const c of HAND_ROLLED_CASES) {
      for (const r of await c.run(undefined as never)) {
        expect(r.holds, r.name).toBe(true);
      }
    }
  }, 60_000);
});
