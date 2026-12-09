import "./no-network.js";
// T93a deliverable 4 (T93 deliverable 5 and AC5 (moved); REQ-DX-305's docs part), completed by T94o.1
// (REQ-DX-110's last part): the sdk docs page. Its definition section lists every value, debt record,
// component and overlay the data holds, each read here from `sdk`'s exports, so the page cannot omit one
// and this test pins no literal. Its composition sections list every namespace and named export of the
// API report, every authority placement and every part the census registers, each read here too. It
// names its surface, each an export in the API report, and shows `test/compile.snippet.ts` as it is,
// which runs here to the plan digest `toPlan` gives over the exported definition. Its claims name a
// layer no higher than `fixture-verified`, evidence in the tree, and each owed leg by REQ and LV id
// only: the page names no ticket, deferral, marker or Q id, no build role and no link outside the
// package (T94o.1 replaced T93a's check that the claims name the leg tickets with this one). With a
// section, a list entry or the claims removed, a value dropped, a layer raised, an evidence path broken
// or a build id or link added, the page's problems are not empty.
import { existsSync, readFileSync } from "node:fs";
import { posix } from "node:path";
import { fileURLToPath } from "node:url";
import { resolveExecutionEnvelope } from "@heniochos/budget";
import { toPlan } from "@heniochos/compose";
import { replayExchanges } from "@heniochos/model";
import {
  AUTHORITY_PLACEMENTS,
  CODING_COMPONENTS,
  CODING_DEBT,
  CODING_OVERLAYS,
  CODING_VALUES,
  U2_COMPACTION_VALUES,
  referenceCodingDefinition,
  valueAt,
  valuePaths,
} from "@heniochos/sdk";
import { steppedClock } from "@heniochos/testkit";
import { bindTaskContract } from "@heniochos/verify";
import { describe, expect, it } from "vitest";
import { REGISTERED } from "./census.js";
import { MODEL, compileReference } from "./compile.snippet.js";
import {
  type Composed,
  KEY,
  NAME,
  ROUTE_PATH,
  MODEL as RUN_MODEL,
  backend,
  depsOf,
  exchange,
  install,
  requestOf,
  seamsFor,
} from "./composed-support.js";
import { PROFILE, SCOPE, runInputs, world } from "./live-support.js";
import { startReferenceRun } from "./run.snippet.js";
import { FIELDS } from "./support.js";

const read = (p: string) =>
  readFileSync(fileURLToPath(new URL(`../${p}`, import.meta.url)), "utf8");
const PAGE = read("README.md");
const SNIPPET = read("test/compile.snippet.ts");
const RUN_SNIPPET = read("test/run.snippet.ts");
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
  // The composition's sections (T94o.1).
  "createLiveCoreComposition",
  "LiveCoreComposition",
  "createCompositionHost",
  "compositionRoots",
  "readPolicyFiles",
  "startCustodySidecar",
  "AUTHORITY_PLACEMENTS",
  "compileDefinition",
  "startComposedRun",
  "ComposedRunDeps",
  "resumeComposedRun",
  "composedSweeper",
  "MODEL_ROUTE",
  "modelRoutePolicy",
  "inspectComposedRun",
  "startCensusRun",
];
/** Each live leg the claims owe, by the spec's REQ and LV ids. */
const LEGS = [
  "REQ-DX-303",
  "REQ-DX-305",
  "REQ-DX-307",
  "REQ-POS-508",
  "REQ-DX-110",
  "REQ-KRN-231",
  "REQ-POS-204",
  "REQ-KRN-507",
  "REQ-KRN-503",
  "REQ-POS-324",
  "REQ-POS-209",
  "REQ-POS-1306",
  "REQ-SEC-100",
  "REQ-SEC-104",
  "REQ-SEC-211",
  "REQ-KRN-704",
  "REQ-SEC-328",
  "REQ-DX-616",
  "REQ-SEC-413",
  "REQ-OBS-319",
  "REQ-PLAT-530",
  "REQ-DX-330",
  "LV-01",
  "LV-02",
  "LV-03",
  "LV-05",
  "LV-06",
  "LV-07",
  "LV-08",
  "LV-10",
  "LV-11",
];
/** An owed cell: "nothing live", or legs such as "REQ-DX-303 and REQ-DX-305 on LV-01", joined by "; ". */
const LEG = /^REQ-[A-Z]+-\d+(?:(?:, | and )REQ-[A-Z]+-\d+)* on LV-\d{2}$/u;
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
const API = Object.entries(
  (
    JSON.parse(read("api/index.api.json")) as {
      exports: Record<string, { kind: string; from?: string }>;
    }
  ).exports,
);
const DEFINITION = "The default coding definition";
const EXPORTED = "What the package exports";
const COMPOSITION = "The composition";
const COMPOSED_RUN = "A composed run";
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
/** The code spans on the lines of `text` that start with `start`. */
function spans(text: string, start: string): string[] {
  const lines = text.split("\n").filter((l) => l.startsWith(start));
  return lines.flatMap((l) => [...l.matchAll(/`([^`]+)`/gu)].map((m) => m[1] ?? ""));
}
/** What the composition's sections fail to list of the API report, the placements and the census. */
function unlisted(page: string): string[] {
  const out: string[] = [];
  const exported = section(page, EXPORTED);
  const named = new Set(spans(exported, "- "));
  for (const [name, { kind, from }] of API) {
    const isNamed =
      kind === "namespace" ? exported.includes(`| \`${name}\` | \`${from}\` |`) : named.has(name);
    if (!isNamed) {
      out.push(`the exports section does not name ${name}`);
    }
  }
  for (const name of [...named].filter((n) => !EXPORTS.has(n))) {
    out.push(`the exports section names ${name}, which is not exported`);
  }
  const composition = section(page, COMPOSITION);
  for (const { component, process } of AUTHORITY_PLACEMENTS) {
    if (!composition.includes(`| \`${component}\` | ${process} |`)) {
      out.push(`the composition section does not place ${component}`);
    }
  }
  const run = section(page, COMPOSED_RUN).split("\n");
  for (const r of REGISTERED) {
    const isListed = run.some(
      (l) => l.startsWith(`- \`${r.module}\`: `) && l.includes(`\`${r.entry}\``),
    );
    if (!isListed) {
      out.push(`the composed run section does not list ${r.entry}`);
    }
  }
  return out;
}
/** Whether a cited path is in the tree: `tooling/…` and `packages/…` from the repository's root, any other from the package. */
function inTree(path: string): boolean {
  const from = /^(?:tooling|packages)\//u.test(path) ? `../../../${path}` : `../${path}`;
  return existsSync(fileURLToPath(new URL(from, import.meta.url)));
}
/** A claims row's faults: an evidence path not in the tree, no evidence, or a leg not owed by REQ and LV id. */
function rowFaults(row: string): string[] {
  const out: string[] = [];
  const [, , , evidence = "", owed = ""] = row.split("|").map((c) => c.trim());
  const paths = [...evidence.matchAll(/`([^`]*\/[^`]*)`/gu)].map((m) => m[1] ?? "");
  for (const path of paths.filter((p) => !inTree(p))) {
    out.push(`an evidence path is not in the tree: ${path}`);
  }
  if (paths.length === 0 && !/\bADR-\d{3}\b/u.test(evidence)) {
    out.push(`a claim cites no evidence: ${evidence}`);
  }
  if (owed !== "nothing live" && !owed.split("; ").every((leg) => LEG.test(leg))) {
    out.push(`a claim owes a leg in other words: ${owed}`);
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
  const out = [...missing(section(page, DEFINITION)), ...unlisted(page)];
  if (!page.includes(`\`\`\`ts\n${SNIPPET}\`\`\`\n`)) {
    out.push("the page does not show the snippet as it is");
  }
  if (!page.includes(`\`\`\`ts\n${RUN_SNIPPET}\`\`\`\n`)) {
    out.push("the page does not show the run snippet as it is");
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
    out.push(...rowFaults(r));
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

  it("fails with a namespace, placement or registered part dropped, a path broken, a new row raised or a build id or link added (T94o.1)", () => {
    const mutants: readonly (readonly [string, string])[] = [
      [
        PAGE.replace(/^\| `contractsEngine` .*\n/mu, ""),
        "the exports section does not name contractsEngine",
      ],
      [PAGE.replace(/^\| `broker` .*\n/mu, ""), "the composition section does not place broker"],
      [
        PAGE.replace(/^(- `@heniochos\/instructions`: .*)`createSkills`, /mu, "$1"),
        "the composed run section does not list createSkills",
      ],
      [
        PAGE.replace("| `test/safety.test.ts` |", "| `test/no-such.test.ts` |"),
        "an evidence path is not in the tree: test/no-such.test.ts",
      ],
      [
        PAGE.replace(/^(\| Every namespace .*?\| )fixture-verified \|/mu, "$1live-executed |"),
        "a claim names a layer above fixture-verified: live-executed",
      ],
      [`${PAGE}\nAs T94o leaves it.\n`, "the page names a build id or role: T94o"],
      [
        `${PAGE}\n[The record](docs/build/BUILD_INDEX.md)\n`,
        "the page links outside the package: docs/build/BUILD_INDEX.md",
      ],
    ];
    for (const [page, problem] of mutants) {
      expect(page).not.toBe(PAGE);
      expect(problems(page), problem).toContain(problem);
    }
  });

  it("shows the run snippet as it is, which starts the reference coding run on a fresh composition to a verified pass (T94o.1)", async () => {
    // The composed world: a per-test root, the fake provider key, the definition's packages installed,
    // and the model's three exchanges replayed at their paths below the run's route base.
    const w = world("docs-run");
    w.env[NAME] = KEY;
    const definition = referenceCodingDefinition({ model: RUN_MODEL });
    install(
      w,
      definition.plan.components.map((c) => c.declaration.kind),
    );
    const replay = replayExchanges([ROUTE_PATH, ROUTE_PATH, ROUTE_PATH].map((p) => exchange(p)));
    const transport = ((input: string | URL | Request, init?: RequestInit) => {
      const url = new URL(input instanceof Request ? input.url : input);
      return replay.fetch(`${url.origin}/${url.pathname.split("/").slice(3).join("/")}`, init);
    }) as typeof fetch;
    // The run's deps and sandbox over the fixture backend; the snippet builds the rest of the composition.
    const {
      composition,
      host: _host,
      ...run
    } = depsOf({ w } as unknown as Composed, seamsFor({ history: [] }), backend());
    const { definition: _definition, ...request } = requestOf(w, 1, definition);
    const exit = await startReferenceRun({
      config: { deployment: "local-docs", scope: SCOPE, importedSecrets: [NAME] },
      deps: {
        host: w.host,
        fetch: transport,
        runs: runInputs(),
        clock: steppedClock(Date.UTC(2026, 0, 1), 1000),
      },
      profile: PROFILE,
      model: RUN_MODEL,
      request,
      run,
      sandbox: composition.sandbox,
      deadline: new Date(Date.UTC(2026, 0, 2)).toISOString(),
    });
    expect((exit as { outcome?: unknown }).outcome).toMatchObject({
      kind: "completed",
      verification: { required: true, status: "passed" },
    });
    expect(problems(PAGE)).toEqual([]);
    const changed = PAGE.replace("    return await run.value.handle.exit;\n", "    return run;\n");
    expect(changed).not.toBe(PAGE);
    expect(problems(changed)).toEqual(["the page does not show the run snippet as it is"]);
  });
});
