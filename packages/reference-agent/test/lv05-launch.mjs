// T104h's launcher (ADR-452), in ADR-415's form (T103h's `lv02-launch.mjs`). The one paid command, one
// job per invocation, from `packages/reference-agent`, run with `TMPDIR` at the root the four jobs share, is
//   node --env-file=<main checkout>/.env test/lv05-launch.mjs "<job case>"
// where `<job case>` is `paid <job>`, `dry <job>`, `rerun <job>` or `dry-rerun <job>`, `<job>` one of
// LV-05's four (`j1`, `j2`, `j3`, `j4`; `lv05-job.test.ts`' cases; a re-run is drawn from LV-05's RERUN
// allowance on a coordinator ruling). It starts one child, `<worktree>/node_modules/.bin/vitest run
// test/lv05-job.test.ts -t "<job case>"`, with an explicit environment: the job's allowlist (PATH, a
// scratch HOME and TMPDIR, the gate flag the case's first word names and, for j2 to j4 only, the
// substitute registry path a coordinator named at `PAID-GO-2 T104h`, `LV05_REGISTRY_PATH`) and
// `ANTHROPIC_API_KEY`, and no other name. It writes nothing, logs nothing, and exits with the child's
// status (2, starting nothing, for any other argument).
import { spawn } from "node:child_process";
import { realpathSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname } from "node:path";
import { fileURLToPath } from "node:url";

export const FLAG = "LV05_JOB";
export const KEY = "ANTHROPIC_API_KEY";
export const REGISTRY = "LV05_REGISTRY_PATH";
const CASE = /^(paid|dry|rerun|dry-rerun) (j1|j2|j3|j4)$/u;
const PACKAGE = fileURLToPath(new URL("..", import.meta.url));
const VITEST = fileURLToPath(new URL("../../../node_modules/.bin/vitest", import.meta.url));

/** The child's program, arguments and environment for job case `name` over `env`; none for another name. */
export function child(name, env) {
  const m = CASE.exec(name ?? "");
  if (!m) {
    return undefined;
  }
  const scratch = realpathSync(tmpdir());
  const PATH = `${dirname(process.execPath)}:/usr/bin:/bin`;
  const path = m[2] !== "j1" && env[REGISTRY] !== undefined ? { [REGISTRY]: env[REGISTRY] } : {};
  const allowed = { PATH, HOME: scratch, TMPDIR: scratch, [FLAG]: m[1], ...path };
  return {
    command: VITEST,
    args: ["run", "test/lv05-job.test.ts", "-t", name],
    env: env[KEY] === undefined ? allowed : { ...allowed, [KEY]: env[KEY] },
  };
}

const main = process.argv[1] && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url);
if (main) {
  const made = process.argv.length === 3 ? child(process.argv[2], process.env) : undefined;
  if (made === undefined) {
    process.exitCode = 2;
  } else {
    const job = spawn(made.command, made.args, { cwd: PACKAGE, env: made.env, stdio: "inherit" });
    job.on("exit", (code) => {
      process.exitCode = code ?? 1;
    });
  }
}
