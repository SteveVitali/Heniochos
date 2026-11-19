// T37a (ADR-155): the test harness's bound. Every turbo run gets a task concurrency, each test task's
// vitest a worker count through VITEST_MAX_WORKERS, a pass-through variable that keys no cache, and
// every member's `test` script stays exactly `vitest run`.
import { chmodSync, readFileSync } from "node:fs";
import { availableParallelism } from "node:os";
import { basename, join } from "node:path";
import { describe, expect, it } from "vitest";
import {
  TEST_TIMEOUT_MS,
  boundInvocation,
  chooseBound,
  namedTasks,
  resolveConcurrency,
  timeoutArgs,
} from "../bin/turbo.mjs";
import { REPO_ROOT, readJson, run } from "../lib/common.mjs";
import { listMembers } from "../lib/workspace.mjs";
import { tempDir, writeTree } from "./helpers.mjs";

const P = 12;
const invoke = (argv, env = {}, config = {}) =>
  boundInvocation(argv, { env, config, parallelism: P });
const record = (concurrency, workers) => JSON.stringify({ concurrency, workers });
/** The timeout arguments a run of vitest tasks gains (ADR-197). */
const T = [`--testTimeout=${TEST_TIMEOUT_MS}`, `--hookTimeout=${TEST_TIMEOUT_MS}`];

describe("the test harness bound (ADR-155)", () => {
  it("bounds every run, before any `--`, and leaves turbo's other subcommands alone", () => {
    expect(invoke(["run", "test", "test:tooling"])).toEqual({
      args: ["run", "test", "test:tooling", "--concurrency=3", "--", ...T],
      env: { VITEST_MAX_WORKERS: "3", HENIOCHOS_TEST_BOUND: record(null, null) },
    });
    expect(invoke(["run", "test", "--", "--concurrency=9"]).args).toEqual([
      "run",
      "test",
      "--concurrency=3",
      "--",
      "--concurrency=9",
      ...T,
    ]);
    expect(invoke(["test"]).args).toEqual(["test", "--concurrency=3", "--", ...T]); // turbo's implicit run
    expect(invoke(["run", "build"]).args).toEqual(["run", "build", "--concurrency=3"]);
    for (const argv of [["ls"], ["query", "x"], ["watch", "test"], ["--version"], []]) {
      expect(invoke(argv)).toEqual({ args: argv, env: {} });
    }
  });

  it("lets a caller's concurrency win, by flag, TURBO_CONCURRENCY or turbo.json in turbo's precedence, and derives the workers from it", () => {
    const cases = [
      [["run", "test", "--concurrency=2"], {}, {}, 2],
      [["run", "test", "--concurrency", "50%"], {}, {}, 6],
      [["run", "test"], { TURBO_CONCURRENCY: "4" }, {}, 4],
      [["run", "test"], {}, { concurrency: "25%" }, 3],
      [["run", "test"], {}, { global: { concurrency: "1" } }, 1],
      [["run", "test", "--concurrency=2"], { TURBO_CONCURRENCY: "4" }, { concurrency: "6" }, 2],
      [["run", "test"], { TURBO_CONCURRENCY: "4" }, { concurrency: "6" }, 4],
      [["run", "test", "--concurrency=20"], {}, {}, 20],
    ];
    for (const [argv, env, config, c] of cases) {
      expect(invoke(argv, env, config)).toEqual({
        args: [...argv, "--", ...T],
        env: {
          VITEST_MAX_WORKERS: String(Math.max(1, Math.floor(P / c) - 1)),
          HENIOCHOS_TEST_BOUND: record(c, null),
        },
      });
    }
    expect(invoke(["run", "test"], { TURBO_CONCURRENCY: "" }).args).toContain("--concurrency=3"); // turbo reads an empty value as unset
  });

  it("lets a caller's positive-integer VITEST_MAX_WORKERS win, and derives the concurrency from it", () => {
    expect(invoke(["run", "test"], { VITEST_MAX_WORKERS: "2" })).toEqual({
      args: ["run", "test", "--concurrency=4", "--", ...T],
      env: { VITEST_MAX_WORKERS: "2", HENIOCHOS_TEST_BOUND: record(null, 2) },
    });
    expect(invoke(["run", "test", "--concurrency=1"], { VITEST_MAX_WORKERS: "1" }).env).toEqual({
      VITEST_MAX_WORKERS: "1",
      HENIOCHOS_TEST_BOUND: record(1, 1),
    });
    for (const v of ["0", "-1", "1.5", "50%", "abc", ""]) {
      expect(invoke(["run", "test"], { VITEST_MAX_WORKERS: v }).env.VITEST_MAX_WORKERS).toBe("3");
    }
  });

  it("refuses `--parallel`, which makes turbo ignore the bound, and a concurrency turbo would refuse", () => {
    expect(invoke(["run", "test", "--parallel"]).refused).toMatch(/--parallel/);
    for (const [argv, env] of [
      [["run", "test", "--concurrency=abc"], {}],
      [["run", "test", "--concurrency"], {}],
      [["run", "test"], { TURBO_CONCURRENCY: "0" }],
    ]) {
      expect(invoke(argv, env).refused).toBeTruthy();
    }
  });

  it("starts turbo with the bound, and never under `--parallel`", () => {
    // The wrapper copied over a stand-in turbo that echoes its arguments and the worker count.
    const dir = writeTree(tempDir(), {
      "turbo.json": {},
      "tooling/bin/turbo.mjs": readFileSync(join(REPO_ROOT, "tooling", "bin", "turbo.mjs"), "utf8"),
      "node_modules/.bin/turbo": '#!/bin/sh\necho "$*|$VITEST_MAX_WORKERS"\n',
    });
    chmodSync(join(dir, "node_modules", ".bin", "turbo"), 0o755);
    const wrapper = (...args) =>
      run(process.execPath, [join(dir, "tooling", "bin", "turbo.mjs"), ...args], {
        env: { PATH: process.env.PATH },
      });
    const { concurrency, workers } = chooseBound({ parallelism: availableParallelism() });
    expect(wrapper("run", "test", "--", "-x")).toMatchObject({
      status: 0,
      stdout: `run test --concurrency=${concurrency} -- -x ${T.join(" ")}|${workers}\n`,
    });
    expect(wrapper("run", "build")).toMatchObject({
      status: 0,
      stdout: `run build --concurrency=${concurrency}|${workers}\n`,
    });
    expect(wrapper("run", "test", "--parallel")).toMatchObject({
      status: 2,
      stdout: "",
      stderr: expect.stringContaining("refused"),
    });
  });

  it("resolves a concurrency as turbo 2.11.10 did on 12 logical CPUs", () => {
    // Observed from turbo's own persistent-task refusal, which names the resolved value (runs/T37a.md).
    for (const [value, c] of [
      ["2", 2],
      ["1%", 1],
      ["10%", 1],
      ["15%", 1],
      ["16.7%", 2],
      ["20%", 2],
      ["24%", 2],
      ["0", null],
      ["-2", null],
      ["1.5", null],
      ["abc", null],
      ["0%", null],
    ]) {
      expect([value, resolveConcurrency(value, P)]).toEqual([value, c]);
    }
  });

  it("keeps each factor at least 1 and the derived product within the logical CPUs", () => {
    for (let p = 1; p <= 64; p++) {
      const d = chooseBound({ parallelism: p });
      expect(
        d.concurrency >= 1 &&
          d.workers >= 1 &&
          d.concurrency * d.workers <= p &&
          (p === 1 || d.concurrency * (d.workers + 1) <= p),
      ).toBe(true);
      for (let x = 1; x <= p; x++) {
        const byC = chooseBound({ concurrency: x, parallelism: p });
        const byW = chooseBound({ workers: x, parallelism: p });
        expect(
          byC.workers >= 1 &&
            byC.concurrency * byC.workers <= p &&
            byW.concurrency >= 1 &&
            byW.concurrency * byW.workers <= p,
        ).toBe(true);
      }
    }
    expect(chooseBound({ concurrency: 1, parallelism: P }).workers).toBe(P - 1); // vitest's own default when one task runs
  });

  it("under turbo, gives this test process the worker count the wrapper chose", () => {
    // The matrix.test.mjs pattern: only a run through the wrapper sets TURBO_HASH.
    if (!process.env.TURBO_HASH) {
      return;
    }
    expect(process.env.VITEST_MAX_WORKERS).toMatch(/^[1-9]\d*$/);
    expect(process.env.VITEST_MAX_WORKERS).toBe(
      String(
        chooseBound({
          ...JSON.parse(process.env.HENIOCHOS_TEST_BOUND),
          parallelism: availableParallelism(),
        }).workers,
      ),
    );
  });

  it("passes the bound through without keying turbo's cache, which the Node version still keys", () => {
    const turbo = readJson(join(REPO_ROOT, "turbo.json"));
    expect(turbo.globalPassThroughEnv).toEqual(
      expect.arrayContaining(["VITEST_MAX_WORKERS", "HENIOCHOS_TEST_BOUND"]),
    );
    const keyed = [...turbo.globalEnv, ...Object.values(turbo.tasks).flatMap((t) => t.env ?? [])];
    expect(keyed).toContain("HENIOCHOS_NODE_VERSION");
    expect(keyed.filter((v) => v === "VITEST_MAX_WORKERS" || v === "HENIOCHOS_TEST_BOUND")).toEqual(
      [],
    );
  });

  it("gives a run of vitest tasks an ample default test and hook timeout, and leaves every other task alone (ADR-197)", () => {
    expect(
      namedTasks(["run", "test", "--filter", "@heniochos/x", "test:tooling", "--concurrency=2"]),
    ).toEqual(["test", "test:tooling"]);
    for (const argv of [
      ["run", "test"],
      ["run", "test", "test:tooling"],
      ["run", "@heniochos/context#test", "//#test:tooling"],
      ["test:tooling", "--filter", "x"],
    ]) {
      expect(timeoutArgs(argv, []), argv.join(" ")).toEqual(T);
    }
    // A non-test task, alone or beside a test task, would receive the pass-through too: no timeout is added.
    for (const argv of [
      ["run", "build"],
      ["run", "typecheck"],
      ["run", "build", "test"],
      ["run", "test", "lint"],
      ["run"],
      ["run", "--filter", "test"],
    ]) {
      expect(timeoutArgs(argv, []), argv.join(" ")).toEqual([]);
    }
    expect(invoke(["run", "typecheck"]).args).toEqual(["run", "typecheck", "--concurrency=3"]);
    expect(invoke(["run", "build", "test"]).args).toEqual([
      "run",
      "build",
      "test",
      "--concurrency=3",
    ]);
    // The default equals tooling's own config, so test:tooling runs at the value its config states.
    const config = readFileSync(join(REPO_ROOT, "tooling", "vitest.config.mjs"), "utf8");
    expect(config).toMatch(
      new RegExp(`testTimeout: ${TEST_TIMEOUT_MS.toLocaleString("en-US").replace(",", "_")},`),
    );
    expect(config).toMatch(
      new RegExp(`hookTimeout: ${TEST_TIMEOUT_MS.toLocaleString("en-US").replace(",", "_")},`),
    );
  });

  it("lets a caller's own timeout win, in either spelling and either form", () => {
    expect(invoke(["run", "test", "--", "--testTimeout=9000"]).args).toEqual([
      "run",
      "test",
      "--concurrency=3",
      "--",
      "--testTimeout=9000",
      T[1],
    ]);
    expect(timeoutArgs(["run", "test"], ["--hook-timeout", "500"])).toEqual([T[0]]);
    expect(timeoutArgs(["run", "test"], ["--test-timeout=1", "--hookTimeout=2"])).toEqual([]);
    expect(timeoutArgs(["run", "test"], ["--testTimeoutX=1"])).toEqual(T);
  });

  it("is honoured by vitest, and a test's own bound still wins", () => {
    // Two synthetic files run by the workspace's vitest from a temp root (globals, no config): a slow test with
    // no bound of its own, one with a short bound of its own, and a slow beforeAll hook.
    const dir = writeTree(tempDir(), {
      "a.test.mjs":
        'const nap = (ms) => new Promise((r) => setTimeout(r, ms));\nit("slow", () => nap(400));\nit("own bound", () => nap(400), 100);\n',
      "b.test.mjs":
        'beforeAll(() => new Promise((r) => setTimeout(r, 400)));\nit("after a slow hook", () => {});\n',
    });
    const vitest = (...flags) => {
      const report = join(dir, `report-${flags.join("").length}.json`);
      run(
        process.execPath,
        [
          join(REPO_ROOT, "node_modules", "vitest", "vitest.mjs"),
          "run",
          "--root",
          dir,
          "--globals",
          "--reporter=json",
          `--outputFile=${report}`,
          ...flags,
        ],
        { cwd: dir, env: { PATH: process.env.PATH } },
      );
      const json = readJson(report);
      return Object.fromEntries(
        json.testResults.flatMap((f) => [
          [basename(f.name), f.status],
          ...f.assertionResults.map((a) => [a.title, a.status]),
        ]),
      );
    };
    // The wrapper's arguments: the slow test and the slow hook pass; the test's own 100 ms bound still fails it.
    expect(vitest(...T)).toMatchObject({
      slow: "passed",
      "own bound": "failed",
      "b.test.mjs": "passed",
      "after a slow hook": "passed",
    });
    // A short value is honoured as well: the same test and hook fail by it.
    expect(vitest("--testTimeout=200", "--hookTimeout=200")).toMatchObject({
      slow: "failed",
      "own bound": "failed",
      "b.test.mjs": "failed",
    });
  });

  it("keeps every member's `test` script exactly `vitest run`", () => {
    const members = listMembers(REPO_ROOT);
    expect(members.length).toBeGreaterThan(0);
    for (const m of members) {
      expect([m.rel, m.manifest.scripts?.test]).toEqual([m.rel, "vitest run"]);
    }
  });
});
