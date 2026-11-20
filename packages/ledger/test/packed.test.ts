// T72 AC1 (REQ-POS-308, REQ-RUN-207): the store conformance suite is runner-independent. `contracts`
// and `ledger` are packed with the verified pnpm under a temporary HOME, extracted into a fresh
// `node_modules` with `typebox` linked from the workspace's installed copy (nothing is fetched), and a
// plain Node process, with type stripping off and no test runner, runs the packed suite over a
// third party's hand-rolled adapter: every case holds, and the adapter that forgets intent keys fails
// the intent case. The temporary directory is removed after.
import { execFileSync } from "node:child_process";
import {
  copyFileSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  realpathSync,
  rmSync,
  symlinkSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { STORE_CASES } from "@heniochos/ledger";
import { afterAll, describe, expect, it } from "vitest";

const ROOT = fileURLToPath(new URL("../../../", import.meta.url));
const box = mkdtempSync(join(tmpdir(), "heniochos-t72-packed-"));
afterAll(() => rmSync(box, { recursive: true, force: true }));
const env = {
  PATH: [dirname(process.execPath), "/usr/bin", "/bin"].join(":"),
  HOME: join(box, "home"),
  XDG_CONFIG_HOME: join(box, "home", "config"),
  XDG_CACHE_HOME: join(box, "home", "cache"),
  XDG_DATA_HOME: join(box, "home", "data"),
  XDG_STATE_HOME: join(box, "home", "state"),
  npm_config_update_notifier: "false",
};
/** Packs `packages/<name>` with the toolchain's pnpm and extracts it to `node_modules/@heniochos/<name>`. */
function install(name: string): void {
  const out = join(box, "packs", name);
  mkdirSync(out, { recursive: true });
  execFileSync(
    process.execPath,
    [join(ROOT, ".toolchain/pnpm/bin/pnpm.cjs"), "pack", "--pack-destination", out],
    { cwd: join(ROOT, "packages", name), env, stdio: "pipe" },
  );
  const tgz = readdirSync(out).find((f) => f.endsWith(".tgz")) as string;
  const into = join(box, "consumer", "node_modules", "@heniochos", name);
  mkdirSync(into, { recursive: true });
  execFileSync("/usr/bin/tar", ["-xzf", join(out, tgz), "-C", into, "--strip-components=1"]);
}

describe("the packed suite over a hand-rolled adapter, with no Heniochos test runner (T72 AC1)", () => {
  it("passes every case on the sound adapter and fails the intent case on the broken one", () => {
    mkdirSync(join(box, "home"));
    install("contracts");
    install("ledger");
    // contracts' one runtime dependency, as the workspace installed it.
    const typebox = realpathSync(join(ROOT, "packages/contracts/node_modules/typebox"));
    symlinkSync(typebox, join(box, "consumer", "node_modules", "typebox"));
    for (const f of ["hand-rolled-store.mjs", "packed-suite.mjs"]) {
      copyFileSync(new URL(`./fixtures/${f}`, import.meta.url), join(box, "consumer", f));
    }
    expect(readdirSync(join(box, "consumer", "node_modules", "@heniochos")).sort()).toEqual([
      "contracts",
      "ledger",
    ]);
    const report = JSON.parse(
      execFileSync(process.execPath, ["--no-experimental-strip-types", "packed-suite.mjs"], {
        cwd: join(box, "consumer"),
        env,
        encoding: "utf8",
      }),
    ) as {
      cases: number;
      sound: { id: string; holds: boolean; failed: string[] }[];
      broken: { id: string; holds: boolean }[];
    };
    expect(report.cases).toBe(STORE_CASES.length);
    expect(report.sound.filter((c) => !c.holds)).toEqual([]);
    expect(report.sound.map((c) => c.id)).toEqual(STORE_CASES.map((c) => c.id));
    expect(report.broken.filter((c) => !c.holds).map((c) => c.id)).toContain(
      "collapses-duplicate-intents",
    );
  }, 120_000);
});
