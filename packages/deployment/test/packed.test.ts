// T85a AC2 and AC6 (REQ-PLAT-325): a hand-rolled loop over the supervisor from packed tarballs,
// offline. `contracts`, `deployment` and `testkit` are packed with the toolchain's pnpm under a HOME
// inside the test's box and extracted into a fresh `node_modules`, and `typebox`, contracts' one
// runtime dependency, is linked by its realpath from the worktree's install. No installer runs and
// nothing is fetched (T72's, T74's and T82c's form). T85's fake ports and profile fixture are copied
// beside the loop, which a plain Node process runs under type stripping, with no test runner. Every
// child is given the fresh environment below, never a copy of the test's own. The box is removed after.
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
import { afterAll, describe, expect, it } from "vitest";

const ROOT = fileURLToPath(new URL("../../../", import.meta.url));
const box = mkdtempSync(join(tmpdir(), "heniochos-t85a-packed-"));
afterAll(() => rmSync(box, { recursive: true, force: true }));
const consumer = join(box, "consumer");
const boxHome = join(box, "home");
/** The fresh environment every child runs in: a toolchain PATH, and a home inside the box. */
const ENV = {
  PATH: [dirname(process.execPath), "/usr/bin", "/bin", "/usr/sbin", "/sbin"].join(":"),
  HOME: boxHome,
  XDG_CONFIG_HOME: join(boxHome, "config"),
  XDG_CACHE_HOME: join(boxHome, "cache"),
  XDG_DATA_HOME: join(boxHome, "data"),
  XDG_STATE_HOME: join(boxHome, "state"),
  npm_config_update_notifier: "false",
};
const PACKED = ["contracts", "deployment", "testkit"];
/** The modules copied beside the loop, from this package's `test/`. */
const COPIED = [
  ["fakes.ts", "fakes.ts"],
  ["fixtures/profiles.fixture.ts", "profiles.fixture.ts"],
  ["fixtures/packed-loop.mjs", "loop.mjs"],
] as const;

/** Packs `packages/<name>` with the toolchain's pnpm and extracts it to `node_modules/@heniochos/<name>`. */
function install(name: string): void {
  const out = join(box, "packs", name);
  mkdirSync(out, { recursive: true });
  execFileSync(
    process.execPath,
    [join(ROOT, ".toolchain/pnpm/bin/pnpm.cjs"), "pack", "--pack-destination", out],
    { cwd: join(ROOT, "packages", name), env: ENV, stdio: "pipe" },
  );
  const tgz = readdirSync(out).find((f) => f.endsWith(".tgz")) as string;
  const into = join(consumer, "node_modules", "@heniochos", name);
  mkdirSync(into, { recursive: true });
  // The system tar adds `._*` members for provenance-tagged files otherwise (ADR-259).
  execFileSync("/usr/bin/tar", ["-xzf", join(out, tgz), "-C", into, "--strip-components=1"], {
    env: { ...ENV, COPYFILE_DISABLE: "1" },
  });
}

describe("the supervisor from packed tarballs, offline (T85a AC2)", () => {
  it("installs contracts, deployment and testkit alone, and the loop starts, degrades and drains", () => {
    mkdirSync(boxHome, { recursive: true });
    for (const name of PACKED) {
      install(name);
    }
    const typebox = realpathSync(join(ROOT, "packages/contracts/node_modules/typebox"));
    symlinkSync(typebox, join(consumer, "node_modules", "typebox"));
    for (const [from, to] of COPIED) {
      copyFileSync(new URL(from, import.meta.url), join(consumer, to));
    }
    expect(readdirSync(join(consumer, "node_modules")).sort()).toEqual(["@heniochos", "typebox"]);
    expect(readdirSync(join(consumer, "node_modules", "@heniochos")).sort()).toEqual(PACKED);
    // The tarball carries the docs page, and not the template the release gate fills in the repository.
    const shipped = readdirSync(join(consumer, "node_modules", "@heniochos", "deployment"));
    expect(["README.md", "topology-transcript.md"].map((f) => shipped.includes(f))).toEqual([
      true,
      false,
    ]);

    const out = execFileSync(
      process.execPath,
      ["--disable-warning=ExperimentalWarning", "loop.mjs"],
      { cwd: consumer, env: ENV, encoding: "utf8" },
    );
    expect(JSON.parse(out)).toEqual({
      report: "packed",
      starts: ["custody.start", "store.start", "engine.start"],
      ready: "ready",
      lost: ["degraded", "custody_unavailable"],
      drained: ["drained", true, ["engine", "store", "custody"]],
      parts: PACKED,
    });
  }, 120_000);
});
