// T8 AC1–AC6 (REQ-PLAT-410, REQ-ARCH-112, REQ-ARCH-916, REQ-DX-100–106, REQ-SCOPE-302; SD-045,
// SD-080): the AdoptionGraph gate over package-graph.csv, the real tree and fixture packages. Every
// injected violation is a fixture package or a mutated copy of the graph, never product code.
import { cpSync, existsSync, mkdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import ts from "typescript";
import { describe, expect, it } from "vitest";
import { REPO_ROOT, parseCsvRecords, run } from "../lib/common.mjs";
import { checkAdoptionGraph } from "../graph/gate.mjs";
import { fsWrites } from "../graph/harness-store.mjs";
import { checkIsolation } from "../graph/isolation.mjs";
import { SPEC_FILE, checkGraphFile, graphFrom, loadGraph, readPartMap } from "../graph/graph.mjs";
import { GRAPH_FILE } from "../scan/rules.mjs";
import { PARTS, S, at, base, codes, gate, manifest, workspace } from "./graph-fixtures.mjs";
import { tempDir } from "./helpers.mjs";
import { WHOLE_TREE_TIMEOUT_MS } from "./whole-tree.mjs";

const GRAPH = readFileSync(join(REPO_ROOT, GRAPH_FILE), "utf8");
const LINE = new Map(parseCsvRecords(GRAPH).map((r) => [r.row.package, r.line]));
/** The graph with `edit(row)` applied to each row (a row returned as null is dropped; `extra` rows appended). */
function mutated(edit, extra = []) {
  const records = parseCsvRecords(GRAPH)
    .map(({ line, row }) => ({ line, row: edit({ ...row }) }))
    .filter((r) => r.row);
  const last = Math.max(...records.map((r) => r.line));
  return graphFrom([...records, ...extra.map((row, i) => ({ line: last + 1 + i, row }))]);
}
const row = (over) => ({
  package: "x",
  part: "x",
  layer: "Run",
  kind: "core",
  adoption_class: "standalone",
  tier: "C0",
  deps: "contracts",
  third_party_runtime: "",
  owner: "",
  notes: "",
  o3_change: "",
  ...over,
});
const fileCodes = (graph, parts = PARTS) =>
  checkGraphFile(graph, parts).map((f) => `${f.code} ${f.path}:${f.line}`);
const g = (pkg) => `${GRAPH_FILE}:${LINE.get(pkg)}`;
const dep = (pkg, value = "workspace:*") => ({ [S(pkg)]: value });

describe("the graph file (R0–R8 over package-graph.csv)", () => {
  it("reads the normative graph and passes it, with the §2.2 part map", () => {
    // package-graph.csv is a frozen spec artifact (SHA256-pinned by the manifest), so its counts are fixed.
    const graph = loadGraph(REPO_ROOT);
    expect([graph.rows.length, graph.edges.length, PARTS.length]).toEqual([58, 113, 40]);
    expect(checkGraphFile(graph, readPartMap(REPO_ROOT))).toEqual([]);
  });

  it.each([
    [
      "R0 an unknown dependency",
      (r) => (r.package === "ledger" ? { ...r, deps: "contracts;nope" } : r),
      ["r0.unknown-package ledger"],
    ],
    [
      "R0 an edge older than its package",
      (r) => (r.package === "profiles" ? { ...r, deps: "contracts;documents@C0" } : r),
      ["r0.edge-predates-package profiles", "r5.edge-to-higher-tier profiles"],
    ],
    [
      "R1 a cycle",
      (r) =>
        r.package === "ledger"
          ? { ...r, deps: "contracts;effects" }
          : r.package === "effects"
            ? { ...r, deps: "contracts;ledger" }
            : r,
      ["lease-outside-seam effects", "r1.cycle ledger", "r1.cycle effects"],
    ],
    [
      "R2 contracts with a dependency (a cycle through contracts)",
      (r) => (r.package === "contracts" ? { ...r, deps: "ledger" } : r),
      ["r2.contracts-depends-on-heniochos contracts", "r1.cycle contracts", "r1.cycle ledger"],
    ],
    [
      "R3 a part on a composition (ledger → kernel)",
      (r) => (r.package === "ledger" ? { ...r, deps: "contracts;kernel" } : r),
      ["r3.part-depends-on-composition ledger"],
    ],
    [
      "R4 a satellite without its core",
      (r) => (r.package === "model-aisdk" ? { ...r, deps: "contracts" } : r),
      ["r4.satellite-without-core model-aisdk"],
    ],
    [
      "R5 and R6 core tools on a higher-tier hosting, with a third-party runtime dependency",
      (r) =>
        r.package === "tools" ? { ...r, deps: "contracts;hosting", third_party_runtime: "zod" } : r,
      ["r5.edge-to-higher-tier tools", "r6.third-party-runtime-dependency tools"],
    ],
    [
      "R6 a core part naming a non-npm runtime dependency",
      (r) => (r.package === "ledger" ? { ...r, third_party_runtime: "a vendor SDK" } : r),
      ["r6.third-party-runtime-dependency ledger"],
    ],
    [
      "R7 a part not on contracts",
      (r) => (r.package === "verify" ? { ...r, deps: "" } : r),
      ["r7.contracts-not-direct verify"],
    ],
    [
      "a satellite with no third-party, native or vendor reason",
      (r) => (r.package === "model-aisdk" ? { ...r, third_party_runtime: "" } : r),
      ["satellite-without-reason model-aisdk"],
    ],
    [
      "a core part importing a satellite",
      (r) => (r.package === "instructions" ? { ...r, deps: "contracts;documents-yaml" } : r),
      ["satellite-imported-by-core instructions"],
    ],
    [
      "REQ-KRN-204 a component-only part on compose (T12 AC4)",
      (r) => (r.package === "verify" ? { ...r, deps: "contracts;compose" } : r),
      ["component-part-depends-on-compose verify"],
    ],
    [
      "REQ-ARCH-904 effects on the ledger (T25 AC3)",
      (r) => (r.package === "effects" ? { ...r, deps: "contracts;ledger" } : r),
      ["lease-outside-seam effects"],
    ],
    [
      "REQ-ARCH-904 a driver on a ledger store (T25 AC3)",
      (r) =>
        r.package === "hosting-codex" ? { ...r, deps: "hosting;contracts;ledger-postgres@C1" } : r,
      ["lease-outside-seam hosting-codex", "harness-store.edge hosting-codex"],
    ],
    [
      "REQ-ARCH-101 a Harness row on a store package (T78a AC4)",
      (r) => (r.package === "context" ? { ...r, deps: "contracts;ledger" } : r),
      ["harness-store.edge context"],
    ],
    [
      "a package other than contracts shared by every part",
      (r) =>
        r.adoption_class !== "composition" &&
        !["contracts", "ledger", "ledger-postgres"].includes(r.package)
          ? { ...r, deps: `${r.deps};ledger` }
          : r,
      [
        "lease-outside-seam effects",
        "lease-outside-seam engine-<name>",
        "harness-store.edge context",
        "harness-store.edge tools",
        "harness-store.edge tools-mcp",
        "harness-store.edge tools-mcp-serve",
        "harness-store.edge tools-codemode",
        "harness-store.edge instructions",
        "harness-store.edge verify",
        "harness-store.edge strategies",
        "lease-outside-seam hosting",
        "harness-store.edge hosting",
        "lease-outside-seam hosting-claude",
        "harness-store.edge hosting-claude",
        "lease-outside-seam hosting-codex",
        "harness-store.edge hosting-codex",
        "lease-outside-seam hosting-acp",
        "harness-store.edge hosting-acp",
        "lease-outside-seam engine-adapters",
        "shared-package-not-contracts ledger",
      ],
    ],
  ])("fails on %s, at the row", (_, edit, expected) => {
    expect(fileCodes(mutated(edit))).toEqual(
      expected.map((e) => {
        const [code, pkg] = e.split(" ");
        return `${code} ${g(pkg)}`;
      }),
    );
  });

  // T12 AC9 (REQ-ARCH-100, REQ-ARCH-118): read over the frozen spec, graph and A3 note, so the counts are fixed.
  it("every part sits in exactly one of the seven planes or the two layers, as §2.2 places it, and every landscape pillar maps to a part", () => {
    const PLANES = [
      "Model",
      "Harness",
      "Run",
      "Compute",
      "Authority",
      "Coordination",
      "Measurement",
      "Foundation",
      "Surfaces",
    ];
    const byPart = Map.groupBy(loadGraph(REPO_ROOT).rows, (r) => r.part);
    const spec = readFileSync(join(REPO_ROOT, SPEC_FILE), "utf8").split("\n");
    for (const { part, line } of PARTS) {
      const plane = spec[line - 1].split("|")[1].trim();
      expect([part, PLANES.includes(plane)]).toEqual([part, true]);
      expect([part, [...new Set(byPart.get(part).map((r) => r.layer))]]).toEqual([part, [plane]]);
    }
    const a3 = readFileSync(join(REPO_ROOT, "docs/design/A3_ontology_seed.md"), "utf8");
    const rows = a3
      .slice(a3.indexOf("| Pillar (landscape notation)"))
      .split("\n\n")[0]
      .split("\n")
      .filter((l) => l.startsWith("| **"));
    expect(rows).toHaveLength(7);
    for (const r of rows) {
      const primary = [...r.split("|")[3].matchAll(/`([a-z-]+)`/g)].map((m) => m[1]);
      expect(primary.length, r).toBeGreaterThan(0);
      for (const p of primary) {
        expect(byPart.has(p), p).toBe(true);
      }
    }
  });

  it("R8: one core package per part, named after it (deployment excepted), and every §2.2 part covered", () => {
    const graph = mutated(
      (r) => r,
      [
        row({ package: "ledger-core", part: "ledger" }),
        row({ package: "widgets", part: "widgets" }),
      ],
    );
    const n = graph.rows.length;
    expect(fileCodes(graph)).toEqual([
      `r8.second-core-package ${GRAPH_FILE}:${n}`,
      `r8.core-not-named-after-part ${GRAPH_FILE}:${n}`,
      `r8.part-not-in-map ${GRAPH_FILE}:${n + 1}`,
    ]);
    const parts = [...PARTS, { part: "gadgets", line: 9999 }];
    expect(fileCodes(loadGraph(REPO_ROOT), parts)).toEqual([
      `r8.part-without-package ${SPEC_FILE}:9999`,
    ]);
    expect(checkGraphFile(loadGraph(REPO_ROOT), null).map((f) => f.code)).toEqual([
      "r8.part-map-missing",
    ]);
  });
});

describe("the AdoptionGraph gate over the workspace", () => {
  it(
    "passes on the tree, with contracts and testkit as its realized edges' endpoints",
    () => {
      const { findings, details } = checkAdoptionGraph(REPO_ROOT);
      expect(findings).toEqual([]);
      expect(details.packages).toBeGreaterThan(0);
      expect(details.dependencies[S("contracts")]).toEqual({
        kind: "core",
        adoptionClass: "foundation",
        thirdParty: ["typebox"],
      });
    },
    WHOLE_TREE_TIMEOUT_MS,
  );

  it("passes a valid fixture workspace", () => {
    expect(codes(base())).toEqual([]);
  });

  it("checkIsolation on its own reports a package that is no graph row (T19's S0 calls it per part)", () => {
    const built = (name) => ({
      manifest: { ...manifest("x"), name },
      path: "x/package.json",
      line: () => 2,
      has: () => true,
    });
    const context = { graph: loadGraph(REPO_ROOT), members: new Map(), helpers: new Set() };
    expect(
      checkIsolation(built(S("ledger-core")), [], null, context).findings.map((f) => f.code),
    ).toEqual(["r8.package-not-in-graph"]);
    expect(
      checkIsolation(built("@other/ledger"), [], null, context).findings.map((f) => f.code),
    ).toEqual(["r8.package-outside-scope"]);
  });

  describe("AC1: one injected violation per rule, with the rule id and the edge by location", () => {
    it("R0: a dependency outside the graph, and an edge the graph does not list", () => {
      const root = base({
        ledger: {
          manifest: manifest("ledger", { dependencies: { ...dep("nope"), ...dep("effects") } }),
        },
      });
      expect(codes(root)).toEqual([
        `r0.unknown-package ${at(root, "ledger", "dependencies", S("nope"))}`,
        `r0.edge-not-in-graph ${at(root, "ledger", "dependencies", S("effects"))}`,
      ]);
    });

    it("R1: a cycle, at each edge on it", () => {
      const root = base({
        ledger: { manifest: manifest("ledger", { dependencies: dep("effects") }) },
        effects: { manifest: manifest("effects", { dependencies: dep("ledger") }) },
      });
      const l = at(root, "ledger", "dependencies", S("effects"));
      const e = at(root, "effects", "dependencies", S("ledger"));
      expect(codes(root).sort()).toEqual([
        `lease-outside-seam ${e}`,
        `r0.edge-not-in-graph ${e}`,
        `r0.edge-not-in-graph ${l}`,
        `r1.cycle ${e}`,
        `r1.cycle ${l}`,
      ]);
    });

    it("R2: contracts depending on a Heniochos package", () => {
      const root = base({
        contracts: { manifest: manifest("contracts", { peerDependencies: dep("ledger", "^0") }) },
      });
      const c = at(root, "contracts", "peerDependencies", S("ledger"));
      expect(codes(root)).toEqual(
        expect.arrayContaining([
          `r2.contracts-depends-on-heniochos ${c}`,
          `r0.edge-not-in-graph ${c}`,
          `r1.cycle ${c}`,
        ]),
      );
    });

    it("R3: a part depending on a composition", () => {
      const root = base({
        ledger: {
          manifest: manifest("ledger", {
            peerDependencies: { ...dep("contracts", "^0"), ...dep("kernel", "^0") },
          }),
        },
      });
      const k = at(root, "ledger", "peerDependencies", S("kernel"));
      expect(codes(root)).toEqual([
        `r0.edge-not-in-graph ${k}`,
        `r3.part-depends-on-composition ${k}`,
      ]);
    });

    it("R4: a satellite without its core package", () => {
      const root = base({
        "model-aisdk": {
          manifest: manifest("model-aisdk", { dependencies: { "@ai-sdk/anthropic": "3.0.0" } }),
        },
      });
      expect(codes(root)).toEqual([`r4.satellite-without-core ${at(root, "model-aisdk", "name")}`]);
    });

    it("R5: an edge from a C0 package to a higher-tier package, and a late edge realized before its tier", () => {
      const root = base({
        ledger: { manifest: manifest("ledger", { dependencies: dep("trace") }) },
        compose: { manifest: manifest("compose", { dependencies: dep("documents") }) },
      });
      expect(codes(root)).toEqual([
        `r5.edge-before-its-tier ${at(root, "compose", "dependencies", S("documents"))}`,
        `r0.edge-not-in-graph ${at(root, "ledger", "dependencies", S("trace"))}`,
        `r5.edge-to-higher-tier ${at(root, "ledger", "dependencies", S("trace"))}`,
      ]);
    });

    it("R6: a core part with a third-party runtime dependency", () => {
      const root = base({
        ledger: { manifest: manifest("ledger", { dependencies: { zod: "4.0.0" } }) },
      });
      expect(codes(root)).toEqual([
        `r6.third-party-runtime-dependency ${at(root, "ledger", "dependencies", "zod")}`,
      ]);
    });

    it("R7: a part that does not name contracts", () => {
      const root = base({
        ledger: { manifest: manifest("ledger", { peerDependencies: {}, devDependencies: {} }) },
      });
      expect(codes(root)).toEqual([`r7.contracts-not-direct ${at(root, "ledger", "name")}`]);
    });

    it("R8: a package that is not a graph row, and one outside the scope", () => {
      const root = base({
        "ledger-core": { manifest: manifest("ledger-core") },
        other: { manifest: { ...manifest("other"), name: "@other/ledger" } },
      });
      expect(codes(root)).toEqual([
        `r8.package-not-in-graph ${at(root, "ledger-core", "name")}`,
        `r8.package-outside-scope ${at(root, "other", "name")}`,
      ]);
    });
  });

  describe("AC2: the AdoptionGraph invariants", () => {
    it.each(["kernel", "reference-agent", "server", "web", "expose", "sdk"])(
      "fails a part depending on the composition %s",
      (composition) => {
        const root = base({
          ledger: { manifest: manifest("ledger", { dependencies: dep(composition) }) },
        });
        expect(codes(root)).toContain(
          `r3.part-depends-on-composition ${at(root, "ledger", "dependencies", S(composition))}`,
        );
      },
    );

    // T12 AC4 (REQ-KRN-204): the C0 component-only parts take the component model from contracts/compose.
    it.each(["context", "tools", "instructions", "verify"])(
      "fails the component-only part %s declaring a dependency on compose",
      (part) => {
        const root = base({
          [part]: { manifest: manifest(part, { dependencies: dep("compose") }) },
        });
        expect(codes(root)).toContain(
          `component-part-depends-on-compose ${at(root, part, "dependencies", S("compose"))}`,
        );
      },
    );

    // T25 AC3 (REQ-ARCH-904, REQ-DX-154): effects and the drivers reach the lease only through RunLease and RunWriter.
    it.each(["effects", "kernel", "engine-adapters", "hosting"])(
      "fails %s reaching a ledger package at run time, and passes its contracts seams",
      (part) => {
        const lessee = (deps, src) =>
          base({ [part]: { manifest: manifest(part, deps), files: { "src/index.ts": src } } });
        const declared = lessee({ dependencies: dep("ledger") }, "export {};\n");
        expect(codes(declared)).toContain(
          `lease-outside-seam ${at(declared, part, "dependencies", S("ledger"))}`,
        );
        expect(
          codes(
            lessee(
              {},
              'import { createLedger } from "@heniochos/ledger/sqlite";\nexport const l = createLedger;\n',
            ),
          ),
        ).toContain(`lease-outside-seam packages/${part}/src/index.ts:1`);
        expect(
          codes(
            lessee(
              {},
              'import type { RunLease, RunWriter } from "@heniochos/contracts/run";\nexport type S = [RunLease, RunWriter];\n',
            ),
          ).filter((c) => c.startsWith("lease-outside-seam")),
        ).toEqual([]);
      },
    );

    it("lets the effects suite load a ledger store as a devDependency (SD-080), but not the kernel", () => {
      const suite = (part) =>
        base({
          [part]: {
            manifest: manifest(part, {
              devDependencies: {
                ...dep("contracts", "workspace:*"),
                ...dep("ledger", "workspace:*"),
              },
            }),
          },
        });
      expect(codes(suite("effects")).filter((c) => c.startsWith("lease-outside-seam"))).toEqual([]);
      expect(
        codes(suite("kernel")).filter((c) => c.startsWith("lease-outside-seam")).length,
      ).toBeGreaterThan(0);
    });

    // T78a AC4 (REQ-ARCH-101): a Harness-plane package keeps no durable store, so its state is
    // rebuilt from Run-plane facts.
    it("fails a Harness package on a store package, importing node:sqlite, or writing a file in runtime source, each at its location", () => {
      const declared = base({
        context: { manifest: manifest("context", { dependencies: dep("ledger") }) },
      });
      expect(codes(declared)).toContain(
        `harness-store.edge ${at(declared, "context", "dependencies", S("ledger"))}`,
      );
      const findings = (text) =>
        codes(base({ context: { files: { "src/index.ts": text } } })).filter((c) =>
          c.startsWith("harness-store"),
        );
      expect(
        findings('import { DatabaseSync } from "node:sqlite";\nexport const d = DatabaseSync;\n'),
      ).toEqual(["harness-store.sqlite packages/context/src/index.ts:1"]);
      const writes = [
        ['import { writeFileSync } from "node:fs";\nexport const w = writeFileSync;\n', 1],
        ['import * as fs from "node:fs";\nexport const w = () => fs.rmSync("x");\n', 2],
        [
          'import { promises } from "node:fs";\nexport const w = () => promises.appendFile("x", "y");\n',
          2,
        ],
        ['import fs from "node:fs";\nexport const w = () => fs.promises.mkdir("x");\n', 2],
        ['import { open } from "node:fs/promises";\nexport const w = () => open("x", "w");\n', 2],
        ['export const w = () => import("node:fs");\n', 1],
      ];
      for (const [text, line] of writes) {
        expect(findings(text)).toEqual([
          `harness-store.write packages/context/src/index.ts:${line}`,
        ]);
      }
    });

    it("passes instructions' read-only file access and both ExecHandle.writeFile calls, and a Harness package's read-only open", () => {
      const sources = {
        "packages/instructions/src/files.ts": /\bopen\(/u,
        "packages/kernel/src/wiring.ts": /\.writeFile\(/u,
        "packages/tools/src/files.ts": /\.writeFile\(/u,
      };
      for (const [file, use] of Object.entries(sources)) {
        const text = readFileSync(join(REPO_ROOT, file), "utf8");
        expect(text).toMatch(use);
        expect(fsWrites(ts.createSourceFile(file, text, ts.ScriptTarget.Latest, true))).toEqual([]);
      }
      const read = [
        'import { constants } from "node:fs";',
        'import { open, readdir } from "node:fs/promises";',
        "export const r = (p: string) => open(p, constants.O_RDONLY | constants.O_NOFOLLOW).then(() => readdir(p));",
        'export const m = (h: { writeFile(p: string): void }) => h.writeFile("x");',
      ].join("\n");
      const root = base({ instructions: { files: { "src/index.ts": `${read}\n` } } });
      expect(codes(root).filter((c) => c.startsWith("harness-store"))).toEqual([]);
    });

    // FIX.2 (ADR-361; worker ruling 2 for FIX.2): an `O_` name with underscored segments, as darwin's
    // `O_NOFOLLOW_ANY`, reads by its name like any other, and a write flag joined to it still fails.
    it("passes a Harness package's open naming O_NOFOLLOW_ANY, and fails the same open with O_RDWR joined", () => {
      const opened = (flags) =>
        codes(
          base({
            instructions: {
              files: {
                "src/index.ts": [
                  'import { constants } from "node:fs";',
                  'import { open } from "node:fs/promises";',
                  "const O_NOFOLLOW_ANY = 0x20000000;",
                  `export const r = (p: string) => open(p, ${flags});`,
                  "",
                ].join("\n"),
              },
            },
          }),
        ).filter((c) => c.startsWith("harness-store"));
      expect(opened("constants.O_RDONLY | constants.O_NONBLOCK | O_NOFOLLOW_ANY")).toEqual([]);
      expect(
        opened("constants.O_RDONLY | constants.O_NONBLOCK | O_NOFOLLOW_ANY | constants.O_RDWR"),
      ).toEqual(["harness-store.write packages/instructions/src/index.ts:4"]);
    });

    it("fails contracts declaring a dependency on compose (T12 AC4)", () => {
      const root = base({
        contracts: {
          manifest: manifest("contracts", {
            dependencies: { typebox: "1.4.4", ...dep("compose") },
          }),
        },
      });
      expect(codes(root)).toContain(
        `r2.contracts-depends-on-heniochos ${at(root, "contracts", "dependencies", S("compose"))}`,
      );
    });

    it("fails sdk exporting a symbol that is not a re-export, and passes its re-exports and default compositions", () => {
      const sdk = (src) => ({
        manifest: manifest("sdk", {
          peerDependencies: { ...dep("contracts", "^0"), ...dep("ledger", "^0") },
        }),
        files: src,
      });
      const clean = {
        "src/index.ts":
          'export * from "@heniochos/ledger";\nimport { a } from "@heniochos/ledger";\nexport { a as b };\nexport type { T } from "@heniochos/contracts";\n',
        "src/defaults/coding.ts": 'export const coding = { kind: "definition" };\n',
      };
      expect(codes(base({ sdk: sdk(clean) }))).toEqual([]);
      const root = base({
        sdk: sdk({
          ...clean,
          "src/extra.ts":
            "const local = 1;\nexport function extra() { return local; }\nexport { local };\nexport default 2;\n",
        }),
      });
      expect(codes(root)).toEqual([
        "sdk-non-reexport packages/sdk/src/extra.ts:2",
        "sdk-non-reexport packages/sdk/src/extra.ts:3",
        "sdk-non-reexport packages/sdk/src/extra.ts:4",
      ]);
    });

    it("fails a standalone part importing a composition, at the import", () => {
      const root = base({
        ledger: {
          files: {
            "src/index.ts":
              'import { createEngine } from "@heniochos/kernel";\nexport const e = createEngine;\n',
          },
        },
      });
      expect(codes(root)).toEqual([
        "undeclared-heniochos-import packages/ledger/src/index.ts:1",
        "r0.edge-not-in-graph packages/ledger/src/index.ts:1",
        "r3.part-depends-on-composition packages/ledger/src/index.ts:1",
      ]);
    });

    it("fails a composition reaching a non-public export (a deep import), in source and in the built entry", () => {
      const root = base({
        sdk: {
          manifest: manifest("sdk", {
            peerDependencies: { ...dep("contracts", "^0"), ...dep("ledger", "^0") },
          }),
          files: {
            "src/index.ts": 'export * from "@heniochos/ledger/dist/store.js";\n',
            "dist/index.js": 'export * from "@heniochos/ledger/internal";\n',
          },
        },
      });
      // The built entry cannot be imported either (the probe reports it at its source).
      expect(codes(root)).toEqual([
        "deep-import packages/sdk/dist/index.js:1",
        "deep-import packages/sdk/src/index.ts:1",
        "esm.import-failed packages/sdk/src/index.ts",
      ]);
    });

    it("fails compose importing budget: the envelope reaches compose through an injected seam (gap MAP-F R-6; REQ-DX-102)", () => {
      const root = base({
        compose: {
          files: {
            "src/index.ts":
              'import type { Ceiling } from "@heniochos/budget";\nexport type C = Ceiling;\n',
          },
        },
      });
      expect(codes(root)).toEqual([
        "undeclared-heniochos-import packages/compose/src/index.ts:1",
        "r0.edge-not-in-graph packages/compose/src/index.ts:1",
      ]);
    });

    it("fails a core part importing a satellite", () => {
      const root = base({
        tools: {
          manifest: manifest("tools", { dependencies: dep("tools-mcp") }),
          files: { "src/index.ts": 'export * from "@heniochos/tools-mcp";\n' },
        },
      });
      const m = at(root, "tools", "dependencies", S("tools-mcp"));
      expect(codes(root)).toEqual([`r0.edge-not-in-graph ${m}`, `satellite-imported-by-core ${m}`]);
    });
  });

  describe("AC3: built manifests, entry graphs, devDependencies and the resolved install", () => {
    it("follows each public entry's built JavaScript and declarations to an undeclared Heniochos import", () => {
      const root = base({
        ledger: {
          files: {
            "dist/index.js": 'export * from "./inner.js";\n',
            "dist/inner.js": 'export { x } from "@heniochos/effects";\n',
            "dist/index.d.ts": 'export type { B } from "./types.js";\n',
            "dist/types.d.ts": 'export type B = import("@heniochos/budget").B;\n',
          },
        },
      });
      expect(codes(root)).toEqual([
        "undeclared-heniochos-import packages/ledger/dist/inner.js:1",
        "r0.edge-not-in-graph packages/ledger/dist/inner.js:1",
        "undeclared-heniochos-import packages/ledger/dist/types.d.ts:1",
        "r0.edge-not-in-graph packages/ledger/dist/types.d.ts:1",
        "esm.import-failed packages/ledger/dist/inner.js",
      ]);
    });

    it("fails a runtime import through a devDependency, and testkit as a runtime dependency", () => {
      const root = base({
        testkit: {},
        ledger: {
          manifest: manifest("ledger", {
            devDependencies: { ...dep("contracts"), ...dep("testkit") },
          }),
          files: {
            "src/index.ts": 'export * from "@heniochos/testkit";\n',
            "test/kit.test.ts": 'import "@heniochos/testkit";\n',
          },
        },
      });
      expect(codes(root)).toEqual([
        "undeclared-heniochos-import packages/ledger/src/index.ts:1",
        "r0.edge-not-in-graph packages/ledger/src/index.ts:1",
      ]);
      const runtime = base({
        testkit: {},
        ledger: { manifest: manifest("ledger", { dependencies: dep("testkit") }) },
      });
      expect(codes(runtime)).toEqual([
        `r0.edge-not-in-graph ${at(runtime, "ledger", "dependencies", S("testkit"))}`,
      ]);
    });

    it("does not count devDependencies as sharing: every part may devDepend on testkit", () => {
      const suite = (pkg) => ({
        manifest: manifest(pkg, { devDependencies: { ...dep("contracts"), ...dep("testkit") } }),
      });
      expect(
        codes(
          base({
            testkit: {},
            ledger: suite("ledger"),
            effects: suite("effects"),
            budget: suite("budget"),
          }),
        ),
      ).toEqual([]);
    });

    it("fails a deep relative import out of the package, and a test importing an undeclared package", () => {
      const root = base({
        ledger: {
          files: {
            "src/index.ts": 'export * from "../../effects/src/index.js";\n',
            "test/a.test.ts": 'import "@heniochos/budget";\n',
          },
        },
      });
      expect(codes(root)).toEqual([
        "deep-import packages/ledger/src/index.ts:1",
        "undeclared-heniochos-import packages/ledger/test/a.test.ts:1",
        "r0.edge-not-in-graph packages/ledger/test/a.test.ts:1",
      ]);
    });

    it("applies the graph to devDependencies: testkit is every part's, and SD-080's ledger stores are the effects and budget suites' only", () => {
      const suites = (pkg) => ({
        manifest: manifest(pkg, {
          devDependencies: { ...dep("contracts"), ...dep("testkit"), ...dep("ledger") },
        }),
        files: { "test/store.test.ts": 'import "@heniochos/ledger";\n' },
      });
      const ok = base({ testkit: {}, effects: suites("effects"), budget: suites("budget") });
      const { findings, details } = gate(ok);
      expect(findings).toEqual([]);
      // Counted: contracts' peer and dev link from ledger, testkit, effects and budget (8), and testkit from the two suites (2). The stores are not.
      expect(details.edges).toBe(10);
      const root = base({
        testkit: {},
        evals: suites("evals"),
        contracts: { manifest: manifest("contracts", { devDependencies: dep("testkit") }) },
      });
      expect(codes(root).sort()).toEqual(
        [
          `r0.edge-not-in-graph ${at(root, "contracts", "devDependencies", S("testkit"))}`,
          `r0.edge-not-in-graph ${at(root, "evals", "devDependencies", S("ledger"))}`,
          `r1.cycle ${at(root, "contracts", "devDependencies", S("testkit"))}`,
          `r1.cycle ${at(root, "testkit", "devDependencies", S("contracts"))}`,
          `r1.cycle ${at(root, "testkit", "peerDependencies", S("contracts"))}`,
          `r2.contracts-depends-on-heniochos ${at(root, "contracts", "devDependencies", S("testkit"))}`,
        ].sort(),
      );
    });

    it("checks the resolved install against the manifests, both ways, and fails without a lockfile", () => {
      const drift = base(
        {},
        {
          lock: (imp) => ({
            ...imp,
            "packages/ledger": {
              dependencies: {
                [S("effects")]: { specifier: "workspace:*", version: "link:../effects" },
              },
            },
          }),
        },
      );
      const lockAt = `pnpm-lock.yaml:${
        readFileSync(join(drift, "pnpm-lock.yaml"), "utf8")
          .split("\n")
          .findIndex((l) => l.includes(S("effects"))) + 1
      }`;
      expect(codes(drift)).toEqual([
        `resolved-install-drift ${lockAt}`,
        `r0.edge-not-in-graph ${lockAt}`,
        `resolved-install-drift ${at(drift, "ledger", "devDependencies", S("contracts"))}`,
      ]);
      expect(codes(base({}, { lock: false }))).toEqual(["resolved-install-missing pnpm-lock.yaml"]);
    });

    it("runs the manifest rules on each packed manifest of a composed build, by artifact", () => {
      const packed = {
        file: "heniochos-ledger-0.0.0.tgz",
        name: S("ledger"),
        manifest: manifest("ledger", {
          dependencies: dep("kernel"),
          scripts: { postinstall: "node x.js" },
        }),
        entries: ["package/package.json", "package/dist/index.js"],
      };
      expect(codes(base(), { artifacts: [packed] })).toEqual([
        "r0.edge-not-in-graph heniochos-ledger-0.0.0.tgz",
        "r3.part-depends-on-composition heniochos-ledger-0.0.0.tgz",
        "install-script heniochos-ledger-0.0.0.tgz",
        "exports.target-missing heniochos-ledger-0.0.0.tgz",
      ]);
    });
  });

  describe("AC4: tiers and removability", () => {
    it("fails an import edge from a C0 package to a higher-tier package", () => {
      const root = base({
        ledger: { files: { "src/index.ts": 'export * from "@heniochos/trace";\n' } },
      });
      expect(codes(root)).toEqual([
        "undeclared-heniochos-import packages/ledger/src/index.ts:1",
        "r0.edge-not-in-graph packages/ledger/src/index.ts:1",
        "r5.edge-to-higher-tier packages/ledger/src/index.ts:1",
      ]);
    });

    it("with every higher-tier package removed, the C0 set builds and its kit runs; a C0 edge upward fails both", () => {
      const tsc = join(REPO_ROOT, "node_modules", "typescript", "bin", "tsc");
      const tsconfig = {
        compilerOptions: {
          module: "nodenext",
          moduleResolution: "nodenext",
          target: "es2024",
          rootDir: "src",
          outDir: "dist",
          declaration: true,
          types: [],
          skipLibCheck: true,
        },
        include: ["src"],
      };
      const ledger = (src) => ({
        files: {
          "src/index.ts": src,
          "tsconfig.json": JSON.stringify(tsconfig),
          "test/kit.mjs":
            'import { ledger } from "../dist/index.js";\nif (ledger() !== "ok") process.exit(1);\n',
        },
      });
      const removeAboveAndBuild = (root) => {
        const out = tempDir();
        mkdirSync(join(out, "packages"));
        for (const dir of ["contracts", "ledger"]) {
          cpSync(join(root, "packages", dir), join(out, "packages", dir), { recursive: true });
        }
        const dir = join(out, "packages", "ledger");
        return (
          run(process.execPath, [tsc, "-p", dir]).status === 0 &&
          run(process.execPath, [join(dir, "test", "kit.mjs")]).status === 0
        );
      };
      const clean = workspace({
        contracts: {},
        ledger: ledger('export const ledger = (): string => "ok";\n'),
        trace: {},
      });
      const result = gate(clean);
      expect(result.findings).toEqual([]);
      expect(result.details.aboveBuildTier).toEqual(["trace"]);
      expect(removeAboveAndBuild(clean)).toBe(true);
      const upward = workspace({
        contracts: {},
        ledger: ledger(
          'import { t } from "@heniochos/trace";\nexport const ledger = (): string => t;\n',
        ),
        trace: {},
      });
      expect(codes(upward)).toContain("r5.edge-to-higher-tier packages/ledger/src/index.ts:1");
      expect(existsSync(join(upward, "packages", "trace"))).toBe(true);
      expect(removeAboveAndBuild(upward)).toBe(false);
    });
  });

  describe("AC5 and AC6: naming, dependencies and the property evidence", () => {
    it("fails a satellite with no reason, contracts with a runtime dependency beyond TypeBox, and a package other than contracts every part shares", () => {
      const satellite = base({
        model: {},
        "model-aisdk": {
          manifest: manifest("model-aisdk", {
            peerDependencies: { ...dep("contracts", "^0"), ...dep("model", "^0") },
          }),
        },
      });
      expect(codes(satellite)).toEqual([
        `satellite-without-reason ${at(satellite, "model-aisdk", "name")}`,
      ]);
      const contracts = base({
        contracts: {
          manifest: manifest("contracts", {
            dependencies: { typebox: "1.4.4", zod: "4.0.0" },
            optionalDependencies: { "left-pad": "1.0.0" },
          }),
        },
      });
      expect(codes(contracts)).toEqual([
        `r6.third-party-runtime-dependency ${at(contracts, "contracts", "dependencies", "zod")}`,
        `r6.third-party-runtime-dependency ${at(contracts, "contracts", "optionalDependencies", "left-pad")}`,
      ]);
      const user = (pkg) => ({ manifest: manifest(pkg, { dependencies: dep("ledger") }) });
      const shared = base({
        effects: user("effects"),
        budget: user("budget"),
        tools: user("tools"),
      });
      expect(codes(shared)).toContain("shared-package-not-contracts packages/ledger/package.json");
    });

    it("passes a composition and a tooling package with curated dependencies", () => {
      const root = base({
        "reference-agent": {
          manifest: manifest("reference-agent", {
            peerDependencies: {},
            devDependencies: {},
            dependencies: { ...dep("sdk"), ink: "6.0.0" },
          }),
        },
        distribution: {
          manifest: manifest("distribution", { dependencies: { "tuf-js": "4.0.0" } }),
        },
      });
      expect(codes(root)).toEqual([]);
    });

    it("reports each package's third-party runtime dependencies by kind over the composed build (REQ-SCOPE-302)", () => {
      const pack = (pkg, deps) => ({
        file: `${pkg}.tgz`,
        name: S(pkg),
        manifest: manifest(pkg, deps),
        entries: ["package/dist/index.js", "package/dist/index.d.ts"],
      });
      const artifacts = [
        pack("ledger", {}),
        pack("model", {}),
        pack("model-aisdk", {
          peerDependencies: { ...dep("contracts", "^0"), ...dep("model", "^0") },
          dependencies: { "@ai-sdk/anthropic": "3.0.0" },
        }),
      ];
      const { findings, details } = gate(base({ model: {} }), { artifacts });
      expect(findings).toEqual([]);
      expect(details.dependencies).toEqual({
        [S("ledger")]: { kind: "core", adoptionClass: "standalone-required", thirdParty: [] },
        [S("model")]: { kind: "core", adoptionClass: "standalone-required", thirdParty: [] },
        [S("model-aisdk")]: {
          kind: "satellite",
          adoptionClass: "standalone-required",
          thirdParty: ["@ai-sdk/anthropic"],
        },
      });
      const leaky = gate(base({ model: {} }), {
        artifacts: [pack("model", { dependencies: { "@ai-sdk/anthropic": "3.0.0" } })],
      });
      expect(leaky.findings.map((f) => `${f.code} ${f.path}`)).toEqual([
        "r6.third-party-runtime-dependency model.tgz",
      ]);
    });
  });
});
