// AC1 (REQ-PLAT-103) and AC9 (REQ-DX-533): pack every workspace package, then install the set into
// a fresh, empty cache, config and HOME per C0-advertised target, importing with type stripping off.
import { cpSync, readFileSync, symlinkSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { beforeAll, describe, expect, it } from "vitest";
import { REPO_ROOT, readJson, run } from "../lib/common.mjs";
import { readMatrix, resolveLine } from "../matrix/node-lines.mjs";
import {
  TARGETS_FILE,
  checkPackedShape,
  emptyCacheInstall,
  hostDescription,
  installMatrix,
  packAll,
} from "../pack/harness.mjs";
import { copyFromRepo, tempDir, writeTree } from "./helpers.mjs";

let artifacts;
beforeAll(() => {
  // Two packages copied from the template, so "every workspace package" means more than one.
  const root = copyFromRepo(tempDir(), "tsconfig.base.json", "tooling/package-template");
  symlinkSync(join(REPO_ROOT, "node_modules"), join(root, "node_modules"));
  cpSync(join(root, "tooling/package-template"), join(root, "packages/second"), {
    recursive: true,
  });
  const second = join(root, "packages/second/package.json");
  writeFileSync(
    second,
    readFileSync(second, "utf8").replace(
      "@heniochos/package-template",
      "@heniochos/second-fixture",
    ),
  );
  writeTree(root, {
    "pnpm-workspace.yaml": "packages:\n  - packages/*\n  - tooling/package-template\n",
    "package.json": { name: "fixture-root", private: true },
  });
  for (const dir of ["tooling/package-template", "packages/second"]) {
    expect(
      run(process.execPath, [
        join(REPO_ROOT, "node_modules/typescript/bin/tsc"),
        "-p",
        join(root, dir, "tsconfig.build.json"),
      ]).status,
    ).toBe(0);
  }
  artifacts = packAll(root, join(root, "out"));
});

describe("packed artifacts (REQ-PLAT-103)", () => {
  it("packs every workspace package to compiled .js plus .d.ts, with no TypeScript source", () => {
    expect(artifacts.map((a) => a.name).sort()).toEqual([
      "@heniochos/package-template",
      "@heniochos/second-fixture",
    ]);
    for (const a of artifacts) {
      expect(a.entries).toEqual(
        expect.arrayContaining([
          "package/package.json",
          "package/dist/index.js",
          "package/dist/index.d.ts",
        ]),
      );
      expect(a.entries.filter((e) => /\.(c|m)?tsx?$/.test(e) && !e.endsWith(".d.ts"))).toEqual([]);
      expect(a.sha256).toMatch(/^[0-9a-f]{64}$/);
    }
    expect(checkPackedShape(artifacts)).toEqual([]);
  });

  it("flags TypeScript source, an uncompiled export and missing declarations", () => {
    const base = {
      file: "x.tgz",
      manifest: { exports: { ".": { types: "./dist/index.d.ts", default: "./dist/index.js" } } },
    };
    const shape = (entries, manifest = base.manifest) =>
      checkPackedShape([{ ...base, manifest, entries }]).map((f) => f.code);
    expect(
      shape(["package/dist/index.js", "package/dist/index.d.ts", "package/src/index.ts"]),
    ).toEqual(["typescript-source-packed"]);
    expect(shape(["package/dist/index.js"])).toEqual(["declarations-missing"]);
    expect(shape(["package/src/index.ts"], { exports: "./src/index.ts" })).toEqual([
      "typescript-source-packed",
      "export-not-compiled-js",
    ]);
  });
});

describe("empty-cache install harness (REQ-DX-533, C0 slice)", () => {
  it("records the installer's result per advertised target, each import run with type stripping off", () => {
    const { host, cells } = installMatrix(REPO_ROOT, artifacts);
    const { installers, targets } = readJson(join(REPO_ROOT, TARGETS_FILE));
    expect(cells.map((c) => `${c.target}/${c.installer}`)).toEqual(
      targets.flatMap((t) => installers.map((i) => `${t.id}/${i}`)),
    );
    const { def } = readMatrix(REPO_ROOT);
    for (const c of cells) {
      const t = targets.find((x) => x.id === c.target);
      const runnable =
        host.os === t.os &&
        host.arch === t.arch &&
        host.osVersion === t.osVersion &&
        resolveLine(
          REPO_ROOT,
          def.lines.find((l) => l.major === t.nodeLine),
        );
      if (runnable) {
        expect(c).toMatchObject({
          status: "pass",
          installExit: 0,
          imports: artifacts.map((a) => ({ name: a.name, ok: true })),
        });
      } else {
        expect(c.status).toBe("not-run");
      }
    }
  });

  it("records an injected install failure as a failure, and an unrunnable target as not-run", () => {
    const corrupt = join(tempDir(), "corrupt-0.0.0.tgz");
    writeFileSync(corrupt, "not a tarball");
    const node = process.execPath;
    for (const installer of ["npm", "pnpm"]) {
      expect(
        emptyCacheInstall({ artifacts: [{ name: "corrupt", path: corrupt }], node, installer }),
      ).toMatchObject({ status: "fail", imports: [] });
    }
    const away = installMatrix(REPO_ROOT, artifacts, {
      host: { ...hostDescription(), os: "linux" },
    });
    expect(away.cells.map((c) => c.status)).toEqual(away.cells.map(() => "not-run"));
  });
});
