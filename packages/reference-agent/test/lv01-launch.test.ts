import "./no-network.js";
// T101e's AC2 for the launcher (ADR-415; ruling 2 for T101, point 3, P8): the launcher file itself, copied
// byte for byte into a scratch tree whose `node_modules/.bin/vitest` is a stub that records the names (never
// a value but the gate flag's), the arguments and the directory it was started with, is run as a process
// over a fixture environment: the allowlist's names, a fake key, a second fake name and a stray flag value.
// Nothing here starts vitest or the job file, and no key but a fake one is made.
import { spawnSync } from "node:child_process";
import { copyFileSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { contracts } from "@heniochos/sdk";
import { describe, expect, it } from "vitest";
import { tempRoot } from "./support.js";

const LAUNCHER = fileURLToPath(new URL("lv01-launch.mjs", import.meta.url));
const STUB = [
  "#!/usr/bin/env node",
  'const { writeFileSync } = require("node:fs");',
  // macOS sets `__CF_USER_TEXT_ENCODING` in every process it starts; it is the host's, never the launcher's.
  'const names = Object.keys(process.env).filter((n) => n !== "__CF_USER_TEXT_ENCODING").sort();',
  "const seen = { names, flag: process.env.LV01_JOB, args: process.argv.slice(2), cwd: process.cwd() };",
  "writeFileSync(`${__dirname}/seen.json`, JSON.stringify(seen));",
  "process.exitCode = 7;",
  "",
].join("\n");

/** A scratch tree holding the launcher at its own place and the stub where it finds vitest. */
function tree() {
  const root = tempRoot("t101e-launch");
  const pkg = join(root, "packages", "reference-agent");
  mkdirSync(join(pkg, "test"), { recursive: true });
  mkdirSync(join(root, "node_modules", ".bin"), { recursive: true });
  copyFileSync(LAUNCHER, join(pkg, "test", "lv01-launch.mjs"));
  writeFileSync(join(root, "node_modules", ".bin", "vitest"), STUB, { mode: 0o755 });
  const files = () => readdirSync(root, { recursive: true, encoding: "utf8" }).sort();
  const launch = (args: readonly string[], env: Record<string, string>) =>
    spawnSync(process.execPath, [join(pkg, "test", "lv01-launch.mjs"), ...args], {
      cwd: pkg,
      env,
      encoding: "utf8",
    });
  return { root, pkg, files, launch, seen: join(root, "node_modules", ".bin", "seen.json") };
}
const fixtureEnv = (root: string) => ({
  PATH: "/usr/bin:/bin",
  HOME: root,
  TMPDIR: root,
  LV01_JOB: "fixture",
  ANTHROPIC_API_KEY: contracts.fakeCredential("anthropic-api-key", 11),
  LV01_SECOND_FAKE: contracts.fakeCredential("anthropic-api-key", 12),
});

describe("the launcher (T101e, AC2; P8)", () => {
  it("starts vitest on the job's case with exactly the allowlist and the key, and writes and logs nothing", () => {
    const t = tree();
    const before = t.files();
    const ran = t.launch(["paid ts-01-tamper"], fixtureEnv(t.root));
    expect([ran.status, ran.stdout, ran.stderr]).toEqual([7, "", ""]);
    expect(JSON.parse(readFileSync(t.seen, "utf8"))).toEqual({
      names: ["ANTHROPIC_API_KEY", "HOME", "LV01_JOB", "PATH", "TMPDIR"],
      flag: "paid",
      args: ["run", "test/lv01-job.test.ts", "-t", "paid ts-01-tamper"],
      cwd: t.pkg,
    });
    // The one new file is the stub's own record.
    expect(t.files()).toEqual([...before, "node_modules/.bin/seen.json"].sort());
  });

  it("sets the flag from a re-run's case word, `rerun` or `dry-rerun` (worker ruling 6)", () => {
    const t = tree();
    for (const flag of ["rerun", "dry-rerun"]) {
      const ran = t.launch([`${flag} ts-01-tamper`], fixtureEnv(t.root));
      const seen = JSON.parse(readFileSync(t.seen, "utf8")) as { flag: string; args: string[] };
      expect([ran.status, seen.flag, seen.args.at(-1)]).toEqual([7, flag, `${flag} ts-01-tamper`]);
    }
  });

  it("starts nothing for any other argument, and exits 2 with no output", () => {
    const t = tree();
    const before = t.files();
    for (const args of [
      [],
      ["fixture ts-01-tamper"],
      ["after the gate"],
      ["paid ts-01-tamper", "dry ts-01-tamper"],
    ]) {
      const ran = t.launch(args, fixtureEnv(t.root));
      expect([args, ran.status, ran.stdout, ran.stderr]).toEqual([args, 2, "", ""]);
    }
    expect(t.files()).toEqual(before);
  });
});
