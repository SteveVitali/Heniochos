// T7 AC1 (spec §2.4 invariant 5; package-graph.csv): the testkit scaffold imports with no side
// effects, and its one graph dependency, contracts, resolves to the workspace's single copy.
import { spawnSync } from "node:child_process";
import { realpathSync } from "node:fs";
import { createRequire } from "node:module";
import { fileURLToPath, pathToFileURL } from "node:url";
import { describe, expect, it } from "vitest";

const PACKAGE_DIR = fileURLToPath(new URL("..", import.meta.url));
const DIST = pathToFileURL(`${PACKAGE_DIR}dist/index.js`).href;
/** T2's ambient-denial preload (one source): each file, process, network, environment, clock, randomness or stdio access records itself and throws. */
const DENY = new URL("../../contracts/test/fixtures/deny-ambient.mjs", import.meta.url).href;

describe("testkit scaffold", () => {
  it("imports with every ambient access denied, and touches none", () => {
    const script = `let error = null; try { await import(${JSON.stringify(DIST)}); } catch (e) { error = String(e); } console.log(JSON.stringify({ error, ...globalThis.__ambient.restore() }));`;
    const r = spawnSync(process.execPath, ["--import", DENY, "--input-type=module", "-e", script], {
      cwd: PACKAGE_DIR,
      encoding: "utf8",
    });
    expect(r.status).toBe(0);
    expect(JSON.parse(r.stdout)).toEqual({ error: null, touched: [], added: [], listeners: [] });
  });

  it("resolves its one graph dependency, contracts, to the workspace's single copy", () => {
    const resolved = createRequire(import.meta.url).resolve("@heniochos/contracts");
    expect(realpathSync(resolved)).toBe(
      realpathSync(fileURLToPath(new URL("../../contracts/dist/index.js", import.meta.url))),
    );
  });
});
