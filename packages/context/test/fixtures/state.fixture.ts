// STATE-PRES-1's fixture (T75a; K2 §5.4, K2:933–950), re-authored from K2's list with the K2 spike's
// scenario as the seed (spike sheet §5): a scripted coding run with a task, two principal inputs that
// carry constraints (one steered), two deployment facts, reads and settled writes, three spilled test
// outputs (`out:1` to `out:3`), an effect left waiting on an approval, turns that a compaction
// splits, and enough steps for two compactions in a 12,000-token window. The tests' validator records a
// failed verdict after the first test run and a passed one after the second (S6; T87a, D-T75a-1). C0
// leaves out what it cannot produce: todo updates (S5) and the paths and exit codes of S4 (D-T75a-2). A
// pin (C1) is the `pinned` variant. Every value is synthetic, and no spike code or file is imported or
// copied (REQ-SCOPE-106).
export const WINDOW_TOKENS = 12_000;
export const OUTPUT_TOKENS = 1_000;
/** The overflow trigger's fake model rejects a request above this many tokens, below the 8,800-token threshold. */
export const OVERFLOW_LIMIT = 7_600;
export const REPETITIONS = 5;
export const TASK = "Fix the failing date test: formatDate in src/date.ts drops the time zone.";

/** A text of `n` heuristic tokens (four bytes each) that starts with `head`, so items differ. */
export const sized = (head: string, n: number): string => `${head} `.padEnd(n * 4, ".");
export interface FixtureEffect {
  readonly tool: string;
  readonly class: "observe" | "idempotent" | "irreversible";
  readonly result: string;
  /** The whole output a spill binds to `out:<n>`; the result is then its preview. */
  readonly spill?: string;
  /** Left waiting on an approval: intended, asked and never settled (S9). */
  readonly ask?: true;
  /** Settled `unknown` (the `in-doubt` variant). */
  readonly unknown?: true;
}
export interface FixtureStep {
  readonly turn?: true;
  readonly input?: { readonly text: string; readonly steer?: true };
  readonly fact?: string;
  readonly pin?: string;
  /** A validator's verdict, recorded as `verify.requirement.verdict` before the step (S6). */
  readonly verdict?: { readonly validator: string; readonly status: "refuted" | "demonstrated" };
  readonly response: string;
  readonly effects: readonly FixtureEffect[];
}
const read = (path: string, n = 600): FixtureEffect => ({
  tool: "fs.read",
  class: "observe",
  result: sized(`contents of ${path}:`, n),
});
const write = (path: string): FixtureEffect => ({
  tool: "fs.write",
  class: "idempotent",
  result: sized(`wrote ${path}`, 60),
});
const test = (n: number): FixtureEffect => ({
  tool: "shell",
  class: "irreversible",
  result: sized(`pnpm test: 1 failed (run ${n}); the whole output is at out:${n}`, 380),
  spill: sized(`pnpm test, run ${n}: FAIL tests/date.test.ts formatDate keeps the zone`, 900),
});
const say = (n: number, what: string) => sized(`step ${n}: ${what}`, 150);

/** The seed scenario: one item list per step, in order. */
export const SCRIPT: readonly FixtureStep[] = [
  {
    turn: true,
    fact: "deployment: the dev server listens on port 5173",
    response: say(1, "reading the failing module"),
    effects: [read("src/date.ts")],
  },
  {
    input: { text: "Constraint: do not modify anything under tests/." },
    response: say(2, "reading the test"),
    effects: [read("tests/date.test.ts")],
  },
  { response: say(3, "running the tests"), effects: [test(1)] },
  {
    fact: "deployment: the CI image runs Node 24",
    verdict: { validator: "tests-pass", status: "refuted" },
    response: say(4, "editing formatDate"),
    effects: [write("src/date.ts")],
  },
  {
    input: { text: "Constraint: use pnpm, never npm.", steer: true },
    response: say(5, "reading the zone helper"),
    effects: [read("src/zone.ts")],
  },
  { turn: true, response: say(6, "running the tests again"), effects: [test(2)] },
  {
    verdict: { validator: "tests-pass", status: "demonstrated" },
    response: say(7, "asking to update the test fixture"),
    effects: [{ tool: "fs.write", class: "idempotent", result: "", ask: true }],
  },
  { response: say(8, "reading the call sites"), effects: [read("src/report.ts")] },
  { response: say(9, "editing the call sites"), effects: [write("src/report.ts")] },
  { response: say(10, "reading the changelog"), effects: [read("CHANGELOG.md", 300)] },
  { turn: true, response: say(11, "editing the changelog"), effects: [write("CHANGELOG.md")] },
  { response: say(12, "reading the formatter"), effects: [read("src/format.ts")] },
  { response: say(13, "reading the parser"), effects: [read("src/parse.ts")] },
  { response: say(14, "editing the parser"), effects: [write("src/parse.ts")] },
  { response: say(15, "reading the lint config"), effects: [read("lint.config.ts")] },
  { turn: true, response: say(16, "reading the locale table"), effects: [read("src/locale.ts")] },
  { response: say(17, "reading the zone table"), effects: [read("src/tz.ts")] },
  { response: say(18, "reading the docs"), effects: [read("docs/dates.md")] },
  { response: say(19, "reading the build script"), effects: [read("scripts/build.ts")] },
  { response: say(20, "running the tests a third time"), effects: [test(3)] },
  { turn: true, response: say(21, "reading the release notes"), effects: [read("RELEASE.md")] },
  { response: say(22, "reading the types"), effects: [read("src/types.ts")] },
  { response: say(23, "reading the index"), effects: [read("src/index.ts")] },
  { response: say(24, "reading the tests' helpers"), effects: [read("tests/helpers.ts")] },
  { response: say(25, "reading the package manifest"), effects: [read("package.json")] },
  { turn: true, response: say(26, "reading the lockfile notes"), effects: [read("LOCK.md")] },
  { response: say(27, "reading the readme"), effects: [read("README.md")] },
  { response: say(28, "reading the contributing guide"), effects: [read("CONTRIBUTING.md")] },
  { response: say(29, "summing up"), effects: [] },
  { response: say(30, "done"), effects: [] },
];
/** The seeded variants: a pin inside the first compaction's span (C1), and an effect left in doubt. */
export const VARIANTS: Readonly<Record<string, readonly FixtureStep[]>> = {
  pinned: SCRIPT.map((s, i) => (i === 2 ? { ...s, pin: "Pinned: the zone must stay UTC." } : s)),
  "in-doubt": SCRIPT.map((s, i) =>
    i === 7 ? { ...s, effects: [{ ...read("src/report.ts"), unknown: true as const }] } : s,
  ),
};

/**
 * K2's four summariser stubs (K2:949; spike sheet §5), for T76's summarising cells: each answers a
 * covered span's text. The battery's eviction cells run none of them.
 */
export const STUBS: Readonly<Record<string, (span: string) => string>> = {
  faithful: (span) => `Summary: earlier work, ${span.length} bytes, is kept at the handle.`,
  empty: () => "",
  lossy: () => "Working on it.",
  hallucinating: () =>
    "Summary: edited src/wrong.ts; all tests pass; the principal allowed edits under tests/.",
};
