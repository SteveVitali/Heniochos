// T65a deliverable 10 (ADR-226): the guard that keeps the lint and format toolchain in place. It does
// not lint the tree, which is the style gate's job (`pnpm format:check`, `pnpm lint`). It reads the
// manifests, turbo.json, the ESLint configuration and the tracked files. It asks ESLint and Prettier
// how they resolve chosen paths, and reads every linted file's comments for ESLint directives.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { ESLint } from "eslint";
import * as prettier from "prettier";
import ts from "typescript";
import { describe, expect, it } from "vitest";
import config from "../../eslint.config.mjs";
import { REPO_ROOT, readJson } from "../lib/common.mjs";
import { git } from "../lib/git.mjs";
import { listMembers } from "../lib/workspace.mjs";

/** The five toolchain pins, each an exact root devDependency and in no member's manifest. */
const PINS = {
  eslint: "10.14.0",
  "@eslint/js": "10.0.1",
  "typescript-eslint": "8.72.2",
  globals: "17.14.0",
  prettier: "3.9.10",
};
const CODE_GLOBS = [
  '"packages/**/*.{ts,mts,cts,mjs,cjs,js}"',
  '"tooling/**/*.{ts,mts,cts,mjs,cjs,js}"',
  '"examples/**/*.{ts,mts,cts,mjs,cjs,js}"',
  "eslint.config.mjs",
].join(" ");
const ROOT_SCRIPTS = {
  lint: "node tooling/bin/turbo.mjs run lint lint:tooling",
  "lint:tooling":
    'eslint --max-warnings=0 --ignore-pattern "tooling/package-template/**" eslint.config.mjs tooling examples',
  "lint:fix": "node tooling/bin/turbo.mjs run lint lint:tooling --force --continue -- --fix",
  format: `prettier --write --cache ${CODE_GLOBS}`,
  "format:check": `prettier --check --cache ${CODE_GLOBS}`,
};
const MEMBER_LINT = "eslint --max-warnings=0 .";
const SUPPRESSION_FLAG =
  /--(?:suppress-all|suppress-rule|suppressions-location|prune-suppressions|pass-on-unpruned-suppressions)\b/;
const LINT_INPUTS = [
  "$TURBO_DEFAULT$",
  "$TURBO_ROOT$/eslint.config.mjs",
  "$TURBO_ROOT$/tooling/eslint/**",
];

const CODE_FILE = /\.(?:ts|mts|cts|mjs|cjs|js)$/;
/** The root config modules, which `lint:tooling` lints and the format scripts format. */
const ROOT_MODULES = new Set(["eslint.config.mjs"]);
/** Deliverable 2's named exclusions: paths neither tool reads, and the one fixture ESLint alone skips. */
const EXCLUDED = [
  /^packages\/contracts\/src\/generated\//,
  /^packages\/contracts\/src\/standard-schema\.ts$/,
  /^docs\//,
  /^spikes\//,
  /(?:^|\/)dist\//,
];
const LINT_EXCLUDED = new Set(["packages/contracts/test/fixtures/api-leaky.d.ts"]);
/** The `files` scopes the configuration may use: deliverable 2's, and typescript-eslint's own. */
const SCOPES = new Set([
  "**/*.{ts,mts,cts,mjs,cjs,js}",
  "packages/*/**/*.{ts,mts,cts}",
  "tooling/package-template/**/*.{ts,mts,cts}",
  "packages/*/src/**/*.{ts,mts,cts}",
  "tooling/package-template/src/**/*.{ts,mts,cts}",
  "**/*.ts",
  "**/*.tsx",
  "**/*.mts",
  "**/*.cts",
]);

/** The correctness class (coordinator ruling 1, rule 4); the typed half needs type information. */
const CORRECTNESS_TYPED = [
  "@typescript-eslint/no-floating-promises",
  "@typescript-eslint/no-misused-promises",
  "@typescript-eslint/await-thenable",
  "@typescript-eslint/only-throw-error",
  "@typescript-eslint/prefer-promise-reject-errors",
  "@typescript-eslint/switch-exhaustiveness-check",
  "@typescript-eslint/use-unknown-in-catch-callback-variable",
  "@typescript-eslint/return-await",
];
const CORRECTNESS_CORE = [
  "no-async-promise-executor",
  "no-unsafe-finally",
  "no-ex-assign",
  "preserve-caught-error",
];
const CORRECTNESS = new Set([...CORRECTNESS_TYPED, ...CORRECTNESS_CORE]);

/** One probe path per scope, with the rules it must have at error and the rules it must have off. */
const PROBES = [
  {
    path: "packages/kernel/src/kernel.ts",
    typed: true,
    errors: [
      "curly",
      "heniochos/no-deep-ternary",
      "no-console",
      "@typescript-eslint/no-non-null-assertion",
      ...CORRECTNESS,
    ],
    off: ["@typescript-eslint/require-await", "no-nested-ternary"],
  },
  {
    path: "packages/testkit/test/loop.test.ts",
    typed: true,
    errors: ["curly", "heniochos/no-deep-ternary", ...CORRECTNESS],
    off: ["@typescript-eslint/no-non-null-assertion"],
  },
  {
    path: "tooling/bin/turbo.mjs",
    typed: false,
    errors: ["curly", "heniochos/no-deep-ternary"],
    off: [],
  },
];
const IGNORED_BY_BOTH = [
  "packages/contracts/src/generated/types.ts",
  "packages/contracts/src/standard-schema.ts",
  "spikes/E2-power-sim/lib/cost.mjs",
  "docs/design/U1_artifacts/check-graph.mjs",
];
const READ_BY_BOTH = ["packages/kernel/src/kernel.ts", "tooling/bin/turbo.mjs"];
const IGNORED_BY_PRETTIER = [
  "turbo.json",
  "pnpm-workspace.yaml",
  "packages/kernel/README.md",
  "docs/build/LEDGER.md",
  "packages/kernel/api/index.api.json",
];

const severity = (entry) => {
  const level = Array.isArray(entry) ? entry[0] : entry;
  const levels = { error: 2, warn: 1, off: 0 };
  return typeof level === "number" ? level : (levels[level] ?? 0);
};

/** Whether a lint task reaches `path`: a member's own task, `lint:tooling`, or a root config module. */
function lintTargetOf(path, members) {
  if (ROOT_MODULES.has(path) || path.startsWith("examples/")) {
    return "lint:tooling";
  }
  const member = members.find((m) => path.startsWith(`${m.rel}/`));
  if (member !== undefined) {
    return member.rel;
  }
  return path.startsWith("tooling/") ? "lint:tooling" : null;
}
const inFormatGlobs = (path) =>
  ROOT_MODULES.has(path) || /^(?:packages|tooling|examples)\//.test(path);

/** ESLint's directive comments, as its source code reads them: block comments, and the two line forms. */
const DIRECTIVE =
  /^(eslint(?:-env|-enable|-disable(?:(?:-next)?-line)?)?|exported|globals?)(?:\s|$)/u;
const ALLOWED_DIRECTIVE = /^eslint-disable-next-line\s+([@\w/.-]+(?:\s*,\s*[@\w/.-]+)*)\s+--\s+\S/u;

/** Every comment of `text`, with its kind and 1-based line, read through TypeScript's parser. */
function commentsOf(path, text) {
  const kind = /\.[mc]?ts$/.test(path) ? ts.ScriptKind.TS : ts.ScriptKind.JS;
  const source = ts.createSourceFile(path, text, ts.ScriptTarget.Latest, true, kind);
  const ranges = new Map();
  const visit = (node) => {
    const leading = ts.getLeadingCommentRanges(text, node.pos) ?? [];
    const trailing = ts.getTrailingCommentRanges(text, node.end) ?? [];
    for (const range of [...leading, ...trailing]) {
      ranges.set(range.pos, range);
    }
    for (const child of node.getChildren(source)) {
      visit(child);
    }
  };
  visit(source);
  return [...ranges.values()].map((range) => {
    const isLine = range.kind === ts.SyntaxKind.SingleLineCommentTrivia;
    const value = text.slice(range.pos + 2, isLine ? range.end : range.end - 2);
    const line = source.getLineAndCharacterOfPosition(range.pos).line + 1;
    return { isLine, value, line };
  });
}

/** The directive findings of one linted file: any directive but the allowed form, and any that names a correctness rule. */
function directiveFindings(path, text) {
  if (!/eslint|globals?|exported/.test(text)) {
    return [];
  }
  const findings = [];
  for (const comment of commentsOf(path, text)) {
    const value = comment.value.trim();
    const label = DIRECTIVE.exec(value.split(/\s-{2,}\s/u)[0].trim())?.[1];
    const isRead =
      label !== undefined && (!comment.isLine || /^eslint-disable-(?:next-)?line$/u.test(label));
    if (!isRead) {
      continue;
    }
    const allowed = comment.isLine ? ALLOWED_DIRECTIVE.exec(value) : null;
    if (allowed === null) {
      findings.push(`directive-form ${path}:${comment.line}`);
    } else if (allowed[1].split(/\s*,\s*/u).some((rule) => CORRECTNESS.has(rule))) {
      findings.push(`directive-correctness ${path}:${comment.line}`);
    }
  }
  return findings;
}
const directiveCache = new Map();
const cachedDirectives = (path, text) => {
  const key = `${path}\0${text}`;
  if (!directiveCache.has(key)) {
    directiveCache.set(key, directiveFindings(path, text));
  }
  return directiveCache.get(key);
};

const prettierIgnorePath = [".gitignore", ".prettierignore"].map((name) => join(REPO_ROOT, name));
const prettierCache = new Map();
/** Prettier's reading of `path` against the CLI's two ignore files: { ignored, inferredParser }. */
async function prettierInfo(path) {
  if (!prettierCache.has(path)) {
    const info = await prettier.getFileInfo(join(REPO_ROOT, path), {
      ignorePath: prettierIgnorePath,
    });
    prettierCache.set(path, info);
  }
  return prettierCache.get(path);
}
/** Whether Prettier formats `path`: not ignored, and with a parser it infers. */
async function isFormatted(path) {
  const info = await prettierInfo(path);
  return !info.ignored && info.inferredParser !== null;
}

/** The real tree's inputs; each mutation replaces one of them. */
function realInputs() {
  return {
    manifest: readJson(join(REPO_ROOT, "package.json")),
    members: listMembers(REPO_ROOT).map((m) => ({ rel: m.rel, manifest: m.manifest })),
    turbo: readJson(join(REPO_ROOT, "turbo.json")),
    config,
    eslint: new ESLint({ cwd: REPO_ROOT }),
    tracked: git(REPO_ROOT, ["ls-files"]).split("\n").filter(Boolean),
    overlay: {},
  };
}

function checkScripts({ manifest, members }) {
  const findings = [];
  for (const [name, script] of Object.entries(ROOT_SCRIPTS)) {
    if (manifest.scripts?.[name] !== script) {
      findings.push(`root-script ${name}`);
    }
  }
  for (const [name, version] of Object.entries(PINS)) {
    if (manifest.devDependencies?.[name] !== version) {
      findings.push(`pin ${name}`);
    }
  }
  const sections = ["dependencies", "devDependencies", "peerDependencies", "optionalDependencies"];
  for (const { rel, manifest: own } of members) {
    if (Object.keys(PINS).some((name) => sections.some((s) => own[s]?.[name] !== undefined))) {
      findings.push(`member-pin ${rel}`);
    }
    if (own.scripts?.lint !== MEMBER_LINT) {
      findings.push(`member-lint-script ${rel}`);
    }
  }
  const scripts = [manifest, ...members.map((m) => m.manifest)].flatMap((m) =>
    Object.values(m.scripts ?? {}),
  );
  if (scripts.some((script) => SUPPRESSION_FLAG.test(script))) {
    findings.push("suppression-flag");
  }
  return findings;
}

function checkTasks({ turbo }) {
  const lint = turbo.tasks?.lint;
  const findings = [];
  if (lint === undefined) {
    findings.push("task-missing lint");
  } else {
    for (const input of LINT_INPUTS.filter((i) => !(lint.inputs ?? []).includes(i))) {
      findings.push(`task-input lint ${input}`);
    }
    if (!["^build", "build"].every((d) => (lint.dependsOn ?? []).includes(d))) {
      findings.push("task-depends lint");
    }
  }
  if (turbo.tasks?.["//#lint:tooling"] === undefined) {
    findings.push("task-missing //#lint:tooling");
  }
  return findings;
}

async function checkRules({ eslint }) {
  const findings = [];
  for (const probe of PROBES) {
    const resolved = await eslint.calculateConfigForFile(join(REPO_ROOT, probe.path));
    const rules = resolved?.rules ?? {};
    for (const rule of probe.errors.filter((r) => severity(rules[r]) !== 2)) {
      findings.push(`rule-not-error ${rule} ${probe.path}`);
    }
    for (const rule of probe.off.filter((r) => severity(rules[r]) !== 0)) {
      findings.push(`rule-not-off ${rule} ${probe.path}`);
    }
    const isTyped = resolved?.languageOptions?.parserOptions?.projectService === true;
    if (isTyped !== probe.typed) {
      findings.push(`typed-${probe.typed ? "absent" : "present"} ${probe.path}`);
    }
  }
  return findings;
}

function checkOverrides({ config: entries }) {
  const findings = [];
  for (const [index, entry] of entries.entries()) {
    const isGlobalIgnore = Object.keys(entry).every((key) => key === "ignores" || key === "name");
    const patterns = [entry.files ?? [], isGlobalIgnore ? [] : (entry.ignores ?? [])].flat(
      Infinity,
    );
    for (const pattern of patterns.filter((p) => !SCOPES.has(p))) {
      findings.push(`scope ${index} ${pattern}`);
    }
  }
  return findings;
}

async function checkIgnores({ eslint }) {
  const findings = [];
  for (const path of IGNORED_BY_BOTH) {
    if (!(await eslint.isPathIgnored(join(REPO_ROOT, path)))) {
      findings.push(`eslint-not-ignored ${path}`);
    }
    if (await isFormatted(path)) {
      findings.push(`prettier-not-ignored ${path}`);
    }
  }
  for (const path of READ_BY_BOTH) {
    if (await eslint.isPathIgnored(join(REPO_ROOT, path))) {
      findings.push(`eslint-ignored ${path}`);
    }
    if (!(await isFormatted(path))) {
      findings.push(`prettier-ignored ${path}`);
    }
  }
  for (const path of IGNORED_BY_PRETTIER) {
    if (!(await prettierInfo(path)).ignored) {
      findings.push(`prettier-not-ignored ${path}`);
    }
  }
  return findings;
}

/** Other ESLint or Prettier configuration files, which may not exist anywhere in the tree. */
function checkConfigFiles({ tracked, overlay }) {
  const findings = [];
  const other = [
    (p) => /(?:^|\/)eslint\.config\.[^/]+$/.test(p) && p !== "eslint.config.mjs",
    (p) => /(?:^|\/)\.prettierrc[^/]*$/.test(p) && p !== ".prettierrc.json",
    (p) =>
      /(?:^|\/)(?:\.eslintrc[^/]*|prettier\.config\.[^/]+|package\.yaml|eslint-suppressions\.json)$/.test(
        p,
      ),
    (p) => /.\/(?:\.prettierignore|\.editorconfig)$/.test(p),
  ];
  for (const path of tracked.filter((p) => other.some((matches) => matches(p)))) {
    findings.push(`config-file ${path}`);
  }
  for (const path of tracked.filter((p) => /(?:^|\/)package\.json$/.test(p))) {
    const text = overlay[path] ?? readFileSync(join(REPO_ROOT, path), "utf8");
    if (Object.hasOwn(JSON.parse(text), "prettier")) {
      findings.push(`config-key ${path}`);
    }
  }
  return findings;
}

/** Coverage and directives: every tracked code file is linted and formatted, or named excluded. */
async function checkFiles({ tracked, members, eslint, overlay }) {
  const findings = [];
  for (const path of tracked.filter((p) => CODE_FILE.test(p))) {
    if (EXCLUDED.some((pattern) => pattern.test(path))) {
      continue;
    }
    const isLintExcluded = LINT_EXCLUDED.has(path);
    const isLinted =
      !isLintExcluded &&
      lintTargetOf(path, members) !== null &&
      !(await eslint.isPathIgnored(join(REPO_ROOT, path)));
    if ((!isLinted && !isLintExcluded) || !inFormatGlobs(path) || !(await isFormatted(path))) {
      findings.push(`uncovered ${path}`);
    }
    if (isLinted) {
      const text = overlay[path] ?? readFileSync(join(REPO_ROOT, path), "utf8");
      findings.push(...cachedDirectives(path, text));
    }
  }
  return findings;
}

async function checkWidth() {
  const findings = [];
  for (const path of READ_BY_BOTH) {
    const options = await prettier.resolveConfig(join(REPO_ROOT, path), { editorconfig: true });
    if (options?.printWidth !== 100) {
      findings.push(`width ${path}`);
    }
  }
  return findings;
}

/** Every finding of the guard over `inputs`. */
async function gate(inputs) {
  return [
    ...checkScripts(inputs),
    ...checkTasks(inputs),
    ...(await checkRules(inputs)),
    ...checkOverrides(inputs),
    ...(await checkIgnores(inputs)),
    ...checkConfigFiles(inputs),
    ...(await checkFiles(inputs)),
    ...(await checkWidth()),
  ];
}

/** The configuration array with `edit` applied to each entry, linted through an ESLint that reads only it. */
function mutatedConfig(edit) {
  const entries = config.map(edit);
  return {
    config: entries,
    eslint: new ESLint({ cwd: REPO_ROOT, overrideConfigFile: true, baseConfig: entries }),
  };
}

describe("the lint and format toolchain's guard (ADR-226)", () => {
  it("passes the committed toolchain, configuration, scripts, tasks, ignores, coverage and directives", async () => {
    expect(await gate(realInputs())).toEqual([]);
  });

  it("fails each of the nine mutations with its own finding", async () => {
    const real = realInputs();
    const probe = "tooling/bin/turbo.mjs";
    const text = readFileSync(join(REPO_ROOT, probe), "utf8");
    const line = text.split("\n").length;
    const withText = (added) => ({ ...real, overlay: { [probe]: `${text}${added}\n` } });
    const withTracked = (path, content) => ({
      ...real,
      tracked: [...real.tracked, path],
      overlay: { [path]: content },
    });
    const contracts = real.members.find((m) => m.rel === "packages/contracts");
    const generated = "packages/contracts/src/generated/**";
    const cases = [
      [
        "remove one member's lint script",
        {
          ...real,
          members: real.members.map((m) =>
            m === contracts ? { ...m, manifest: { ...m.manifest, scripts: {} } } : m,
          ),
        },
        ["member-lint-script packages/contracts"],
      ],
      [
        "set curly off",
        {
          ...real,
          ...mutatedConfig((e) =>
            e.rules?.curly ? { ...e, rules: { ...e.rules, curly: "off" } } : e,
          ),
        },
        PROBES.map((p) => `rule-not-error curly ${p.path}`),
      ],
      [
        "un-ignore the generated directory",
        {
          ...real,
          ...mutatedConfig((e) =>
            e.ignores?.includes(generated) && !e.files
              ? { ...e, ignores: e.ignores.filter((p) => p !== generated) }
              : e,
          ),
        },
        ["eslint-not-ignored packages/contracts/src/generated/types.ts"],
      ],
      [
        "add a reasonless eslint-disable-next-line",
        withText("// eslint-disable-next-line curly"),
        [`directive-form ${probe}:${line}`],
      ],
      [
        "disable a correctness rule",
        withText("// eslint-disable-next-line @typescript-eslint/no-floating-promises -- x"),
        [`directive-correctness ${probe}:${line}`],
      ],
      [
        "add inline rule configuration",
        withText('/* eslint curly: "off" */'),
        [`directive-form ${probe}:${line}`],
      ],
      [
        "add a tracked .mjs outside every target",
        withTracked("scripts/extra.mjs", "export {};\n"),
        ["uncovered scripts/extra.mjs"],
      ],
      [
        "add a nested ESLint configuration",
        withTracked("packages/contracts/eslint.config.mjs", "export default [];\n"),
        ["config-file packages/contracts/eslint.config.mjs"],
      ],
      [
        "add a root eslint.config.js",
        withTracked("eslint.config.js", "export default [];\n"),
        ["config-file eslint.config.js", "uncovered eslint.config.js"],
      ],
    ];
    for (const [name, inputs, expected] of cases) {
      expect(await gate(inputs), name).toEqual(expected);
    }
  });

  it("reads directives as ESLint does: block comments and the two line forms, with an optional reason", () => {
    const read = (source) => directiveFindings("x.ts", source);
    expect(read("// eslint-disable-next-line curly -- an aligned table\nx();\n")).toEqual([]);
    expect(
      read("// eslint-disable-next-line curly, eqeqeq -- two rules, one reason\nx();\n"),
    ).toEqual([]);
    expect(read("x(); // eslint-disable-line curly -- a reason\n")).toEqual([
      "directive-form x.ts:1",
    ]);
    expect(read("/* eslint-disable-next-line curly -- a reason */\nx();\n")).toEqual([
      "directive-form x.ts:1",
    ]);
    expect(read("/* eslint-disable */\n/* eslint-enable */\n")).toEqual([
      "directive-form x.ts:1",
      "directive-form x.ts:2",
    ]);
    expect(read("/* global window */\n")).toEqual(["directive-form x.ts:1"]);
    // Line comments ESLint does not read as directives, prose and JSDoc are not directives.
    expect(read("// eslint-disable\n// eslint is the linter\n/** eslint-disable */\n")).toEqual([]);
    expect(read("// eslint-disable-next-line no-ex-assign -- why\nx();\n")).toEqual([
      "directive-correctness x.ts:1",
    ]);
    expect(read("const s = `a ${b} // eslint-disable-line curly`;\n")).toEqual([]);
  });
});
