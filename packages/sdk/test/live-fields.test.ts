import "./no-network.js";
// T94b AC1 (deliverable 1; T94 AC2 (moved), its assembly clause; REQ-DX-110 as a part; ADR-299):
// `LiveCoreComposition` assembles from public exports only, with six of §3.2's fields bound to their
// kinds; `eval` is T94i's.
// - **The kinds.** `engine` answers as the in-process engine on the store's scope; `store` is the
//   scope's SQLite store; `keystore` is the keystore port with `custody: "sidecar"`, and `egress` the
//   broker client, both over the one sidecar child, whose pid is not the test's; `sandbox` dispatches
//   to `sandbox.macos-seatbelt`. With injected host facts off macOS, the sandbox refuses with the
//   core's own reason. The `model` field's kind is shown by the model route's test.
// - **Construction** refuses each missing key and seam at a non-empty path, and calls no port.
// - **The import scan** lists every import of `sdk`'s source: a declared C0 edge's exported entry
//   point, a relative module inside the package, or a `node:` built-in in the host port or in T94a's
//   module that imports it. A deep import, an undeclared package and a relative import leaving the
//   package each fail it.
import { readFileSync, readdirSync } from "node:fs";
import { dirname, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { type Refusal, RefusedError, type RunRef } from "@heniochos/contracts";
import { CREDENTIAL_LISTS, type SandboxProfile } from "@heniochos/contracts/authority";
import ts from "typescript";
import { createCompositionHost, createLiveCoreComposition } from "@heniochos/sdk";
import { describe, expect, it } from "vitest";
import { PROFILE, SCOPE, children, compose, runInputs, world } from "./live-support.js";

const PKG = fileURLToPath(new URL("..", import.meta.url));
const REPO = resolve(PKG, "../..");
const RUN = { scope: SCOPE, run: "run-t94b" } as RunRef;
const REF = { stream: { kind: "run", ref: RUN }, seq: 1, hash: `sha256:${"e".repeat(64)}` };
const SINK = { append: () => Promise.reject(new Error("no append in this test")) } as never;
const RUN_SEAMS = { run: RUN, sink: SINK, record: () => Promise.resolve(REF) } as never;
const PROFILE_ONE = {
  placement: "p-1",
  grantSet: `sha256:${"a".repeat(64)}`,
  fs: {
    read: { allow: [{ path: "/private/tmp/ws", match: "subtree" }], deny: [], unmatched: "ask" },
    write: { allow: [{ path: "/private/tmp/ws", match: "subtree" }], deny: [] },
    forbid: [...CREDENTIAL_LISTS],
  },
} as unknown as SandboxProfile;

function refusalOf(f: () => unknown): Refusal | undefined {
  try {
    f();
  } catch (e) {
    return e instanceof RefusedError ? e.refusal : undefined;
  }
  return undefined;
}

describe("the six fields, each bound to its kind (AC1)", () => {
  it("binds engine, store, keystore and egress over one sidecar child that is not this process", async () => {
    const w = world("fields");
    const c = compose(w);
    expect((await c.start(PROFILE)).kind).toBe("started");
    const [engine, store, keystore] = [c.engine(), c.store(), c.keystore()];
    if (!engine.ok || !store.ok || !keystore.ok) {
      throw new Error("not started");
    }
    const discovered = await engine.value.engine.call(undefined, {
      jsonrpc: "2.0",
      id: 1,
      method: "server/discover",
      params: {},
    } as never);
    expect((discovered as { result?: { methods?: string[] } }).result?.methods).toContain(
      "server/discover",
    );
    expect(engine.value.scope).toEqual(SCOPE);
    expect(store.value.scope).toEqual(SCOPE);
    expect(store.value.store.runMetadata(RUN)).toBeUndefined();
    expect(await keystore.value.custody()).toMatchObject({ placement: "sidecar" });
    const broker = await c.egress(
      {},
      {
        append: () => Promise.resolve(),
        keyed: () => Promise.resolve(`hmac-sha256:${"0".repeat(64)}` as const),
      },
    );
    if (!broker.ok) {
      throw new Error(broker.error.code);
    }
    expect(broker.value.pid).not.toBe(process.pid);
    expect(children()).toEqual([broker.value.pid]);
    await broker.value.close();
  });

  it("dispatches the sandbox to sandbox.macos-seatbelt on macOS, and refuses with the core's own reason off it", () => {
    const mac = compose(world("mac")).sandbox(RUN_SEAMS);
    if (!mac.ok) {
      throw new Error(mac.error.code);
    }
    expect(mac.value.provider?.capabilities.backend.id).toBe("sandbox.macos-seatbelt");
    expect(mac.value.sandbox.configure(PROFILE_ONE)).toBeNull();
    for (const [os, code] of [
      ["linux", "backend_missing"],
      ["win32", "os_unsupported"],
      ["freebsd", "os_unsupported"],
    ] as const) {
      const facts = () => ({ os, arch: "arm64", kernel: "fixture" });
      const off = compose(world(os, { macosFacts: facts })).sandbox(RUN_SEAMS);
      if (!off.ok) {
        throw new Error(off.error.code);
      }
      expect(off.value.provider).toBeUndefined();
      expect(off.value.sandbox.configure(PROFILE_ONE)).toMatchObject({ code });
    }
  });
});

describe("construction (AC1)", () => {
  const deps = () => ({
    host: world("construct").host,
    fetch: (() => Promise.reject(new Error("unused"))) as typeof fetch,
    runs: runInputs(),
  });
  const config = { deployment: "local-t94b", scope: SCOPE };

  it("refuses each missing key and seam with a typed refusal at a non-empty path", () => {
    const keys: [object, string, readonly (string | number)[]][] = [
      [{ scope: SCOPE }, "config_invalid", ["config"]],
      [{ deployment: "local-t94b" }, "config_invalid", ["config"]],
      [
        { ...config, importedSecrets: ["lower_case"] },
        "config_invalid",
        ["config", "importedSecrets"],
      ],
    ];
    for (const [c, code, prefix] of keys) {
      const r = refusalOf(() => createLiveCoreComposition(c as never, deps()));
      expect(r?.code).toBe(code);
      expect(r?.path?.slice(0, prefix.length)).toEqual(prefix);
      expect(r?.path?.length).toBeGreaterThan(0);
    }
    for (const seam of ["host", "fetch", "runs"] as const) {
      const r = refusalOf(() =>
        createLiveCoreComposition(config, { ...deps(), [seam]: undefined }),
      );
      expect(r).toMatchObject({ code: "seam_missing", path: ["deps", seam] });
    }
    // The engine's seams are the composition's own since T94h; its run inputs are required instead.
    for (const input of ["identity", "authority", "definitions", "run"] as const) {
      const d = deps();
      const r = refusalOf(() =>
        createLiveCoreComposition(config, { ...d, runs: { ...d.runs, [input]: undefined } }),
      );
      expect(r).toMatchObject({ code: "seam_missing", path: ["deps", "runs", input] });
    }
  });

  it("calls no port, reads no host fact and starts no process", () => {
    const calls: string[] = [];
    const trap = (name: string) => () => {
      calls.push(name);
      throw new Error(`${name} was read at construction`);
    };
    const host = createCompositionHost({
      platform: trap("platform"),
      home: trap("home"),
      environment: trap("environment"),
      macosFacts: trap("macosFacts"),
      checkHelper: trap("checkHelper"),
      packageDir: trap("packageDir"),
      instructionFiles: trap("instructionFiles"),
    });
    const fetch = trap("fetch") as unknown as typeof globalThis.fetch;
    createLiveCoreComposition(config, { host, fetch, runs: runInputs() });
    expect(calls).toEqual([]);
    expect(children()).toEqual([]);
  });
});

// The import scan: package-graph.csv row 52's C0 edges and each edge's exported entry points.
const graph = readFileSync(join(REPO, "docs/2_canonical_spec_artifacts/package-graph.csv"), "utf8");
const row = graph.split("\n").find((l) => l.startsWith("sdk,")) ?? "";
const EDGES = new Set(
  (row.split(",")[6] ?? "").split(";").filter((d) => d !== "" && !d.includes("@")),
);
/** The `node:` built-ins a module may import: any in the host port, and T94a's own in its two modules. */
const NODE_ALLOWED: Readonly<Record<string, readonly string[] | "any">> = {
  "src/defaults/host.ts": "any",
  "src/defaults/sidecar.ts": ["node:child_process", "node:crypto"],
  "src/defaults/policy-files.ts": ["node:fs/promises", "node:path"],
};
const exportsOf = (pkg: string): string[] =>
  Object.keys(
    (
      JSON.parse(readFileSync(join(REPO, "packages", pkg, "package.json"), "utf8")) as {
        exports: Record<string, unknown>;
      }
    ).exports,
  );
const sources = (dir: string): string[] =>
  readdirSync(join(PKG, dir), { withFileTypes: true }).flatMap((e) =>
    e.isDirectory()
      ? sources(join(dir, e.name))
      : e.name.endsWith(".ts")
        ? [join(dir, e.name)]
        : [],
  );
/** Every module specifier `text` imports or re-exports, statically or by a literal dynamic import. */
function specifiers(file: string, text: string): string[] {
  const out: string[] = [];
  const visit = (node: ts.Node): void => {
    const spec =
      (ts.isImportDeclaration(node) || ts.isExportDeclaration(node)) && node.moduleSpecifier
        ? node.moduleSpecifier
        : ts.isCallExpression(node) && node.expression.kind === ts.SyntaxKind.ImportKeyword
          ? node.arguments[0]
          : undefined;
    if (spec && ts.isStringLiteralLike(spec)) {
      out.push(spec.text);
    }
    ts.forEachChild(node, visit);
  };
  visit(ts.createSourceFile(file, text, ts.ScriptTarget.Latest, true));
  return out;
}
/** Each import of `file` that the rule does not admit, as `<file>: <specifier>`. */
function strayImports(file: string, text: string): string[] {
  return specifiers(file, text).flatMap((s) => {
    if (s.startsWith(".")) {
      const at = relative(join(PKG, "src"), resolve(join(PKG, dirname(file)), s));
      return at.startsWith("..") ? [`${file}: ${s}`] : [];
    }
    if (s.startsWith("node:")) {
      const allowed = NODE_ALLOWED[file];
      return allowed === "any" || allowed?.includes(s) ? [] : [`${file}: ${s}`];
    }
    const m = /^@heniochos\/([a-z0-9-]+)(\/.+)?$/u.exec(s);
    const pkg = m?.[1];
    if (pkg === undefined || !EDGES.has(pkg)) {
      return [`${file}: ${s}`];
    }
    return exportsOf(pkg).includes(m?.[2] ? `.${m[2]}` : ".") ? [] : [`${file}: ${s}`];
  });
}

describe("the import scan of sdk's source (AC1)", () => {
  const files = sources("src");
  const read = (f: string) => readFileSync(join(PKG, f), "utf8");

  it("finds every import a declared C0 edge's entry point, a module inside the package, or an admitted node: built-in", () => {
    expect(files).toEqual(expect.arrayContaining(["src/defaults/live.ts", "src/defaults/host.ts"]));
    expect(EDGES.has("deployment") && EDGES.has("keystore") && !EDGES.has("server")).toBe(true);
    expect(files.flatMap((f) => strayImports(f, read(f)))).toEqual([]);
  });

  it("fails on a deep import, an undeclared package, a relative import leaving the package or a node: import elsewhere", () => {
    const live = "src/defaults/live.ts";
    for (const line of [
      'import { createEngine } from "@heniochos/kernel/src/engine.js";',
      'import { createEngine } from "@heniochos/kernel/dist/engine.js";',
      'import { serve } from "@heniochos/server";',
      'import lodash from "lodash";',
      'import fs from "fs";',
      'import { createEngine } from "../../../kernel/src/engine.js";',
      'import { readFileSync } from "node:fs";',
      'export const later = () => import("@heniochos/ledger/src/sqlite.js");',
    ]) {
      expect(strayImports(live, `${read(live)}\n${line}\n`)).toHaveLength(1);
    }
  });
});
