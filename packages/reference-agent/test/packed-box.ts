// T95c's packed box (ADR-373), shared by its own test (`packed.test.ts`) and T99b's cold-start and
// memory driver (`nft34.test.ts`; ADR-390). `reference-agent`, `sdk` and `sdk`'s workspace peers are
// packed with the toolchain's pnpm under a HOME inside the box and extracted with `/usr/bin/tar`; each
// tarball is known by the name in its packed `package.json`, never by its file name, which carries its
// version. The third-party packages the packed manifests' `dependencies` name are linked by their
// realpath from the worktree's install. No installer runs and nothing is fetched. Every child gets the
// fresh environment `env(home)`, never a copy of the test's own; each test removes its box after.
import { execFileSync } from "node:child_process";
import {
  copyFileSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  realpathSync,
  renameSync,
  symlinkSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = fileURLToPath(new URL("../../../", import.meta.url));
/** The fresh environment a child runs in: a toolchain PATH, and `home` inside the box. */
export const env = (home: string) => ({
  PATH: [dirname(process.execPath), "/usr/bin", "/bin", "/usr/sbin", "/sbin"].join(":"),
  HOME: home,
  XDG_CONFIG_HOME: join(home, "config"),
  XDG_CACHE_HOME: join(home, "cache"),
  XDG_DATA_HOME: join(home, "data"),
  XDG_STATE_HOME: join(home, "state"),
  npm_config_update_notifier: "false",
});
/** How a start's Node runs: the test's denial loaded before any other module. */
export const NODE = ["--disable-warning=ExperimentalWarning", "--import", "./denial.mjs"];

type Manifest = { readonly name: string; readonly [field: string]: unknown };
export const manifestOf = (dir: string) =>
  JSON.parse(readFileSync(join(dir, "package.json"), "utf8")) as Manifest;
/** Each workspace package's directory, by its manifest's name. */
const DIRS = new Map(
  readdirSync(join(ROOT, "packages"))
    .map((d) => join(ROOT, "packages", d))
    .filter((d) => existsSync(join(d, "package.json")))
    .map((d) => [manifestOf(d).name, d]),
);
const namesIn = (field: unknown) => Object.keys((field ?? {}) as Record<string, string>);
const isOurs = (name: string) => name.startsWith("@heniochos/");
const SDK = "@heniochos/sdk";
export const PACKED = [
  "@heniochos/reference-agent",
  SDK,
  ...namesIn(manifestOf(DIRS.get(SDK) as string).peerDependencies).filter(isOurs),
];

/** A box: its root under the system temp directory, by its real path, and its consumer's directories. */
export interface PackedBox {
  readonly box: string;
  readonly consumer: string;
  readonly modules: string;
}
/** An empty box whose directory name starts with `prefix`. */
export function newBox(prefix: string): PackedBox {
  const box = realpathSync(mkdtempSync(join(tmpdir(), prefix)));
  const consumer = join(box, "consumer");
  return { box, consumer, modules: join(consumer, "node_modules") };
}

/** Packs the package `name` and extracts it under the name its packed `package.json` gives. */
function install(b: PackedBox, name: string, n: number): string {
  const out = join(b.box, "packs", String(n));
  const staging = join(b.box, "staging", String(n));
  mkdirSync(out, { recursive: true });
  mkdirSync(staging, { recursive: true });
  execFileSync(
    process.execPath,
    [join(ROOT, ".toolchain/pnpm/bin/pnpm.cjs"), "pack", "--pack-destination", out],
    { cwd: DIRS.get(name) as string, env: env(join(b.box, "home")), stdio: "pipe" },
  );
  const tgz = readdirSync(out).find((f) => f.endsWith(".tgz")) as string;
  // The system tar adds `._*` members for provenance-tagged files otherwise (ADR-259).
  execFileSync("/usr/bin/tar", ["-xzf", join(out, tgz), "-C", staging, "--strip-components=1"], {
    env: { ...env(join(b.box, "home")), COPYFILE_DISABLE: "1" },
  });
  const packed = manifestOf(staging).name;
  mkdirSync(dirname(join(b.modules, packed)), { recursive: true });
  renameSync(staging, join(b.modules, packed));
  return packed;
}

/**
 * Fills `b`: each `PACKED` package packed and extracted, the third-party packages their manifests'
 * `dependencies` name linked by their realpath, and each of `fixtures` (in `test/fixtures/`) copied
 * beside the consumer. Answers the linked names.
 */
export function fill(b: PackedBox, fixtures: readonly string[]): string[] {
  mkdirSync(join(b.box, "home"), { recursive: true });
  const installed = PACKED.map((name, n) => install(b, name, n));
  const third = new Set(
    installed.flatMap((n) => namesIn(manifestOf(join(b.modules, n)).dependencies)),
  );
  const links = [...third].filter((n) => !isOurs(n)).sort();
  for (const dep of links) {
    const from = (installed.map((n) => DIRS.get(n) as string) as string[])
      .map((d) => join(d, "node_modules", dep))
      .find((p) => existsSync(p)) as string;
    mkdirSync(dirname(join(b.modules, dep)), { recursive: true });
    symlinkSync(realpathSync(from), join(b.modules, dep));
  }
  for (const f of fixtures) {
    copyFileSync(new URL(`fixtures/${f}`, import.meta.url), join(b.consumer, f));
  }
  return links;
}

/** True while the process `pid` exists. */
export function alive(pid: number): boolean {
  try {
    process.kill(pid, 0);
    return true;
  } catch {
    return false;
  }
}
