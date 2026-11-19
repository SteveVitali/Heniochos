// T48 AC1, AC3 and AC2's layering (REQ-SEC-516, -517, -518; SD-092). The workspace manifest validates
// against its committed schema and the loader agrees with it on the C0 slice; its digest changes with
// each field and enters the plan digest through the existing slot; later entry kinds refuse by kind;
// definition and repository layers only narrow and exclude, whatever their order; and every copy
// applies both credential lists, or lists them as read forbids where it binds. Every source and the
// fake home are seeded inside per-test temporary directories; credential files hold fake values only.
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import {
  type JsonSchema,
  digest,
  fakeCredential,
  normalizeSchema,
  validator,
} from "@heniochos/contracts";
import { type ResolvedPlan, behaviorProjection } from "@heniochos/contracts/compose";
import {
  type LoadedWorkspace,
  type WorkspaceLayer,
  bindProfile,
  loadWorkspaceManifest,
  narrowWorkspace,
  scanWorkspace,
} from "@heniochos/sandbox";
import { afterEach, describe, expect, it } from "vitest";
import { SCOPE, profile, tempTree, treeOf } from "./fakes.js";

const committed = (path: string) =>
  JSON.parse(
    readFileSync(new URL(`../../contracts/schemas/${path}`, import.meta.url), "utf8"),
  ) as JsonSchema & { properties: Record<string, { properties: Record<string, JsonSchema> }> };
const validates = (s: JsonSchema) =>
  ((n) => (n.ok ? validator(n.value) : () => ({ ok: false })))(normalizeSchema(s));
const manifestOk = validates(committed("workspace-manifest.1.json"));
const doc = (over: Record<string, unknown> = {}) => ({
  schema: "heniochos/workspace-manifest@1",
  entries: {
    src: { kind: "local", src: "/fixture/project", select: "all" },
    out: { kind: "dir", mode: 0o755 },
    "README.md": { kind: "file", content: { text: "hello\n" } },
  },
  ...over,
});
const loaded = (d: unknown): LoadedWorkspace => {
  const r = loadWorkspaceManifest(d);
  if (!r.ok) {
    throw new Error(`refused: ${r.error.code}`);
  }
  return r.value;
};
const drops: (() => void)[] = [];
const temp = (files: Record<string, string>) => {
  const t = tempTree(files);
  drops.push(() => t.drop());
  return t.dir;
};
afterEach(() => drops.splice(0).forEach((d) => d()));

describe("heniochos/workspace-manifest@1, the C0 slice (AC1)", () => {
  it("validates against the generated schema, and the loader agrees with it", () => {
    const full = doc({
      root: "/fixture/ws",
      exclude: ["**/*.log"],
      environment: { NODE_ENV: { value: "test", description: "mode" } },
      restoreScope: { exclude: ["node_modules/**"] },
    });
    expect(manifestOk(full).ok).toBe(true);
    expect(loadWorkspaceManifest(full).ok).toBe(true);
    for (const bad of [
      doc({ users: [{ name: "agent" }] }),
      doc({
        entries: {
          m: {
            kind: "mount",
            ref: { kind: "provider-volume", name: "v", token: "t" },
            readOnly: true,
          },
        },
      }),
      doc({ schema: "heniochos/workspace-manifest@2" }),
      doc({ entries: { "../up": { kind: "dir" } } }),
      doc({ entries: { x: { kind: "zip" } } }),
    ]) {
      expect(manifestOk(bad).ok).toBe(false);
      expect(loadWorkspaceManifest(bad).ok).toBe(false);
    }
  });

  it("refuses every later entry kind, a base, a blob and the git-tracked selection by name, though the schema spells them", () => {
    const sha = "a".repeat(40);
    const blob = {
      digest: `hmac-sha256:${"b".repeat(64)}`,
      origin: SCOPE,
      erasureScope: "conversation-1",
      epoch: 0,
      digestDomain: "keyed-content@1",
      byteLength: 1,
    };
    const later = [
      [
        { entries: { g: { kind: "git", repo: "https://code.example/r.git", ref: sha } } },
        ["entries", "g", "kind"],
      ],
      [
        { entries: { w: { kind: "worktree", repo: "/fixture/repo", base: sha, branch: "child" } } },
        ["entries", "w", "kind"],
      ],
      [{ entries: { a: { kind: "archive", ref: blob } } }, ["entries", "a", "kind"]],
      [
        {
          entries: {
            m: { kind: "mount", ref: { kind: "provider-volume", name: "v" }, readOnly: true },
          },
        },
        ["entries", "m", "kind"],
      ],
      [{ base: { image: "fixture-image" } }, ["base"]],
      [{ entries: { f: { kind: "file", content: { blob } } } }, ["entries", "f", "content"]],
      [
        { entries: { s: { kind: "local", src: "/fixture/project", select: "git-tracked" } } },
        ["entries", "s", "select"],
      ],
    ] as const;
    for (const [over, path] of later) {
      expect(manifestOk(doc(over)).ok, path.join()).toBe(true);
      expect(loadWorkspaceManifest(doc(over))).toMatchObject({
        ok: false,
        error: { code: "feature_unavailable", path },
      });
    }
  });

  it("refuses a credential-shaped value, an escaping path and an entry its own exclusions name", () => {
    expect(
      loadWorkspaceManifest(
        doc({ environment: { TOKEN: { value: fakeCredential("anthropic-api-key", 2) } } }),
      ),
    ).toMatchObject({
      ok: false,
      error: { code: "secret_in_manifest", path: ["environment", "TOKEN", "value"] },
    });
    expect(
      loadWorkspaceManifest(
        doc({ entries: { s: { kind: "local", src: "/fixture/../etc", select: "all" } } }),
      ),
    ).toMatchObject({ ok: false, error: { code: "path_escape" } });
    expect(loadWorkspaceManifest(doc({ exclude: ["src"] }))).toMatchObject({
      ok: false,
      error: { code: "exclusion_conflict", path: ["entries", "src"] },
    });
  });

  it("changes its digest with each field, and its digest enters the plan digest through bindings.sandbox.workspaceManifest", () => {
    const base = doc();
    const variants = [
      doc({ root: "/fixture/ws" }),
      doc({ exclude: ["**/*.log"] }),
      doc({ environment: { NODE_ENV: { value: "test" } } }),
      doc({ restoreScope: { exclude: ["node_modules/**"] } }),
      doc({ entries: { ...base.entries, extra: { kind: "dir" } } }),
      doc({ entries: { ...base.entries, out: { kind: "dir", mode: 0o700 } } }),
      doc({
        entries: { ...base.entries, "README.md": { kind: "file", content: { text: "bye\n" } } },
      }),
      doc({
        entries: { ...base.entries, src: { kind: "local", src: "/fixture/other", select: "all" } },
      }),
      doc({
        entries: {
          ...base.entries,
          src: { kind: "local", src: "/fixture/project", select: "all", readOnly: true },
        },
      }),
    ];
    const digests = [base, ...variants].map((d) => loaded(d).digest);
    expect(new Set(digests).size).toBe(digests.length);
    expect(loaded(JSON.parse(JSON.stringify(base))).digest).toBe(digests[0]);

    const slot = committed("plan.1.json").properties.bindings?.properties.sandbox as JsonSchema;
    const sandbox = (w: LoadedWorkspace) => ({
      backend: "local",
      configDigest: `sha256:${"5".repeat(64)}`,
      workspaceManifest: w.digest,
    });
    expect(validates(slot)(sandbox(loaded(base))).ok).toBe(true);
    const plan = (w: LoadedWorkspace) =>
      ({
        schema: "heniochos/plan@1",
        participantClass: "native",
        overlays: [],
        instances: [],
        bindings: { sandbox: sandbox(w), secrets: [] },
        identified: false,
      }) as unknown as ResolvedPlan;
    const planDigest = (w: LoadedWorkspace) => digest(behaviorProjection(plan(w)));
    expect(planDigest(loaded(base))).toEqual(planDigest(loaded(JSON.parse(JSON.stringify(base)))));
    expect(planDigest(loaded(base))).not.toEqual(planDigest(loaded(variants[0])));
  });
});

describe("definition and repository layers only narrow and exclude (AC2)", () => {
  const base = loaded(doc({ environment: { NODE_ENV: { value: "test" } } }));
  const layer = (
    scope: WorkspaceLayer["scope"],
    over: Record<string, unknown>,
  ): WorkspaceLayer => ({
    scope,
    workspace: doc({ environment: { NODE_ENV: { value: "test" } }, ...over }),
  });

  it("drops entries, marks them read-only and adds exclusions, the same in every order", () => {
    const layers = [
      layer("repository", {
        exclude: ["**/*.log"],
        entries: {
          src: { kind: "local", src: "/fixture/project", select: "all", readOnly: true },
          out: { kind: "dir", mode: 0o755 },
        },
      }),
      layer("definition", { environment: {}, restoreScope: { exclude: ["dist/**"] } }),
    ];
    const a = narrowWorkspace(base, layers);
    const b = narrowWorkspace(base, [...layers].reverse());
    expect(a.ok && b.ok && a.value.digest === b.value.digest).toBe(true);
    expect(a.ok && a.value.doc).toMatchObject({
      entries: { src: { readOnly: true }, out: { kind: "dir" } },
      exclude: ["**/*.log"],
      environment: {},
      restoreScope: { exclude: ["dist/**"] },
    });
    expect(a.ok && [Object.keys(a.value.doc.entries).sort(), a.value.doc.environment]).toEqual([
      ["out", "src"],
      {},
    ]);
  });

  it("refuses a repository layer that adds an entry, changes a source, lifts read-only or adds a name, naming the member", () => {
    const ro = narrowWorkspace(base, [
      layer("definition", {
        entries: {
          ...doc().entries,
          src: { kind: "local", src: "/fixture/project", select: "all", readOnly: true },
        },
      }),
    ]);
    if (!ro.ok) {
      throw new Error(ro.error.code);
    }
    const widening = [
      [
        base,
        {
          entries: {
            ...doc().entries,
            secrets: { kind: "local", src: "/fixture/elsewhere", select: "all" },
          },
        },
        ["entries", "secrets"],
      ],
      [
        base,
        { entries: { ...doc().entries, src: { kind: "local", src: "/fixture", select: "all" } } },
        ["entries", "src"],
      ],
      [ro.value, { entries: doc().entries }, ["entries", "src"]],
      [
        base,
        { environment: { NODE_ENV: { value: "test" }, EXTRA: { value: "1" } } },
        ["environment", "EXTRA"],
      ],
      [base, { root: "/fixture/elsewhere" }, ["root"]],
    ] as const;
    for (const [from, over, path] of widening) {
      expect(narrowWorkspace(from, [layer("repository", over)])).toMatchObject({
        ok: false,
        error: { code: "widening_layer", path: ["layers", 0, "workspace", ...path] },
      });
    }
    expect(
      narrowWorkspace(base, [{ scope: "user", workspace: doc() } as unknown as WorkspaceLayer]),
    ).toMatchObject({ ok: false, error: { code: "layer_unknown" } });
  });
});

describe("the default exclusions on every copy (AC3)", () => {
  const seeded = () => {
    const dir = temp({
      "home/project/app.ts": "export const x = 1;\n",
      "home/project/.env": `KEY=${fakeCredential("anthropic-api-key", 3)}\n`,
      "home/project/config/.npmrc": `//registry.example/:_authToken=${fakeCredential("npm-token", 4)}\n`,
      "home/.aws/credentials": fakeCredential("openai-api-key", 5),
      "home/notes.txt": "plain\n",
    });
    return { dir, home: join(dir, "home") };
  };

  it("leaves a seeded fake credential file and a store path out of a local copy, and counts them", async () => {
    const { dir, home } = seeded();
    const w = loaded(
      doc({
        entries: {
          project: { kind: "local", src: join(home, "project"), select: "all" },
          home: { kind: "local", src: home, select: "all" },
        },
      }),
    );
    const r = await scanWorkspace(w, { roots: { home }, into: join(dir, "ws") });
    expect(r.ok && r.value.excluded).toBe(5);
    expect(Object.keys(treeOf(join(dir, "ws"))).sort()).toEqual([
      "home/notes.txt",
      "home/project/app.ts",
      "project/app.ts",
    ]);
    expect(existsSync(join(dir, "ws", "home", ".aws"))).toBe(false);
    const without = await scanWorkspace(w, { into: join(dir, "ws2") });
    expect(without.ok && Object.keys(treeOf(join(dir, "ws2")))).toContain("home/.aws/credentials");
  });

  it("compiles them into read forbids where it binds, and copies nothing a bind serves", async () => {
    const { dir, home } = seeded();
    const w = loaded(doc({ entries: { ".": { kind: "local", src: home, select: "all" } } }));
    const r = await scanWorkspace(w, { roots: { home }, into: join(dir, "ws"), bind: true });
    expect(r.ok && [...r.value.forbids].sort((a, b) => a.path.localeCompare(b.path))).toEqual([
      { path: join(home, ".aws"), match: "subtree" },
      { path: join(home, "project", ".env"), match: "exact" },
      { path: join(home, "project", "config", ".npmrc"), match: "exact" },
    ]);
    expect(existsSync(join(dir, "ws", "notes.txt"))).toBe(false);
    const bound = bindProfile(profile(), r.ok ? r.value.forbids : []);
    expect(bound.fs?.read?.deny).toEqual(
      expect.arrayContaining([
        { path: join(home, ".aws"), match: "subtree" },
        { path: join(home, "project", ".env"), match: "exact" },
      ]),
    );
    expect(bound.fs?.write?.deny).toHaveLength(3);
  });

  it("refuses an entry that names an excluded path unless workspace.include covers it, and then lets it in once", async () => {
    const { dir, home } = seeded();
    const w = loaded(
      doc({
        entries: {
          ".env": { kind: "local", src: join(home, "project", ".env"), select: "all" },
          keys: { kind: "local", src: join(home, ".aws"), select: "all" },
        },
      }),
    );
    expect(await scanWorkspace(w, { roots: { home } })).toMatchObject({
      ok: false,
      error: { code: "credential_path_forbidden", path: ["entries", ".env"] },
    });
    const renamed = loaded(
      doc({
        entries: { config: { kind: "local", src: join(home, "project", ".env"), select: "all" } },
      }),
    );
    expect(await scanWorkspace(renamed, {})).toMatchObject({
      ok: false,
      error: { code: "credential_path_forbidden", path: ["entries", "config"] },
    });
    expect(
      await scanWorkspace(
        loaded(
          doc({ entries: { gone: { kind: "local", src: join(dir, "missing"), select: "all" } } }),
        ),
        {},
      ),
    ).toMatchObject({ ok: false, error: { code: "entry_unreachable" } });
    const r = await scanWorkspace(w, {
      roots: { home },
      include: [join(home, "project", ".env"), join(home, ".aws")],
      into: join(dir, "ws"),
    });
    expect(r.ok && [r.value.included, r.value.excluded]).toEqual([2, 0]);
    expect(Object.keys(treeOf(join(dir, "ws"))).sort()).toEqual([".env", "keys/credentials"]);
    expect(
      await scanWorkspace(
        loaded(doc({ entries: { ".env": { kind: "file", content: { text: "A=1\n" } } } })),
        { include: ["/fixture"] },
      ),
    ).toMatchObject({ ok: false, error: { code: "credential_path_forbidden" } });
  });
});
