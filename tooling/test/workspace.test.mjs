// SD-001: workspace membership, expanded from pnpm-workspace.yaml, agrees with pnpm itself.
import { describe, expect, it } from "vitest";
import { REPO_ROOT, run } from "../lib/common.mjs";
import { listMembers } from "../lib/workspace.mjs";
import { pnpmBin } from "../pack/harness.mjs";
import { tempDir, writeTree } from "./helpers.mjs";

describe("workspace members", () => {
  it("expands include and exclude globs over package directories", () => {
    const root = writeTree(tempDir(), {
      "pnpm-workspace.yaml":
        "packages:\n  - packages/*\n  - '!packages/skip'\n  - tooling/package-templat?\n",
      "packages/a/package.json": { name: "a" },
      "packages/skip/package.json": { name: "skip" },
      "packages/a/nested/package.json": { name: "nested" },
      "tooling/package-template/package.json": { name: "t", private: true },
      "tooling/other/package.json": { name: "o" },
    });
    expect(
      listMembers(root)
        .map((m) => [m.rel, m.name, m.private])
        .sort(),
    ).toEqual([
      ["packages/a", "a", false],
      ["tooling/package-template", "t", true],
    ]);
  });

  it("matches the projects pnpm lists for this workspace, the root aside", () => {
    const listed = JSON.parse(
      run(pnpmBin(), ["ls", "-r", "--depth", "-1", "--json"], { cwd: REPO_ROOT }).stdout,
    )
      .map((p) => p.path)
      .filter((p) => p !== REPO_ROOT);
    expect(
      listMembers(REPO_ROOT)
        .map((m) => m.dir)
        .sort(),
    ).toEqual(listed.sort());
  });
});
