// T93a deliverable 4 (T93 deliverable 5 and AC5 (moved); REQ-DX-305's docs part): the sdk docs page.
// Its definition section lists every value, debt record, component and overlay the data holds, each
// read here from `sdk`'s exports, so the page cannot omit one and this test pins no literal. It names
// its surface, each an export in the API report, shows `test/compile.snippet.ts` as it is, which runs
// here to the plan digest `toPlan` gives over the exported definition, and its claims name a layer no
// higher than `fixture-verified` and the owed legs by REQ and LV id only: the page names no ticket,
// deferral, marker or Q id, no build role and no link outside the package (T94o.1, replacing the check
// that the claims name the leg tickets). With the section or the claims removed, a value dropped or a
// layer raised, the page's problems are not empty.
import { readFileSync } from "node:fs";
import { posix } from "node:path";
import { fileURLToPath } from "node:url";
import { resolveExecutionEnvelope } from "@heniochos/budget";
import { toPlan } from "@heniochos/compose";
import {
  CODING_COMPONENTS,
  CODING_DEBT,
  CODING_OVERLAYS,
  CODING_VALUES,
  U2_COMPACTION_VALUES,
  referenceCodingDefinition,
  valueAt,
  valuePaths,
} from "@heniochos/sdk";
import { bindTaskContract } from "@heniochos/verify";
import { describe, expect, it } from "vitest";
import { MODEL, compileReference } from "./compile.snippet.js";
import { FIELDS } from "./support.js";

const read = (p: string) =>
  readFileSync(fileURLToPath(new URL(`../${p}`, import.meta.url)), "utf8");
const PAGE = read("README.md");
const SNIPPET = read("test/compile.snippet.ts");
const EXPORTS = new Set(
  Object.keys((JSON.parse(read("api/index.api.json")) as { exports: object }).exports),
);
/** BM-STATUS-01's six layer words; a C0 claim reaches no further than the first two. */
const LAYERS = [
  "engineered",
  "fixture-verified",
  "staging-verified",
  "live-executed",
  "public",
  "human-completed",
];
const REFUSED = /prior project|predecessor|earlier codebase/iu;
const NEUTRAL = "This package contains no third-party proprietary material.";
/** The surface the page names, each in a code span and each exported. */
const SURFACE = [
  "referenceCodingDefinition",
  "CODING_DEFINITION",
  "CODING_COMPONENTS",
  "CODING_SETTINGS",
  "CODING_MODE",
  "READONLY_COMMAND_RULES",
  "CODING_VALUES",
  "U2_COMPACTION_VALUES",
  "CODING_DEBT",
  "CODING_OVERLAYS",
  "ABLATE_COMPACTION",
  "ABLATE_VALIDATOR",
  "bindCodingTask",
  "VERIFICATION_POLICIES",
  "pairCompletionGate",
  "CompletionGateFactory",
  "referenceConversationDefinition",
  "CONVERSATION_DEFINITION",
];
const LEGS = ["REQ-DX-303", "REQ-DX-305", "REQ-DX-307", "REQ-POS-508", "LV-01", "LV-03"];
/** The build's own ids and role words: a ticket, tail, marker, gate, deferral or Q id, a build-memory rule. */
const BUILD_WORDS = [
  /\bT\d+[a-z]?(?:\.\d+[a-z]?)?\b/u,
  /\b(?:DOC|REC|CAP|FIX)\.\d+\b/u,
  /\b(?:HUMAN-[A-Z]\d+|GATE-[A-Z0-9-]+|SD-\d+)\b/u,
  /\bD-[A-Za-z0-9.]+-\d+\b/u,
  /\bQ-\d+\b|\bQ\d+-\d+\b/u,
  /\bBM-[A-Z]+-\d+\b/u,
  /\b(?:coordinator|ruling|ticket|worker)s?\b/iu,
];
/** A link target that leaves the package: a scheme, an absolute path, a climb, or the build's records. */
const OUTSIDE = /^(?:[a-z][a-z\d+.-]*:|\/|\.\.(?:\/|$))|docs\/build\//iu;
const DEFINITION = "The default coding definition";
const CLAIMS = "Claims and their evidence layers";
const PATHS = [
  ...valuePaths(CODING_VALUES.envelope, "envelope"),
  ...valuePaths(CODING_VALUES.compaction, "compaction"),
  ...valuePaths(CODING_VALUES.repair, "repair"),
];

/** The text under the `## <title>` heading, up to the next one, or "" when there is none. */
function section(text: string, title: string): string {
  const at = text.indexOf(`\n## ${title}\n`);
  if (at < 0) {
    return "";
  }
  const next = text.indexOf("\n## ", at + 1);
  return text.slice(at, next < 0 ? undefined : next);
}
/** The part a value comes from: `budget`, `strategies`, `context`, or U2:169 for U2's two typed values. */
function sourceOf(path: string): string {
  if (path.startsWith("envelope.")) {
    return "`budget`";
  }
  if (path.startsWith("repair.")) {
    return "`strategies`";
  }
  const isTyped = Object.hasOwn(U2_COMPACTION_VALUES, path.slice("compaction.".length));
  return isTyped ? "U2:169" : "`context`";
}
/** The facts a debt record's entry gives: U2:181's fields and its calibration obligation. */
function debtFacts(r: (typeof CODING_DEBT)[number]): string[] {
  const { owner, readout, observation, revisit } = r.obligation;
  return [
    `#### ${r.id}`,
    `because: ${r.because}`,
    r.assumption,
    ...r.sources,
    `models \`${r.predicate.models}\``,
    ...r.predicate.capabilities,
    `\`${r.profile.id}\``,
    r.profile.digest,
    `onModelChange: ${r.onModelChange}`,
    `${r.recheckDays} days`,
    owner,
    readout,
    revisit,
    ...(observation ? [observation] : []),
  ];
}
/** What the definition section fails to list of the data, by name. */
function missing(definition: string): string[] {
  const out: string[] = [];
  for (const path of PATHS) {
    const debt = CODING_DEBT.find((r) => r.values.includes(path))?.id;
    const value = JSON.stringify(valueAt(path));
    if (!definition.includes(`| \`${path}\` | \`${value}\` | ${sourceOf(path)} | ${debt} |`)) {
      out.push(`the section does not list ${path}`);
    }
  }
  for (const { name, declaration: d } of CODING_COMPONENTS) {
    const row = `| \`${name}\` | \`${d.kind}\` | \`${d.fills[0]}\` | \`${d.placement}\` |`;
    if (!definition.includes(row)) {
      out.push(`the section does not list the component ${name}`);
    }
  }
  for (const r of CODING_DEBT) {
    for (const fact of debtFacts(r).filter((f) => !definition.includes(f))) {
      out.push(`the section does not give ${r.id}'s ${fact}`);
    }
  }
  for (const o of CODING_OVERLAYS) {
    if (!definition.includes(`\`${o.name}\` (cell ${o.cell})`)) {
      out.push(`the section does not name the overlay ${o.name}`);
    }
  }
  if (!definition.includes("Publishing a hypothesis does not satisfy its observation obligation")) {
    out.push("the section does not state the observation obligation");
  }
  return out;
}
/** What the page names that is the build's own: an id, a role word, or a link outside the package. */
function buildWords(page: string): string[] {
  const words = BUILD_WORDS.flatMap((pattern) => pattern.exec(page)?.[0] ?? []);
  const out = words.map((word) => `the page names a build id or role: ${word}`);
  for (const [, target = ""] of page.matchAll(/\]\(([^)\s]+)/gu)) {
    if (OUTSIDE.test(posix.normalize(target))) {
      out.push(`the page links outside the package: ${target}`);
    }
  }
  return out;
}
/** What the page fails of its rules, by name: none for a page that holds them all. */
function problems(page: string): string[] {
  const out = missing(section(page, DEFINITION));
  if (!page.includes(`\`\`\`ts\n${SNIPPET}\`\`\`\n`)) {
    out.push("the page does not show the snippet as it is");
  }
  const claims = section(page, CLAIMS);
  const rows = claims.split("\n").filter((l) => l.startsWith("| ") && !l.startsWith("| claim"));
  if (rows.length < 5) {
    out.push("the claims table is missing");
  }
  for (const r of rows) {
    const layer = r.split("|")[2]?.trim() ?? "";
    if (!LAYERS.slice(0, 2).includes(layer)) {
      out.push(`a claim names a layer above fixture-verified: ${layer}`);
    }
  }
  for (const leg of LEGS.filter((l) => !claims.includes(l))) {
    out.push(`the claims do not name ${leg}`);
  }
  if (!page.includes(NEUTRAL) || REFUSED.test(page)) {
    out.push("the page lacks the neutral phrase or holds a refused one");
  }
  out.push(...buildWords(page));
  return out;
}

describe("the sdk docs page (T93a AC4)", () => {
  it("names its surface, each an export in the API report, and lists every value, debt record, component and overlay of the data", () => {
    for (const name of SURFACE) {
      // In a code span of its own, or as the call the span shows.
      expect(PAGE, name).toMatch(new RegExp(`\`${name}[\`(]`, "u"));
      expect(EXPORTS.has(name), name).toBe(true);
    }
    expect(PATHS.length).toBeGreaterThan(50);
    expect(problems(PAGE)).toEqual([]);
  });

  it("shows the snippet as it is, which compiles the definition to the digest toPlan gives over sdk's export and binds its task", () => {
    const { planDigest, task } = compileReference(FIELDS);
    const own = toPlan(referenceCodingDefinition({ model: MODEL }).plan, {
      resolveEnvelope: resolveExecutionEnvelope,
      production: true,
    });
    expect(own.ok).toBe(true);
    expect(planDigest).toBe(own.ok ? own.value.planDigest : undefined);
    expect(bindTaskContract(task)).toMatchObject({ ok: true });
  });

  it("fails without its definition section or its claims, with a value dropped, or with a layer raised", () => {
    const without = (title: string) => PAGE.replace(section(PAGE, title), "\n");
    expect(problems(without(DEFINITION))).toContain("the section does not list repair.maxRounds");
    expect(problems(without(CLAIMS))).toContain("the claims table is missing");
    const dropped = PAGE.replace(/^\| `compaction\.maxPaths` .*\n/mu, "");
    expect(problems(dropped)).toEqual(["the section does not list compaction.maxPaths"]);
    const raised = PAGE.replace("| fixture-verified |", "| live-executed |");
    expect(problems(raised)).toContain(
      "a claim names a layer above fixture-verified: live-executed",
    );
  });
});
