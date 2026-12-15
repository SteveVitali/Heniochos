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
  existsSync,
  lstatSync,
  mkdirSync,
  readFileSync,
  readdirSync,
  readlinkSync,
  rmSync,
} from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { deployment } from "@heniochos/sdk";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { TARGET_DECLARATION, TARGET_DECLARATION_DIGEST } from "../src/index.js";
import { NODE, PACKED, alive, env, fill, manifestOf, newBox } from "./packed-box.js";

const b = newBox("heniochos-t95c-packed-");
const { box, modules } = b;
afterAll(() => rmSync(box, { recursive: true, force: true }));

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
/** Runs the first run from the box with its own home there, bounded; every child it made is reaped. */
function firstRun(label: string): FirstRun {
  const home = join(box, `home-${label}`);
  mkdirSync(home, { recursive: true });
  const out = execFileSync(process.execPath, [...NODE, "first-run.mjs"], {
    cwd: b.consumer,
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
    links = fill(b, ["denial.mjs", "first-run.mjs"]);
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
    // T100e (ADR-399): the one entry, the shipped headless binding's `bin`, packed as the worktree holds it.
    expect(shipped).toHaveProperty("bin", { "heniochos-cli": "./bin/heniochos-cli.mjs" });
    const bin = (root: string) => readFileSync(join(root, "bin", "heniochos-cli.mjs"), "utf8");
    expect(bin(join(modules, "@heniochos/reference-agent"))).toBe(
      bin(fileURLToPath(new URL("..", import.meta.url))),
    );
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
