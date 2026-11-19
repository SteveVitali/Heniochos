// AC6 (REQ-ARCH-109, REQ-POS-521; SD-030; ADR-038, ADR-039): the glossary lint over its target set
// (product docs and public identifiers) fails on each banned form planted in a fixture, passes on
// the qualified spellings and on the committed baseline's entries, and fails when normative text
// presents a prompt mode as a permission mode.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { describe, expect, it } from "vitest";
import { REPO_ROOT, run } from "../lib/common.mjs";
import {
  BASELINE,
  NOT_MECHANIZED,
  RULES,
  checkGlossary,
  lintItems,
  proseLines,
  readBaseline,
  targetSet,
} from "../glossary/lint.mjs";
import { copyFromRepo, tempDir, writeTree } from "./helpers.mjs";

const { glossary } = await import(
  pathToFileURL(join(REPO_ROOT, "packages/contracts/dist/index.js")).href
);
const { modes } = glossary;
const doc = (...lines) => [
  { path: "README.md", kind: "doc", lines: lines.map((text, i) => ({ text, line: i + 1 })) },
];
const codes = (items, baseline = []) => lintItems(items, { modes, baseline }).map((f) => f.code);

const README = [
  "# Ledger",
  "Each arm of the experiment runs one case.",
  "Every artefact is content-addressed.",
  "Heniochos is a meta-harness.",
  "The ledger is the trace store.",
  "The kernel runs in the control plane.",
  "A thread holds the history.",
  "Plans compile to HIR first.",
  "The comparison plane sits above the Lab.",
  "The θ notation and the policy stack are gone.",
  "The model boundary is a plane.",
  "The eval harness scores cases.",
  "See the planning ledger.",
  "This shipped in T5.",
  "The agent calls tools.",
  "Each session keeps state.",
  "The runtime decides.",
  "The envelope is checked.",
  "The manifest lists files.",
  "The plan prompt mode grants write access.",
  "The reference agent reads its agent definition, and AGENTS.md is read too.",
  "The auth session, the sandbox session and the ACP session differ.",
  "Node is a JS runtime; the event envelope and the execution envelope differ, as do the workspace manifest and the package manifest.",
  "Unit T5 and thesis T3 are qualified; an ARM64 host and arm64 builds are fine.",
  "`the agent session in code`, [a link](https://example.com/agent/session) and https://example.com/thread are not prose.",
  "```",
  "the agent session in a fence",
  "```",
  "A prompt mode changes instructions only; an authority profile permits or denies effects.",
  "Normative text never presents a prompt mode as a permission mode.",
].join("\n");

function fixture() {
  const root = copyFromRepo(
    tempDir(),
    "docs/2_canonical_spec_artifacts/package-graph.csv",
    BASELINE,
  );
  return writeTree(root, {
    "pnpm-workspace.yaml": "packages:\n  - packages/*\n",
    "packages/ledger/package.json": {
      name: "@heniochos/ledger",
      version: "0.0.0",
      description: "The trace store of runs.",
      exports: {
        ".": { types: "./dist/index.d.ts", default: "./dist/index.js" },
        "./manifests": { default: "./dist/manifests/index.js" },
      },
    },
    "packages/ledger/README.md": README,
    "packages/ledger/src/index.ts":
      'export const agentSession = 1;\nexport { thing as ArmCell } from "./thing.js";\nexport type HarnessIR = string;\nexport const AuthSession = 1, referenceAgent = 2;\n',
    "packages/ledger/schemas/thread-state.1.json": {
      $schema: "https://json-schema.org/draft/2020-12/schema",
      $id: "heniochos/ledger/thread-state@1",
    },
    "packages/ledger/test/fixtures/notes.md": "The agent session.\n",
    "packages/ledger/test/notes.md": "The agent session.\n",
    "packages/scratch/package.json": {
      name: "@heniochos/scratch",
      version: "0.0.0",
      description: "The agent session.",
    },
    "packages/scratch/README.md": "The agent session holds a thread.\n",
  });
}

describe("the glossary lint over its target set (REQ-ARCH-109, REQ-POS-521)", () => {
  it("fails on each banned form planted in a product package, at its location, and nowhere else", () => {
    const root = fixture();
    const items = targetSet(root);
    expect([...new Set(items.map((i) => i.path))].sort()).toEqual([
      "packages/ledger/README.md",
      "packages/ledger/package.json",
      "packages/ledger/schemas/thread-state.1.json",
      "packages/ledger/src/index.ts",
    ]);
    const found = lintItems(items, { modes, baseline: readBaseline(root) }).map((f) => [
      f.rule,
      f.code,
      f.path,
      f.line,
    ]);
    const md = (line, code, rule = "REQ-ARCH-109") => [
      rule,
      code,
      "packages/ledger/README.md",
      line,
    ];
    expect(found).toEqual([
      ["REQ-ARCH-109", "trace-store", "packages/ledger/package.json", 4],
      ["REQ-ARCH-109", "bare-manifest", "packages/ledger/package.json", 10],
      ["REQ-ARCH-109", "bare-agent", "packages/ledger/src/index.ts", 1],
      ["REQ-ARCH-109", "bare-session", "packages/ledger/src/index.ts", 1],
      ["REQ-ARCH-109", "arm", "packages/ledger/src/index.ts", 2],
      ["REQ-ARCH-109", "harness-ir", "packages/ledger/src/index.ts", 3],
      ["REQ-ARCH-109", "thread", "packages/ledger/schemas/thread-state.1.json", 3],
      md(2, "arm"),
      md(3, "artefact"),
      md(4, "meta-harness"),
      md(5, "trace-store"),
      md(6, "control-execution-plane"),
      md(7, "thread"),
      md(8, "harness-ir"),
      md(9, "comparison-plane-or-level"),
      md(9, "comparison-plane-or-level"),
      md(10, "rejected-notation"),
      md(10, "rejected-notation"),
      md(11, "boundary-not-adopted"),
      md(12, "eval-harness"),
      md(13, "planning-ledger"),
      md(14, "unqualified-id"),
      md(15, "bare-agent"),
      md(16, "bare-session"),
      md(17, "bare-runtime"),
      md(18, "bare-envelope"),
      md(19, "bare-manifest"),
      md(20, "prompt-mode-as-permission-mode", "REQ-POS-521"),
    ]);
  });

  it("passes on each committed baseline entry, whose spec line fails without the baseline", () => {
    const spec = readFileSync(join(REPO_ROOT, "docs/2_canonical_spec.md"), "utf8").split("\n");
    const baseline = readBaseline(REPO_ROOT);
    expect(baseline.length).toBeGreaterThan(0);
    for (const b of baseline) {
      const i = b.locator.startsWith("text:")
        ? spec.findIndex((l) => l.includes(b.locator.slice(5)))
        : spec.findIndex((l) => l.includes(`id="req-${b.locator.toLowerCase()}"`));
      expect(i, b.locator).toBeGreaterThanOrEqual(0);
      const items = [
        {
          path: "README.md",
          kind: "doc",
          lines: [{ text: proseLines(spec[i])[0], raw: spec[i], line: 1 }],
        },
      ];
      const label = (code) => RULES.find((r) => r.code === code).label;
      expect(codes(items).map(label), b.locator).toContain(b.rule);
      expect(codes(items, baseline).map(label), b.locator).not.toContain(b.rule);
    }
  });

  it("fails when normative text presents a prompt mode as a permission mode, and only then", () => {
    for (const s of [
      "A prompt mode is a permission mode.",
      "In plan mode, the prompt mode restricts tools to reads.",
      "Model-facing modes block shell commands.",
      "The instruction mode grants write access; it is checked later.",
    ]) {
      expect(codes(doc(s)), s).toEqual(["prompt-mode-as-permission-mode"]);
    }
    for (const s of [
      "Normative text never presents a prompt mode as a permission mode.",
      "A prompt mode changes instructions only; the authority profile decides what is permitted.",
      "A prompt mode restricts nothing.",
      "The authority profile denies the write.",
    ]) {
      expect(codes(doc(s)), s).toEqual([]);
    }
  });

  it("decides every glossary form by a rule or lists it as not mechanized, and names only glossary forms", () => {
    const forms = glossary.forms.map((f) => f.form);
    const ruled = new Set(RULES.flatMap((r) => r.forms));
    for (const f of forms) {
      expect([ruled.has(f), Object.hasOwn(NOT_MECHANIZED, f)].filter(Boolean), f).toHaveLength(1);
    }
    for (const f of [...ruled, ...Object.keys(NOT_MECHANIZED)]) {
      expect(forms, f).toContain(f);
    }
    expect(modes.modelFacing.forms.some((f) => modes.authority.forms.includes(f))).toBe(false);
    expect(glossary.terms).toHaveLength(46);
  });

  it("the workspace's own target set is clean, through the LV-11 check and the command line", async () => {
    const { findings, details } = await checkGlossary(REPO_ROOT);
    expect(findings).toEqual([]);
    expect(details.items).toBeGreaterThan(0);
    const cli = run(process.execPath, [join(REPO_ROOT, "tooling/glossary/lint.mjs")]);
    expect([cli.status, /^glossary: clean/m.test(cli.stdout)]).toEqual([0, true]);
  });
});
