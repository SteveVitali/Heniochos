import { cpSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { afterAll } from "vitest";
import { REPO_ROOT } from "../lib/common.mjs";

const made = [];
afterAll(() => {
  for (const d of made) {
    rmSync(d, { recursive: true, force: true });
  }
});

/** A fresh directory outside the checkout, removed after the file's tests. */
export function tempDir() {
  const d = mkdtempSync(join(tmpdir(), "heniochos-test-"));
  made.push(d);
  return d;
}

/** Writes { relativePath: content } under root (objects are written as JSON). */
export function writeTree(root, files) {
  for (const [p, content] of Object.entries(files)) {
    mkdirSync(dirname(join(root, p)), { recursive: true });
    writeFileSync(
      join(root, p),
      typeof content === "string" ? content : JSON.stringify(content, null, 2),
    );
  }
  return root;
}

/** Copies repository paths into root at the same relative paths. */
export function copyFromRepo(root, ...paths) {
  for (const p of paths) {
    cpSync(join(REPO_ROOT, p), join(root, p), { recursive: true });
  }
  return root;
}

/** A fixture workspace over `packages/*` with the real package graph, plus `files`. */
export function fixtureWorkspace(files) {
  const root = copyFromRepo(tempDir(), "docs/2_canonical_spec_artifacts/package-graph.csv");
  return writeTree(root, { "pnpm-workspace.yaml": "packages:\n  - packages/*\n", ...files });
}
