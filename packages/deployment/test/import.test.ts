// T85 AC1 (REQ-PLAT-325; spec §2.4 invariants 2 and 5): the package's manifest names `contracts` as its
// only dependency, its source imports nothing but `contracts` and its own modules and never reads the
// `process` global, and importing it, then constructing a supervisor, under a throwing clock, file
// system, home directory and environment touches none of them. The harness's denial is shown live.
import { spawnSync } from "node:child_process";
import { readFileSync, readdirSync } from "node:fs";
import { fileURLToPath, pathToFileURL } from "node:url";
import ts from "typescript";
import { describe, expect, it } from "vitest";

const PACKAGE_DIR = fileURLToPath(new URL("..", import.meta.url));
const DIST = pathToFileURL(`${PACKAGE_DIR}dist/index.js`).href;
const PRELOAD = pathToFileURL(fileURLToPath(new URL("fixtures/deny-ambient.mjs", import.meta.url)));

/** Runs `body` in a fresh Node process under the denying preload; its report lists every access made. */
function underDenial(body: string): { readonly error: string | null; readonly touched: string[] } {
  const script = `let error = null; try { ${body} } catch (e) { error = e.message; } console.log(JSON.stringify({ error, ...globalThis.__ambient.restore() }));`;
  const r = spawnSync(
    process.execPath,
    ["--import", PRELOAD.href, "--input-type=module", "-e", script],
    { cwd: PACKAGE_DIR, encoding: "utf8" },
  );
  expect(r.status, r.stderr).toBe(0);
  return JSON.parse(r.stdout) as { error: string | null; touched: string[] };
}

describe("the deployment package at import (AC1)", () => {
  it("imports, and constructs a supervisor, with the clock, file system, home directory and environment stubbed to throw, and touches none", () => {
    const construct = `const m = await import(${JSON.stringify(DIST)});
      const port = { check() { throw new Error("no port is called at construction"); } };
      const supervisor = m.createDeploymentSupervisor({ deployment: "local" }, {
        host: { facts() { throw new Error("no host fact is read at construction"); } },
        custody: port, store: port, engine: port,
      });
      if (supervisor.status().state !== "idle") throw new Error("not idle");`;
    expect(underDenial(construct)).toEqual({ error: null, touched: [] });
  });

  it("the stubs catch each kind of access (the harness is live)", () => {
    for (const [probe, label] of [
      ['(await import("node:fs")).readFileSync("package.json")', "fs.readFileSync"],
      ['await (await import("node:fs/promises")).readFile("package.json")', "fs/promises.readFile"],
      ['(await import("node:os")).homedir()', "os.homedir"],
      ["process.env.HOME", "process.env"],
      ["Date.now()", "Date.now"],
      ["new Date()", "new Date()"],
    ] as const) {
      expect(underDenial(`${probe};`).touched, label).toEqual([label]);
    }
  });

  it("names contracts as its only dependency: a peer, with contracts and testkit as workspace dev links", () => {
    const manifest = JSON.parse(readFileSync(`${PACKAGE_DIR}package.json`, "utf8")) as Record<
      string,
      unknown
    >;
    // The peer covers exactly contracts' compatibility unit, `^0.y.0` in 0.x (ADR-052), read from its manifest.
    const { version } = JSON.parse(
      readFileSync(`${PACKAGE_DIR}../contracts/package.json`, "utf8"),
    ) as { version: string };
    const unit = version.split(".").slice(0, 2).join(".");
    expect(manifest.peerDependencies).toEqual({ "@heniochos/contracts": `^${unit}.0` });
    expect(manifest.devDependencies).toEqual({
      "@heniochos/contracts": "workspace:*",
      "@heniochos/testkit": "workspace:*",
    });
    for (const key of ["dependencies", "optionalDependencies", "bundleDependencies"]) {
      expect(manifest[key], key).toBeUndefined();
    }
    expect(manifest.sideEffects).toBe(false);
  });

  it("its source imports only contracts and its own modules, and never names the process global", () => {
    const dir = `${PACKAGE_DIR}src/`;
    for (const file of readdirSync(dir).filter((f) => f.endsWith(".ts"))) {
      const source = ts.createSourceFile(
        file,
        readFileSync(dir + file, "utf8"),
        ts.ScriptTarget.Latest,
      );
      const specifiers: string[] = [];
      const globals: string[] = [];
      const visit = (node: ts.Node): void => {
        if (
          (ts.isImportDeclaration(node) || ts.isExportDeclaration(node)) &&
          node.moduleSpecifier
        ) {
          specifiers.push((node.moduleSpecifier as ts.StringLiteral).text);
        }
        if (ts.isIdentifier(node) && node.text === "process") {
          globals.push(node.text);
        }
        ts.forEachChild(node, visit);
      };
      visit(source);
      expect(
        specifiers.filter((s) => s !== "@heniochos/contracts" && !s.startsWith("./")),
        file,
      ).toEqual([]);
      expect(globals, file).toEqual([]);
    }
  });
});
