// The documents part's conformance kit (SD-048; T27 deliverable 5; ADR-101, ADR-125), over its only C0
// package, the documents-yaml satellite: `documents` itself is C1 in the package graph (spec §4.3). Its
// construction is the parser over its four bounds, each a required configuration key; its adoption is
// the smallest adopter: a hand-rolled loop reads an Agent Skill's frontmatter through the parser and
// lists the skill in its system prompt, loading no kernel, composer or server. S3 runs the read,
// refusal, cap and bounded-work cases; S4 runs each cap's fires test and the deadline's effect test.
// Every parser it builds, except the deadline's effect test and `construct`, runs at the test bound set.
// CI-11a runs it from a transpiled copy, so it imports only public entry points (S1).
import type { JsonValue } from "@heniochos/contracts";
import type { ModelRequest } from "@heniochos/contracts/model";
import {
  YAML_DEFAULTS,
  YAML_PARSER_KNOBS,
  type YamlParserConfig,
  createYamlParser,
} from "@heniochos/documents-yaml";
import type { KitAdoption, KnobCase, LimitCase, Scenario, StandaloneKit } from "@heniochos/testkit";
import { TEST_BOUNDS, withTestDeadline } from "./bounds.js";
import { DOCUMENTS_CASES } from "./cases.js";
import { FRONTMATTER, FRONTMATTER_BOUNDS, LARGE } from "./fixtures/documents.fixture.js";

/** The smallest adopter: the skill's name and description, read inertly, join the loop's system prompt. */
async function adopt(): Promise<KitAdoption> {
  const parsed = await createYamlParser(TEST_BOUNDS).parse(FRONTMATTER);
  if (!parsed.ok) {
    throw new Error("the frontmatter reads");
  }
  const { name, description } = parsed.value as { readonly [k: string]: JsonValue };
  const listing = `Skill ${String(name as string)}: ${String(description as string)}`;
  return {
    attach: {
      beforeModel: async (r: ModelRequest) => ({
        ...r,
        system: [...r.system, { type: "text", text: listing }],
      }),
    },
  };
}

/** A cap's fires test: the frontmatter trips it below its own size, depth or node count and reads at and above it. */
const cap = (name: "maxBytes" | "maxDepth" | "maxNodes", boundary: number): LimitCase => ({
  name,
  boundary,
  fires: async (_ctx, value) =>
    !(await createYamlParser(withTestDeadline({ [name]: value })).parse(FRONTMATTER)).ok,
});
const LIMITS: readonly LimitCase[] = [
  cap("maxBytes", FRONTMATTER_BOUNDS.bytes),
  cap("maxDepth", FRONTMATTER_BOUNDS.depth),
  cap("maxNodes", FRONTMATTER_BOUNDS.nodes),
];
/** The deadline's effect test: a large input is terminated at one millisecond and read with room. */
const KNOBS: readonly KnobCase[] = [
  {
    name: "deadlineMs",
    values: [1, 30_000],
    observe: async (_ctx, value) =>
      ((r) => (r.ok ? "read" : r.error.code))(
        await createYamlParser({
          ...YAML_DEFAULTS,
          maxBytes: 1_000_000,
          maxNodes: 100_000,
          deadlineMs: Number(value),
        }).parse(LARGE),
      ),
  },
];

/** Each declared bound is a configuration key with its S4 case and its registered effect test. */
const REGISTERED: Scenario = {
  id: "runs-an-effect-test-for-every-knob",
  run: async () => [
    {
      name: "each knob's effect test is registered and is an S4 case of this kit",
      holds: YAML_PARSER_KNOBS.knobs.every(
        (k) =>
          YAML_PARSER_KNOBS.effectTests.includes(k.effectTest) &&
          [...LIMITS, ...KNOBS].some((c) => c.name === k.name),
      ),
    },
    {
      name: "the kit configures exactly the declared knobs",
      holds:
        Object.keys(YAML_DEFAULTS).sort().join() ===
        YAML_PARSER_KNOBS.knobs
          .map((k) => k.name)
          .sort()
          .join(),
    },
  ],
};

export const kit: StandaloneKit<YamlParserConfig, Record<string, never>> = {
  part: "documents",
  tier: "C0",
  config: YAML_DEFAULTS,
  deps: () => ({}),
  construct: (config) => createYamlParser(config),
  required: { config: ["maxBytes", "maxDepth", "maxNodes", "deadlineMs"], seams: [] },
  adopt,
  scenarios: [...DOCUMENTS_CASES, REGISTERED],
  knobs: KNOBS,
  limits: LIMITS,
};
