// T8 AC9 (REQ-DX-150; SD-045): rule R9 over the example index. It fails on a missing part, an example
// importing a composition or no package of its own part, a missing or drifted example, and a failed
// run; a part whose example has not landed or not run is not-run, never a pass.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { REPO_ROOT, parseCsvRecords } from "../lib/common.mjs";
import { EXAMPLE_INDEX, checkExampleIndex, exampleIndexCheck } from "../graph/examples.mjs";
import { GRAPH_FILE } from "../scan/rules.mjs";
import { fixtureWorkspace } from "./helpers.mjs";

const REAL = readFileSync(join(REPO_ROOT, EXAMPLE_INDEX), "utf8");
const graphLine = (part) => parseCsvRecords(readFileSync(join(REPO_ROOT, GRAPH_FILE), "utf8")).find((r) => r.row.part === part).line;
/** The real index's landed example files, copied as they are, so a fixture built from the index stays self-consistent. */
const LANDED = Object.fromEntries(parseCsvRecords(REAL).filter((r) => r.row.example).map((r) => [r.row.example, readFileSync(join(REPO_ROOT, r.row.example), "utf8")]));
/** The real index with `edit(row)` applied to each row (null drops it), plus `extra` rows and files. */
function tree(edit = (r) => r, extra = [], files = {}) {
  const rows = parseCsvRecords(REAL).map((r) => edit({ ...r.row })).filter(Boolean);
  const csv = ["part,example,packages,tier,status", ...[...rows, ...extra].map((r) => [r.part, r.example, r.packages, r.tier, r.status].join(","))].join("\n");
  return fixtureWorkspace({ ...LANDED, [EXAMPLE_INDEX]: `${csv}\n`, ...files });
}
/** A runner that runs nothing: the index rules are checked apart from whatever runner is the default. */
const unrun = () => ({ status: "not-run", reason: "runner-not-under-test" });
const codes = (root, opts = { runExample: unrun }) => checkExampleIndex(root, opts).findings.map((f) => `${f.code} ${f.path}${f.line ? `:${f.line}` : ""}`);
const indexLine = (root, part) => parseCsvRecords(readFileSync(join(root, EXAMPLE_INDEX), "utf8")).find((r) => r.row.part === part).line;
const landed = (part, file, packages) => (r) => (r.part === part ? { ...r, example: file, packages } : r);

describe("rule R9: the example index (REQ-DX-150)", () => {
  it("passes the tree's index: no example fails, a part whose example has not landed is not-run, and the check passes only when every part's example passed", async () => {
    // Invariants of the real tree, whichever examples have landed and run (BM-TEST-01).
    const { findings, parts } = checkExampleIndex(REPO_ROOT);
    expect(findings).toEqual([]);
    const landedParts = new Set(parseCsvRecords(REAL).filter((r) => r.row.example).map((r) => r.row.part));
    for (const [part, s] of Object.entries(parts)) {
      expect(s.status, part).not.toBe("fail");
      if (!landedParts.has(part)) expect(s, part).toEqual({ status: "not-run", reason: "example-not-landed" });
    }
    expect(Object.keys(parts)).toEqual(expect.arrayContaining(["contracts", "testkit", "ledger", "keystore", "platform", "documents"]));
    const result = await exampleIndexCheck.run({ root: REPO_ROOT });
    expect(result.notRun).toBe(Object.values(parts).every((s) => s.status === "pass") ? undefined : "example-not-run");
  });

  it("fails an index without a row for a non-composition part, at the part's graph row", () => {
    // L7's "missing verify example" mutant.
    expect(codes(tree((r) => (r.part === "verify" ? null : r)))).toEqual([`r9.part-without-example ${GRAPH_FILE}:${graphLine("verify")}`]);
  });

  it("fails an example importing a composition, and one importing no package of its own part", () => {
    const files = { "examples/ledger/index.ts": 'import { createEngine } from "@heniochos/kernel";\nimport { open } from "@heniochos/ledger";\n', "examples/budget/index.ts": 'export * from "./more.js";\n', "examples/budget/more.ts": 'import "@heniochos/ledger";\n' };
    const root = tree((r) => landed("budget", "examples/budget/index.ts", "ledger")(landed("ledger", "examples/ledger/index.ts", "kernel;ledger")(r)), [], files);
    expect(codes(root)).toEqual([`r9.example-imports-composition ${EXAMPLE_INDEX}:${indexLine(root, "ledger")}`, `r9.example-imports-no-own-package ${EXAMPLE_INDEX}:${indexLine(root, "budget")}`]);
  });

  it("checks a planned row's packages too: a composition, an unknown package, none of its own part", () => {
    const root = tree((r) => (r.part === "evals" ? { ...r, packages: "sdk;evals" } : r.part === "verify" ? { ...r, packages: "nope;verify" } : r.part === "strategies" ? { ...r, packages: "" } : r));
    expect(codes(root)).toEqual([
      `r9.unknown-package ${EXAMPLE_INDEX}:${indexLine(root, "verify")}`,
      `r9.example-imports-no-own-package ${EXAMPLE_INDEX}:${indexLine(root, "strategies")}`,
      `r9.example-imports-composition ${EXAMPLE_INDEX}:${indexLine(root, "evals")}`,
    ]);
  });

  it("fails a missing example file, an index whose packages differ from the example's imports, and unknown, composition or duplicate rows", () => {
    const extra = [{ part: "kernel", example: "", packages: "kernel", tier: "C0", status: "" }, { part: "gadgets", example: "", packages: "gadgets", tier: "C0", status: "" }, { part: "ledger", example: "", packages: "ledger", tier: "C0", status: "" }];
    const root = tree((r) => landed("ledger", "examples/ledger/gone.ts", "ledger")(landed("budget", "examples/budget/index.ts", "budget;ledger")(r)), extra, { "examples/budget/index.ts": 'import "@heniochos/budget";\n' });
    const n = parseCsvRecords(readFileSync(join(root, EXAMPLE_INDEX), "utf8")).length + 1;
    expect(codes(root)).toEqual([
      `r9.example-missing ${EXAMPLE_INDEX}:${indexLine(root, "ledger")}`,
      `r9.index-drift ${EXAMPLE_INDEX}:${indexLine(root, "budget")}`,
      `r9.composition-row ${EXAMPLE_INDEX}:${n - 2}`,
      `r9.unknown-part ${EXAMPLE_INDEX}:${n - 1}`,
      `r9.duplicate-part ${EXAMPLE_INDEX}:${n}`,
    ]);
  });

  it("fails without an index", () => {
    expect(codes(fixtureWorkspace({}))).toEqual([`r9.index-missing ${EXAMPLE_INDEX}`]);
  });

  it("runs each landed example: not-run until the bare loop lands, a failed run fails, and the check passes only when every part's example passed", async () => {
    const files = { "examples/ledger/index.ts": 'import "@heniochos/ledger";\n' };
    const root = tree(landed("ledger", "examples/ledger/index.ts", "ledger"), [], files);
    expect(checkExampleIndex(root).parts.ledger).toEqual({ status: "not-run", reason: "bare-loop-not-landed" });
    expect(checkExampleIndex(root, { runExample: () => ({ status: "pass" }) }).parts.ledger).toEqual({ status: "pass" });
    // Only ledger's run fails, so the assertion holds whichever other examples have landed in the real index.
    const failLedger = ({ part }) => (part === "ledger" ? { status: "fail" } : { status: "not-run", reason: "bare-loop-not-landed" });
    expect(codes(root, { runExample: failLedger })).toEqual([`r9.example-run-failed ${EXAMPLE_INDEX}:${indexLine(root, "ledger")}`]);
    // A two-part graph, both examples landed and run: the only case that passes.
    const graph = ["package,part,layer,kind,adoption_class,tier,deps,third_party_runtime,owner,notes,o3_change", "contracts,contracts,Foundation,core,foundation,C0,,typebox,U1,,", "ledger,ledger,Run,core,standalone-required,C0,contracts,,R2,,", ""].join("\n");
    const small = fixtureWorkspace({ [GRAPH_FILE]: graph, [EXAMPLE_INDEX]: "part,example,packages,tier,status\ncontracts,examples/c.ts,contracts,C0,\nledger,examples/l.ts,ledger,C0,\n", "examples/c.ts": 'import "@heniochos/contracts";\n', "examples/l.ts": 'import "@heniochos/ledger";\n' });
    expect((await exampleIndexCheck.run({ root: small })).notRun).toBe("example-not-run");
    const all = await exampleIndexCheck.run({ root: small, runExample: () => ({ status: "pass" }) });
    expect(all).toEqual({ findings: [], details: { parts: { contracts: { status: "pass" }, ledger: { status: "pass" } }, counts: { pass: 2 } } });
  });
});
