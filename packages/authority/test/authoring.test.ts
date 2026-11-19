// T62 AC1 (REQ-SEC-602, -603; SD-119): PolicyAuthoring. Each REQ-SEC-602 scope list (path, host, argv,
// tool, finite set) normalizes to one canonical display, held line for line to testkit's shared view
// vectors that every surface renders; a policy's display shows its forbids as deny-overrides and
// exclusions; and a preview bound to the policy, compiler, preset, workspace and fidelity digests is
// refused before commit when any one of them moves, one fixture per digest. Every path is fictitious.
import { type Digest, ok } from "@heniochos/contracts";
import {
  GRANT_PRESETS,
  POLICY_SCHEMA,
  PREVIEW_DIGESTS,
  type PolicyWrite,
  createPolicyAuthoring,
  displayPolicy,
  displayScope,
  monitorVersionRecord,
  normalizeCapability,
  parsePolicy,
} from "@heniochos/authority";
import { APPROVAL_VIEW_VECTORS } from "@heniochos/testkit";
import { describe, expect, it } from "vitest";

const H = (c: string) => `sha256:${c.repeat(64)}` as Digest;
const norm = (v: object) => {
  const n = normalizeCapability(v);
  if (!n.ok) {
    throw new Error(n.error.code);
  }
  return n.value;
};
const paths = (include: string[], except: string[] = []) => ({ include, except });
const DOC = {
  schema: POLICY_SCHEMA,
  presets: ["heniochos/preset/read-only@1"],
  forbid: [
    { id: "no-private", kind: "fs.read", scope: { paths: paths(["/fixture/data/private/**"]) } },
    { id: "no-top", kind: "fs.read", scope: { paths: paths(["/fixture/*"]) } },
  ],
  grants: [
    { id: "data", kind: "fs.read", scope: { paths: paths(["/fixture/data/**"]) }, mode: "permit" },
    {
      id: "notes",
      kind: "fs.read",
      scope: { paths: paths(["/fixture/notes.txt"]) },
      mode: "ask",
      approvalClass: "principal",
    },
    {
      id: "fetch",
      kind: "net.fetch",
      scope: { hosts: ["api.example.org:443"], methods: ["GET"] },
      mode: "permit",
    },
  ],
};

describe("one canonical display per scope form (AC1; REQ-SEC-602)", () => {
  it.each(APPROVAL_VIEW_VECTORS.map((v) => [v.name, v] as const))(
    "the %s form displays exactly the shared vector's lines",
    (_name, v) => {
      expect(displayScope(norm(v.requirement))).toEqual(v.view.scope);
    },
  );

  it("an equivalent spelling of each form normalizes to the same display", () => {
    const messy = [
      {
        kind: "fs.read",
        scope: {
          paths: paths(
            ["/fixture/notes.txt", "/fixture/docs/*", "/fixture/data/**", "/fixture/data/**"],
            ["/fixture/data/private/**", "/fixture/data/private/**"],
          ),
        },
      },
      {
        kind: "net.fetch",
        scope: {
          hosts: ["API.Example.NET:443", "192.0.2.10:8443", "*.Example.org:443"],
          methods: ["HEAD", "GET"],
        },
      },
      {
        kind: "exec",
        scope: {
          program: "git",
          commands: [
            [["git"], ["status", "log"]],
            [["git"], ["log", "status"]],
          ],
          cwd: paths(["/fixture/work/**"]),
          network: "none",
          pty: false,
        },
      },
    ];
    expect(messy.map((m) => displayScope(norm(m)))).toEqual(
      APPROVAL_VIEW_VECTORS.slice(0, 3).map((v) => v.view.scope),
    );
  });

  it("shows tool identities, opaque commands, sockets and bounds with their exact semantics", () => {
    const tool = norm({
      kind: "code.exec",
      scope: {
        isolate: "v8",
        limits: { schema: { id: "heniochos/code-limits@1", digest: H("1") }, digest: H("2") },
        bindings: [{ tool: "read", versions: "^1.2.0", implDigest: H("3") }],
      },
    });
    expect(displayScope(tool)).toEqual([
      "code.exec isolate: v8 [exactly this]",
      `code.exec limits: {"digest":"${H("2")}","schema":{"digest":"${H("1")}","id":"heniochos/code-limits@1"}} [exactly this]`,
      `code.exec bindings: read ^1.2.0 ${H("3")} [exactly this tool identity within the version range]`,
    ]);
    expect(
      displayScope(
        norm({
          kind: "exec",
          scope: {
            program: "bash",
            commands: "opaque",
            cwd: paths(["/fixture/work/**"]),
            network: "proxy",
            pty: true,
          },
        }),
      )[1],
    ).toBe("exec commands: opaque [any command, unparsed; held only by an opaque grant]");
    expect(
      displayScope(
        norm({
          kind: "sandbox.weaken",
          scope: { mode: "network-direct", placement: "exec", socket: "/fixture/run/agent.sock" },
        }),
      ),
    ).toContain("sandbox.weaken socket: /fixture/run/agent.sock [exactly this path]");
    expect(
      displayScope(
        norm({
          kind: "model.call",
          scope: { purpose: "turn", maxCost: { coefficient: "150", scale: 2 } },
        }),
      ),
    ).toEqual([
      "model.call purpose: turn [exactly this]",
      "model.call maxCost: 1.5 [at most this]",
    ]);
    expect(
      displayScope(
        norm({
          kind: "budget.extend",
          scope: { dimension: "steps", by: { coefficient: "5", scale: 3 } },
        }),
      )[1],
    ).toBe("budget.extend by: 0.005 [at most this]");
  });
});

describe("a policy's display shows deny-overrides and exclusions (AC1; REQ-SEC-602)", () => {
  it("lists the presets, the floor, each forbid and, under each grant, how each forbid of its kind overrides it", () => {
    const doc = parsePolicy(DOC);
    if (!doc.ok) {
      throw new Error(doc.error.code);
    }
    const preset = GRANT_PRESETS["heniochos/preset/read-only@1"] as { digest: Digest };
    expect(
      displayPolicy(doc.value, [{ id: "heniochos/preset/read-only@1", digest: preset.digest }]),
    ).toEqual([
      `preset heniochos/preset/read-only@1 ${preset.digest}`,
      ...[
        "floor/protected-paths",
        "floor/git-push",
        "floor/history-rewrite",
        "floor/secret-unbound",
        "floor/foreign-store",
        "floor/unattended-unsandboxed",
      ].map((r) => `${r}: always denies; no grant or approval overrides it`),
      "forbid no-private: fs.read paths: /fixture/data/private/** [the subtree, its root included]",
      "forbid no-top: fs.read paths: /fixture/* [the immediate children only]",
      "grant data (permit): fs.read paths: /fixture/data/** [the subtree, its root included]",
      "grant data (permit): forbid no-private is an exclusion inside it; the exclusion wins",
      "grant data (permit): forbid no-top wins wherever both match",
      "grant notes (ask, principal): fs.read paths: /fixture/notes.txt [exactly this path]",
      "grant notes (ask, principal): forbid no-private wins wherever both match",
      "grant notes (ask, principal): forbid no-top denies all of it",
      "grant fetch (permit): net.fetch hosts: api.example.org:443 [exactly this host, port 443]",
      "grant fetch (permit): net.fetch methods: GET [exactly these]",
      "unmatched: deny",
    ]);
  });

  it("names a floor rule an operator layer lifts", () => {
    const doc = parsePolicy({ schema: POLICY_SCHEMA, floor: { lift: ["floor/git-push"] } });
    if (!doc.ok) {
      throw new Error(doc.error.code);
    }
    expect(displayPolicy(doc.value)).toContain(
      "floor/git-push: lifted by the operator layer for this run",
    );
  });
});

describe("a preview binds five digests and a moved one is refused before commit (AC1, AC8 INJ-04o; REQ-SEC-603)", () => {
  function authoring() {
    const now = {
      workspace: H("a"),
      fidelity: H("b"),
      compiler: H("c"),
      preset: (GRANT_PRESETS["heniochos/preset/read-only@1"] as { digest: Digest }).digest,
    };
    const writes: PolicyWrite[] = [];
    const made = createPolicyAuthoring({
      workspace: () => now.workspace,
      fidelity: () => now.fidelity,
      compiler: () => now.compiler,
      presets: (id) => (id === "heniochos/preset/read-only@1" ? { digest: now.preset } : undefined),
      commit: async (w) => (
        writes.push(w),
        ok({ stream: { kind: "control" }, seq: writes.length, hash: H("e") } as never)
      ),
    });
    if (!made.ok) {
      throw new Error(made.error.code);
    }
    const preview = made.value.preview(DOC);
    if (!preview.ok) {
      throw new Error(preview.error.code);
    }
    return { a: made.value, now, writes, preview: preview.value };
  }

  it("commits an unchanged preview once, with the document and the binding it was reviewed under", async () => {
    const { a, writes, preview } = authoring();
    const doc = parsePolicy(DOC);
    expect(Object.keys(preview.binding)).toEqual([...PREVIEW_DIGESTS]);
    expect(preview.binding).toMatchObject({
      policy: doc.ok && doc.value.digest,
      workspace: H("a"),
      fidelity: H("b"),
      compiler: H("c"),
    });
    expect((await a.commit(preview, DOC)).ok).toBe(true);
    expect(writes.map((w) => [w.document.digest, w.preview, w.binding])).toEqual([
      [doc.ok && doc.value.digest, preview.digest, preview.binding],
    ]);
  });

  const moves: readonly [string, (t: ReturnType<typeof authoring>) => object][] = [
    ["policy", () => ({ ...DOC, grants: DOC.grants.slice(1) })],
    ["compiler", (t) => ((t.now.compiler = H("d")), DOC)],
    ["preset", (t) => ((t.now.preset = H("f")), DOC)],
    ["workspace", (t) => ((t.now.workspace = H("0")), DOC)],
    ["fidelity", (t) => ((t.now.fidelity = H("9")), DOC)],
  ];
  it.each(moves)(
    "refuses binding_changed naming the %s digest when it moves before commit, and commits nothing",
    async (name, move) => {
      const t = authoring();
      const doc = move(t);
      expect(await t.a.commit(t.preview, doc)).toMatchObject({
        ok: false,
        error: { code: "binding_changed", path: ["binding", name] },
      });
      expect(t.writes).toEqual([]);
    },
  );

  it("refuses a tampered preview, an unknown preset and an unreadable digest, and defaults the compiler to the monitor version", async () => {
    const t = authoring();
    expect(await t.a.commit({ ...t.preview, lines: t.preview.lines.slice(1) }, DOC)).toMatchObject({
      ok: false,
      error: { code: "binding_changed", path: ["preview"] },
    });
    expect(t.a.preview({ ...DOC, presets: ["heniochos/preset/unknown@1"] })).toMatchObject({
      ok: false,
      error: { code: "preset_unknown", path: ["presets", 0] },
    });
    const plain = createPolicyAuthoring({
      workspace: () => H("a"),
      fidelity: () => "unbound" as Digest,
      commit: async () => ok({} as never),
    });
    expect(plain.ok && plain.value.preview({ schema: POLICY_SCHEMA })).toMatchObject({
      ok: false,
      error: { code: "context_unavailable", path: ["binding", "fidelity"] },
    });
    const defaulted = createPolicyAuthoring({
      workspace: () => H("a"),
      fidelity: () => H("b"),
      commit: async () => ok({} as never),
    });
    expect(defaulted.ok && defaulted.value.preview({ schema: POLICY_SCHEMA })).toMatchObject({
      ok: true,
      value: { binding: { compiler: monitorVersionRecord().digest } },
    });
    expect(createPolicyAuthoring({} as never)).toMatchObject({
      ok: false,
      error: { code: "config_invalid" },
    });
    expect(t.writes).toEqual([]);
  });
});
