// T38 AC7 (REQ-RUN-446; ADR-157): the deterministic-shell check fails when a listed shell component
// reads the wall clock, unseeded randomness, an unrecorded file or the environment, or the network,
// each injected in a fixture, and passes over the landed components.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { REPO_ROOT } from "../lib/common.mjs";
import registry from "../lv11/registry.mjs";
import {
  SHELL_COMPONENTS,
  checkShell,
  deterministicShellCheck,
  shellReads,
} from "../scan/shell.mjs";
import { tempDir, writeTree } from "./helpers.mjs";

const codes = (text) => shellReads(text).map((f) => f.code);

describe("the deterministic shell (REQ-RUN-446)", () => {
  it("passes over every landed shell component, and is registered on LV-11", async () => {
    expect(SHELL_COMPONENTS.length).toBeGreaterThan(0);
    expect(checkShell(REPO_ROOT)).toEqual([]);
    expect((await deterministicShellCheck.run({ root: REPO_ROOT })).findings).toEqual([]);
    expect(registry.find((e) => e.id === "run-446.deterministic-shell")?.requirements).toEqual([
      "REQ-RUN-446",
    ]);
  });

  it("fails on each unrecorded input a component reads, and not on a recorded one", () => {
    expect(
      codes(
        "const t = Date.now(); const d = new Date(); const s = Date(); const p = performance.now(); const h = process.hrtime();",
      ),
    ).toEqual(["wall-clock", "wall-clock", "wall-clock", "wall-clock", "wall-clock"]);
    expect(
      codes(
        'import { randomUUID } from "node:crypto";\nconst r = Math.random(); const u = crypto.randomUUID(); globalThis.crypto.getRandomValues(new Uint8Array(4));',
      ),
    ).toEqual(["randomness", "randomness", "randomness", "randomness"]);
    expect(
      codes(
        'import { readFileSync } from "node:fs";\nexport * from "fs/promises";\nconst e = process.env.HOME;',
      ),
    ).toEqual(["unrecorded-file", "unrecorded-file", "unrecorded-file"]);
    expect(
      codes(
        'import http from "node:http";\nconst r = fetch("https://example.invalid"); const w = new WebSocket("wss://example.invalid"); const m = import("./later.js");',
      ),
    ).toEqual(["network", "network", "network", "dynamic-import"]);
    expect(
      codes(
        "const at = new Date(event.at); const n = Date.parse(event.at); const x = event.payload.seed * 2;",
      ),
    ).toEqual([]);
  });

  it("shows in the API report that a reducer's only inputs are the recorded event and its own last row", () => {
    const run = JSON.parse(
      readFileSync(join(REPO_ROOT, "packages/contracts/api/run.api.json"), "utf8"),
    );
    expect(run.exports.Projection.signature).toContain(
      "    apply(event: EventEnvelope, current: Row | undefined): Row | undefined;",
    );
    expect(run.exports.Projection.signature.join("\n")).not.toMatch(/clock|random|deps|options/iu);
  });

  it("reports a listed component that is missing, and each read with its location", () => {
    const root = writeTree(tempDir(), {
      "packages/x/src/shell.ts": "export const f = () => Math.random();\n",
    });
    expect(
      checkShell(root, [
        { path: "packages/x/src/shell.ts", component: "x" },
        { path: "packages/x/src/gone.ts", component: "y" },
      ]).map((f) => [f.code, f.path, f.line]),
    ).toEqual([
      ["randomness", "packages/x/src/shell.ts", 1],
      ["shell-component-missing", "packages/x/src/gone.ts", null],
    ]);
  });
});
