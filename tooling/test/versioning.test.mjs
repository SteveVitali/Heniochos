// AC4 (REQ-DX-164): schema ids versioned apart from packages; a major beside its predecessor;
// ledger kinds never migrated; document apiVersions retiring a year after their deprecation.
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { REPO_ROOT } from "../lib/common.mjs";
import { generateApi } from "../api/report.mjs";
import { classify } from "../api/semver.mjs";
import { apiVersionRetirement, checkSchemaVersions, parseSchemaId } from "../api/versioning.mjs";
import { fixtureWorkspace } from "./helpers.mjs";

const pkg = (over) => ({ schemas: {}, migrations: [], apiVersions: {}, ...over });
const codes = (pkgs) =>
  checkSchemaVersions(
    pkgs.map((p) => ({ path: "packages/x/api/package.api.json", pkg: pkg(p) })),
  ).map((f) => f.code);

describe("schema-id versioning (REQ-DX-164)", () => {
  it("parses ids, and keeps the previous major loadable beside a new one", () => {
    expect(parseSchemaId("heniochos/coordination/belief-claim@2")).toEqual({
      name: "heniochos/coordination/belief-claim",
      major: 2,
    });
    expect(parseSchemaId("heniochos/x@01")).toBeNull();
    expect(codes([{ schemas: { "heniochos/plan@2": "b" } }])).toEqual([
      "schema-predecessor-missing",
    ]);
    expect(
      codes([{ schemas: { "heniochos/plan@2": "b" } }, { schemas: { "heniochos/plan@1": "a" } }]),
    ).toEqual([]);
  });

  it("leaves schema ids unchanged across a package version bump", async () => {
    const schema = {
      $schema: "https://json-schema.org/draft/2020-12/schema",
      $id: "heniochos/ledger/thing@1",
      type: "object",
      properties: { mode: { enum: ["a", "b"] } },
    };
    const root = fixtureWorkspace({
      "packages/ledger/package.json": {
        name: "@heniochos/ledger",
        version: "0.1.0",
        type: "module",
        exports: { ".": { types: "./dist/index.d.ts" } },
      },
      "packages/ledger/dist/index.d.ts": "export {};\n",
      "packages/ledger/schemas/ledger/thing.1.json": schema,
    });
    const report = async () => (await generateApi(root)).surfaces.get("@heniochos/ledger");
    const before = await report();
    const manifest = join(root, "packages/ledger/package.json");
    writeFileSync(manifest, readFileSync(manifest, "utf8").replace('"0.1.0"', '"3.0.0"'));
    const after = await report();
    expect(after.pkg.version).toBe("3.0.0");
    expect(after.pkg.schemas).toEqual(before.pkg.schemas);
    expect(Object.keys(after.pkg.schemas)).toEqual(["heniochos/ledger/thing@1"]);
    expect(after.pkg.vocabularies).toEqual({
      "heniochos/ledger/thing@1#/properties/mode": ["a", "b"],
    });
    expect(classify(new Map([["x", before]]), new Map([["x", after]])).changes).toEqual([]);
  });

  it("refuses a ledger kind migration and admits a document apiVersion migration", () => {
    expect(codes([{ migrations: [{ kind: "ledger.store.created", from: 1, to: 2 }] }])).toEqual([
      "ledger-kind-migration",
    ]);
    expect(
      codes([{ migrations: [{ apiVersion: "heniochos/v1alpha1", to: "heniochos/v1" }] }]),
    ).toEqual([]);
    expect(codes([{ migrations: [{ schema: "heniochos/plan@1" }] }])).toEqual([
      "migration-subject-unknown",
    ]);
  });

  it("computes an apiVersion's retirement date from its record, one year on", async () => {
    expect(apiVersionRetirement({ deprecated: "2027-01-15" })).toBe("2028-01-15");
    expect(apiVersionRetirement({ deprecated: "2028-02-29" })).toBe("2029-02-28");
    expect(apiVersionRetirement({})).toBeNull();
    const root = fixtureWorkspace({
      "packages/compose/package.json": {
        name: "@heniochos/compose",
        version: "0.1.0",
        type: "module",
        exports: { ".": { types: "./dist/index.d.ts" } },
      },
      "packages/compose/dist/index.d.ts": "export {};\n",
      "packages/compose/api/policy.json": {
        apiVersions: [
          {
            apiVersion: "heniochos/v1alpha1",
            deprecated: "2027-03-01",
            supersededBy: "heniochos/v1",
          },
        ],
      },
    });
    const { pkg: report } = (await generateApi(root)).surfaces.get("@heniochos/compose");
    expect(report.apiVersions["heniochos/v1alpha1"].retires).toBe("2028-03-01");
    expect(codes([report])).toEqual([]);
  });

  it("refuses retiring an apiVersion before its date, and sizes it a major after", () => {
    const s = (apiVersions, version = "1.0.0") =>
      new Map([
        [
          "c",
          {
            dir: "packages/c",
            entries: {},
            pkg: {
              package: "c",
              version,
              graph: { kind: "core" },
              apiVersions,
              vocabularies: {},
              kinds: {},
              upcasters: [],
              schemas: {},
              safetyDefaults: {},
              engines: null,
              runtimes: [],
            },
          },
        ],
      ]);
    const before = s({
      "heniochos/v1alpha1": {
        apiVersion: "heniochos/v1alpha1",
        deprecated: "2027-03-01",
        retires: "2028-03-01",
        supersededBy: "heniochos/v1",
      },
    });
    expect(
      classify(before, s({}), { now: new Date("2027-06-01T00:00:00Z") }).violations.map(
        (f) => f.code,
      ),
    ).toEqual(["api-version-retired-early"]);
    const late = classify(before, s({}), { now: new Date("2028-03-02T00:00:00Z") });
    expect([late.violations, late.changes.map((c) => [c.size, c.code])]).toEqual([
      [],
      [["major", "api-version-retired"]],
    ]);
  });

  it("passes over the real tree", () => {
    expect(
      checkSchemaVersions([
        {
          path: "p",
          pkg: JSON.parse(
            readFileSync(join(REPO_ROOT, "packages/contracts/api/package.api.json"), "utf8"),
          ),
        },
      ]),
    ).toEqual([]);
  });
});
