import "./no-network.js";
// T105i's AC2 for the launcher (ADR-468; T104h's form, `lv05-launch.test.ts`): the launcher file itself,
// copied byte for byte into a scratch tree whose `node_modules/.bin/vitest` is a stub that records the names
// (never a value but the gate flag's), the arguments and the directory it was started with, is run as a
// process over a fixture environment: the allowlist's names, a fake key, a second fake name and a stray flag
// value. Nothing here starts vitest or the job file, and no key but a fake one is made.
import { spawnSync } from "node:child_process";
import { copyFileSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { contracts } from "@heniochos/sdk";
import { describe, expect, it } from "vitest";
import { tempRoot } from "./support.js";

const LAUNCHER = fileURLToPath(new URL("lv10-launch.mjs", import.meta.url));
const STUB = [
  "#!/usr/bin/env node",
  'const { writeFileSync } = require("node:fs");',
  // macOS sets `__CF_USER_TEXT_ENCODING` in every process it starts; it is the host's, never the launcher's.
  'const names = Object.keys(process.env).filter((n) => n !== "__CF_USER_TEXT_ENCODING").sort();',
  "const seen = { names, flag: process.env.LV10_JOB, args: process.argv.slice(2), cwd: process.cwd() };",
  "writeFileSync(`${__dirname}/seen.json`, JSON.stringify(seen));",
  "process.exitCode = 7;",
  "",
].join("\n");

/** A scratch tree holding the launcher at its own place and the stub where it finds vitest. */
function tree() {
  const root = tempRoot("t105i-launch");
  const pkg = join(root, "packages", "reference-agent");
  const bin = join(root, "node_modules", ".bin");
  mkdirSync(join(pkg, "test"), { recursive: true });
  mkdirSync(bin, { recursive: true });
  copyFileSync(LAUNCHER, join(pkg, "test", "lv10-launch.mjs"));
  writeFileSync(join(bin, "vitest"), STUB, { mode: 0o755 });
  const [key, second] = [221, 222].map((n) => contracts.fakeCredential("anthropic-api-key", n));
  const env = {
    ...{ PATH: "/usr/bin:/bin", HOME: root, TMPDIR: root, LV10_JOB: "fixture" },
    ...{ ANTHROPIC_API_KEY: key, LV10_SECOND_FAKE: second, LV05_JOB: "paid" },
  };
  return {
    pkg,
    files: () => readdirSync(root, { recursive: true, encoding: "utf8" }).sort(),
    launch: (args: readonly string[]) =>
      spawnSync(process.execPath, [join(pkg, "test", "lv10-launch.mjs"), ...args], {
        ...{ cwd: pkg, env, encoding: "utf8" },
      }),
    seen: () => JSON.parse(readFileSync(join(bin, "seen.json"), "utf8")) as object,
  };
}
const JOBS = ["step", "guards", "token", "cost", "wall", "c10b", "cancel"];

describe("LV-10's launcher (T105i, AC2)", () => {
  it("starts vitest on each job case with exactly the allowlist and the key, and writes and logs nothing", () => {
    const t = tree();
    const before = t.files();
    for (const flag of ["paid", "dry", "rerun", "dry-rerun"]) {
      for (const job of JOBS) {
        const ran = t.launch([`${flag} ${job}`]);
        expect([ran.status, ran.stdout, ran.stderr, t.seen()]).toEqual([
          ...[7, "", ""],
          {
            names: ["ANTHROPIC_API_KEY", "HOME", "LV10_JOB", "PATH", "TMPDIR"],
            flag,
            args: ["run", "test/lv10-job.test.ts", "-t", `${flag} ${job}`],
            cwd: t.pkg,
          },
        ]);
      }
    }
    // The one new file is the stub's own record.
    expect(t.files()).toEqual([...before, "node_modules/.bin/seen.json"].sort());
  });

  it("starts nothing for any other argument, and exits 2 with no output", () => {
    const t = tree();
    const before = t.files();
    const others = [
      "fixture step",
      "fixture claims",
      "paid wal",
      "paid step guards",
      "reread step",
    ];
    for (const args of [[], ...others.map((x) => [x]), ["paid step", "dry step"]]) {
      const ran = t.launch(args);
      expect([args, ran.status, ran.stdout, ran.stderr]).toEqual([args, 2, "", ""]);
    }
    expect(t.files()).toEqual(before);
  });
});
