// The instructions part's conformance kit (SD-048; ADR-101; T81a; REQ-KRN-700). Construction is the
// skills loader, `createSkills`, the part's one constructor: a configuration without `generation`,
// or deps without any of its six seams, is a typed refusal. S2 adopts the instruction part and the
// skill part, each alone through its own ports, on testkit's bare loop (adopter.ts). S3 runs T53's,
// T80's and T81's cases by name. S4 shows that `generation` and `limits` each take effect, and that
// each of the nine caps trips below its fixture load and holds at and above it. `instructions` has
// no real backend, so S6 is not applicable. CI-11a runs it from a transpiled copy, so it imports
// only public entry points (S1), and nothing outside `contracts`, `testkit` and the part itself.
import { type JsonValue, type Result, err, refusal } from "@heniochos/contracts";
import {
  SKILL_LIMITS,
  type SkillLimits,
  type SkillRefused,
  type SkillsConfig,
  type SkillsDeps,
  createSkills,
  nodeFiles,
} from "@heniochos/instructions";
import type { KnobCase, LimitCase, StandaloneKit } from "@heniochos/testkit";
import { adopt } from "./adopter.js";
import { INSTRUCTIONS_CASES } from "./cases.js";
import { FMT_TREE, LINT_TREE } from "./fixtures/skills.fixture.js";
import { SKILL_CASES } from "./skill-cases.js";
import { AUTH, GENERATION, fixtureYaml, memoryContent, rig } from "./skill-support.js";
import { TRUST_CASES } from "./trust-cases.js";

type Rig = Awaited<ReturnType<typeof rig>>;
const LAYOUT = { "a/fmt": FMT_TREE, "c/lint": LINT_TREE };
const bytes = (text: string) => new TextEncoder().encode(text).length;
const SKILL_MD = FMT_TREE["SKILL.md"] ?? "";
/** The fixture loads' sizes, from the fixture's own text: each cap's boundary. */
const LOAD = {
  files: Object.keys(FMT_TREE).length,
  treeBytes: Object.values(FMT_TREE).reduce((n, text) => n + bytes(text), 0),
  bodyBytes: bytes(SKILL_MD.slice(SKILL_MD.indexOf("\n---\n") + "\n---\n".length)),
  resourceBytes: Math.max(
    ...["references/style.md", "references/deep.md", "assets/template.txt"].map((p) =>
      bytes(FMT_TREE[p] ?? ""),
    ),
  ),
  /**
   * The canonical byte length of the `fmt` and `lint` index, measured over this fixture
   * (runs/T81a.md).
   */
  indexBytes: 3_263,
};

/** How a step ended: `ok`, or its refusal's code and the first segment of its path. */
const outcome = (r: Result<unknown, SkillRefused>) =>
  r.ok ? "ok" : `${r.error.refusal.code}:${String(r.error.refusal.path?.[0])}`;

/**
 * Runs `body` over a fresh rig of the `fmt` and `lint` trees built with `config`, then deletes
 * them.
 */
async function over<T>(config: Partial<SkillsConfig>, body: (r: Rig) => Promise<T>): Promise<T> {
  const r = await rig(LAYOUT, config);
  try {
    return await body(r);
  } finally {
    r.done();
  }
}
/** The admitted sources of `ats`, under namespace `team`. */
async function sources(r: Rig, ats: readonly string[] = ["a/fmt", "c/lint"]) {
  const out = [];
  for (const at of ats) {
    out.push((await r.admitted(at, "team")).source);
  }
  return out;
}
/** The catalogue of `fmt` and `lint`, or a thrown fixture failure. */
async function bound(r: Rig) {
  const c = await r.skills.catalogue(await sources(r));
  if (!c.ok) {
    throw new Error(`the fixture catalogue compiles: ${c.error.refusal.code}`);
  }
  return c.value;
}
/** The catalogue of `fmt` and `lint`, as its outcome. */
const catalogued = async (r: Rig) => outcome(await r.skills.catalogue(await sources(r)));
/** `team/fmt`, activated by the principal's verified auth session. */
const activated = async (r: Rig) =>
  r.skills.activate(await bound(r), { by: "principal", skill: "team/fmt", authSession: AUTH });
/** The fixture traversal: a reference, the reference it cites, and the asset that one cites. */
async function traverse(r: Rig): Promise<string> {
  const act = await activated(r);
  if (!act.ok) {
    return outcome(act);
  }
  const reads = [
    { path: "references/style.md" },
    { path: "references/deep.md", via: "references/style.md" },
    { path: "assets/template.txt", via: "references/deep.md" },
  ];
  for (const read of reads) {
    const got = outcome(await r.skills.read(act.value, { ...read, by: "model" }));
    if (got !== "ok") {
      return got;
    }
  }
  return "ok";
}

const KNOBS: readonly KnobCase[] = [
  {
    // Every delivery's label carries the run's generations.
    name: "generation",
    values: [GENERATION as unknown as JsonValue, { ...GENERATION, session: 2 }],
    observe: (_ctx, value) =>
      over({ generation: value as unknown as SkillsConfig["generation"] }, async (r) => {
        const index = await r.skills.index(await bound(r));
        return (index.ok ? index.value.delivery.label.sources[0]?.generation : null) as JsonValue;
      }),
  },
  {
    // The bound caps as a whole: the C0 caps activate `fmt`, and a tighter body cap refuses it.
    name: "limits",
    values: [{ ...SKILL_LIMITS }, { ...SKILL_LIMITS, bodyBytes: LOAD.bodyBytes - 1 }],
    observe: (_ctx, value) =>
      over({ limits: value as Partial<SkillLimits> }, async (r) => outcome(await activated(r))),
  },
];

/**
 * A cap's fires test: the fixture load under `limits.<key> = value`, firing when that cap refuses
 * it at `at`.
 */
const cap = (
  key: keyof SkillLimits,
  boundary: number,
  at: string,
  load: (r: Rig) => Promise<string>,
): LimitCase => ({
  name: `limits.${key}`,
  boundary,
  fires: (_ctx, value) =>
    over({ limits: { [key]: value } }, async (r) => (await load(r)) === `bounds_exceeded:${at}`),
});
/** The first refusal of the catalogue's left-out skills, or `ok`. */
const leftOut = async (r: Rig) => {
  const c = await r.skills.catalogue(await sources(r, ["a/fmt"]));
  const first = c.ok ? c.value.refused[0] : c.error;
  return first ? outcome(err(first)) : "ok";
};
const LIMITS: readonly LimitCase[] = [
  cap("sources", 2, "selection", catalogued),
  cap("entries", 2, "entries", catalogued),
  cap("indexBytes", LOAD.indexBytes, "entries", catalogued),
  cap("files", LOAD.files, "tree", leftOut),
  cap("treeBytes", LOAD.treeBytes, "tree", leftOut),
  cap("bodyBytes", LOAD.bodyBytes, "body", async (r) => outcome(await activated(r))),
  cap("resourceBytes", LOAD.resourceBytes, "maxBytes", traverse),
  cap("depth", 3, "via", traverse),
  cap("reads", 3, "reads", traverse),
];

/** The construction seams: none is reached at construction, and each is required. */
const deps = (): SkillsDeps => ({
  files: nodeFiles(),
  content: memoryContent(),
  yaml: fixtureYaml(),
  admissions: { current: () => Promise.resolve(undefined) },
  resolver: { resolve: () => Promise.resolve(err(refusal("not_found", "nothing is installed"))) },
  authSessions: { verify: () => Promise.resolve(false) },
});

export const kit: StandaloneKit<SkillsConfig, SkillsDeps> = {
  part: "instructions",
  tier: "C0",
  config: { generation: GENERATION, limits: { ...SKILL_LIMITS } },
  deps,
  construct: (config, d) => createSkills(config, d),
  required: {
    config: ["generation"],
    seams: ["files", "content", "yaml", "admissions", "resolver", "authSessions"],
  },
  adopt,
  scenarios: [...INSTRUCTIONS_CASES, ...TRUST_CASES, ...SKILL_CASES],
  knobs: KNOBS,
  limits: LIMITS,
};
