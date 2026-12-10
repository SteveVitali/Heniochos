import "./no-network.js";
// T95c AC2 (REQ-DX-328's "no first-run download"; ADR-373): the packed reference agent, offline, in
// T85a's form. `reference-agent`, `sdk` and `sdk`'s workspace peers are packed with the toolchain's
// pnpm under a HOME inside the test's box and extracted with `/usr/bin/tar`; each tarball is known by
// the name in its packed `package.json`, never by its file name, which carries its version. The
// third-party packages the packed manifests' `dependencies` name are linked by their realpath from the
// worktree's install. No installer runs and nothing is fetched. Every child gets the fresh
// environment below, never a copy of the test's own, and the box is removed after.
// - **The first run** loads the test's own denial (`fixtures/denial.mjs`) by `--import`, proves it
//   with one blocked attempt through a named import, then starts, preflights, starts the composition
//   and drains it, with no network attempt and only the helpers the target manifest names started.
// - **The missing sidecar.** With `sdk`'s `child/sidecar.mjs` removed from the box, the start answers
//   the supervisor's own refusal, `custody_unavailable`, before the store or the engine starts.
//   Nothing is fetched, installed or substituted, and no child the start made is left alive.
// - **The mutants:** a first-run fetch added to the entry, the denial not loaded, the denial without
//   `syncBuiltinESMExports()`, and a start that substitutes the missing sidecar each fail a case here.
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import {
  copyFileSync,
  existsSync,
  lstatSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  readlinkSync,
  realpathSync,
  renameSync,
  rmSync,
  symlinkSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { deployment } from "@heniochos/sdk";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { TARGET_DECLARATION, TARGET_DECLARATION_DIGEST } from "../src/index.js";

const ROOT = fileURLToPath(new URL("../../../", import.meta.url));
const box = realpathSync(mkdtempSync(join(tmpdir(), "heniochos-t95c-packed-")));
afterAll(() => rmSync(box, { recursive: true, force: true }));
const consumer = join(box, "consumer");
const modules = join(consumer, "node_modules");
/** The fresh environment a child runs in: a toolchain PATH, and `home` inside the box. */
const env = (home: string) => ({
  PATH: [dirname(process.execPath), "/usr/bin", "/bin", "/usr/sbin", "/sbin"].join(":"),
  HOME: home,
  XDG_CONFIG_HOME: join(home, "config"),
  XDG_CACHE_HOME: join(home, "cache"),
  XDG_DATA_HOME: join(home, "data"),
  XDG_STATE_HOME: join(home, "state"),
  npm_config_update_notifier: "false",
});
/** How the first run's Node starts: the test's denial loaded before any other module. */
const NODE = ["--disable-warning=ExperimentalWarning", "--import", "./denial.mjs"];

type Manifest = { readonly name: string; readonly [field: string]: unknown };
const manifestOf = (dir: string) =>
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
const PACKED = [
  "@heniochos/reference-agent",
  SDK,
  ...namesIn(manifestOf(DIRS.get(SDK) as string).peerDependencies).filter(isOurs),
];

/** Packs the package `name` and extracts it under the name its packed `package.json` gives. */
function install(name: string, n: number): string {
  const out = join(box, "packs", String(n));
  const staging = join(box, "staging", String(n));
  mkdirSync(out, { recursive: true });
  mkdirSync(staging, { recursive: true });
  execFileSync(
    process.execPath,
    [join(ROOT, ".toolchain/pnpm/bin/pnpm.cjs"), "pack", "--pack-destination", out],
    { cwd: DIRS.get(name) as string, env: env(join(box, "home")), stdio: "pipe" },
  );
  const tgz = readdirSync(out).find((f) => f.endsWith(".tgz")) as string;
  // The system tar adds `._*` members for provenance-tagged files otherwise (ADR-259).
  execFileSync("/usr/bin/tar", ["-xzf", join(out, tgz), "-C", staging, "--strip-components=1"], {
    env: { ...env(join(box, "home")), COPYFILE_DISABLE: "1" },
  });
  const packed = manifestOf(staging).name;
  mkdirSync(dirname(join(modules, packed)), { recursive: true });
  renameSync(staging, join(modules, packed));
  return packed;
}

/** Every entry under `dir`: a file by its content's digest, a link by its target. */
function snapshot(dir: string, at = ""): Record<string, string> {
  const out: Record<string, string> = {};
  for (const name of readdirSync(join(dir, at)).sort()) {
    const rel = at === "" ? name : `${at}/${name}`;
    const stat = lstatSync(join(dir, rel));
    if (stat.isSymbolicLink()) {
      out[rel] = `link:${readlinkSync(join(dir, rel))}`;
    } else if (stat.isDirectory()) {
      Object.assign(out, snapshot(dir, rel));
    } else {
      out[rel] = createHash("sha256")
        .update(readFileSync(join(dir, rel)))
        .digest("hex");
    }
  }
  return out;
}

interface FirstRun {
  readonly selfCheck: { readonly thrown: string; readonly recorded: unknown };
  readonly preflight: Record<string, unknown>;
  readonly start: Record<string, unknown>;
  readonly drained: unknown;
  readonly attempts: unknown;
  readonly processes: {
    readonly api: string;
    readonly helper: string | null;
    readonly pid: number | null;
    readonly exited: boolean | null;
  }[];
}
/** True while the process `pid` exists. */
function alive(pid: number): boolean {
  try {
    process.kill(pid, 0);
    return true;
  } catch {
    return false;
  }
}
/** Runs the first run from the box with its own home there, bounded; every child it made is reaped. */
function firstRun(label: string): FirstRun {
  const home = join(box, `home-${label}`);
  mkdirSync(home, { recursive: true });
  const out = execFileSync(process.execPath, [...NODE, "first-run.mjs"], {
    cwd: consumer,
    env: env(home),
    encoding: "utf8",
    timeout: 90_000,
    killSignal: "SIGKILL",
  });
  const r = JSON.parse(out.trim().split("\n").at(-1) as string) as FirstRun;
  const left = r.processes.flatMap((p) => (p.pid !== null && alive(p.pid) ? [p.pid] : []));
  for (const pid of left) {
    process.kill(pid, "SIGKILL");
  }
  expect(left, "a child of the start is left alive").toEqual([]);
  return r;
}

const HELPERS = TARGET_DECLARATION.helpers.map((h) => h.helper);
const SIDECAR = "@heniochos/sdk/child/sidecar.mjs";
/** The store's database under a run's home, as the installation layout places it. */
function storeOf(label: string): string {
  const layout = deployment.defaultLayout({ platform: "darwin", home: join(box, `home-${label}`) });
  if (!layout.ok) {
    throw new Error(layout.error.code);
  }
  return layout.value.ledger;
}

describe("the packed reference agent, offline (AC2)", () => {
  let links: string[] = [];
  beforeAll(() => {
    mkdirSync(join(box, "home"), { recursive: true });
    const installed = PACKED.map(install);
    const third = new Set(
      installed.flatMap((n) => namesIn(manifestOf(join(modules, n)).dependencies)),
    );
    links = [...third].filter((n) => !isOurs(n)).sort();
    for (const dep of links) {
      const from = (installed.map((n) => DIRS.get(n) as string) as string[])
        .map((d) => join(d, "node_modules", dep))
        .find((p) => existsSync(p)) as string;
      mkdirSync(dirname(join(modules, dep)), { recursive: true });
      symlinkSync(realpathSync(from), join(modules, dep));
    }
    for (const f of ["denial.mjs", "first-run.mjs"]) {
      copyFileSync(new URL(`fixtures/${f}`, import.meta.url), join(consumer, f));
    }
  }, 300_000);

  it("holds the 23 packed packages by their packed names and the realpath links, and nothing else", () => {
    expect(PACKED).toHaveLength(23);
    expect(readdirSync(join(modules, "@heniochos")).sort()).toEqual(
      PACKED.map((n) => n.slice("@heniochos/".length)).sort(),
    );
    // The closure's direct third-party packages, from the packed manifests' `dependencies`.
    expect(links).toEqual([
      "@ai-sdk/anthropic",
      "@ai-sdk/provider",
      "@modelcontextprotocol/client",
      "typebox",
      "yaml",
    ]);
    expect(links.every((n) => lstatSync(join(modules, n)).isSymbolicLink())).toBe(true);
    expect(readdirSync(modules).sort()).toEqual(
      ["@ai-sdk", "@heniochos", "@modelcontextprotocol", "typebox", "yaml"].sort(),
    );
    const shipped = manifestOf(join(modules, "@heniochos/reference-agent"));
    expect(shipped).toMatchObject({ engines: { node: `>=${TARGET_DECLARATION.node.floor}` } });
    expect(shipped).not.toHaveProperty("bin");
  });

  it("starts the first run under the denial: preflight, composition start and drain, no network attempt", () => {
    const r = firstRun("first");
    // The denial proved itself: the named import's attempt was blocked and recorded.
    expect(r.selfCheck).toEqual({ thrown: "ERR_T95C_DENIED", recorded: [{ api: "net.connect" }] });
    expect(r.preflight).toMatchObject({ digest: TARGET_DECLARATION_DIGEST, platform: "darwin" });
    expect(r.start).toEqual({ ok: true, health: "ready" });
    expect(r.drained).toEqual({ kind: "drained", completed: true });
    expect(existsSync(storeOf("first"))).toBe(true);
    expect(r.attempts).toEqual([]);
    // Every process the run started is a helper the target manifest names: the sidecar's fork.
    expect(r.processes.map((p) => [p.api, p.helper])).toEqual([["fork", SIDECAR]]);
    expect(r.processes.every((p) => HELPERS.includes(p.helper as string))).toBe(true);
  }, 120_000);

  it("refuses a missing sidecar custody_unavailable before the store, substituting nothing", () => {
    const before = snapshot(modules);
    rmSync(join(modules, SIDECAR));
    const r = firstRun("missing");
    expect(r.start).toMatchObject({ ok: false, code: "custody_unavailable" });
    // Custody starts first, and the store never started: its database was never written.
    expect(existsSync(storeOf("missing"))).toBe(false);
    expect(r.selfCheck.thrown).toBe("ERR_T95C_DENIED");
    expect(r.attempts).toEqual([]);
    // The start forked the named entry, which was gone; it had exited when the refusal answered.
    expect(r.processes.map((p) => [p.api, p.helper, p.exited])).toEqual([["fork", SIDECAR, true]]);
    // The box is unchanged but for the removal: nothing fetched, installed or substituted.
    const { [SIDECAR]: removed, ...rest } = before;
    expect(removed).toBeTypeOf("string");
    expect(snapshot(modules)).toEqual(rest);
  }, 120_000);
});
