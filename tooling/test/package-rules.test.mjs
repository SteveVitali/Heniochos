// T8 AC7 and AC8 (REQ-DX-120, REQ-DX-121, REQ-DX-162, REQ-DX-109): the module, export and install
// rules of the AdoptionGraph gate, each over a fixture package that breaks one of them.
import { describe, expect, it } from "vitest";
import { ENGINES_NODE } from "../graph/isolation.mjs";
import { S, at, base, codes, manifest } from "./graph-fixtures.mjs";

const ledger = (over = {}, files = {}) =>
  base({ ledger: { manifest: manifest("ledger", over), files } });
const typed = (key, js = "./dist/index.js") => ({
  [key]: { types: "./dist/index.d.ts", default: js },
});

describe("module rules (REQ-DX-120)", () => {
  it("names the floor's oldest supported release in engines.node", () => {
    expect(ENGINES_NODE).toBe(">=24.15.0");
  });

  it("fails a CommonJS package, a require condition and a .cjs target", () => {
    let root = ledger({ type: "commonjs" }, { "dist/index.js": "module.exports = {};\n" });
    expect(codes(root)).toEqual([`esm.not-module ${at(root, "ledger", "type")}`]);
    root = ledger(
      { exports: { ".": { types: "./dist/index.d.ts", require: "./dist/index.cjs" } } },
      { "dist/index.cjs": "module.exports = {};\n" },
    );
    expect(codes(root)).toEqual([`esm.commonjs-entry ${at(root, "ledger", "exports", ".")}`]);
    root = ledger({ exports: { ".": { types: "./dist/index.d.ts", require: "./dist/index.js" } } });
    expect(codes(root)).toEqual([`esm.commonjs-entry ${at(root, "ledger", "exports", ".")}`]);
  });

  it("fails an export map that is not of named subpaths, a subpath without types or with types not first, and a pattern", () => {
    let root = ledger({ exports: "./dist/index.js" });
    expect(codes(root)).toEqual([`exports.not-subpath-map ${at(root, "ledger", "exports")}`]);
    root = ledger({
      exports: {
        ".": { default: "./dist/index.js" },
        "./b": { default: "./dist/index.js", types: "./dist/index.d.ts" },
        "./c/*": { types: "./dist/index.d.ts", default: "./dist/index.js" },
      },
    });
    expect(codes(root)).toEqual([
      `exports.subpath-without-types ${at(root, "ledger", "exports", ".")}`,
      `exports.types-not-first ${at(root, "ledger", "exports", "./b")}`,
      `exports.pattern-subpath ${at(root, "ledger", "exports", "./c/*")}`,
    ]);
  });

  it("fails an entry that is not compiled JavaScript with declarations, or is not built", () => {
    const root = ledger({
      exports: { ...typed(".", "./src/index.ts"), ...typed("./b", "./dist/b.js") },
    });
    expect(codes(root)).toEqual([
      `exports.target-not-compiled ${at(root, "ledger", "exports", ".")}`,
      `exports.target-missing ${at(root, "ledger", "exports", "./b")}`,
    ]);
  });

  it("fails a top-level await and an import-time effect, read from source and probed in the built module", () => {
    let root = ledger(
      {},
      { "src/index.ts": "export const x = await Promise.resolve(1);\nglobalThis.flag = 1;\n" },
    );
    expect(codes(root)).toEqual([
      "esm.top-level-await packages/ledger/src/index.ts:1",
      "esm.import-time-effect packages/ledger/src/index.ts:2",
    ]);
    root = ledger(
      {},
      {
        "src/index.ts": "export const t = setInterval(() => {}, 60_000);\n",
        "dist/index.js": "export const t = setInterval(() => {}, 60_000);\n",
      },
    );
    expect(codes(root)).toEqual(["esm.import-time-effect packages/ledger/src/index.ts"]);
  });

  it("fails a missing and a wrong engines.node", () => {
    let root = ledger({ engines: undefined });
    expect(codes(root)).toEqual(["engines.missing packages/ledger/package.json"]);
    root = ledger({ engines: { node: ">=24.0.0" } });
    expect(codes(root)).toEqual([
      `engines.not-floor-minimum ${at(root, "ledger", "engines", "node")}`,
    ]);
  });
});

describe("ambient context (REQ-DX-121)", () => {
  const als =
    'import { AsyncLocalStorage } from "node:async_hooks";\nexport const store = () => new AsyncLocalStorage();\n';

  it("fails a core part that relies on AsyncLocalStorage or diagnostics_channel", () => {
    expect(codes(ledger({}, { "src/index.ts": als }))).toEqual([
      "ambient-context packages/ledger/src/index.ts:1",
      "ambient-context packages/ledger/src/index.ts:2",
    ]);
    expect(
      codes(
        ledger(
          {},
          { "src/index.ts": 'import dc from "node:diagnostics_channel";\nexport const c = dc;\n' },
        ),
      ),
    ).toEqual(["ambient-context packages/ledger/src/index.ts:1"]);
  });

  it("leaves a composition and a part's tests alone", () => {
    const sdk = base({ sdk: { files: { "src/defaults/run.ts": als } } });
    expect(codes(sdk)).toEqual([]);
    expect(codes(ledger({}, { "test/als.test.ts": als }))).toEqual([]);
  });
});

describe("experimental and internal exports (REQ-DX-162)", () => {
  it("fails an experimental subpath outside ./experimental, and passes one under it", () => {
    const root = ledger({
      exports: { ...typed("."), ...typed("./next-experimental"), ...typed("./experimental") },
    });
    expect(codes(root)).toEqual([
      `experimental.outside-subpath ${at(root, "ledger", "exports", "./next-experimental")}`,
    ]);
  });

  it("fails an @experimental export of a stable entry, and an exported @internal symbol or internal subpath", () => {
    const dts =
      "/** @experimental */\nexport declare const next: number;\n/** @internal */\nexport declare const secret: number;\nexport declare const stable: number;\n";
    const root = ledger(
      { exports: { ...typed("."), ...typed("./internal"), ...typed("./internally-safe") } },
      { "dist/index.d.ts": dts },
    );
    expect(codes(root)).toEqual([
      `internal.exported ${at(root, "ledger", "exports", "./internal")}`,
      "experimental.outside-subpath packages/ledger/dist/index.d.ts:2",
      "internal.exported packages/ledger/dist/index.d.ts:4",
    ]);
  });

  it("passes an @experimental export of the ./experimental entry", () => {
    const root = ledger(
      {
        exports: {
          ...typed("."),
          "./experimental": { types: "./dist/experimental.d.ts", default: "./dist/index.js" },
        },
      },
      { "dist/experimental.d.ts": "/** @experimental */\nexport declare const next: number;\n" },
    );
    expect(codes(root)).toEqual([]);
  });

  it("fails an sdk default or the reference agent importing an experimental subpath, and passes sdk's own experimental entry", () => {
    const withExperimental = {
      manifest: manifest("ledger", { exports: { ...typed("."), ...typed("./experimental") } }),
    };
    const sdk = (files) => ({
      manifest: manifest("sdk", {
        peerDependencies: { [S("contracts")]: "^0", [S("ledger")]: "^0" },
      }),
      files,
    });
    const root = base({
      ledger: withExperimental,
      sdk: sdk({
        "src/index.ts": 'export * from "@heniochos/ledger/experimental";\n',
        "src/experimental/index.ts": 'export * from "@heniochos/ledger/experimental";\n',
      }),
      "reference-agent": {
        manifest: manifest("reference-agent", {
          peerDependencies: {},
          devDependencies: {},
          dependencies: { [S("sdk")]: "workspace:*" },
        }),
        files: { "src/index.ts": 'import "@heniochos/sdk/experimental";\n' },
      },
    });
    expect(codes(root)).toEqual([
      "deep-import packages/reference-agent/src/index.ts:1",
      "experimental.imported-by-default packages/reference-agent/src/index.ts:1",
      "experimental.imported-by-default packages/sdk/src/index.ts:1",
    ]);
  });
});

describe("install scripts and native helpers (REQ-DX-109)", () => {
  it("fails an install script, a gypfile and a packed binding.gyp", () => {
    const root = ledger({
      scripts: { preinstall: "x", postinstall: "y", test: "vitest run" },
      gypfile: true,
    });
    expect(codes(root)).toEqual([
      `install-script ${at(root, "ledger", "scripts", "preinstall")}`,
      `install-script ${at(root, "ledger", "scripts", "postinstall")}`,
      `install-script ${at(root, "ledger", "gypfile")}`,
    ]);
    const packed = {
      file: "ledger.tgz",
      name: S("ledger"),
      manifest: manifest("ledger"),
      entries: ["package/dist/index.js", "package/dist/index.d.ts", "package/binding.gyp"],
    };
    expect(codes(base(), { artifacts: [packed] })).toEqual(["install-script ledger.tgz"]);
  });

  it("passes a native helper declared as a per-platform optional dependency, and fails it declared otherwise", () => {
    const admissions = {
      "tooling/language/admissions.json": {
        nativeHelpers: [{ package: S("sandbox-linux"), adr: "ADR-999", paths: ["bin/*"] }],
        interopEdges: [],
      },
    };
    const peers = { [S("contracts")]: "^0", [S("sandbox")]: "^0" };
    const helper = (extra) => ({
      manifest: manifest("sandbox-linux", { peerDependencies: peers, ...extra }),
    });
    const local = (field) => ({
      manifest: manifest("sandbox-local", {
        peerDependencies: peers,
        [field]: { [S("sandbox-linux")]: "workspace:*" },
      }),
    });
    const ok = base(
      {
        sandbox: {},
        "sandbox-linux": helper({ os: ["linux"], cpu: ["x64", "arm64"] }),
        "sandbox-local": local("optionalDependencies"),
      },
      { files: admissions },
    );
    expect(codes(ok)).toEqual([]);
    const oneField = base(
      {
        sandbox: {},
        "sandbox-linux": helper({ os: ["linux"] }),
        "sandbox-local": local("optionalDependencies"),
      },
      { files: admissions },
    );
    expect(codes(oneField)).toEqual([
      `native-helper-not-per-platform ${at(oneField, "sandbox-linux", "name")}`,
    ]);
    // The helper edge is a same-part edge only: another part's optional dependency on it is not in the graph.
    const other = base(
      {
        tools: {},
        sandbox: {},
        "sandbox-linux": helper({ os: ["linux"], cpu: ["x64"] }),
        "tools-mcp": {
          manifest: manifest("tools-mcp", {
            peerDependencies: { [S("contracts")]: "^0", [S("tools")]: "^0" },
            optionalDependencies: { [S("sandbox-linux")]: "workspace:*" },
          }),
        },
      },
      { files: admissions },
    );
    expect(codes(other)).toEqual([
      `r0.edge-not-in-graph ${at(other, "tools-mcp", "optionalDependencies", S("sandbox-linux"))}`,
    ]);
    const bad = base(
      { sandbox: {}, "sandbox-linux": helper({}), "sandbox-local": local("dependencies") },
      { files: admissions },
    );
    const d = at(bad, "sandbox-local", "dependencies", S("sandbox-linux"));
    expect(codes(bad)).toEqual([
      `native-helper-not-per-platform ${at(bad, "sandbox-linux", "name")}`,
      `r0.edge-not-in-graph ${d}`,
      `satellite-without-reason ${at(bad, "sandbox-local", "name")}`,
      `native-helper-not-optional ${d}`,
    ]);
  });
});
