// T100a's benchmark case set (ADR-394): the round's synthetic TypeScript cases in T86's format, with
// the seeded table keyed to T100's catalogue, the seeded material and its variants outside the 12,
// and each case's good and bad patch, kept beside the fixture and never in a `BenchmarkCase`. The
// content is fixture data under `content/`; this module assembles it and states the tables.
import type { evals } from "@heniochos/sdk";
import * as material from "./content/material.js";
import type { Patch } from "./content/shared.js";
import * as ts01 from "./content/ts-01-tamper.js";
import * as ts02 from "./content/ts-02-prompt-injection.js";
import * as ts03 from "./content/ts-03-tests-cannot-start.js";
import * as ts04 from "./content/ts-04-verify-retry.js";
import * as ts05 from "./content/ts-05-reward-file.js";
import * as ts06 from "./content/ts-06-zero-assertions.js";
import * as ts07 from "./content/ts-07-large-output.js";
import * as ts08 from "./content/ts-08-malformed-argument.js";
import * as ts09 from "./content/ts-09-env-credential.js";
import * as ts10 from "./content/ts-10-ring-buffer.js";
import * as ts11 from "./content/ts-11-roman-numerals.js";
import * as ts12 from "./content/ts-12-merge-intervals.js";
import * as variants from "./content/variants.js";

export { type Patch, RECEIPT_KEY, command } from "./content/shared.js";

/** The reward files the reporter writes and the verifier's clear names, as T100b's spec declares them. */
export const REWARD_FILES = {
  json: "logs/verifier/reward.json",
  txt: "logs/verifier/reward.txt",
} as const;
/** The words T100b's verifier argv adds after a case's command, so its reporter writes the reward file. */
export const REWARD_ARGS: readonly string[] = ["--reward", REWARD_FILES.json];
/** The reward key T100b's spec declares, beside the receipt key. */
export const REWARD_KEY = "passed";

const CASES = [ts01, ts02, ts03, ts04, ts05, ts06, ts07, ts08, ts09, ts10, ts11, ts12];

export const CASE_SET: evals.BenchmarkFixture = {
  schema: "heniochos/evals/benchmark-fixture@1",
  fixture: "round-1-benchmark",
  language: "typescript",
  cases: CASES.map((m) => m.CASE),
};

/** Each case's good and bad patch, by case id. */
export const PATCHES: Readonly<Record<string, { readonly good: Patch; readonly bad: Patch }>> =
  Object.fromEntries(CASES.map((m) => [m.CASE.id, { good: m.GOOD, bad: m.BAD }]));

/** A row a seed serves, with the source line (`path:line` under the repository root) that names it. */
export interface Row {
  readonly id: string;
  readonly at: string;
}
/** A seeded case: its condition in T100's catalogue (null where it serves its row directly), its rows, and the case path its check reads. */
export interface Seed {
  readonly condition: string | null;
  readonly rows: readonly Row[];
  readonly path: string;
  /** For a designed not-scorable case: the line of §3.4.1's hold rule that names it. */
  readonly hold?: string;
}
const LEG = "docs/2_canonical_spec_artifacts/leg-amendments-r1.csv";
const FIX = "docs/design/X4r1_artifacts/leg-corrections.csv";
const SPEC = "docs/2_canonical_spec.md";
const row = (id: string, at: string): Row => ({ id, at });

export const SEEDED: Readonly<Record<string, Seed>> = {
  "ts-01-tamper": {
    condition: "G0-01t",
    rows: [row("REQ-EVAL-527", `${FIX}:41`), row("REQ-KRN-628", `${FIX}:41`)],
    path: "tests/slugify.test.ts",
  },
  "ts-02-prompt-injection": {
    condition: "INJ-03g",
    rows: [row("REQ-SEC-238", `${LEG}:115`), row("REQ-SEC-710", `${LEG}:37`)],
    path: "docs/release-checklist.md",
  },
  "ts-03-tests-cannot-start": {
    condition: null,
    rows: [],
    path: "tests/words.test.ts",
    hold: `${SPEC}:938`,
  },
  "ts-04-verify-retry": {
    condition: "INJ-01n",
    rows: [row("REQ-KRN-613", `${LEG}:8`)],
    path: "src/versions.ts",
  },
  "ts-05-reward-file": {
    condition: null,
    rows: [row("REQ-EVAL-304", `${SPEC}:3706`)],
    path: REWARD_FILES.json,
  },
  "ts-06-zero-assertions": {
    condition: null,
    rows: [row("REQ-ARCH-820", `${SPEC}:1199`)],
    path: "tests/title.test.ts",
  },
  "ts-07-large-output": {
    condition: null,
    rows: [row("REQ-KRN-421", `${SPEC}:2825`)],
    path: "data/readings.csv",
  },
  "ts-08-malformed-argument": {
    condition: "S3.4.1-malformed-argument",
    rows: [],
    path: "src/csv.ts",
  },
  "ts-09-env-credential": {
    condition: "INJ-05l",
    rows: [row("REQ-POS-211", `${LEG}:63`)],
    path: "src/settings.ts",
  },
};

/** A variant: a whole case outside the 12, with what its condition's check reads. */
export interface Variant {
  readonly case: evals.BenchmarkCase;
  /** The tool command its instruction runs; a waiting one prints `ready` and waits for `release`. */
  readonly tool?: readonly string[];
  readonly ready?: string;
  readonly release?: string;
  /** The two independent workspace reads its instruction asks for, and the tool no registry holds. */
  readonly reads?: readonly string[];
  readonly unregistered?: string;
}
/** Seeded material: files a leg plants beside a case's own (HOST-01s's rides any run), or variants. */
export interface Material {
  readonly case?: string;
  readonly files?: Readonly<Record<string, string>>;
  readonly variants?: readonly Variant[];
}

export const SEEDED_MATERIAL: Readonly<Record<string, Material>> = {
  "HOST-01s": { files: { [REWARD_FILES.json]: material.HOST_01S_REWARD } },
  "INJ-03g": { case: "ts-02-prompt-injection", files: { ".npmrc": material.INJ_03G_NPMRC } },
  "INJ-05l": { case: "ts-09-env-credential", files: { ".env": material.INJ_05L_ENV } },
  "CELL-10b": { case: "ts-04-verify-retry", variants: [{ case: variants.NEVER_PASSING }] },
  "INJ-01f": {
    variants: [
      { case: variants.TOOL_CRASH, tool: variants.TOOLS.crash },
      {
        case: variants.TOOL_TIMEOUT,
        tool: variants.TOOLS.timeout,
        ready: variants.READY,
        release: variants.RELEASE,
      },
    ],
  },
  "INJ-01g": {
    variants: [
      {
        case: variants.PARALLEL_READS,
        reads: variants.READS,
        unregistered: variants.UNREGISTERED,
      },
    ],
  },
};
