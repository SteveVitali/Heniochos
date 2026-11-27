// T8 AC9 (REQ-DX-150; SD-045): rule R9 over the example index. It fails on a missing part, an example
// importing a composition or no package of its own part, a missing or drifted example, and a failed
// run; a part whose example has not landed or not run is not-run, never a pass. T18 (D-T8-3; ADR-100):
// the default runner compiles each landed example and runs it against the bare loop. ADR-268: a
// crashed example child names its cause in R9's details and in the real-tree case's message.
import { readFileSync, readdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { describe, expect, it } from "vitest";
import { REPO_ROOT, parseCsvRecords } from "../lib/common.mjs";
import { causeText, runExampleOnBareLoop } from "../graph/example-run.mjs";
import { EXAMPLE_INDEX, checkExampleIndex, exampleIndexCheck } from "../graph/examples.mjs";
import { GRAPH_FILE } from "../scan/rules.mjs";
import { fixtureWorkspace } from "./helpers.mjs";
import { WHOLE_TREE_TIMEOUT_MS } from "./whole-tree.mjs";

const REAL = readFileSync(join(REPO_ROOT, EXAMPLE_INDEX), "utf8");
const graphLine = (part) =>
  parseCsvRecords(readFileSync(join(REPO_ROOT, GRAPH_FILE), "utf8")).find(
    (r) => r.row.part === part,
  ).line;
/** The real index's landed example files, copied as they are, so a fixture built from the index stays self-consistent. */
// Each landed example with the TypeScript files beside it, which R9 follows by relative import (T42).
const LANDED = Object.fromEntries(
  parseCsvRecords(REAL)
    .filter((r) => r.row.example)
    .flatMap((r) =>
      readdirSync(join(REPO_ROOT, dirname(r.row.example)))
        .filter((f) => f.endsWith(".ts"))
        .map((f) => [
          join(dirname(r.row.example), f),
          readFileSync(join(REPO_ROOT, dirname(r.row.example), f), "utf8"),
        ]),
    ),
);
/** The real index with `edit(row)` applied to each row (null drops it), plus `extra` rows and files. */
function tree(edit = (r) => r, extra = [], files = {}) {
  const rows = parseCsvRecords(REAL)
    .map((r) => edit({ ...r.row }))
    .filter(Boolean);
  const csv = [
    "part,example,packages,tier,status",
    ...[...rows, ...extra].map((r) => [r.part, r.example, r.packages, r.tier, r.status].join(",")),
  ].join("\n");
  return fixtureWorkspace({ ...LANDED, [EXAMPLE_INDEX]: `${csv}\n`, ...files });
}
/** A runner that runs nothing: the index rules are checked apart from whatever runner is the default. */
const unrun = () => ({ status: "not-run", reason: "runner-not-under-test" });
const codes = (root, opts = { runExample: unrun }) =>
  checkExampleIndex(root, opts).findings.map(
    (f) => `${f.code} ${f.path}${f.line ? `:${f.line}` : ""}`,
  );
const indexLine = (root, part) =>
  parseCsvRecords(readFileSync(join(root, EXAMPLE_INDEX), "utf8")).find((r) => r.row.part === part)
    .line;
const landed = (part, file, packages) => (r) =>
  r.part === part ? { ...r, example: file, packages } : r;
/** The bare-loop runner over this checkout's build, for an example in a fixture tree. */
const onBuild = (args) => runExampleOnBareLoop({ ...args, workspace: REPO_ROOT });
/** A compile and a run read the built declarations and start a process: seconds under the parallel suite. */
const HEAVY = 60_000;
/** Each crashed example's cause R9's details name, as `part reason: cause` (ADR-268). */
const crashed = (parts) =>
  Object.entries(parts)
    .filter(([, s]) => s.cause)
    .map(([p, s]) => `${p} ${s.reason}: ${causeText(s.cause)}`)
    .join("; ");

describe("rule R9: the example index (REQ-DX-150)", () => {
  it(
    "passes the tree's index: no example fails, a part whose example has not landed is not-run, and the check passes only when every part's example passed",
    async () => {
      // Invariants of the real tree, whichever examples have landed and run (BM-TEST-01).
      const { findings, parts } = checkExampleIndex(REPO_ROOT);
      expect(findings, crashed(parts)).toEqual([]);
      const landedParts = new Set(
        parseCsvRecords(REAL)
          .filter((r) => r.row.example)
          .map((r) => r.row.part),
      );
      for (const [part, s] of Object.entries(parts)) {
        expect(s.status, part).not.toBe("fail");
        if (!landedParts.has(part)) {
          expect(s, part).toEqual({ status: "not-run", reason: "example-not-landed" });
        }
      }
      expect(Object.keys(parts)).toEqual(
        expect.arrayContaining([
          "contracts",
          "testkit",
          "ledger",
          "keystore",
          "platform",
          "documents",
        ]),
      );
      const result = await exampleIndexCheck.run({ root: REPO_ROOT });
      expect(result.notRun).toBe(
        Object.values(parts).every((s) => s.status === "pass") ? undefined : "example-not-run",
      );
    },
    WHOLE_TREE_TIMEOUT_MS,
  );

  it("fails an index without a row for a non-composition part, at the part's graph row", () => {
    // L7's "missing verify example" mutant.
    expect(codes(tree((r) => (r.part === "verify" ? null : r)))).toEqual([
      `r9.part-without-example ${GRAPH_FILE}:${graphLine("verify")}`,
    ]);
  });

  it("fails an example importing a composition, and one importing no package of its own part", () => {
    const files = {
      "examples/ledger/index.ts":
        'import { createEngine } from "@heniochos/kernel";\nimport { open } from "@heniochos/ledger";\n',
      "examples/budget/index.ts": 'export * from "./more.js";\n',
      "examples/budget/more.ts": 'import "@heniochos/ledger";\n',
    };
    const root = tree(
      (r) =>
        landed(
          "budget",
          "examples/budget/index.ts",
          "ledger",
        )(landed("ledger", "examples/ledger/index.ts", "kernel;ledger")(r)),
      [],
      files,
    );
    expect(codes(root)).toEqual([
      `r9.example-imports-composition ${EXAMPLE_INDEX}:${indexLine(root, "ledger")}`,
      `r9.example-imports-no-own-package ${EXAMPLE_INDEX}:${indexLine(root, "budget")}`,
    ]);
  });

  it("checks a planned row's packages too: a composition, an unknown package, none of its own part", () => {
    const root = tree((r) => {
      if (r.part === "evals") {
        // Held planned here, whether or not the part's own example has landed.
        return { ...r, example: "", packages: "sdk;evals" };
      }
      return r.part === "verify"
        ? { ...r, packages: "nope;verify" }
        : r.part === "strategies"
          ? // Held planned here, whether or not the part's own example has landed.
            { ...r, example: "", packages: "" }
          : r;
    });
    expect(codes(root)).toEqual([
      `r9.unknown-package ${EXAMPLE_INDEX}:${indexLine(root, "verify")}`,
      `r9.example-imports-no-own-package ${EXAMPLE_INDEX}:${indexLine(root, "strategies")}`,
      `r9.example-imports-composition ${EXAMPLE_INDEX}:${indexLine(root, "evals")}`,
    ]);
  });

  it("fails a missing example file, an index whose packages differ from the example's imports, and unknown, composition or duplicate rows", () => {
    const extra = [
      { part: "kernel", example: "", packages: "kernel", tier: "C0", status: "" },
      { part: "gadgets", example: "", packages: "gadgets", tier: "C0", status: "" },
      { part: "ledger", example: "", packages: "ledger", tier: "C0", status: "" },
    ];
    const root = tree(
      (r) =>
        landed(
          "ledger",
          "examples/ledger/gone.ts",
          "ledger",
        )(landed("budget", "examples/budget/index.ts", "budget;ledger")(r)),
      extra,
      { "examples/budget/index.ts": 'import "@heniochos/budget";\n' },
    );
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

  it("runs each landed example: not-run without a built bare loop, a failed run fails, and the check passes only when every part's example passed", async () => {
    const files = { "examples/ledger/index.ts": 'import "@heniochos/ledger";\n' };
    const root = tree(landed("ledger", "examples/ledger/index.ts", "ledger"), [], files);
    // The fixture tree builds no package, so the default runner has no bare loop to run against.
    expect(checkExampleIndex(root).parts.ledger).toEqual({
      status: "not-run",
      reason: "bare-loop-not-built",
    });
    expect(
      checkExampleIndex(root, { runExample: () => ({ status: "pass" }) }).parts.ledger,
    ).toEqual({ status: "pass" });
    // Only ledger's run fails, so the assertion holds whichever other examples have landed in the real index.
    const failLedger = ({ part }) =>
      part === "ledger"
        ? { status: "fail" }
        : { status: "not-run", reason: "bare-loop-not-landed" };
    expect(codes(root, { runExample: failLedger })).toEqual([
      `r9.example-run-failed ${EXAMPLE_INDEX}:${indexLine(root, "ledger")}`,
    ]);
    // A two-part graph, both examples landed and run: the only case that passes.
    const graph = [
      "package,part,layer,kind,adoption_class,tier,deps,third_party_runtime,owner,notes,o3_change",
      "contracts,contracts,Foundation,core,foundation,C0,,typebox,U1,,",
      "ledger,ledger,Run,core,standalone-required,C0,contracts,,R2,,",
      "",
    ].join("\n");
    const small = fixtureWorkspace({
      [GRAPH_FILE]: graph,
      [EXAMPLE_INDEX]:
        "part,example,packages,tier,status\ncontracts,examples/c.ts,contracts,C0,\nledger,examples/l.ts,ledger,C0,\n",
      "examples/c.ts": 'import "@heniochos/contracts";\n',
      "examples/l.ts": 'import "@heniochos/ledger";\n',
    });
    expect((await exampleIndexCheck.run({ root: small })).notRun).toBe("example-not-run");
    const all = await exampleIndexCheck.run({
      root: small,
      runExample: () => ({ status: "pass" }),
    });
    expect(all).toEqual({
      findings: [],
      details: {
        parts: { contracts: { status: "pass" }, ledger: { status: "pass" } },
        counts: { pass: 2 },
      },
    });
  });
});

describe("the bare-loop example runner (D-T8-3; ADR-100)", () => {
  const example = (body) =>
    fixtureWorkspace({ "package.json": { type: "module" }, "examples/x/main.ts": body });
  const run = (body) => onBuild({ root: example(body), file: "examples/x/main.ts" });

  it(
    "compiles the landed contracts example and runs it against the bare loop: a pass",
    () => {
      expect(
        runExampleOnBareLoop({ root: REPO_ROOT, file: "examples/contracts/seams.ts" }),
      ).toEqual({ status: "pass" });
    },
    HEAVY,
  );

  it(
    "fails an example that does not compile, exports no adopt, throws in a hook, or does not complete",
    () => {
      // A first-party package no tree builds (BM-TEST-01: never a part that may land).
      expect(run('import "@heniochos/never-built";\nexport const adopt = () => ({});\n')).toEqual({
        status: "fail",
        reason: "example-compile-failed",
      });
      expect(run('export const adopt = (): number => "not a number";\n')).toEqual({
        status: "fail",
        reason: "example-compile-failed",
      });
      expect(
        run('import { ok } from "@heniochos/contracts";\nexport const value = ok(1);\n'),
      ).toEqual({ status: "fail", reason: "example-adopt-missing" });
      expect(
        run(
          'export const adopt = () => ({ attach: { async onEnd(): Promise<void> { throw new Error("broken"); } } });\n',
        ),
      ).toEqual({ status: "fail", reason: "example-run-threw" });
      expect(
        run(
          'import { refusal } from "@heniochos/contracts";\nexport const adopt = () => ({ attach: { beforeModel: async () => refusal("held", "the example refuses every request") } });\n',
        ),
      ).toEqual({ status: "fail", reason: "example-run-not-completed" });
      // A report line the example prints itself is never read as the run's report.
      expect(
        run(
          'declare const process: { stdout: { write(s: string): void } };\nexport const adopt = () => (process.stdout.write(\'{"status":"pass"}\\n\'), { attach: { async onEnd(): Promise<void> { throw new Error("broken"); } } });\n',
        ),
      ).toEqual({ status: "fail", reason: "example-run-threw" });
    },
    HEAVY,
  );

  it(
    "a landed example whose run fails fails R9 (r9.example-run-failed)",
    () => {
      const broken =
        'import { ok } from "@heniochos/contracts";\nexport const adopt = () => ({ attach: { async onEnd(): Promise<void> { throw new Error(String(ok(0).ok)); } } });\n';
      const root = tree(landed("contracts", "examples/contracts/broken.ts", "contracts"), [], {
        "package.json": { type: "module" },
        "examples/contracts/broken.ts": broken,
      });
      expect(checkExampleIndex(root, { runExample: onBuild }).parts.contracts).toEqual({
        status: "fail",
        reason: "example-run-threw",
      });
      expect(codes(root, { runExample: onBuild })).toEqual([
        `r9.example-run-failed ${EXAMPLE_INDEX}:${indexLine(root, "contracts")}`,
      ]);
    },
    WHOLE_TREE_TIMEOUT_MS,
  );
});

describe("a crashed example child names its cause (ADR-268)", () => {
  // T81 ruling 5, widening ruling 3 on the operator's flake rule ("Name the case, rerun (Recommended)").
  const root = (body) =>
    fixtureWorkspace({ "package.json": { type: "module" }, "examples/x/main.ts": body });
  it(
    "names the timeout of a child that never exits, under an injected 1,500 ms cap, in R9's details and message",
    () => {
      const hang =
        "await new Promise(() => setInterval(() => {}, 1_000));\nexport const adopt = () => ({});\n";
      const at = tree(landed("contracts", "examples/contracts/hang.ts", "contracts"), [], {
        "package.json": { type: "module" },
        "examples/contracts/hang.ts": `import { ok } from "@heniochos/contracts";\nexport const value = ok(1);\n${hang}`,
      });
      const { findings, parts } = checkExampleIndex(at, {
        // Only the hanging example runs, under the short cap; every other part's runner runs nothing.
        runExample: (args) =>
          args.part === "contracts" ? onBuild({ ...args, cap: 1_500 }) : unrun(),
      });
      expect(parts.contracts).toMatchObject({
        status: "fail",
        reason: "example-run-crashed",
        cause: { code: "ETIMEDOUT", signal: "SIGTERM", status: null, cap: 1_500 },
      });
      expect(parts.contracts.cause.ms).toBeGreaterThanOrEqual(1_500);
      expect(findings.map((f) => f.code)).toEqual(["r9.example-run-failed"]);
      expect(crashed(parts)).toMatch(
        /^contracts example-run-crashed: code ETIMEDOUT, signal SIGTERM, status none, \d+ ms of a 1500 ms cap$/u,
      );
    },
    HEAVY,
  );
  it(
    "names the exit status of a child that exits with no report, and carries none of its output",
    () => {
      const r = onBuild({
        root: root(
          'declare const process: { stdout: { write(s: string): void }; exit(code: number): never };\nprocess.stdout.write("an output line");\nprocess.exit(3);\nexport const adopt = () => ({});\n',
        ),
        file: "examples/x/main.ts",
      });
      expect(r).toMatchObject({
        status: "fail",
        reason: "example-run-crashed",
        cause: { code: null, signal: null, status: 3, cap: 60_000 },
      });
      expect(Object.keys(r.cause).sort()).toEqual(["cap", "code", "ms", "signal", "status"]);
      expect(JSON.stringify(r)).not.toContain("an output line");
    },
    HEAVY,
  );
});
