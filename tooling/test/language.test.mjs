// T7 AC3 (REQ-ARCH-913, Q22-1 A; spec §2.4 invariant 6; ADR-046): the language and native-code
// admission check passes on the tree and fails on an injected native addon, native build file,
// native-build dependency or executable not admitted by an ADR, on Python outside an interop edge,
// and on a non-TypeScript part source.
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { describe, expect, it } from "vitest";
import { REPO_ROOT } from "../lib/common.mjs";
import { checkLanguage, isExecutable, languageAdmissionCheck } from "../language/admission.mjs";
import { fixtureWorkspace } from "./helpers.mjs";

const part = (name, extra = {}) => ({
  name: `@heniochos/${name}`,
  version: "0.0.0",
  type: "module",
  engines: { node: ">=24.0.0" },
  scripts: { build: "tsc -p tsconfig.build.json", test: "vitest run" },
  ...extra,
});
const adr = (id, status, names) => ({
  [`docs/adr/${id}-helper.md`]: `# ${id}: A helper\n\n- **Status:** ${status}\n- **Date:** 2026-11-12\n\n## Decision\n\nAdmits ${names}.\n`,
});
const base = {
  "packages/model/package.json": part("model"),
  "packages/model/src/index.ts": "export const x = 1;\n",
  "packages/model/src/data.json": "{}\n",
  "packages/model/src/view.tsx": "export const v = 1;\n",
  "packages/model/test/release-gates/abort.mjs": "export const abortScenarios = [];\n",
  "packages/sandbox-linux/package.json": part("sandbox-linux"),
  "packages/sandbox-linux/src/index.ts": "export const launcher = 1;\n",
  "packages/interop/package.json": part("interop"),
  "packages/interop/src/index.ts": "export const y = 1;\n",
};
const ELF = Buffer.from([0x7f, 0x45, 0x4c, 0x46, 2, 1, 1, 0, ...new Array(56).fill(0)]);
const PE = Buffer.concat([
  Buffer.from("MZ"),
  Buffer.alloc(58),
  Buffer.from([64, 0, 0, 0]),
  Buffer.from("PE\0\0"),
]);
const none = { nativeHelpers: [], interopEdges: [] };

/** A fixture workspace with `files` (Buffers written as bytes). */
function tree(files = {}) {
  const text = Object.fromEntries(Object.entries(files).filter(([, v]) => !Buffer.isBuffer(v)));
  const root = fixtureWorkspace({ ...base, ...text });
  for (const [p, v] of Object.entries(files)) {
    if (Buffer.isBuffer(v)) {
      mkdirSync(dirname(join(root, p)), { recursive: true });
      writeFileSync(join(root, p), v);
    }
  }
  return root;
}
const codes = (root, admissions = none) =>
  checkLanguage(root, admissions).map((f) => `${f.code} ${f.path}`);

describe("language and native-code admission (REQ-ARCH-913)", () => {
  it("passes on the tree", () => {
    expect(languageAdmissionCheck.run({ root: REPO_ROOT }).findings).toEqual([]);
  });

  it("passes TypeScript parts built with tsc for the reference Node line, with JSON data and test helpers in JavaScript", () => {
    expect(codes(tree())).toEqual([]);
  });

  it("fails on a native addon, a native build file, a native-build dependency or script, native source and executables", () => {
    const root = tree({
      "packages/model/prebuilds/darwin-arm64/model.node": ELF,
      "packages/model/binding.gyp": "{}\n",
      "packages/model/package.json": part("model", {
        gypfile: true,
        devDependencies: { "node-gyp": "11.0.0" },
        scripts: { build: "tsc -p tsconfig.build.json", install: "node-gyp rebuild" },
      }),
      "packages/model/native/Cargo.toml": "[package]\n",
      "packages/model/native/src/main.rs": "fn main() {}\n",
      "packages/model/bin/helper": ELF,
      "packages/model/bin/helper.exe": PE,
      "packages/model/docs/MZ.md": "MZ is not an executable on its own.\n",
    });
    expect(codes(root).sort()).toEqual([
      "native-addon packages/model/prebuilds/darwin-arm64/model.node",
      "native-binary packages/model/bin/helper",
      "native-binary packages/model/bin/helper.exe",
      "native-build-config packages/model/binding.gyp",
      "native-build-config packages/model/native/Cargo.toml",
      "native-build-config packages/model/package.json",
      "native-build-dependency packages/model/package.json",
      "native-build-script packages/model/package.json",
      "native-source packages/model/native/src/main.rs",
    ]);
  });

  it("fails on Python outside an interop edge: a source, a project file, a script", () => {
    const root = tree({
      "packages/model/scripts/gen.py": "print(1)\n",
      "packages/model/pyproject.toml": "[project]\n",
      "packages/model/package.json": part("model", {
        scripts: { build: "tsc -p tsconfig.build.json", gen: "python3 scripts/gen.py" },
      }),
    });
    expect(codes(root).sort()).toEqual([
      "python-outside-interop-edge packages/model/package.json",
      "python-outside-interop-edge packages/model/pyproject.toml",
      "python-outside-interop-edge packages/model/scripts/gen.py",
    ]);
  });

  it("fails on a non-TypeScript part source, a build that is not tsc, and an engines range without the reference line", () => {
    const root = tree({
      "packages/model/src/helper.js": "export const h = 1;\n",
      "packages/model/src/notes.md": "notes\n",
      "packages/interop/package.json": part("interop", {
        engines: { node: ">=24.0.0 <26" },
        scripts: { build: "esbuild src/index.ts" },
      }),
    });
    expect(codes(root).sort()).toEqual([
      "build-not-typescript packages/interop/package.json",
      "non-typescript-source packages/model/src/helper.js",
      "non-typescript-source packages/model/src/notes.md",
      "reference-runtime-not-admitted packages/interop/package.json",
    ]);
  });

  it("admits an exec-boundary helper only by an Accepted ADR that names it, in a satellite row; never a .node addon", () => {
    const helper = {
      "packages/sandbox-linux/native/Cargo.toml": "[package]\n",
      "packages/sandbox-linux/native/src/main.rs": "fn main() {}\n",
      "packages/sandbox-linux/bin/launcher": ELF,
    };
    const entry = {
      package: "@heniochos/sandbox-linux",
      adr: "ADR-900",
      paths: ["native/**", "bin/**"],
    };
    const admitted = { ...none, nativeHelpers: [entry] };
    const unadmitted = [
      "native-binary packages/sandbox-linux/bin/launcher",
      "native-build-config packages/sandbox-linux/native/Cargo.toml",
      "native-source packages/sandbox-linux/native/src/main.rs",
    ];
    expect(
      codes(
        tree({ ...helper, ...adr("ADR-900", "Accepted", "`@heniochos/sandbox-linux`") }),
        admitted,
      ),
    ).toEqual([]);
    expect(
      codes(
        tree({
          ...helper,
          "packages/sandbox-linux/tools/probe.c": "int main(void) { return 0; }\n",
          ...adr("ADR-900", "Accepted", "`@heniochos/sandbox-linux`"),
        }),
        admitted,
      ),
    ).toEqual(["native-source packages/sandbox-linux/tools/probe.c"]);
    expect(
      codes(
        tree({ ...helper, ...adr("ADR-900", "Accepted", "`@heniochos/sandbox-linux`") }),
      ).sort(),
    ).toEqual(unadmitted);
    expect(codes(tree(helper), admitted).sort()).toEqual([
      "admission-adr-missing tooling/language/admissions.json",
      ...unadmitted,
    ]);
    expect(
      codes(
        tree({ ...helper, ...adr("ADR-900", "Proposed", "`@heniochos/sandbox-linux`") }),
        admitted,
      )[0],
    ).toBe("admission-adr-missing tooling/language/admissions.json");
    expect(
      codes(tree({ ...helper, ...adr("ADR-900", "Accepted", "another package") }), admitted)[0],
    ).toBe("admission-adr-unbound tooling/language/admissions.json");
    const core = {
      ...none,
      nativeHelpers: [{ ...entry, package: "@heniochos/model", paths: ["**"] }],
    };
    expect(
      codes(
        tree({
          "packages/model/bin/launcher": ELF,
          ...adr("ADR-900", "Accepted", "`@heniochos/model`"),
        }),
        core,
      ),
    ).toEqual([
      "admission-not-satellite tooling/language/admissions.json",
      "native-binary packages/model/bin/launcher",
    ]);
    const addon = {
      ...helper,
      "packages/sandbox-linux/bin/addon.node": ELF,
      ...adr("ADR-900", "Accepted", "`@heniochos/sandbox-linux`"),
    };
    expect(codes(tree(addon), admitted)).toEqual([
      "native-addon packages/sandbox-linux/bin/addon.node",
    ]);
    expect(
      codes(tree(helper), {
        ...none,
        nativeHelpers: [{ package: "@heniochos/sandbox-linux", adr: "ADR-900" }],
      })[0],
    ).toBe("admission-malformed tooling/language/admissions.json");
  });

  it("admits Python only at a declared interop edge that an Accepted ADR names, never at a C0 row", () => {
    const files = {
      "packages/interop/bridge/run.py": "print(1)\n",
      "packages/model/tool.py": "print(1)\n",
      ...adr("ADR-901", "Accepted", "`@heniochos/interop` and `@heniochos/model`"),
    };
    const edges = {
      ...none,
      interopEdges: [
        { package: "@heniochos/interop", adr: "ADR-901" },
        { package: "@heniochos/model", adr: "ADR-901" },
      ],
    };
    expect(codes(tree(files), edges)).toEqual([
      "interop-edge-at-c0 tooling/language/admissions.json",
      "python-outside-interop-edge packages/model/tool.py",
    ]);
  });

  it("recognises executables by their magic bytes, not their names", () => {
    const root = tree({
      "packages/model/a": ELF,
      "packages/model/b": PE,
      "packages/model/c.md": "MZ text\n",
      "packages/model/d": Buffer.from([0xcf, 0xfa, 0xed, 0xfe, 7, 0, 0, 1]),
      "packages/model/e": Buffer.concat([Buffer.from("XX"), PE.subarray(2)]),
    });
    expect(
      ["a", "b", "c.md", "d", "e"].map((f) => isExecutable(join(root, "packages/model", f))),
    ).toEqual([true, true, false, true, false]);
  });
});
