// AC3 (REQ-DX-161, REQ-DX-160, REQ-DX-167, REQ-POS-325) and AC6 (REQ-DX-168): the breaking-change
// classifier, the bump gate and the Node-line rule.
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { run } from "../lib/common.mjs";
import { writeApi } from "../api/report.mjs";
import {
  bumpSize,
  checkBumps,
  classify,
  nodeLines,
  refSurfaces,
  treeSurfaces,
} from "../api/semver.mjs";
import { fixtureWorkspace as workspace } from "./helpers.mjs";

const NOW = new Date("2026-11-12T12:00:00Z");
const fn = (sig, extra = {}) => ({ kind: "function", signature: [sig], doc: "d0", ...extra });
/** One package's reports: { dir, pkg, entries }, with package-report fields overridden by `over`. */
function surface(name, over = {}, exports = { run: fn("function run(): void;") }, internal = {}) {
  const pkg = {
    report: "heniochos/package-report@1",
    package: `@heniochos/${name}`,
    version: "1.0.0",
    graph: { part: name, kind: "core", tier: "C0" },
    engines: ">=24.0.0",
    runtimes: ["node"],
    entries: ["."],
    asyncExports: [],
    schemas: {},
    vocabularies: {},
    kinds: {},
    safetyDefaults: {},
    upcasters: [],
    migrations: [],
    apiVersions: {},
    releases: {},
    ...over,
  };
  return {
    dir: `packages/${name}`,
    pkg,
    entries: {
      ".": {
        report: "heniochos/api-report@1",
        package: pkg.package,
        entry: ".",
        exports,
        internal,
      },
    },
  };
}
const set = (...s) => new Map(s.map((x) => [x.pkg.package, x]));
const sized = (before, after, now = NOW) =>
  classify(set(...before), set(...after), { now }).changes.map((c) => [
    c.package.replace("@heniochos/", ""),
    c.size,
    c.code,
  ]);

describe("the breaking-change classifier (REQ-DX-161)", () => {
  it("marks each REQ-DX-161 case breaking, one fixture per case", () => {
    const vocab = { "heniochos/x@1#/properties/mode": ["a", "b"] };
    expect(
      sized(
        [surface("x", { vocabularies: vocab })],
        [surface("x", { vocabularies: { "heniochos/x@1#/properties/mode": ["a"] } })],
      ),
    ).toEqual([["x", "major", "vocabulary-value-removed"]]);
    expect(sized([surface("x", { kinds: { "x.thing.done": [1] } })], [surface("x")])).toEqual([
      ["x", "major", "event-kind-removed"],
    ]);
    expect(
      sized(
        [surface("x", { schemas: { "heniochos/x@1": "aa" } })],
        [surface("x", { schemas: { "heniochos/x@2": "bb" } })],
      ),
    ).toEqual([
      ["x", "major", "schema-major-changed"],
      ["x", "minor", "schema-added"],
    ]);
    expect(
      sized(
        [surface("x", { kinds: { "x.thing.done": [1] } })],
        [surface("x", { kinds: { "x.thing.done": [2] } })],
      ),
    ).toEqual([
      ["x", "major", "payload-version-without-upcaster"],
      ["x", "minor", "payload-version-added"],
    ]);
    const ladder = ["on", "off"];
    expect(
      sized(
        [surface("x", { safetyDefaults: { sandbox: { value: "on", ladder } } })],
        [surface("x", { safetyDefaults: { sandbox: { value: "off", ladder } } })],
      ),
    ).toEqual([["x", "major", "safety-default-loosened"]]);
    const core = surface("model"),
      satellite = surface("model-aisdk", {
        graph: { part: "model", kind: "satellite", tier: "C0" },
      });
    expect(sized([core, satellite], [core])).toEqual([["model", "major", "satellite-removed"]]);
    const foo = { Foo: fn("function Foo(): void;") };
    expect(
      sized(
        [surface("a", {}, { ...foo, run: fn("function run(): void;") }), surface("b", {}, {})],
        [surface("a"), surface("b", {}, foo)],
      ),
    ).toEqual([
      ["a", "major", "entry-point-moved"],
      ["b", "minor", "export-added"],
    ]);
  });

  it("sizes the non-breaking counterparts: an upcaster, a tightened default, additions", () => {
    expect(
      sized(
        [surface("x", { kinds: { "x.thing.done": [1] } })],
        [
          surface("x", {
            kinds: { "x.thing.done": [2] },
            upcasters: [{ kind: "x.thing.done", from: 1, to: 2 }],
          }),
        ],
      ),
    ).toEqual([
      ["x", "minor", "payload-version-upcast"],
      ["x", "minor", "payload-version-added"],
      ["x", "minor", "upcaster-added"],
    ]);
    const ladder = ["on", "off"];
    expect(
      sized(
        [surface("x", { safetyDefaults: { sandbox: { value: "off", ladder } } })],
        [surface("x", { safetyDefaults: { sandbox: { value: "on", ladder } } })],
      ),
    ).toEqual([["x", "minor", "safety-default-tightened"]]);
    expect(
      sized(
        [surface("x", { vocabularies: { k: ["a"] }, kinds: {} })],
        [surface("x", { vocabularies: { k: ["a", "b"] }, kinds: { "x.thing.done": "unknown" } })],
      ),
    ).toEqual([
      ["x", "minor", "vocabulary-value-added"],
      ["x", "minor", "event-kind-added"],
    ]);
    expect(
      sized([surface("x", { upcasters: [{ kind: "k", from: 1, to: 2 }] })], [surface("x")]),
    ).toEqual([["x", "major", "upcaster-removed"]]);
  });

  it("sizes export changes by U1 V9: removal or signature a major, addition a minor, documentation a patch", () => {
    const base = { run: fn("function run(): void;") };
    expect(sized([surface("x", {}, base)], [surface("x", {}, {})])).toEqual([
      ["x", "major", "export-removed"],
    ]);
    expect(
      sized(
        [surface("x", {}, base)],
        [surface("x", {}, { run: fn("function run(n: number): void;") })],
      ),
    ).toEqual([["x", "major", "signature-changed"]]);
    expect(
      sized(
        [surface("x", {}, base)],
        [surface("x", {}, { run: fn("function run(): void;", { async: true }) })],
      ),
    ).toEqual([["x", "major", "signature-changed"]]);
    expect(
      sized(
        [surface("x", {}, base)],
        [surface("x", {}, { ...base, more: fn("function more(): void;") })],
      ),
    ).toEqual([["x", "minor", "export-added"]]);
    expect(
      sized(
        [surface("x", {}, base)],
        [surface("x", {}, { run: fn("function run(): void;", { doc: "d1" }) })],
      ),
    ).toEqual([["x", "patch", "doc-changed"]]);
    expect(
      sized(
        [surface("x", {}, base)],
        [
          surface(
            "x",
            {},
            { run: fn("function run(): void;", { doc: "d1", deprecated: { since: "1.1.0" } }) },
          ),
        ],
      ),
    ).toEqual([["x", "minor", "deprecation-changed"]]);
    expect(
      sized(
        [surface("x", {}, base, { Opts: ["interface Opts {}"] })],
        [surface("x", {}, base, { Opts: ["interface Opts { a: 1 }"] })],
      ),
    ).toEqual([["x", "major", "signature-changed"]]);
    expect(
      sized(
        [surface("x", { entries: ["."] })],
        [
          {
            ...surface("x", { entries: [".", "./run"] }),
            entries: { ...surface("x").entries, "./run": { exports: {}, internal: {} } },
          },
        ],
      ),
    ).toEqual([["x", "minor", "entry-point-added"]]);
  });
});

describe("the version-bump gate (REQ-DX-160, REQ-DX-167; U1 V7, V9)", () => {
  it("sizes a recorded bump, with the minor as the breaking position in 0.x", () => {
    expect(
      [
        ["1.2.3", "2.0.0"],
        ["1.2.3", "1.3.0"],
        ["1.2.3", "1.2.4"],
        ["1.2.3", "1.2.3"],
        ["0.1.0", "0.2.0"],
        ["0.1.0", "0.1.1"],
        ["0.9.9", "1.0.0"],
      ].map(([a, b]) => bumpSize(a, b)),
    ).toEqual(["major", "minor", "patch", "none", "major", "minor", "major"]);
    expect(bumpSize("1.2.3", "1.2.2")).toBeNull();
  });

  it("fails a report change whose recorded bump is smaller than implied, and passes a matching one", () => {
    const before = set(surface("x"));
    const changed = (version) =>
      set(surface("x", { version }, { run: fn("function run(n: number): void;") }));
    expect(checkBumps(before, changed("1.1.0"), { now: NOW }).findings).toEqual([
      {
        rule: "REQ-DX-167",
        code: "bump-too-small-signature-changed",
        path: "packages/x/api/index.api.json",
        line: null,
        column: null,
      },
    ]);
    expect(checkBumps(before, changed("2.0.0"), { now: NOW }).findings).toEqual([]);
    const pre = set(surface("x", { version: "0.1.0" }));
    const preChanged = (version) =>
      set(surface("x", { version }, { run: fn("function run(n: number): void;") }));
    expect(checkBumps(pre, preChanged("0.1.1"), { now: NOW }).findings.map((f) => f.code)).toEqual([
      "bump-too-small-signature-changed",
    ]);
    expect(checkBumps(pre, preChanged("0.2.0"), { now: NOW }).findings).toEqual([]);
    expect(
      checkBumps(set(surface("x")), set(surface("x", { version: "0.9.0" })), {
        now: NOW,
      }).findings.map((f) => f.code),
    ).toEqual(["version-decreased"]);
    expect(checkBumps(new Map(), set(surface("x")), { now: NOW }).findings).toEqual([]);
  });

  it("removes a deprecated export only on or after its date, and from 1.0 only a deprecated one (U1 V4, V7)", () => {
    const dep = (removal) => ({
      run: fn("function run(): void;", {
        deprecated: { since: "1.1.0", removal, use: "go", code: "HENIOCHOS_DEP_0001" },
      }),
    });
    const codes = (before, version = "2.0.0") =>
      checkBumps(set(before), set(surface("x", { version }, {})), { now: NOW }).findings.map(
        (f) => f.code,
      );
    expect(codes(surface("x"))).toEqual(["removed-without-deprecation"]);
    expect(codes(surface("x", {}, dep("2027-06-01")))).toEqual(["removed-before-date"]);
    expect(codes(surface("x", {}, dep("2026-11-01")))).toEqual([]);
    expect(codes(surface("x", {}, dep("2026-11-01")), "1.1.0")).toEqual([
      "bump-too-small-export-removed",
    ]);
    expect(codes(surface("x", { version: "0.3.0" }), "0.4.0")).toEqual([]);
    expect(codes(surface("x", { version: "0.3.0" }, dep("2027-06-01")), "0.4.0")).toEqual([
      "removed-before-date",
    ]);
  });

  it("compares the committed reports at a git ref with the tree's", async () => {
    const root = workspace({
      "packages/ledger/package.json": {
        name: "@heniochos/ledger",
        version: "0.1.0",
        type: "module",
        exports: { ".": { types: "./dist/index.d.ts", default: "./dist/index.js" } },
      },
      "packages/ledger/dist/index.d.ts":
        "export declare function open(): void;\nexport declare function close(): void;\n",
    });
    await writeApi(root);
    const git = (...a) =>
      expect(
        run("git", [
          "-C",
          root,
          "-c",
          "user.name=t",
          "-c",
          "user.email=t@example.invalid",
          "-c",
          "commit.gpgsign=false",
          ...a,
        ]).status,
      ).toBe(0);
    git("init", "-q");
    git("add", "-A");
    git("commit", "-q", "-m", "base");
    writeFileSync(
      join(root, "packages/ledger/dist/index.d.ts"),
      "export declare function open(): void;\n",
    );
    await writeApi(root);
    expect(
      checkBumps(refSurfaces(root, "HEAD"), treeSurfaces(root), { now: NOW }).findings.map(
        (f) => f.code,
      ),
    ).toEqual(["bump-too-small-export-removed"]);
    const manifest = join(root, "packages/ledger/package.json");
    writeFileSync(manifest, readFileSync(manifest, "utf8").replace('"0.1.0"', '"0.2.0"'));
    await writeApi(root);
    expect(
      checkBumps(refSurfaces(root, "HEAD"), treeSurfaces(root), { now: NOW }).findings,
    ).toEqual([]);
    expect(() => refSurfaces(root, "no-such-ref")).toThrow();
  });
});

describe("the Node-line rule (REQ-DX-168; review AC6)", () => {
  it("reads the supported lines from an engines range", () => {
    expect([...nodeLines(">=24.0.0")].sort()).toEqual([24, 26]);
    expect([...nodeLines("^24.15.0 || >=26")].sort()).toEqual([24, 26]);
    expect([...nodeLines(">=24 <26")]).toEqual([24]);
    expect([...nodeLines(null)]).toEqual([]);
  });

  it("treats dropping an LTS line before its end of life as always failing, and at any time as a major", () => {
    const drop = (now, version) =>
      checkBumps(set(surface("x")), set(surface("x", { engines: ">=26.0.0", version })), { now });
    expect(drop(NOW, "2.0.0").findings).toEqual([
      {
        rule: "REQ-DX-168",
        code: "node-line-dropped-before-eol",
        path: "packages/x/api/package.api.json",
        line: null,
        column: null,
      },
    ]);
    expect(drop(new Date("2028-05-01T00:00:00Z"), "2.0.0").findings).toEqual([]);
    expect(drop(new Date("2028-05-01T00:00:00Z"), "1.1.0").findings.map((f) => f.code)).toEqual([
      "bump-too-small-node-line-dropped",
    ]);
  });

  it("treats adding a runtime's conformance as a minor, and dropping one as a major", () => {
    expect(sized([surface("x")], [surface("x", { runtimes: ["bun", "node"] })])).toEqual([
      ["x", "minor", "runtime-added"],
    ]);
    expect(sized([surface("x", { runtimes: ["bun", "node"] })], [surface("x")])).toEqual([
      ["x", "major", "runtime-dropped"],
    ]);
    expect(
      checkBumps(
        set(surface("x")),
        set(surface("x", { runtimes: ["bun", "node"], version: "1.1.0" })),
        { now: NOW },
      ).findings,
    ).toEqual([]);
  });
});
