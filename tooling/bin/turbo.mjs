#!/usr/bin/env node
// Runs the workspace's pinned Turborepo with its writes kept inside the checkout and no telemetry.
// Tasks run on the Node binary that runs this wrapper and on the verified pnpm (.toolchain/pnpm).
// HENIOCHOS_NODE_VERSION, a turbo globalEnv, keys the cache by that exact Node version, so one
// line's results never stand in for another's (REQ-PLAT-100).
// Every run is bounded (ADR-155): the wrapper adds `--concurrency` unless the caller set one, and
// gives each test task's vitest its worker count in VITEST_MAX_WORKERS, a turbo pass-through
// variable, so the bound keys no cache. A run of vitest tasks only also gets an ample default test and
// hook timeout as pass-through arguments, which turbo hands to the named tasks and never to their
// dependencies (ADR-197; T34a's rule: no load-sensitive limit in a test that is not about it).
import { spawnSync } from "node:child_process";
import { readFileSync, realpathSync } from "node:fs";
import { availableParallelism } from "node:os";
import { delimiter, dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..", "..");
/** turbo 2.11's subcommands other than `run` (`turbo --help`). Any other first word is a task, which turbo runs as `run`. */
const NOT_RUN = new Set([
  "bin",
  "completion",
  "daemon",
  "devtools",
  "docs",
  "exec",
  "g",
  "gen",
  "generate",
  "get-mfe-port",
  "help",
  "hook",
  "info",
  "link",
  "login",
  "logout",
  "ls",
  "prune",
  "query",
  "setup",
  "telemetry",
  "unlink",
  "watch",
]);

/** A concurrency as turbo 2.11 resolves it: an integer of at least 1, or a percentage of the logical CPUs, floored and at least 1. Null where turbo refuses the value. */
export function resolveConcurrency(value, parallelism = availableParallelism()) {
  const s = String(value);
  if (/^\d+$/.test(s)) {
    return Number(s) >= 1 ? Number(s) : null;
  }
  const pct = /^(\d+(?:\.\d+)?)%$/.exec(s);
  return pct && Number(pct[1]) > 0
    ? Math.max(1, Math.floor((parallelism * Number(pct[1])) / 100))
    : null;
}

/**
 * The bound of c concurrent tasks with w vitest workers each. A caller's c and w win. A missing factor is
 * derived so that each task's vitest main process and its workers fit the logical CPUs, c × (w + 1) ≤ P,
 * with c = ⌊√P⌋ when the caller set neither. Each factor is at least 1.
 */
export function chooseBound({
  concurrency = null,
  workers = null,
  parallelism = availableParallelism(),
} = {}) {
  const c =
    concurrency ??
    Math.max(1, Math.floor(workers ? parallelism / (workers + 1) : Math.sqrt(parallelism)));
  return { concurrency: c, workers: workers ?? Math.max(1, Math.floor(parallelism / c) - 1) };
}

/** The vitest tasks a run may name; a run naming any other task gets no timeout arguments, which would reach that task too. */
const VITEST_TASKS = new Set(["test", "test:tooling"]);
/** turbo 2.11's `run` flags that take a separate value, so the word after one is not a task. */
const VALUE_FLAGS = new Set([
  "--filter",
  "-F",
  "--concurrency",
  "--cache-dir",
  "--cache",
  "--output-logs",
  "--log-order",
  "--log-prefix",
  "--env-mode",
  "--profile",
  "--anon-profile",
  "--cache-workers",
  "--remote-cache-timeout",
  "--ui",
]);
/** The default per-test and per-hook timeout of every vitest task the wrapper runs (ADR-197): tooling's own config value (tooling/vitest.config.mjs). */
export const TEST_TIMEOUT_MS = 120_000;

/** The tasks a run names (before any `--`): its words that are neither flags nor a flag's separate value, without `run`. */
export function namedTasks(head) {
  const out = [];
  for (let i = 0; i < head.length; i++) {
    if (head[i].startsWith("-")) {
      if (!head[i].includes("=") && VALUE_FLAGS.has(head[i])) {
        i += 1;
      }
      continue;
    }
    out.push(head[i]);
  }
  return out[0] === "run" ? out.slice(1) : out;
}
/**
 * The timeout arguments a run's pass-through gains: `--testTimeout` and `--hookTimeout` at TEST_TIMEOUT_MS,
 * each unless the caller passed it (camel or kebab case), and none unless every named task is a vitest task.
 */
export function timeoutArgs(head, tail) {
  const tasks = namedTasks(head);
  if (tasks.length === 0 || !tasks.every((t) => VITEST_TASKS.has(t.slice(t.indexOf("#") + 1)))) {
    return [];
  }
  const given = (name) =>
    tail.some((a) =>
      new RegExp(
        `^--(?:${name}|${name.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`)})(?:=|$)`,
      ).test(a),
    );
  return ["testTimeout", "hookTimeout"]
    .filter((n) => !given(n))
    .map((n) => `--${n}=${TEST_TIMEOUT_MS}`);
}

const readTurboConfig = () => JSON.parse(readFileSync(join(root, "turbo.json"), "utf8"));

/**
 * One invocation's turbo arguments and the variables it adds, or `{ refused }`. A run gets
 * `--concurrency=<c>` before any `--` unless the caller set its concurrency by flag, TURBO_CONCURRENCY or
 * turbo.json, in turbo's precedence. VITEST_MAX_WORKERS is the caller's positive integer or the derived
 * count, and HENIOCHOS_TEST_BOUND records the caller's values for the guard (tooling/test/test-bound.test.mjs).
 * A run of vitest tasks gets `timeoutArgs` after the caller's own pass-through arguments.
 */
export function boundInvocation(
  argv,
  { env = process.env, config = readTurboConfig(), parallelism = availableParallelism() } = {},
) {
  const end = argv.includes("--") ? argv.indexOf("--") : argv.length;
  const head = argv.slice(0, end);
  const word = head.find((a) => !a.startsWith("-"));
  if (word === undefined || NOT_RUN.has(word)) {
    return { args: argv, env: {} };
  }
  if (head.some((a) => /^--parallel(=|$)/.test(a))) {
    return { refused: "--parallel runs every task at once and turbo then ignores --concurrency" };
  }
  const at = head.findIndex((a) => /^--concurrency(=|$)/.test(a));
  const raw =
    at >= 0
      ? head[at].includes("=")
        ? head[at].slice("--concurrency=".length)
        : (head[at + 1] ?? "")
      : env.TURBO_CONCURRENCY || (config.concurrency ?? config.global?.concurrency);
  const concurrency = raw === undefined ? null : resolveConcurrency(raw, parallelism);
  if (raw !== undefined && concurrency === null) {
    return { refused: "the caller's concurrency is not one turbo resolves" };
  }
  const workers =
    /^\d+$/.test(env.VITEST_MAX_WORKERS ?? "") && Number(env.VITEST_MAX_WORKERS) >= 1
      ? Number(env.VITEST_MAX_WORKERS)
      : null;
  const bound = chooseBound({ concurrency, workers, parallelism });
  const tail = argv.slice(end + 1);
  const timeouts = timeoutArgs(head, tail);
  const bounded = raw === undefined ? [...head, `--concurrency=${bound.concurrency}`] : head;
  const args =
    timeouts.length || end < argv.length ? [...bounded, "--", ...tail, ...timeouts] : bounded;
  return {
    args,
    env: {
      VITEST_MAX_WORKERS: String(bound.workers),
      HENIOCHOS_TEST_BOUND: JSON.stringify({ concurrency, workers }),
    },
  };
}

// Real paths on both sides: a checkout under a symlinked directory (macOS /var, /tmp) still runs.
if (process.argv[1] && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const invocation = boundInvocation(process.argv.slice(2));
  if (invocation.refused) {
    console.error(`turbo.mjs: refused: ${invocation.refused} (ADR-155)`);
    process.exit(2);
  }
  const env = {
    ...process.env,
    ...invocation.env,
    PATH: [
      dirname(process.execPath),
      join(root, ".toolchain", "pnpm", "bin"),
      process.env.PATH ?? "",
    ].join(delimiter),
    HENIOCHOS_NODE_VERSION: process.version,
    TURBO_TELEMETRY_DISABLED: "1",
    TURBO_TELEMETRY_MESSAGE_DISABLED: "1",
    TURBO_NO_UPDATE_NOTIFIER: "1",
    DO_NOT_TRACK: "1",
    TURBO_CONFIG_DIR_PATH: join(root, ".turbo", "config"),
    VERCEL_CONFIG_DIR_PATH: join(root, ".turbo", "config"),
  };
  const r = spawnSync(join(root, "node_modules", ".bin", "turbo"), invocation.args, {
    cwd: root,
    env,
    stdio: "inherit",
  });
  process.exit(r.status ?? 1);
}
