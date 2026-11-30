import "./no-network.js";
// T94b AC3 and AC4 (deliverables 3 and 4; D-T85-3's host clause; T94 ruling 2's implementation
// digests; REQ-DX-110 as a part; ADR-299). Every reader is injected, over a per-test temporary root.
// - **AC3.** The host port's facts give deployment's layout under the root. Through the supervisor,
//   `win32` is refused `profile_invalid` with `target_unsupported` at `host/platform`, and a relative
//   home with `home_invalid` at `host/home`, with no role started. The layout's `data/` and `trust/`,
//   the state root and the temp parent are made owner-only when absent. Nothing is read at
//   construction.
// - **AC4.** Over fake installed packages, each digest equals an independent recomputation in
//   `subjectOf`'s line form; a changed byte changes only its package's digest; an unresolvable package
//   or one with no `dist/` gets no digest and a typed issue, and its components' plan reads
//   `identified: false`; with every digest the compiled plan reads `identified: true`.
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { defaultLayout } from "@heniochos/deployment";
import {
  CODING_COMPONENTS,
  compileDefinition,
  compositionRoots,
  referenceCodingDefinition,
} from "@heniochos/sdk";
import { describe, expect, it } from "vitest";
import { PROFILE, children, compose, world } from "./live-support.js";

const MODEL = { endpoint: "fixture-endpoint", model: "fixture-model" };
const KINDS = CODING_COMPONENTS.map((c) => c.declaration.kind);
const OWNERS = [...new Set(KINDS.map((k) => k.split("#")[0] as string))];

describe("the production host port's facts and directories (AC3)", () => {
  it("gives deployment's layout under the injected home", () => {
    const w = world("layout");
    const facts = w.host.facts();
    expect(facts).toEqual({ platform: "darwin", home: w.home });
    const layout = defaultLayout(facts);
    if (!layout.ok) {
      throw new Error(layout.error.code);
    }
    expect(layout.value).toMatchObject({
      root: `${w.home}/.heniochos`,
      ledger: `${w.home}/.heniochos/data/ledger.db`,
      trust: `${w.home}/.heniochos/trust`,
      keys: `${w.home}/.heniochos/keys`,
      custodyRoot: `${w.home}/.heniochos/custody/root`,
    });
    const roots = compositionRoots(layout.value, w.home);
    expect(roots.sandbox).toMatchObject({ home: w.home, admission: layout.value.trust });
    expect(roots.policyFiles.map((f) => f.layer)).toEqual(["operator", "user"]);
    expect(roots.policyFiles.every((f) => f.path.startsWith(`${w.home}/.heniochos/`))).toBe(true);
  });

  it("refuses win32 and a relative home as profile_invalid, with no role started", async () => {
    for (const [readers, code, path] of [
      [{ platform: () => "win32" }, "target_unsupported", ["host", "platform"]],
      [{ home: () => "relative/home" }, "home_invalid", ["host", "home"]],
    ] as const) {
      const w = world("refused", readers);
      const c = compose(w);
      expect(await c.start(PROFILE)).toMatchObject({
        kind: "refused",
        code: "profile_invalid",
        issues: [{ code, path }],
      });
      expect(c.status()).toMatchObject({
        state: "refused",
        roles: { custody: "stopped", store: "stopped", engine: "stopped" },
      });
      expect(children()).toEqual([]);
      expect(existsSync(join(w.home, ".heniochos"))).toBe(false);
    }
  });

  it("makes data/, trust/, the state root and the temp parent owner-only when they are absent", () => {
    const w = world("dirs");
    const layout = defaultLayout(w.host.facts());
    if (!layout.ok) {
      throw new Error(layout.error.code);
    }
    const made = w.host.prepare(layout.value);
    if (!made.ok) {
      throw new Error(made.error.code);
    }
    const dirs = [
      layout.value.dataRoot,
      layout.value.trust,
      made.value.sandbox.state,
      made.value.temp,
    ];
    for (const dir of dirs) {
      expect(statSync(dir).isDirectory()).toBe(true);
      expect(statSync(dir).mode & 0o777).toBe(0o700);
    }
    // A file where a directory belongs is refused, naming no path.
    const blocked = world("blocked");
    mkdirSync(join(blocked.home, ".heniochos"), { recursive: true });
    writeFileSync(join(blocked.home, ".heniochos/data"), "");
    const at = defaultLayout(blocked.host.facts());
    expect(at.ok && blocked.host.prepare(at.value)).toMatchObject({
      ok: false,
      error: { code: "host_unavailable", path: ["host", "directories"] },
    });
  });
});

/** A fake installed package: its `package.json` and `dist/` files, under the world's release root. */
function install(release: string, name: string, files: Record<string, string>): string {
  const dir = join(release, name);
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, "package.json"), JSON.stringify({ name, version: "0.0.0-fixture" }));
  for (const [path, text] of Object.entries(files)) {
    mkdirSync(dirname(join(dir, path)), { recursive: true });
    writeFileSync(join(dir, path), text);
  }
  return dir;
}
/** The independent recomputation: sorted `dist/` files, each `<name>/<path>`, NUL, its SHA-256 hex, newline. */
function recompute(name: string, dir: string): string {
  const walk = (d: string): string[] =>
    readdirSync(d, { withFileTypes: true }).flatMap((e) =>
      e.isDirectory() ? walk(join(d, e.name)) : [join(d, e.name)],
    );
  const h = createHash("sha256");
  for (const f of walk(join(dir, "dist")).sort()) {
    const sha = createHash("sha256").update(readFileSync(f)).digest("hex");
    h.update(`${name}/${relative(dir, f)}\0${sha}\n`);
  }
  return `sha256:${h.digest("hex")}`;
}
describe("the implementation digests from the installed release (AC4)", () => {
  const installAll = (release: string) =>
    Object.fromEntries(
      OWNERS.map((name, n) => [
        name,
        install(release, name, {
          "dist/index.js": `export const n = ${n};\n`,
          "dist/sub/part.js": "export {};\n",
          "src/index.ts": "not hashed\n",
        }),
      ]),
    );

  it("equals subjectOf's line form over each package's dist/, and a changed byte moves only its own", () => {
    const w = world("digests");
    const dirs = installAll(w.release);
    const first = w.host.implDigests(KINDS);
    expect(first.unread).toEqual([]);
    for (const kind of KINDS) {
      const owner = kind.split("#")[0] as string;
      expect(first.digests[kind]).toBe(recompute(owner, dirs[owner] as string));
    }
    const [changed, ...rest] = OWNERS as [string, ...string[]];
    writeFileSync(join(dirs[changed] as string, "dist/sub/part.js"), "export {};\n\n");
    writeFileSync(join(dirs[changed] as string, "src/index.ts"), "still not hashed\n");
    const second = w.host.implDigests(KINDS);
    for (const kind of KINDS) {
      const moved = second.digests[kind] !== first.digests[kind];
      expect(moved).toBe(kind.startsWith(`${changed}#`));
    }
    expect(rest.length).toBeGreaterThan(0);
  });

  it("gives an unread package no digest and a typed issue, and the plan it reaches is identified only with all", () => {
    const w = world("unread");
    installAll(w.release);
    const [gone, empty] = OWNERS as [string, string];
    const host = world("unread-host", {
      packageDir: (name) => (name === gone ? undefined : join(w.release, name)),
    }).host;
    // A package whose dist/ is absent is unread as well.
    const noDist = world("no-dist");
    install(noDist.release, empty, {});
    const missing = host.implDigests(KINDS);
    expect(missing.unread).toEqual([gone]);
    expect(missing.issues).toEqual([
      expect.objectContaining({ code: "release_unreadable", path: ["implDigests", gone] }),
    ]);
    expect(
      KINDS.filter((k) => k.startsWith(`${gone}#`)).every((k) => !(k in missing.digests)),
    ).toBe(true);
    expect(noDist.host.implDigests(KINDS.filter((k) => k.startsWith(`${empty}#`))).unread).toEqual([
      empty,
    ]);
    const definition = referenceCodingDefinition({ model: MODEL });
    const partial = compileDefinition(definition, { implDigests: missing.digests });
    const whole = compileDefinition(definition, { implDigests: w.host.implDigests(KINDS).digests });
    if (!partial.ok || !whole.ok) {
      throw new Error("not compiled");
    }
    expect(partial.value.plan.identified).toBe(false);
    expect(whole.value.plan.identified).toBe(true);
  });
});
