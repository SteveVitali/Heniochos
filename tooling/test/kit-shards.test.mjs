// T82b (ADR-273): CI-11a runs a kit's declared S3 shards in concurrent children, then the main
// child with their results, under one deadline of the kit's cap. Over fixture kits through runKit:
// the report equals the one-child report but for `at` and `runtime`; a failing shard case is named;
// a crashed shard child is named by child and ADR-266's fields, with no output and no main child;
// S2's probe covers every child; at most min(3, w, shards) children run at once; a kit with no
// declaration runs in one child as before. Fixture parts are fixture packages, never product code.
import { spawnSync } from "node:child_process";
import { existsSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { REPO_ROOT } from "../lib/common.mjs";
import { KIT_CHILD_TIMEOUT_MS } from "../graph/example-run.mjs";
import { loadTestkit } from "../kits/evidence.mjs";
import {
  KIT,
  MAX_KIT_CHILDREN,
  causeText,
  declaredShards,
  failedEntry,
  kitOutcome,
  runKit,
} from "../kits/standalone.mjs";
import { workspace } from "./graph-fixtures.mjs";
import { tempDir } from "./helpers.mjs";

const T = await loadTestkit(REPO_ROOT);
/** A part run of up to five children, each a fresh process: seconds under the parallel suite. */
const HEAVY = 120_000;
const WHERE = `packages/ledger/${KIT}`;
/** The fixture part: `attach` loads nothing; `touch` loads the kernel by a computed specifier. */
const LEDGER_DIST = {
  "dist/index.js":
    'export async function attach() { return {}; }\nexport async function touch() { await import(["@heniochos", "kernel"].join("/")); return true; }\n',
  "dist/index.d.ts":
    "export declare function attach(): Promise<{}>;\nexport declare function touch(): Promise<boolean>;\n",
};
const PASSES = "return [{ name: 'held', holds: true }];";
const scenario = (id, body = PASSES) =>
  `{ id: ${JSON.stringify(id)}, run: async () => { ${body} } }`;
/** A ledger kit over `scenarios` (id → body) declaring `shards`; its adoption writes `marker`. */
const kitText = ({ scenarios, shards, marker }) => `import { writeFileSync } from "node:fs";
import { attach, touch } from "@heniochos/ledger";
export const kit = {
  part: "ledger",
  tier: "C0" as const,
  adopt: () => (${marker ? `writeFileSync(${JSON.stringify(marker)}, "main"), ` : ""}attach()),
  scenarios: [${Object.entries(scenarios)
    .map(([id, body]) => scenario(id, body))
    .join(", ")}],
  ${shards ? `shards: ${JSON.stringify(shards)},` : ""}
};
export const reached = touch;
`;
const tree = (kit) =>
  workspace({ contracts: {}, kernel: {}, ledger: { files: { ...LEDGER_DIST, [KIT]: kit } } });
const run = (root, over = {}) =>
  runKit({ root, part: "ledger", file: WHERE, workspace: REPO_ROOT, ...over });
const withoutClock = ({ at: _at, runtime: _runtime, ...rest }) => rest;
/** The krn-221 message for a part's details: failed cases and a crashed child's cause and child. */
const message = (entry) =>
  [
    ...(entry.failed ?? []).map((c) => `ledger ${c.stage} ${c.name}: ${c.reason}`),
    ...(entry.cause
      ? [
          `ledger child${entry.cause.child ? ` ${entry.cause.child}` : ""} ${entry.reason}: ${causeText(entry.cause)}`,
        ]
      : []),
  ].join("; ");
/** The most children whose [from, to) intervals overlap. */
const peak = (children) =>
  Math.max(
    ...children.map((c) => children.filter((d) => d.from <= c.from && c.from < d.to).length),
  );
/** This process's live child processes, as /bin/ps lists them (the ps itself aside). */
const liveChildren = () => {
  const ps = spawnSync("/bin/ps", ["-A", "-o", "pid=,ppid="], { encoding: "utf8" });
  return ps.stdout
    .trim()
    .split("\n")
    .map((line) => line.trim().split(/\s+/u).map(Number))
    .filter(([pid, ppid]) => ppid === process.pid && pid !== ps.pid);
};
const HANGS = "await new Promise(() => setInterval(() => {}, 1_000));";

const given = process.env.VITEST_MAX_WORKERS;
/** Runs `f` with VITEST_MAX_WORKERS set to `w`, the caller's value restored after. */
const withWorkers = async (w, f) => {
  process.env.VITEST_MAX_WORKERS = String(w);
  try {
    return await f();
  } finally {
    if (given === undefined) {
      delete process.env.VITEST_MAX_WORKERS;
    } else {
      process.env.VITEST_MAX_WORKERS = given;
    }
  }
};
afterEach(() => {
  expect(liveChildren(), "no kit child outlives its run").toEqual([]);
});

describe("CI-11a's kit children for a kit that declares S3 shards (ADR-273)", () => {
  it(
    "gives the report its one-child run gives, but for at and runtime, and names a failing shard case in the details and the krn-221 message",
    async () => {
      const root = tree(
        kitText({
          scenarios: {
            a: PASSES,
            b: "return [{ name: 'held', holds: false }];",
            c: PASSES,
            d: PASSES,
          },
          shards: [["b"], ["c", "a"]],
        }),
      );
      expect(declaredShards(join(root, WHERE))).toBe(2);
      const sharded = await withWorkers(3, () => run(root));
      const one = await run(root, { unsharded: true });
      expect([sharded.status, one.status]).toEqual(["ran", "ran"]);
      expect(withoutClock(sharded.report)).toEqual(withoutClock(one.report));
      expect(T.validateConformanceReport(sharded.report).ok).toBe(true);
      expect(sharded.children.map((c) => c.child)).toEqual(
        expect.arrayContaining(["shard 1", "shard 2", "main"]),
      );
      expect(one.children.map((c) => c.child)).toEqual(["main"]);
      expect(peak(sharded.children.filter((c) => c.child !== "main"))).toBe(2);
      const { findings, entry } = kitOutcome(T, sharded.report, WHERE);
      expect(findings.map((f) => f.code)).toContain("kit.s3-failed");
      expect(entry.failed).toContainEqual({
        stage: "S3",
        name: "b",
        reason: "scenario-assertion-failed",
      });
      expect(message(entry)).toContain("ledger S3 b: scenario-assertion-failed");
    },
    HEAVY,
  );

  it(
    "names a shard child that exits 3 by its child and ADR-266's fields, with none of its output, and starts no main child",
    async () => {
      const marker = join(tempDir(), "main-started");
      const root = tree(
        kitText({
          scenarios: { a: PASSES, x: 'process.stdout.write("an output line"); process.exit(3);' },
          shards: [["a"], ["x"]],
          marker,
        }),
      );
      const r = await withWorkers(3, () => run(root));
      expect(r).toMatchObject({ status: "fail", reason: "kit-run-crashed" });
      expect(r.cause).toMatchObject({ code: null, signal: null, status: 3, child: "shard 2" });
      expect(Object.keys(r.cause).sort()).toEqual([
        "cap",
        "child",
        "code",
        "ms",
        "signal",
        "status",
      ]);
      expect(r.cause.cap).toBeLessThanOrEqual(KIT_CHILD_TIMEOUT_MS);
      expect(JSON.stringify(r)).not.toContain("an output line");
      expect(existsSync(marker), "the main child never started").toBe(false);
      expect(message(failedEntry(r))).toMatch(
        /^ledger child shard 2 kit-run-crashed: code none, signal none, status 3, \d+ ms of a \d+ ms cap$/u,
      );
    },
    HEAVY,
  );

  it(
    "names a shard child past an injected short cap, ends the other, and starts no main child",
    async () => {
      const marker = join(tempDir(), "main-started");
      const root = tree(
        kitText({ scenarios: { h1: HANGS, h2: HANGS }, shards: [["h1"], ["h2"]], marker }),
      );
      const r = await withWorkers(3, () => run(root, { cap: 1_500 }));
      expect(r).toMatchObject({ status: "fail", reason: "kit-run-crashed" });
      expect(r.cause).toMatchObject({ code: "ETIMEDOUT", signal: "SIGTERM", status: null });
      expect(r.cause.child).toMatch(/^shard [12]$/u);
      expect(r.cause.cap).toBeLessThanOrEqual(1_500);
      expect(r.cause.ms).toBeGreaterThanOrEqual(r.cause.cap);
      expect(existsSync(marker), "the main child never started").toBe(false);
      expect(message(failedEntry(r))).toMatch(
        /^ledger child shard [12] kit-run-crashed: code ETIMEDOUT, signal SIGTERM, status none, \d+ ms of a \d+ ms cap$/u,
      );
    },
    HEAVY,
  );

  it(
    "fails S2 on a forbidden module loaded only in a shard child, as the one-child run does",
    async () => {
      const root = tree(
        kitText({
          scenarios: { a: PASSES, t: "return [{ name: 'held', holds: await touch() }];" },
          shards: [["t"]],
        }),
      );
      // One declared shard is fewer than two children at once, so it also runs in one child.
      expect((await withWorkers(3, () => run(root))).children.map((c) => c.child)).toEqual([
        "main",
      ]);
      const two = tree(
        kitText({
          scenarios: {
            a: PASSES,
            b: PASSES,
            t: "return [{ name: 'held', holds: await touch() }];",
          },
          shards: [["t"], ["b"]],
        }),
      );
      const sharded = await withWorkers(3, () => run(two));
      expect(sharded.report.stages.S2.details).toContainEqual({
        name: "s2.module-load",
        outcome: "failed",
        reason: "kernel-module-loaded",
      });
      expect(sharded.report.stages.S2.outcome).toBe("failed");
      const one = await run(two, { unsharded: true });
      expect(sharded.report.stages.S2).toEqual(one.report.stages.S2);
    },
    HEAVY,
  );

  it(
    "never runs more children at once than 3, w or the declared shards, and with w = 1 runs one child",
    async () => {
      const four = tree(
        kitText({
          scenarios: { a: PASSES, b: PASSES, c: PASSES, d: PASSES },
          shards: [["a"], ["b"], ["c"], ["d"]],
        }),
      );
      const cases = [
        [8, 4, MAX_KIT_CHILDREN],
        [2, 4, 2],
      ];
      for (const [w, declared, bound] of cases) {
        const r = await withWorkers(w, () => run(four));
        const shards = r.children.filter((c) => c.child !== "main");
        expect(shards.length, `w ${w}`).toBe(declared);
        expect(peak(shards), `w ${w}`).toBe(bound);
        const main = r.children.find((c) => c.child === "main");
        expect(
          shards.every((c) => c.to <= main.from),
          `w ${w}`,
        ).toBe(true);
      }
      const single = await withWorkers(1, () => run(four));
      expect(single.children.map((c) => c.child)).toEqual(["main"]);
      expect(single.report.summary.status).toBe(
        (await withWorkers(8, () => run(four))).report.summary.status,
      );
    },
    HEAVY,
  );

  it(
    "runs a kit with no declaration, or with shards it cannot read as a literal, in one child, its result unchanged",
    async () => {
      const root = tree(kitText({ scenarios: { a: PASSES } }));
      expect(declaredShards(join(root, WHERE))).toBe(0);
      const r = await withWorkers(3, () => run(root));
      expect(Object.keys(r).sort()).toEqual(["report", "status"]);
      expect(r.report.stages.S3.details.map((d) => d.name)).toContain("a");
      const computed = join(tempDir(), "kit.ts");
      writeFileSync(
        computed,
        'const SHARDS = [["a"], ["b"]];\nexport const kit = { part: "p", shards: SHARDS };\n',
      );
      expect(declaredShards(computed)).toBe(0);
    },
    HEAVY,
  );
});
