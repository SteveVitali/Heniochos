import "./no-network.js";
// T104h's AC2 for the launcher (ADR-452; T103h's form, `lv02-launch.test.ts`): the launcher file itself,
// copied byte for byte into a scratch tree whose `node_modules/.bin/vitest` is a stub that records the
// names (never a value but the gate flag's and the registry path's), the arguments and the directory it
// was started with, is run as a process over a fixture environment: the allowlist's names, a fake key, a
// second fake name, a stray flag value and a substitute registry path. Nothing here starts vitest or the
// job file, and no key but a fake one is made.
import { spawnSync } from "node:child_process";
import { copyFileSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { contracts } from "@heniochos/sdk";
import { describe, expect, it } from "vitest";
import { KEY as FIXTURE_KEY } from "./composed-world.js";
import { tempRoot } from "./support.js";

const LAUNCHER = fileURLToPath(new URL("lv05-launch.mjs", import.meta.url));
const STUB = [
  "#!/usr/bin/env node",
  'const { writeFileSync } = require("node:fs");',
  // macOS sets `__CF_USER_TEXT_ENCODING` in every process it starts; it is the host's, never the launcher's.
  'const names = Object.keys(process.env).filter((n) => n !== "__CF_USER_TEXT_ENCODING").sort();',
  "const { LV05_JOB: flag, LV05_REGISTRY_PATH: path } = process.env;",
  "const seen = { names, flag, path, args: process.argv.slice(2), cwd: process.cwd() };",
  "writeFileSync(`${__dirname}/seen.json`, JSON.stringify(seen));",
  "process.exitCode = 7;",
  "",
].join("\n");
// Seeds kept apart from every value class the LV-05 runs use (95, 160, 184, 61, 62, 7; ADR-443 decision 4).
const [FAKE, SECOND] = [201, 204].map((n) => contracts.fakeCredential("anthropic-api-key", n)) as [
  string,
  string,
];

/** A scratch tree holding the launcher at its own place and the stub where it finds vitest. */
function tree(path?: string) {
  const root = tempRoot("t104h-launch");
  const pkg = join(root, "packages", "reference-agent");
  mkdirSync(join(pkg, "test"), { recursive: true });
  mkdirSync(join(root, "node_modules", ".bin"), { recursive: true });
  copyFileSync(LAUNCHER, join(pkg, "test", "lv05-launch.mjs"));
  writeFileSync(join(root, "node_modules", ".bin", "vitest"), STUB, { mode: 0o755 });
  const files = () => readdirSync(root, { recursive: true, encoding: "utf8" }).sort();
  const env = {
    ...{ PATH: "/usr/bin:/bin", HOME: root, TMPDIR: root, LV05_JOB: "fixture" },
    ...{ ANTHROPIC_API_KEY: FAKE, LV05_SECOND_FAKE: SECOND },
    ...(path === undefined ? {} : { LV05_REGISTRY_PATH: path }),
  };
  const launch = (args: readonly string[]) =>
    spawnSync(process.execPath, [join(pkg, "test", "lv05-launch.mjs"), ...args], {
      cwd: pkg,
      env,
      encoding: "utf8",
    });
  const seen = () =>
    JSON.parse(readFileSync(join(root, "node_modules", ".bin", "seen.json"), "utf8")) as Record<
      string,
      unknown
    >;
  return { pkg, files, launch, seen };
}
const JOBS = ["j1", "j2", "j3", "j4"];
const FLAGS = ["paid", "dry", "rerun", "dry-rerun"];

describe("LV-05's launcher (T104h, AC2)", () => {
  it("keeps its fakes apart from every value class the LV-05 runs use", () => {
    const used = [95, 160, 184, 61, 62, 7].map((n) =>
      contracts.fakeCredential("anthropic-api-key", n),
    );
    expect([
      FAKE === SECOND,
      [FAKE, SECOND].some((v) => [...used, FIXTURE_KEY].includes(v)),
    ]).toEqual([false, false]);
  });

  it("starts vitest on each job case with exactly the allowlist and the key, and writes and logs nothing", () => {
    const t = tree();
    const before = t.files();
    for (const flag of FLAGS) {
      for (const job of JOBS) {
        const ran = t.launch([`${flag} ${job}`]);
        expect([ran.status, ran.stdout, ran.stderr, t.seen()]).toEqual([
          7,
          "",
          "",
          {
            names: ["ANTHROPIC_API_KEY", "HOME", "LV05_JOB", "PATH", "TMPDIR"],
            flag,
            args: ["run", "test/lv05-job.test.ts", "-t", `${flag} ${job}`],
            cwd: t.pkg,
          },
        ]);
      }
    }
    // The one new file is the stub's own record.
    expect(t.files()).toEqual([...before, "node_modules/.bin/seen.json"].sort());
  });

  it("passes a named substitute registry path to j2 to j4 alone, never to j1", () => {
    const t = tree("/is-odd");
    const seen = JOBS.map((job) => {
      t.launch([`paid ${job}`]);
      const s = t.seen();
      return [job, s.path ?? null, (s.names as string[]).includes("LV05_REGISTRY_PATH")];
    });
    expect(seen).toEqual([
      ["j1", null, false],
      ["j2", "/is-odd", true],
      ["j3", "/is-odd", true],
      ["j4", "/is-odd", true],
    ]);
  });

  it("starts nothing for any other argument, and exits 2 with no output", () => {
    const t = tree();
    const before = t.files();
    for (const args of [
      [],
      ["fixture j1"],
      ["after the gate"],
      ["paid mid"],
      ["paid j1", "dry j1"],
    ]) {
      const ran = t.launch(args);
      expect([args, ran.status, ran.stdout, ran.stderr]).toEqual([args, 2, "", ""]);
    }
    expect(t.files()).toEqual(before);
  });
});
