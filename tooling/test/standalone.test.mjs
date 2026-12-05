// T19 (SD-048; ADR-101): CI-11a, the CI side of the conformance kits. AC3: S0 fails an injected graph
// violation through T8's rules, S1 a kit that reaches a non-public export, and S2's module-load probe a
// part that loads a kernel module. AC6: the standalone-set check fails a C0 standalone-required part with
// no kit or no smallest adopter, or one whose adopter loads a kernel, composer or server. AC9: testkit's
// own kit passes through its own runner. Fixture parts are fixture packages, never product code. T76a
// (ADR-255): a kit's child runs under its own cap, and examples and censuses keep the default. ADR-263:
// a failed kit names each failed case in the check's details and in the krn-221 case's message, and
// ADR-266 a crashed kit child its cause.
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import ts from "typescript";
import { describe, expect, it } from "vitest";
import { REPO_ROOT } from "../lib/common.mjs";
import {
  CENSUS_CHILD_TIMEOUT_MS,
  CHILD_TIMEOUT_MS,
  KIT_CHILD_TIMEOUT_MS,
} from "../graph/example-run.mjs";
import { gateInputs } from "../graph/gate.mjs";
import { loadTestkit } from "../kits/evidence.mjs";
import {
  KIT,
  causeText,
  conformanceKitsCheck,
  failedEntry,
  forbiddenModules,
  kitOutcome,
  partKits,
  partsOf,
  publicApiFindings,
  runKit,
  staticStage,
  standaloneSetCheck,
} from "../kits/standalone.mjs";
import { manifest, workspace } from "./graph-fixtures.mjs";
import { tempDir } from "./helpers.mjs";
import { KRN_221_TIMEOUT_MS, WHOLE_TREE_TIMEOUT_MS } from "./whole-tree.mjs";

const T = await loadTestkit(REPO_ROOT);
/** A built fixture package whose entry exports `attach`, which loads `load` (a computed specifier) when given. */
const part = (load = null, extra = {}) => ({
  ...extra,
  files: {
    "dist/index.js": `export async function attach() { ${load ? `await import(["@heniochos", ${JSON.stringify(load)}].join("/"));` : ""} return {}; }\n`,
    "dist/index.d.ts": "export declare function attach(): Promise<{}>;\n",
    ...extra.files,
  },
});
const KIT_FILE = (pkg) =>
  `import { attach } from "@heniochos/${pkg}";\nexport const kit = { part: "${pkg}", tier: "C0" as const, adopt: () => attach() };\n`;
const kitAt = (pkg) => ({ [KIT]: KIT_FILE(pkg) });
const INDEX = "part,example,packages,tier,status\n";
const codes = (r) => r.findings.map((f) => `${f.code} ${f.path}`);
/** Every failed kit case the check's details name, as `part stage name: reason` (ADR-263), and each crashed child's cause (ADR-266), with its child for a sharded kit (ADR-273), and the member kit's path for a part with two kits or more (ADR-274). */
const failedCases = (result) =>
  Object.entries(result.details?.parts ?? {})
    .flatMap(([p, s]) =>
      s.kits ? Object.entries(s.kits).map(([kit, entry]) => [`${p} ${kit}`, entry]) : [[p, s]],
    )
    .flatMap(([p, s]) => [
      ...(s.failed ?? []).map((c) => `${p} ${c.stage} ${c.name}: ${c.reason}`),
      ...(s.cause
        ? [
            `${p} child${s.cause.child ? ` ${s.cause.child}` : ""} ${s.reason}: ${causeText(s.cause)}`,
          ]
        : []),
    ])
    .join("; ");
/** A part run, a child process and the gate's import probes: seconds under the parallel suite. */
const HEAVY = 120_000;

describe("testkit's own kit through its own runner (AC9) and CI-11a over the tree", () => {
  it(
    "passes testkit's kit: S0 and S1 from the CI side, S2 with the module-load probe, S3 over the bounded fake part kit",
    async () => {
      const r = await runKit({ root: REPO_ROOT, part: "testkit", file: `packages/testkit/${KIT}` });
      expect(r.status).toBe("ran");
      expect(T.validateConformanceReport(r.report).ok).toBe(true);
      expect(r.report.summary).toEqual({ status: "passed", required: ["S0", "S1"] });
      for (const s of ["S0", "S1", "S2", "S3"]) {
        expect(r.report.stages[s].outcome, s).toBe("passed");
      }
      expect(r.report.stages.S2.details.at(-1)).toEqual({
        name: "s2.module-load",
        outcome: "passed",
      });
      expect(r.report.implDigest).toMatch(/^sha256:[0-9a-f]{64}$/);
    },
    HEAVY,
  );

  it(
    "krn-221.conformance-kits: no landed part's kit fails, contracts records its S0, and the check passes only when every part's report passed",
    async () => {
      // Invariants of the real tree, whichever parts have landed (BM-TEST-01).
      const result = await conformanceKitsCheck.run({ root: REPO_ROOT });
      expect(result.findings ?? [], failedCases(result)).toEqual([]);
      const parts = result.details.parts;
      expect(parts.contracts).toMatchObject({ status: "passed", required: ["S0"] });
      expect(parts.testkit.plan).toEqual({
        digest: expect.stringMatching(/^sha256:[0-9a-f]{64}$/),
      });
      for (const [p, s] of Object.entries(parts)) {
        expect(["passed", "not-run", "blocked", "unavailable", "skipped"], p).toContain(s.status);
      }
      // A part with two member kits or more reads each of them (ADR-274).
      for (const [p, members] of partsOf(gateInputs(REPO_ROOT))) {
        const kits = members
          .map((m) => `${m.rel}/${KIT}`)
          .filter((f) => existsSync(join(REPO_ROOT, f)));
        if (kits.length > 1) {
          expect(Object.keys(parts[p].kits ?? {}), p).toEqual(kits);
          const passed = Object.values(parts[p].kits).every((k) => k.status === "passed");
          expect(parts[p].status === "passed", p).toBe(passed);
        }
      }
      expect(result.notRun).toBe(
        Object.values(parts).every((s) => s.status === "passed") ? undefined : "kit-not-run",
      );
    },
    KRN_221_TIMEOUT_MS,
  );
});

describe("krn-221 runs every member kit of a part, one after another (T82c; ADR-274)", () => {
  const CORE = `packages/tools/${KIT}`;
  const SATELLITE = `packages/tools-mcp/${KIT}`;
  const api = (...names) => ({
    "api/index.api.json": { exports: Object.fromEntries(names.map((n) => [n, {}])) },
  });
  const SATELLITE_MANIFEST = manifest("tools-mcp", {
    dependencies: { "@modelcontextprotocol/client": "2.4.0" },
    peerDependencies: { "@heniochos/contracts": "^0", "@heniochos/tools": "^0" },
    devDependencies: { "@heniochos/contracts": "workspace:*", "@heniochos/tools": "workspace:*" },
  });
  /** A passing `tools` member kit over `pkg` that appends `<pkg> <phase> <pid>` to `log`; `b` fails when asked, and `shards` puts each scenario in its own shard. */
  const memberKit = (pkg, log, { shards = false, failing = false, body = "" } = {}) => `${body}
import { appendFileSync } from "node:fs";
import { RefusedError, refusal } from "@heniochos/contracts";
import { attach } from "@heniochos/${pkg}";
const note = (phase: string) => appendFileSync(${JSON.stringify(log)}, \`${pkg} \${phase} \${process.pid}\\n\`);
const held = (id: string, holds: boolean) => ({ id, run: async () => (note(id), [{ name: "held", holds }]) });
export const kit = {
  part: "tools",
  tier: "C0" as const,
  config: { size: 1 },
  deps: () => ({ seam: {} }),
  construct: (c: { size?: number }, d: { seam?: object }) => {
    if (c.size === undefined) { throw new RefusedError("tools", refusal("config_invalid", "a size", ["size"])); }
    if (!d.seam) { throw new RefusedError("tools", refusal("seam_missing", "a seam", ["deps", "seam"])); }
    return {};
  },
  required: { config: ["size"], seams: ["seam"] },
  adopt: () => (note("adopt"), attach()),
  scenarios: [held("${pkg}.a", true), held("${pkg}.b", ${!failing})],
  knobs: [{ name: "size", values: [1, 2], observe: async (_c: unknown, v: unknown) => v }],
  ${shards ? `shards: [["${pkg}.a"], ["${pkg}.b"]],` : ""}
};
`;
  /** A fixture `tools` part whose members carry the given kit texts. */
  const toolsPart = (kits) =>
    workspace({
      contracts: { files: api("RefusedError", "refusal") },
      tools: part(null, {
        files: { ...api("attach"), ...(kits.tools ? { [KIT]: kits.tools } : {}) },
      }),
      "tools-mcp": part(null, {
        manifest: SATELLITE_MANIFEST,
        files: { ...api("attach"), [KIT]: kits["tools-mcp"] },
      }),
    });
  const given = process.env.VITEST_MAX_WORKERS;
  /** The part's member kits with w fixed at 2 for the call, as T82b's runKit tests fix it. */
  const run = async (root) => {
    process.env.VITEST_MAX_WORKERS = "2";
    try {
      const inputs = gateInputs(root);
      const members = partsOf(inputs).get("tools");
      return await partKits(T, { root, part: "tools", members, inputs, workspace: REPO_ROOT });
    } finally {
      if (given === undefined) {
        delete process.env.VITEST_MAX_WORKERS;
      } else {
        process.env.VITEST_MAX_WORKERS = given;
      }
    }
  };
  const lines = (log) =>
    readFileSync(log, "utf8")
      .trim()
      .split("\n")
      .map((l) => l.split(" "));
  const logAt = () => join(tempDir(), "kits.log");

  it(
    "passes a two-kit part only with both kits passed, runs the satellite's sharded kit in its shard children, and starts it after the core's returned",
    async () => {
      const log = logAt();
      const root = toolsPart({
        tools: memberKit("tools", log),
        "tools-mcp": memberKit("tools-mcp", log, { shards: true }),
      });
      const r = await run(root);
      expect(r.findings, failedCases({ details: { parts: { tools: r.entry } } })).toEqual([]);
      expect(Object.keys(r.entry).sort()).toEqual(["kits", "plan", "status"]);
      expect(r.entry.status).toBe("passed");
      expect(Object.entries(r.entry.kits).map(([k, e]) => `${k} ${e.status}`)).toEqual([
        `${CORE} passed`,
        `${SATELLITE} passed`,
      ]);
      expect(r.entry.plan).toEqual({ reason: "plan-without-example" });
      const seen = lines(log);
      const last = seen.findLastIndex(([pkg]) => pkg === "tools");
      const first = seen.findIndex(([pkg]) => pkg === "tools-mcp");
      expect(last).toBeLessThan(first);
      const pids = (phase) =>
        seen.filter(([pkg, p]) => pkg === "tools-mcp" && p === phase).map(([, , pid]) => pid);
      const shardPids = new Set([...pids("tools-mcp.a"), ...pids("tools-mcp.b")]);
      expect(shardPids.size).toBe(2);
      expect(shardPids.has(pids("adopt")[0])).toBe(false);
    },
    HEAVY,
  );

  it(
    "fails the part with a failing shard case of the satellite's kit, naming that member, its case and its reason",
    async () => {
      const log = logAt();
      const root = toolsPart({
        tools: memberKit("tools", log),
        "tools-mcp": memberKit("tools-mcp", log, { shards: true, failing: true }),
      });
      const r = await run(root);
      expect(r.findings).toEqual([
        { rule: "REQ-KRN-222", code: "kit.s3-failed", path: SATELLITE, line: null, column: null },
      ]);
      expect(r.entry.status).toBe("failed");
      expect(r.entry.kits[CORE].status).toBe("passed");
      expect(failedCases({ details: { parts: { tools: r.entry } } })).toBe(
        `tools ${SATELLITE} S3 tools-mcp.b: scenario-assertion-failed`,
      );
    },
    HEAVY,
  );

  it(
    "names a crashed member kit's cause at its own path, after the core's kit ran",
    async () => {
      const log = logAt();
      const root = toolsPart({
        tools: memberKit("tools", log),
        "tools-mcp": memberKit("tools-mcp", log, { body: "process.exit(3);" }),
      });
      const r = await run(root);
      expect(r.findings.map((f) => `${f.code} ${f.path}`)).toEqual([
        `kit-run-crashed ${SATELLITE}`,
      ]);
      expect(r.entry.kits[CORE].status).toBe("passed");
      expect(failedCases({ details: { parts: { tools: r.entry } } })).toMatch(
        new RegExp(`^tools ${SATELLITE} child kit-run-crashed: code none, signal none, status 3, `),
      );
    },
    HEAVY,
  );

  it(
    "keeps a part whose only kit is its satellite's in the one-kit entry",
    async () => {
      const root = toolsPart({ "tools-mcp": memberKit("tools-mcp", logAt()) });
      const r = await run(root);
      expect(r.findings).toEqual([]);
      expect(Object.keys(r.entry).sort()).toEqual([
        "implDigest",
        "plan",
        "required",
        "stages",
        "status",
      ]);
      expect(r.entry.status).toBe("passed");
    },
    HEAVY,
  );
});

describe("a failed kit names its cases (ADR-263)", () => {
  it(
    "puts an injected failing S3 case's stage, name and reason in the part's details and in the krn-221 message, with the finding's shape unchanged",
    async () => {
      const kit = `import { attach } from "@heniochos/ledger";\nexport const kit = { part: "ledger", tier: "C0" as const, adopt: () => attach(), scenarios: [{ id: "s3.injected-failure", run: async () => [{ name: "held", holds: false }] }] };\n`;
      const root = workspace({ contracts: {}, ledger: part(null, { files: { [KIT]: kit } }) });
      const where = `packages/ledger/${KIT}`;
      const r = await runKit({ root, part: "ledger", file: where, workspace: REPO_ROOT });
      expect(r.status).toBe("ran");
      const { findings, entry } = kitOutcome(T, r.report, where);
      expect(findings).toContainEqual({
        rule: "REQ-KRN-222",
        code: "kit.s3-failed",
        path: where,
        line: null,
        column: null,
      });
      expect(entry.stages.S3).toBe("failed");
      expect(entry.failed).toContainEqual({
        stage: "S3",
        name: "s3.injected-failure",
        reason: "scenario-assertion-failed",
      });
      const result = { findings, details: { parts: { ledger: entry } } };
      expect(() => expect(result.findings, failedCases(result)).toEqual([])).toThrow(
        /ledger S3 s3\.injected-failure: scenario-assertion-failed/u,
      );
    },
    HEAVY,
  );
});

describe("a crashed kit child names its cause (ADR-266)", () => {
  // T81 ruling 3, on the operator's flake rule ("Name the case, rerun (Recommended)"): a child that
  // prints no report carries its spawn error's code, signal, status, elapsed time and cap, and no output.
  const crashed = async (body, cap) => {
    const root = workspace({ contracts: {}, ledger: part(null, { files: { [KIT]: body } }) });
    const where = `packages/ledger/${KIT}`;
    const r = await runKit({
      root,
      part: "ledger",
      file: where,
      workspace: REPO_ROOT,
      ...(cap ? { cap } : {}),
    });
    const result = {
      findings: [{ code: r.reason }],
      details: { parts: { ledger: failedEntry(r) } },
    };
    return { r, result, message: failedCases(result) };
  };
  it(
    "names the timeout of a child that never exits, under an injected 1,500 ms cap, in the details and the message",
    async () => {
      const { r, result, message } = await crashed(
        "await new Promise(() => setInterval(() => {}, 1_000));\nexport const kit = {};\n",
        1_500,
      );
      expect(r).toMatchObject({ status: "fail", reason: "kit-run-crashed" });
      expect(result.details.parts.ledger.cause).toMatchObject({
        code: "ETIMEDOUT",
        signal: "SIGTERM",
        status: null,
        cap: 1_500,
      });
      expect(result.details.parts.ledger.cause.ms).toBeGreaterThanOrEqual(1_500);
      expect(message).toMatch(
        /^ledger child kit-run-crashed: code ETIMEDOUT, signal SIGTERM, status none, \d+ ms of a 1500 ms cap$/u,
      );
    },
    HEAVY,
  );
  it(
    "names the exit status of a child that exits with no report, and carries none of its output",
    async () => {
      const { r, message } = await crashed(
        'process.stdout.write("an output line"); process.exit(3);\nexport const kit = {};\n',
      );
      expect(r.cause).toMatchObject({ code: null, signal: null, status: 3 });
      // The child runs under what is left of the kit's one deadline (ADR-273), so its cap is the kit's
      // cap less the time to its spawn, never more (ADR-344).
      expect(r.cause.cap).toBeLessThanOrEqual(KIT_CHILD_TIMEOUT_MS);
      expect(r.cause.cap).toBeGreaterThan(KIT_CHILD_TIMEOUT_MS - 10_000);
      expect(Object.keys(r.cause).sort()).toEqual(["cap", "code", "ms", "signal", "status"]);
      expect(JSON.stringify(r)).not.toContain("an output line");
      expect(message).toContain("code none, signal none, status 3,");
    },
    HEAVY,
  );
});

describe("the CI-side stages (AC3)", () => {
  it(
    "S0 fails an injected graph violation through T8's rules, and passes a clean part",
    () => {
      const bad = workspace({
        contracts: {},
        kernel: {},
        ledger: {
          manifest: manifest("ledger", { dependencies: { "@heniochos/kernel": "workspace:*" } }),
        },
      });
      const inputs = gateInputs(bad);
      expect(
        staticStage(bad, partsOf(inputs).get("ledger"), inputs).map((a) => a.reason),
      ).toContain("r3.part-depends-on-composition");
      const good = workspace({ contracts: {}, ledger: {} });
      expect(staticStage(good, partsOf(gateInputs(good)).get("ledger"))).toEqual([
        { name: "s0.static-isolation", outcome: "passed" },
      ]);
    },
    HEAVY,
  );

  it("S1 fails a kit that reaches a non-public export: a deep import, a relative import out of its directory, an unexported name, a computed import", () => {
    const root = workspace({
      contracts: {},
      ledger: {
        files: {
          "api/index.api.json": { exports: { open: {} } },
          [KIT]:
            'import { open } from "@heniochos/ledger";\nimport "@heniochos/ledger/internal";\nimport { x } from "../src/index.js";\nimport { close } from "@heniochos/ledger";\nconst name = "x";\nawait import(name);\nexport { open, x, close };\n',
        },
      },
    });
    const kit = join(root, "packages/ledger", KIT);
    expect(
      publicApiFindings(
        root,
        kit,
        join(root, "packages/ledger/test"),
        gateInputs(root).members,
      ).map((f) => `${f.code} ${f.line}`),
    ).toEqual([
      "s1.deep-import 2",
      "s1.relative-import-leaves-kit 3",
      "s1.not-exported 4",
      "s1.non-literal-import 6",
    ]);
    const clean = workspace({
      contracts: {},
      ledger: {
        files: {
          "api/index.api.json": { exports: { open: {} } },
          [KIT]: 'import { open } from "@heniochos/ledger";\nexport { open };\n',
        },
      },
    });
    expect(
      publicApiFindings(
        clean,
        join(clean, "packages/ledger", KIT),
        join(clean, "packages/ledger/test"),
        gateInputs(clean).members,
      ),
    ).toEqual([]);
  });

  it(
    "S2's module-load probe fails a part that loads a kernel module, and passes one that loads none",
    async () => {
      const tree = (load) =>
        workspace({ contracts: {}, kernel: {}, ledger: part(load, { files: kitAt("ledger") }) });
      const loads = await runKit({
        root: tree("kernel"),
        part: "ledger",
        file: `packages/ledger/${KIT}`,
        workspace: REPO_ROOT,
      });
      expect(loads.status).toBe("ran");
      expect(loads.report.stages.S2.details).toContainEqual({
        name: "s2.module-load",
        outcome: "failed",
        reason: "kernel-module-loaded",
      });
      expect(loads.report.stages.S2.outcome).toBe("failed");
      const clean = await runKit({
        root: tree(null),
        part: "ledger",
        file: `packages/ledger/${KIT}`,
        workspace: REPO_ROOT,
      });
      expect(clean.report.stages.S2.details).toEqual([
        { name: "s2.bare-loop", outcome: "passed" },
        { name: "s2.module-load", outcome: "passed" },
      ]);
    },
    HEAVY,
  );

  it("the probe refuses the kernel, an undeclared compose, a composition and an undeclared part, and allows the part's own graph closure", () => {
    const root = workspace({
      contracts: {},
      kernel: {},
      compose: {},
      sdk: {},
      budget: {},
      ledger: {},
      testkit: {},
    });
    const inputs = gateInputs(root);
    const codes = forbiddenModules(inputs, partsOf(inputs).get("ledger"))
      .map((f) => [f.prefix.split("/packages/")[1], f.code])
      .sort();
    expect(codes).toEqual([
      ["budget/", "undeclared-part-loaded"],
      ["compose/", "composer-module-loaded"],
      ["kernel/", "kernel-module-loaded"],
      ["sdk/", "composition-module-loaded"],
    ]);
  });

  it("admits the ledger store only in effects' probe, and only beside its SD-080 devDependency (ADR-247)", () => {
    const dev = {
      devDependencies: {
        "@heniochos/contracts": "workspace:*",
        "@heniochos/ledger": "workspace:*",
      },
    };
    const forbidden = (packages, part) => {
      const inputs = gateInputs(workspace({ contracts: {}, ledger: {}, testkit: {}, ...packages }));
      return forbiddenModules(inputs, partsOf(inputs).get(part))
        .map((f) => [f.prefix.split("/packages/")[1], f.code])
        .sort();
    };
    expect(
      forbidden({ effects: { manifest: manifest("effects", dev) }, budget: {} }, "effects"),
    ).toEqual([["budget/", "undeclared-part-loaded"]]);
    expect(forbidden({ effects: {} }, "effects")).toEqual([["ledger/", "undeclared-part-loaded"]]);
    expect(forbidden({ budget: { manifest: manifest("budget", dev) } }, "budget")).toEqual([
      ["ledger/", "undeclared-part-loaded"],
    ]);
  });
});

describe("the standalone-set check (AC6)", () => {
  it(
    "fails a C0 standalone-required part with no kit, one with no smallest adopter, and adopters that load a kernel, composer or server",
    async () => {
      const example = (pkg) =>
        `import { attach } from "@heniochos/${pkg}";\nexport const adopt = () => attach();\n`;
      const root = workspace(
        {
          contracts: {},
          kernel: {},
          compose: {},
          server: {},
          ledger: part(),
          budget: part(null, { files: kitAt("budget") }),
          effects: part("kernel", { files: kitAt("effects") }),
          model: part("compose", { files: kitAt("model") }),
          sandbox: part("server", { files: kitAt("sandbox") }),
          strategies: part(null, { files: kitAt("strategies") }),
        },
        {
          files: {
            "package.json": { type: "module" },
            "examples/index.csv": `${INDEX}ledger,examples/ledger.ts,ledger,C0,\nbudget,,budget,C0,planned\neffects,examples/effects.ts,effects,C0,\nmodel,examples/model.ts,model,C0,\nsandbox,examples/sandbox.ts,sandbox,C0,\nstrategies,examples/strategies.ts,strategies,C0,\n`,
            ...Object.fromEntries(
              ["ledger", "effects", "model", "sandbox", "strategies"].map((p) => [
                `examples/${p}.ts`,
                example(p),
              ]),
            ),
          },
        },
      );
      const result = await standaloneSetCheck.run({ root, workspace: REPO_ROOT });
      expect(codes(result).sort()).toEqual([
        "adopter-loads-composer examples/model.ts",
        "adopter-loads-kernel examples/effects.ts",
        "adopter-loads-server examples/sandbox.ts",
        "adopter-missing examples/index.csv",
        "kit-missing packages/ledger/package.json",
      ]);
      expect(result.details.parts).toMatchObject({
        ledger: "fail",
        budget: "fail",
        effects: "fail",
        model: "fail",
        sandbox: "fail",
        strategies: "pass",
        authority: "not-landed",
        keystore: "not-landed",
        evals: "not-landed",
        documents: "not-landed",
      });
      expect(result.details.nextTier).toEqual(["context", "tools", "instructions", "verify"]);
    },
    HEAVY,
  );

  it(
    "is not-run, never a pass, while a C0 standalone-required part has not landed; the real tree has none failing",
    async () => {
      const root = workspace(
        { contracts: {}, strategies: part(null, { files: kitAt("strategies") }) },
        {
          files: {
            "package.json": { type: "module" },
            "examples/index.csv": `${INDEX}strategies,examples/s.ts,strategies,C0,\n`,
            "examples/s.ts":
              'import { attach } from "@heniochos/strategies";\nexport const adopt = () => attach();\n',
          },
        },
      );
      expect(await standaloneSetCheck.run({ root, workspace: REPO_ROOT })).toEqual({
        notRun: "standalone-part-not-landed",
        details: expect.objectContaining({
          parts: expect.objectContaining({ strategies: "pass", ledger: "not-landed" }),
        }),
      });
      const real = await standaloneSetCheck.run({ root: REPO_ROOT });
      expect(real.findings ?? []).toEqual([]);
      for (const [p, s] of Object.entries(real.details.parts)) {
        expect(["pass", "not-landed"], p).toContain(s);
      }
    },
    WHOLE_TREE_TIMEOUT_MS,
  );
});

describe("the kit child's cap (ADR-255)", () => {
  // The operator's answers of 2026-11-20T22:40:47Z and 2026-11-26T03:13:15.210Z (ADR-267): kits run under 300 s; examples keep 60 s; censuses run under 180 s (ADR-327).
  // ADR-273: a kit's children, main and shard, share one deadline of the kit's cap.
  const calls = (file, fn, callee = "runInChild") => {
    const sf = ts.createSourceFile(file, readFileSync(join(REPO_ROOT, file), "utf8"), 99, true);
    const out = [];
    const visit = (n) => {
      // With no `fn`, every call in the file counts.
      const inside =
        fn === null ||
        ts.findAncestor(n, (a) => ts.isFunctionDeclaration(a) && a.name?.text === fn);
      if (ts.isCallExpression(n) && n.expression.getText() === callee && inside) {
        const member = n.arguments[0].properties.find((m) => m.name?.getText() === "timeout");
        out.push(member ? member.initializer.getText() : "default");
      }
      ts.forEachChild(n, visit);
    };
    visit(sf);
    return out;
  };
  const source = (file) =>
    ts.createSourceFile(file, readFileSync(join(REPO_ROOT, file), "utf8"), 99, true);
  /** The default of runner `fn`'s `cap` binding (or of its `binding`). */
  const capDefault = (file, fn, binding = "cap") => {
    const decl = source(file).statements.find(
      (st) => ts.isFunctionDeclaration(st) && st.name?.text === fn,
    );
    return decl.parameters[0].name.elements
      .find((e) => e.name.getText() === binding)
      ?.initializer?.getText();
  };
  /** The member names a production module passes to any of `names` in a call's options object. */
  const passedTo = (file, names) => {
    const out = [];
    const visit = (n) => {
      if (ts.isCallExpression(n) && names.includes(n.expression.getText())) {
        out.push(...(n.arguments[0]?.properties ?? []).map((m) => m.name?.getText()));
      }
      ts.forEachChild(n, visit);
    };
    visit(source(file));
    return out;
  };
  /** The initializer of `name` declared in function `fn`, without whitespace. */
  const declared = (file, fn, name) => {
    let out;
    const visit = (n) => {
      const inside = ts.findAncestor(n, (a) => ts.isFunctionDeclaration(a) && a.name?.text === fn);
      if (ts.isVariableDeclaration(n) && n.name.getText() === name && inside) {
        out = n.initializer?.getText().replace(/\s+/gu, "");
      }
      ts.forEachChild(n, visit);
    };
    visit(source(file));
    return out;
  };
  const RUNNERS = ["runKit", "runExampleOnBareLoop", "runCompositionCensus"];
  const PRODUCTION = [
    "tooling/kits/standalone.mjs",
    "tooling/kits/parser-admission.mjs",
    "tooling/graph/examples.mjs",
    "tooling/kits/census.mjs",
  ];
  it("runs every kit under KIT_CHILD_TIMEOUT_MS, examples under the default and censuses under their own cap", () => {
    expect(KIT_CHILD_TIMEOUT_MS).toBe(5 * CHILD_TIMEOUT_MS);
    expect(CENSUS_CHILD_TIMEOUT_MS).toBe(3 * CHILD_TIMEOUT_MS);
    // Each runner's cap is a parameter for ADR-266's and ADR-268's tests, whose default is its cap;
    // no production caller passes one, nor runKit's comparison switch.
    // Every kit child, main and shard, starts in runChildren under what is left of the kit's cap.
    const KITS = "tooling/kits/standalone.mjs";
    expect(calls(KITS, null)).toEqual([]);
    expect(calls(KITS, null, "startChild")).toEqual(["left()"]);
    expect(calls(KITS, "runChildren", "startChild")).toEqual(["left()"]);
    expect(declared(KITS, "runChildren", "left")).toBe(
      "()=>Math.max(1,cap-Math.round(performance.now()-started))",
    );
    expect(passedTo(KITS, ["runChildren"])).toContain("cap");
    expect(capDefault("tooling/graph/example-run.mjs", "startChild", "timeout")).toBeUndefined();
    expect(
      ["tooling/graph/example-run.mjs", ...PRODUCTION.slice(1)].flatMap((file) =>
        calls(file, null, "startChild"),
      ),
    ).toEqual([]);
    expect(calls("tooling/graph/example-run.mjs", "runExampleOnBareLoop")).toEqual(["cap"]);
    expect(calls("tooling/kits/census.mjs", "runCompositionCensus")).toEqual(["cap"]);
    expect(capDefault("tooling/kits/standalone.mjs", "runKit")).toBe("KIT_CHILD_TIMEOUT_MS");
    expect(capDefault("tooling/graph/example-run.mjs", "runExampleOnBareLoop")).toBe(
      "CHILD_TIMEOUT_MS",
    );
    expect(capDefault("tooling/kits/census.mjs", "runCompositionCensus")).toBe(
      "CENSUS_CHILD_TIMEOUT_MS",
    );
    const passed = PRODUCTION.flatMap((file) => passedTo(file, RUNNERS));
    expect(passed.length).toBeGreaterThan(0);
    expect(passed).not.toContain("cap");
    expect(passed).not.toContain("unsharded");
  });
});
