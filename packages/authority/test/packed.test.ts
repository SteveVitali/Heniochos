// T74 AC2 (REQ-SEC-205): the standalone example runs from packed tarballs. `contracts` and `authority`
// are packed with the verified pnpm under a temporary HOME and extracted into a fresh `node_modules`,
// with `typebox` linked from the workspace's installed copy (nothing is fetched). A plain Node process,
// with no test runner and no compiler, runs `examples/authority/standalone.ts` as it is: its hand-rolled
// loop records each decision in its in-memory sink, the floor denies a forced push, a tool reaches a
// file only through a handle bound to that path and its grant's rights, and an approval serves only the
// call it was asked for, once. The temporary directory is removed after.
import { execFileSync } from "node:child_process";
import {
  copyFileSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  realpathSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { afterAll, describe, expect, it } from "vitest";

const ROOT = fileURLToPath(new URL("../../../", import.meta.url));
const box = mkdtempSync(join(tmpdir(), "heniochos-t74-packed-"));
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

describe("the standalone authority example from packed tarballs (T74 AC2)", () => {
  it("records decisions, holds the floor and binds an approval to its call, with contracts and authority only", () => {
    mkdirSync(join(box, "home"));
    install("contracts");
    install("authority");
    // contracts' one runtime dependency, as the workspace installed it.
    const typebox = realpathSync(join(ROOT, "packages/contracts/node_modules/typebox"));
    symlinkSync(typebox, join(box, "consumer", "node_modules", "typebox"));
    copyFileSync(
      join(ROOT, "examples/authority/standalone.ts"),
      join(box, "consumer", "standalone.ts"),
    );
    writeFileSync(
      join(box, "consumer", "run.mjs"),
      'const m = await import("./standalone.ts");\nprocess.stdout.write(JSON.stringify(await m.demonstrate()));\n',
    );
    expect(readdirSync(join(box, "consumer", "node_modules", "@heniochos")).sort()).toEqual([
      "authority",
      "contracts",
    ]);
    const r = JSON.parse(
      execFileSync(process.execPath, ["--disable-warning=ExperimentalWarning", "run.mjs"], {
        cwd: join(box, "consumer"),
        env,
        encoding: "utf8",
      }),
    ) as Record<string, unknown>;
    expect(r).toEqual({
      // Each grant names its right (the kind) and its resource (the scope) together.
      grants: ["fs.read /work/notes/**", "fs.write /work/out/**", "exec sh"],
      recorded: [
        "authority.grants.bound",
        ...Array<string>(4).fill("authority.decision.recorded"),
        "authority.approval.requested",
        "authority.decision.recorded",
        "authority.decision.recorded",
      ],
      // The read handle reads its one path and cannot write it.
      read: ["permit", "ship the kit", "handle_mismatched"],
      outside: "deny",
      floor: "deny",
      // The approved write runs once through its handle; a reuse and another call are refused.
      approval: {
        asked: "ask",
        approved: "permit",
        wrote: true,
        again: "handle_reused",
        other: "deny",
      },
      files: { "/work/notes/plan.txt": "ship the kit", "/work/out/report.md": "done" },
    });
  }, 120_000);
});
