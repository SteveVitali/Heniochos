// AC5 (REQ-DX-163): the deprecation record, its lint, the generated registry, and one warning per process.
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { describe, expect, it } from "vitest";
import { REPO_ROOT, run } from "../lib/common.mjs";
import {
  addMonths,
  collectDeprecations,
  lintDeprecations,
  parseDeprecation,
} from "../api/deprecations.mjs";
import { checkApi, writeApi } from "../api/report.mjs";
import { deprecationsCheck } from "../api/semver.mjs";
import { fixtureWorkspace } from "./helpers.mjs";
import { WHOLE_TREE_TIMEOUT_MS } from "./whole-tree.mjs";

const NOW = new Date("2026-11-12T12:00:00Z");
const CODE = /^HENIOCHOS_DEP_\d{4}$/u;
const record = (fields, extra = {}) => ({
  symbol: "old",
  path: "packages/x/src/index.ts",
  line: 4,
  fields,
  callable: false,
  emits: null,
  ...extra,
});
const VALID = {
  since: "1.2.0",
  removal: "2027-06-01",
  use: "newThing",
  code: "HENIOCHOS_DEP_0001",
};
const lint = (records, releases = {}) =>
  lintDeprecations([{ records, releases }], { now: NOW, codePattern: CODE }).map((f) => f.code);

describe("the deprecation record and its lint (REQ-DX-163)", () => {
  it("parses the four fields of a tag in any order", () => {
    expect(
      parseDeprecation(
        "since 1.2.0 removal 2027-06-01 use createThing() with options code HENIOCHOS_DEP_0001",
      ),
    ).toEqual({
      since: "1.2.0",
      removal: "2027-06-01",
      use: "createThing() with options",
      code: "HENIOCHOS_DEP_0001",
    });
    expect(parseDeprecation("code HENIOCHOS_DEP_0002 use x")).toEqual({
      code: "HENIOCHOS_DEP_0002",
      use: "x",
    });
    expect(addMonths("2026-08-31", 6)).toBe("2027-02-28");
  });

  it("passes a complete record and fails on each missing or malformed field", () => {
    expect(lint([record(VALID)])).toEqual([]);
    for (const f of ["since", "removal", "use", "code"]) {
      const { [f]: _, ...rest } = VALID;
      expect(lint([record(rest)])).toEqual([`deprecation-${f}-missing`]);
    }
    expect(
      lint([record({ ...VALID, since: "1.x", removal: "2027-13-40", code: "DEP_1" })]),
    ).toEqual([
      "deprecation-since-invalid",
      "deprecation-removal-invalid",
      "deprecation-code-invalid",
    ]);
  });

  it("fails a removal less than six months after the deprecating release, recorded or (unreleased) today", () => {
    expect(lint([record({ ...VALID, removal: "2027-05-11" })])).toEqual([
      "deprecation-window-short",
    ]);
    expect(lint([record({ ...VALID, removal: "2027-05-12" })])).toEqual([]);
    expect(lint([record({ ...VALID, removal: "2026-11-30" })], { "1.2.0": "2026-06-01" })).toEqual([
      "deprecation-window-short",
    ]);
    expect(lint([record({ ...VALID, removal: "2026-12-01" })], { "1.2.0": "2026-06-01" })).toEqual(
      [],
    );
  });

  it("fails a symbol still present after its removal date, a duplicate code and a callable that never emits", () => {
    expect(lint([record({ ...VALID, removal: "2026-11-11" })], { "1.2.0": "2026-01-01" })).toEqual([
      "deprecation-past-due",
    ]);
    expect(lint([record({ ...VALID, removal: "2026-11-12" })], { "1.2.0": "2026-01-01" })).toEqual(
      [],
    );
    expect(lint([record(VALID), record(VALID, { line: 9 })])).toEqual([
      "deprecation-code-duplicate",
    ]);
    expect(lint([record(VALID, { callable: true, emits: false })])).toEqual([
      "deprecation-not-emitted",
    ]);
  });

  it(
    "collects tags from product source, generates the registry byte-identically, and lints the real tree",
    async () => {
      const src = [
        'import { emitDeprecation } from "@heniochos/contracts";',
        `/** @deprecated since 0.2.0 removal 2027-12-01 use open code HENIOCHOS_DEP_0007 */`,
        'export function legacyOpen(): void { emitDeprecation("HENIOCHOS_DEP_0007", "legacyOpen is deprecated"); }',
        `/** @deprecated since 0.2.0 removal 2027-12-01 use Options code HENIOCHOS_DEP_0008 */`,
        "export type LegacyOptions = { readonly a: 1 };",
        "export class Store {",
        "  /** @deprecated since 0.2.0 removal 2027-12-01 use read code HENIOCHOS_DEP_0009 */",
        "  get(): void {}",
        "}",
      ].join("\n");
      const root = fixtureWorkspace({
        "packages/ledger/package.json": {
          name: "@heniochos/ledger",
          version: "0.2.0",
          type: "module",
          exports: { ".": { types: "./dist/index.d.ts" } },
        },
        "packages/ledger/dist/index.d.ts": "export {};\n",
        "packages/ledger/src/index.ts": src,
      });
      const records = collectDeprecations(root, join(root, "packages/ledger"));
      expect(records.map((r) => [r.symbol, r.line, r.callable, r.emits])).toEqual([
        ["legacyOpen", 3, true, true],
        ["LegacyOptions", 5, false, null],
        ["Store.get", 8, true, false],
      ]);
      expect(
        lintDeprecations([{ records }], { now: NOW, codePattern: CODE }).map((f) => [
          f.code,
          f.line,
        ]),
      ).toEqual([["deprecation-not-emitted", 8]]);
      await writeApi(root);
      const path = join(root, "packages/ledger/api/deprecations.json");
      const first = readFileSync(path);
      await writeApi(root);
      expect(readFileSync(path).equals(first)).toBe(true);
      expect(JSON.parse(first).deprecations.map((d) => d.code)).toEqual([
        "HENIOCHOS_DEP_0007",
        "HENIOCHOS_DEP_0008",
        "HENIOCHOS_DEP_0009",
      ]);
      writeFileSync(path, first.toString().replace("0007", "0070"));
      expect((await checkApi(root)).map((f) => f.code)).toEqual(["api-report-drift"]);
      expect((await deprecationsCheck.run({ root: REPO_ROOT, now: NOW })).findings).toEqual([]);
    },
    WHOLE_TREE_TIMEOUT_MS,
  );

  it("lints contracts' deprecated `non-exec` clean, as a value that emits nothing, and a copy with a field removed fails (T90a; ADR-288)", () => {
    const contracts = join(REPO_ROOT, "packages/contracts");
    const found = collectDeprecations(REPO_ROOT, contracts).filter(
      (r) => r.fields.code === "HENIOCHOS_DEP_0001",
    );
    expect(found.map((r) => [r.symbol, r.callable, r.emits, r.fields.use])).toEqual([
      ["NON_EXEC_TOOLS", false, null, '"any"'],
    ]);
    expect(lint(found)).toEqual([]);
    const text = readFileSync(join(REPO_ROOT, found[0].path), "utf8");
    expect(text).toMatch(/ removal \d{4}-\d{2}-\d{2} /u);
    const root = fixtureWorkspace({
      "packages/contracts/src/harness/vocabulary.ts": text.replace(
        / removal \d{4}-\d{2}-\d{2}/u,
        "",
      ),
    });
    const copied = collectDeprecations(root, join(root, "packages/contracts"));
    expect(lint(copied)).toEqual(["deprecation-removal-missing"]);
  });

  it("warns once per process through T2's emitter, however often the deprecated call runs", () => {
    const contracts = pathToFileURL(join(REPO_ROOT, "packages/contracts/dist/index.js")).href;
    const script = `const { emitDeprecation } = await import(${JSON.stringify(contracts)});
      let seen = 0; process.on("warning", (w) => { if (w.name === "DeprecationWarning" && w.code === "HENIOCHOS_DEP_0007") seen += 1; });
      /** @deprecated since 0.2.0 removal 2027-12-01 use open code HENIOCHOS_DEP_0007 */
      const legacyOpen = () => emitDeprecation("HENIOCHOS_DEP_0007", "legacyOpen is deprecated");
      legacyOpen(); legacyOpen(); legacyOpen();
      setImmediate(() => console.log(JSON.stringify({ seen })));`;
    const r = run(process.execPath, ["--input-type=module", "-e", script]);
    expect(r.status).toBe(0);
    expect(JSON.parse(r.stdout)).toEqual({ seen: 1 });
  });
});
