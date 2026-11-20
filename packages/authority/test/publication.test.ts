// T74 AC5 (REQ-ARCH-811; REQ-ARCH-1210): no C0 code path publishes. Every source a build or a run can
// execute (each package's `src` and `child` trees, the tooling outside its tests, and the examples) is
// scanned for a publication, dist-tag or tag command, and the scan catches each seeded form. The typed
// refusals and the held outcome are the kit's `release-actions-*` cases.
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import {
  PUBLICATION_ACTIONS,
  PUBLICATION_AUTHORITIES,
  authorizePublication,
} from "@heniochos/authority";
import { describe, expect, it } from "vitest";

const ROOT = fileURLToPath(new URL("../../../", import.meta.url));
/** A publishing command: an argv that starts with a release verb, a tag push, or a shell string that runs one. */
const PUBLISHES =
  /\[\s*["'](?:publish|dist-tag|tag)["']|["']--(?:follow-)?tags["']|\b(?:npm|pnpm|yarn) (?:publish|dist-tag)\b|\bgit (?:tag|push\b[^"'\n]*--tags)\b/u;
/** The release vocabulary names the verbs as data; like every authority source it imports no Node module (surface.test.ts). */
const VOCABULARY = ["packages/authority/src/publication.ts"];
const walk = (dir: string): string[] =>
  readdirSync(dir).flatMap((n) => {
    const p = join(dir, n);
    if (n === "node_modules" || n === "dist" || n === "test") {
      return [];
    }
    return statSync(p).isDirectory() ? walk(p) : /\.(ts|mjs|js|cjs)$/u.test(n) ? [p] : [];
  });

describe("no C0 path performs a release (T74 AC5)", () => {
  it("finds no publication, dist-tag or tag command in any executable source", () => {
    const packages = readdirSync(join(ROOT, "packages")).flatMap((p) =>
      ["src", "child"]
        .map((d) => join(ROOT, "packages", p, d))
        .filter((d) => statSync(d, { throwIfNoEntry: false })?.isDirectory()),
    );
    const files = [...packages, join(ROOT, "tooling"), join(ROOT, "examples")]
      .flatMap(walk)
      .filter((f) => !VOCABULARY.includes(relative(ROOT, f)));
    expect(files.length).toBeGreaterThan(100);
    const hits = files.flatMap((f) =>
      readFileSync(f, "utf8")
        .split("\n")
        .flatMap((l, i) => (PUBLISHES.test(l) ? [`${relative(ROOT, f)}:${i + 1}`] : [])),
    );
    expect(hits).toEqual([]);
  });

  it("catches each seeded publishing form, so the scan is not vacuous", () => {
    for (const line of [
      'run(pnpmBin(), ["publish", "--access", "public"]);',
      "execFileSync('npm', ['dist-tag', 'add', 'x@1', 'latest']);",
      'spawnSync("git", ["tag", "v1.0.0"]);',
      'spawnSync("git", ["push", "origin", "--tags"]);',
      'execSync("npm publish --tag next");',
    ]) {
      expect(PUBLISHES.test(line), line).toBe(true);
    }
  });

  it("never authorizes a release action, under any asserted authority", () => {
    for (const action of PUBLICATION_ACTIONS) {
      for (const source of PUBLICATION_AUTHORITIES) {
        for (const profile of [undefined, "release-profile@1"]) {
          const r = authorizePublication({
            action,
            target: "@heniochos/fixture@0.0.0",
            authority: { source, ...(profile ? { profile } : {}) },
          });
          expect(r.ok, `${action} ${source} ${profile}`).toBe(false);
        }
      }
    }
  });
});
