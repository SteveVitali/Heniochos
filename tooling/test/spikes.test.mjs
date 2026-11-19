// AC8 (REQ-PLAT-232, REQ-SCOPE-106): spikes/ stays out of the workspace, build and packed graphs.
import { writeFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { REPO_ROOT, run } from "../lib/common.mjs";
import { listMembers } from "../lib/workspace.mjs";
import { checkSpikes } from "../scan/rules.mjs";
import { tempDir, writeTree } from "./helpers.mjs";

function workspace(extra = {}) {
  return writeTree(tempDir(), {
    "package.json": { name: "root", private: true },
    "pnpm-workspace.yaml": "packages:\n  - packages/*\n",
    "packages/core/package.json": { name: "@heniochos/core", version: "0.0.0" },
    "packages/core/src/index.ts": "export const a = 1;\n",
    "spikes/demo/package.json": { name: "@spike/demo", version: "0.0.0" },
    "spikes/demo/inputs/kit/package.json": { name: "kit-input", version: "0.0.0" },
    "spikes/demo/index.ts": "export const s = 1;\n",
    "spikes/demo/results/sheet.csv": "metric,value\nlatency_ms,12\n",
    ...extra,
  });
}
const codes = (root, artifacts) =>
  checkSpikes(root, artifacts).map((f) => `${f.code}@${f.path}${f.line ? `:${f.line}` : ""}`);

describe("spikes exclusion (REQ-SCOPE-106, REQ-PLAT-232)", () => {
  it("passes on the clean tree, whose workspace has no member under spikes/", () => {
    expect(checkSpikes(REPO_ROOT)).toEqual([]);
    expect(listMembers(REPO_ROOT).filter((m) => m.rel.startsWith("spikes/"))).toEqual([]);
    expect(codes(workspace())).toEqual([]);
  });

  it.each([
    [
      'import { s } from "../../../spikes/demo/index.js";',
      "imports-spikes@packages/core/src/index.ts:2",
    ],
    ['export * from "@spike/demo";', "imports-spikes@packages/core/src/index.ts:2"],
    ['const k = require("kit-input");', "imports-spikes@packages/core/src/index.ts:2"],
  ])("fails the build check on an injected spike import: %s", (line, expected) => {
    expect(
      codes(workspace({ "packages/core/src/index.ts": `export const a = 1;\n${line}\n` })),
    ).toEqual([expected]);
  });

  it("fails when spikes/ enters the workspace or build graph", () => {
    expect(
      codes(workspace({ "pnpm-workspace.yaml": "packages:\n  - packages/*\n  - spikes/*\n" })),
    ).toEqual([
      "workspace-glob-reaches-spikes@pnpm-workspace.yaml:3",
      "spike-is-workspace-member@spikes/demo/package.json",
    ]);
    expect(
      codes(
        workspace({
          "packages/core/package.json": {
            name: "@heniochos/core",
            dependencies: { demo: "file:../../spikes/demo" },
          },
        }),
      ),
    ).toEqual(["build-graph-reaches-spikes@packages/core/package.json"]);
    expect(
      codes(
        workspace({
          "packages/core/tsconfig.json": { references: [{ path: "../../spikes/demo" }] },
        }),
      ),
    ).toEqual(["build-graph-reaches-spikes@packages/core/tsconfig.json"]);
  });

  it("fails when a packed tarball carries a spikes/ path", () => {
    const artifact = (entries) => ({ file: "core-0.0.0.tgz", entries });
    expect(
      codes(workspace(), [artifact(["package/package.json", "package/dist/index.js"])]),
    ).toEqual([]);
    expect(
      codes(workspace(), [artifact(["package/package.json", "package/spikes/demo/index.js"])]),
    ).toEqual(["packed-spikes-path@core-0.0.0.tgz"]);
  });

  it("fails when spike measurement evidence changes, and never writes under spikes/", () => {
    const root = workspace();
    const git = (...args) =>
      run("git", ["-c", "user.name=t", "-c", "user.email=t@t", ...args], { cwd: root });
    expect(git("init", "-q").status).toBe(0);
    git("add", "-A");
    expect(git("commit", "-qm", "fixture").status).toBe(0);
    expect(codes(root)).toEqual([]);
    expect(git("status", "--porcelain", "--", "spikes").stdout).toBe("");
    writeFileSync(join(root, "spikes/demo/results/sheet.csv"), "metric,value\nlatency_ms,13\n");
    expect(codes(root)).toEqual(["spike-evidence-modified@spikes"]);
  });
});
