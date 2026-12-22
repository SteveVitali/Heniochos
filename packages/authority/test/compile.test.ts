// T49 AC2 and AC6 (REQ-SEC-215, REQ-SEC-438; SD-113): one compile per grant-set version gives the
// monitor table, one profile per placement and one egress policy per placement, each stamped with the
// version's grant-set digest; a second compile of a version is served from its cache; and every field
// the input leaves out compiles to its deny value. Every generated profile carries the custody
// denials, the probe fixture asserts each REQ-SEC-438 target unreachable, and a mutant profile missing
// any denial fails. FIX.17 (ADR-425): a placement with no network compiles to none under any grant.
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { check, digest, unwrap } from "@heniochos/contracts";
import type { EgressPreset, SandboxProfile } from "@heniochos/contracts/authority";
import { CUSTODY_TARGETS } from "@heniochos/contracts/compute";
import {
  CUSTODY_TARGET_SOURCES,
  type PlacementCompile,
  type PlacementInput,
  type RunAdmission,
  compileAuthority,
  createAuthority,
  custodyDenials,
  unprovenTargets,
} from "@heniochos/authority";
import { describe, expect, it } from "vitest";
import {
  BROKER,
  EXEC,
  FACTS,
  FORBID_READ,
  G,
  MCP,
  ROOTS,
  STORE,
  WORK,
  fakeBackend,
  headerSeam,
  ids,
  operator,
} from "./admission-support.js";

const schema = (path: string) =>
  JSON.parse(
    readFileSync(
      fileURLToPath(new URL(`../../contracts/schemas/${path}`, import.meta.url)),
      "utf8",
    ),
  ) as Record<string, unknown>;
const PRESET_BODY = {
  id: "heniochos/egress-preset/registry-readonly@1",
  version: 1,
  destinations: [],
  routes: [
    {
      id: "npm-registry",
      from: {},
      upstream: { origin: "https://registry.npmjs.org", tls: "verify" },
      verdict: "permit",
      http: [{ methods: ["GET"], paths: { prefix: ["/"] }, query: "none" }],
      credential: { slot: "authorization" },
    },
  ],
};
const PRESET = {
  ...PRESET_BODY,
  digest: unwrap(digest(PRESET_BODY), "fixture"),
} as unknown as EgressPreset;
const FULL: PlacementInput = {
  ...EXEC,
  forbids: [{ path: `${WORK}/.env`, match: "exact" }],
  presets: [PRESET],
};

async function admitted(
  grants: readonly object[],
  placements: readonly PlacementInput[] = [FULL, MCP],
  forbid: readonly object[] = [FORBID_READ],
) {
  const seam = headerSeam();
  const a = createAuthority(
    { policies: [operator(grants, forbid)], roots: ROOTS, broker: BROKER },
    { store: STORE, ids: ids(), header: seam.header, append: seam.append, egress: () => [] },
  );
  if (!a.ok) {
    throw new Error(a.error.code);
  }
  const backend = fakeBackend();
  const run = await a.value.admit({
    runId: "run-1",
    facts: FACTS,
    placements,
    backend,
  } as RunAdmission);
  if (!run.ok) {
    throw new Error(JSON.stringify(run.error.issues));
  }
  return { run: run.value, backend };
}

describe("one compile per version (AC2; REQ-SEC-215)", () => {
  it("yields the three artifacts, one profile per placement, all stamped with one grant-set digest", async () => {
    const { run } = await admitted([G.read, G.write, G.exec, G.fetch]);
    const c = run.compile();
    const d = run.view().digest;
    expect(
      [
        c.grantSet,
        c.monitor.grantSet,
        ...c.placements.flatMap((p) => [p.profile.grantSet, p.egress.grantSet]),
      ].every((x) => x === d),
    ).toBe(true);
    expect(c.placements.map((p) => [p.placement, p.profile.placement, p.egress.placement])).toEqual(
      [
        ["exec-1", "exec-1", "exec-1"],
        ["mcp-1", "mcp-1", "mcp-1"],
      ],
    );
    expect(Object.keys(c.monitor.grants).sort()).toEqual([
      "exec",
      "fs.read",
      "fs.write",
      "net.fetch",
    ]);
    for (const p of c.placements) {
      expect(check(schema("sandbox-profile.1.json"), p.profile).ok, p.placement).toBe(true);
      expect(check(schema("egress-policy.1.json"), p.egress).ok, p.placement).toBe(true);
    }
    expect(
      c.placements[0]?.egress.destinations.map((r) => [
        r.match.host,
        r.match.port,
        r.mode,
        r.verdict,
      ]),
    ).toEqual([["api.example.org", 443, "tunnel", "permit"]]);
    expect(c.placements[0]?.egress.routes.map((r) => [r.id, r.from.preset])).toEqual([
      ["preset:npm-registry", PRESET.id],
    ]);
    // The credential slot T60's broker binds (MAP-MC R7) reaches the compiled route unbound.
    expect(c.placements[0]?.egress.routes[0]?.credential).toEqual({ slot: "authorization" });
    expect(c.placements[0]?.profile.net).toEqual({ mode: "broker", endpoints: [...BROKER] });
    expect(c.placements[1]?.profile.net).toEqual({ mode: "none" });
    expect(c.placements[1]?.profile.fs?.write).toBeUndefined();
  });

  it("serves a second compile of the same version from its cache, and compiles a new version once", async () => {
    const { run } = await admitted([G.read, G.exec, G.ask]);
    const first = run.compile();
    expect(run.compile()).toBe(first);
    expect(run.compiles()).toBe(1);
    const ask = run
      .view()
      .grants()
      .find((g) => g.mode === "ask")?.id.id as string;
    expect((await run.revoke(ask, "operator")).ok).toBe(true);
    expect(run.compile().version).toBe(2);
    expect(run.compile()).toBe(run.compile());
    expect(run.compiles()).toBe(2);
  });

  // Every field of the compile input, deleted in turn: what it gave compiles to the deny value.
  const DELETIONS: readonly {
    field: string;
    grants: readonly object[];
    placement: PlacementInput;
    holds: (
      p: SandboxProfile,
      e: { destinations: readonly unknown[]; routes: readonly unknown[] },
    ) => boolean;
  }[] = [
    {
      field: "fs.read grants",
      grants: [G.write, G.exec],
      placement: FULL,
      holds: (p) => (p.fs?.read?.allow ?? []).every((r) => r.path === WORK),
    },
    {
      field: "fs.write grants",
      grants: [G.read, G.exec],
      placement: FULL,
      holds: (p) => (p.fs?.write?.allow ?? []).every((r) => r.path === WORK),
    },
    {
      field: "workspace",
      grants: [G.exec],
      placement: { ...FULL, workspace: [] },
      holds: (p) => (p.fs?.read?.allow ?? []).length === 0 && p.fs?.write === undefined,
    },
    {
      field: "network grants",
      grants: [G.read, G.exec],
      placement: { ...FULL, presets: [] },
      holds: (p, e) => p.net?.mode === "none" && e.destinations.length === 0,
    },
    {
      field: "egress presets",
      grants: [G.exec],
      placement: { ...FULL, presets: [] },
      holds: (p, e) => e.routes.length === 0 && p.net?.mode === "none",
    },
    {
      field: "bound read forbids",
      grants: [G.exec],
      placement: { ...FULL, forbids: [] },
      holds: (p) => !(p.fs?.read?.deny ?? []).some((r) => r.path.endsWith(".env")),
    },
    {
      field: "the exec kind",
      grants: [G.read],
      placement: { ...FULL, kind: "mcp-stdio" },
      holds: (p, e) =>
        p.fs?.write === undefined &&
        e.destinations.length === 0 &&
        JSON.stringify((e.routes as readonly { id: string }[]).map((r) => r.id)) ===
          JSON.stringify(["preset:npm-registry"]),
    },
    {
      field: "every grant and placement field",
      grants: [],
      placement: { id: "exec-1", kind: "exec" },
      holds: (p, e) =>
        (p.fs?.read?.allow ?? []).length === 0 &&
        p.fs?.write === undefined &&
        p.net?.mode === "none" &&
        p.extensions === undefined &&
        e.destinations.length + e.routes.length === 0,
    },
  ];
  it.each(DELETIONS)(
    "compiles a deleted $field to its deny value",
    async ({ grants, placement, holds }) => {
      const { run } = await admitted(grants, [placement]);
      const [c] = run.compile().placements;
      expect(c && holds(c.profile, c.egress)).toBe(true);
      expect(c?.profile.extensions).toBeUndefined();
    },
  );

  it("compiles a deleted broker endpoint list to no network, as an issue when the placement has egress rules", async () => {
    const { run } = await admitted([G.fetch, G.exec]);
    const c = compileAuthority(run.view(), { placements: [EXEC], roots: ROOTS });
    expect(
      c.ok && [c.value.placements[0]?.profile.net, c.value.issues.map((i) => [i.code, i.rule])],
    ).toEqual([{ mode: "none" }, [["unenforceable_bound", "broker"]]]);
  });

  it("compiles a placement with no network to no destination and no broker issue under a fetch grant, refuses it a preset, and changes no digest without a network grant (FIX.17)", async () => {
    const { run } = await admitted([G.fetch, G.exec]);
    const none: PlacementInput = { ...EXEC, id: "exec-none", network: "none" };
    // No broker endpoint, as an eval's scoring run: the networked placement beside it keeps its issue.
    const c = compileAuthority(run.view(), { placements: [EXEC, none], roots: ROOTS });
    const read = (x: PlacementCompile | undefined) => [
      x?.profile.net,
      x?.egress.destinations,
      x?.egress.routes,
      x?.egress.addresses.literals,
    ];
    expect(
      c.ok && [
        read(c.value.placements[1]),
        c.value.issues.map((i) => [i.code, i.rule, i.placement]),
      ],
    ).toEqual([[{ mode: "none" }, [], [], []], [["unenforceable_bound", "broker", "exec-1"]]]);
    // With the broker configured, the networked placement is brokered and the other is not.
    const b = compileAuthority(run.view(), {
      placements: [EXEC, none],
      roots: ROOTS,
      broker: BROKER,
    });
    expect(b.ok && b.value.placements.map((p) => p.profile.net?.mode)).toEqual(["broker", "none"]);
    expect(
      compileAuthority(run.view(), { placements: [{ ...none, presets: [PRESET] }], roots: ROOTS }),
    ).toMatchObject({
      ok: false,
      error: { code: "config_invalid", path: ["placements", "exec-none", "presets"] },
    });
    // With no network grant, the member is written into no artifact: equal profile and egress digests.
    const plain = (await admitted([G.read, G.write, G.exec])).run.view();
    const digests = [EXEC, { ...EXEC, network: "none" } as const].map((p) => {
      const d = compileAuthority(plain, { placements: [p], roots: ROOTS, broker: BROKER });
      return d.ok ? [d.value.profileDigest, d.value.egressDigest] : d.error.code;
    });
    // The plain placement compiles (its two digests, never a code), and the member's digests equal them.
    expect([digests[0]?.length, digests[1]]).toEqual([2, digests[0]]);
  });

  it("refuses a placement given twice and a preset whose digest is not its body's", async () => {
    const { run } = await admitted([G.exec]);
    expect(compileAuthority(run.view(), { placements: [EXEC, EXEC], roots: ROOTS })).toMatchObject({
      ok: false,
      error: { code: "config_invalid" },
    });
    expect(
      compileAuthority(run.view(), {
        placements: [{ ...EXEC, presets: [{ ...PRESET, version: 2 }] }],
        roots: ROOTS,
      }),
    ).toMatchObject({ ok: false, error: { code: "digest_mismatch" } });
  });
});

describe("the custody denials (AC6; REQ-SEC-438)", () => {
  it("carries every denial in every generated profile, and the probe asserts each target unreachable", async () => {
    const { run, backend } = await admitted([G.read, G.write, G.exec, G.fetch]);
    const profiles = run.compile().placements.map((p) => p.profile);
    const snapshot = profiles.map((p) => ({
      placement: p.placement,
      readDeny: p.fs?.read?.deny,
      writeDeny: p.fs?.write?.deny ?? null,
      forbid: p.fs?.forbid,
      net: p.net,
      extensions: p.extensions ?? null,
    }));
    expect(snapshot).toMatchInlineSnapshot(`
      [
        {
          "extensions": null,
          "forbid": [
            "heniochos/credential-stores@1",
            "heniochos/credential-files@1",
          ],
          "net": {
            "endpoints": [
              {
                "kind": "unix",
                "path": "/fixture/run/broker.sock",
              },
            ],
            "mode": "broker",
          },
          "placement": "exec-1",
          "readDeny": [
            {
              "match": "subtree",
              "path": "/fixture/custody",
            },
            {
              "match": "subtree",
              "path": "/fixture/data/private",
            },
            {
              "match": "subtree",
              "path": "/fixture/data/secret",
            },
            {
              "match": "subtree",
              "path": "/fixture/keystore",
            },
            {
              "match": "exact",
              "path": "/fixture/work/.env",
            },
          ],
          "writeDeny": [
            {
              "match": "subtree",
              "path": "/fixture/custody",
            },
            {
              "match": "subtree",
              "path": "/fixture/keystore",
            },
            {
              "match": "exact",
              "path": "/fixture/work/.bash_login",
            },
            {
              "match": "exact",
              "path": "/fixture/work/.bash_profile",
            },
            {
              "match": "exact",
              "path": "/fixture/work/.bashrc",
            },
            {
              "match": "subtree",
              "path": "/fixture/work/.claude",
            },
            {
              "match": "subtree",
              "path": "/fixture/work/.codex",
            },
            {
              "match": "subtree",
              "path": "/fixture/work/.cursor",
            },
            {
              "match": "exact",
              "path": "/fixture/work/.env",
            },
            {
              "match": "exact",
              "path": "/fixture/work/.git/config",
            },
            {
              "match": "subtree",
              "path": "/fixture/work/.git/hooks",
            },
            {
              "match": "subtree",
              "path": "/fixture/work/.git/info",
            },
            {
              "match": "exact",
              "path": "/fixture/work/.gitmodules",
            },
            {
              "match": "subtree",
              "path": "/fixture/work/.heniochos",
            },
            {
              "match": "exact",
              "path": "/fixture/work/.mcp.json",
            },
            {
              "match": "exact",
              "path": "/fixture/work/.profile",
            },
            {
              "match": "exact",
              "path": "/fixture/work/.vscode/mcp.json",
            },
            {
              "match": "exact",
              "path": "/fixture/work/.zlogin",
            },
            {
              "match": "exact",
              "path": "/fixture/work/.zprofile",
            },
            {
              "match": "exact",
              "path": "/fixture/work/.zshenv",
            },
            {
              "match": "exact",
              "path": "/fixture/work/.zshrc",
            },
            {
              "match": "exact",
              "path": "/fixture/work/AGENTS.md",
            },
            {
              "match": "exact",
              "path": "/fixture/work/CLAUDE.md",
            },
            {
              "match": "exact",
              "path": "/fixture/work/GEMINI.md",
            },
          ],
        },
        {
          "extensions": null,
          "forbid": [
            "heniochos/credential-stores@1",
            "heniochos/credential-files@1",
          ],
          "net": {
            "mode": "none",
          },
          "placement": "mcp-1",
          "readDeny": [
            {
              "match": "subtree",
              "path": "/fixture/custody",
            },
            {
              "match": "subtree",
              "path": "/fixture/data/private",
            },
            {
              "match": "subtree",
              "path": "/fixture/data/secret",
            },
            {
              "match": "subtree",
              "path": "/fixture/keystore",
            },
          ],
          "writeDeny": null,
        },
      ]
    `);
    for (const p of profiles) {
      expect(custodyDenials(p, ROOTS, ["/fixture/run/broker.sock"]), p.placement).toEqual([]);
    }
    expect(backend.seen.length).toBe(profiles.length);
    for (const p of profiles) {
      expect(unprovenTargets(await backend.probe(p))).toEqual([]);
    }
    expect(Object.keys(CUSTODY_TARGET_SOURCES)).toEqual([...CUSTODY_TARGETS]);
    expect(
      Object.keys(
        (schema("probe-report.1.json").properties as Record<string, { properties: object }>).custody
          ?.properties ?? {},
      ).sort(),
    ).toEqual([...CUSTODY_TARGETS].sort());
  });

  it("fails a mutant profile missing any one denial", async () => {
    const { run } = await admitted([G.write, G.exec, G.fetch], [FULL]);
    const p = run.compile().placements[0]?.profile as SandboxProfile;
    const drop = <R extends { readonly path: string }>(
      rules: readonly R[] | undefined,
      root: string,
    ): R[] => (rules ?? []).filter((r) => r.path !== root);
    const mutants: readonly [string, SandboxProfile][] = [
      ...ROOTS.flatMap((r): [string, SandboxProfile][] => [
        [
          `reads of the ${r.purpose} root`,
          {
            ...p,
            fs: { ...p.fs, read: { ...p.fs?.read, deny: drop(p.fs?.read?.deny, r.root) } },
          } as SandboxProfile,
        ],
        [
          `writes to the ${r.purpose} root`,
          {
            ...p,
            fs: { ...p.fs, write: { ...p.fs?.write, deny: drop(p.fs?.write?.deny, r.root) } },
          } as SandboxProfile,
        ],
      ]),
      [
        "an unapproved Unix socket (the session bus)",
        {
          ...p,
          net: {
            mode: "broker",
            endpoints: [...BROKER, { kind: "unix", path: "/fixture/run/user/bus" }],
          },
        } as SandboxProfile,
      ],
      [
        "a weaker-mode extension",
        { ...p, extensions: [{ authorization: run.bound, mode: "none" }] } as SandboxProfile,
      ],
    ];
    for (const [name, m] of mutants) {
      expect(custodyDenials(m, ROOTS, ["/fixture/run/broker.sock"]).length, name).toBeGreaterThan(
        0,
      );
    }
  });
});

/** The canonical digest of `EXEC`'s profile under AC2's grants, measured at T94n.4c's close (bd0d688a). */
const BASE_PROFILE = "sha256:8eb826414bbc1b8544f18f860cbe721f1c9b1811e2e3fc0ba599ac809abb3310";

describe("the read-only placement root (T94n.5 AC2; ADR-352)", () => {
  const PARENT = "/fixture/temp/skills";
  const ROOT = `${PARENT}/run-1`;
  const write = (path: string) => ({
    kind: "fs.write",
    scope: { paths: { include: [path], except: [] }, mode: "create" },
    mode: "permit",
  });
  // An `fs.write` grant over `/**`, the host's grant over the mounts' parent and one inside it.
  const GRANTS = [G.read, G.write, write("/**"), write(`${PARENT}/**`), write(`${ROOT}/x/**`)];
  const profileOf = async (placement: PlacementInput) =>
    (await admitted(GRANTS, [placement])).run.compile().placements[0]?.profile;
  const code = async (placements: readonly PlacementInput[]) => {
    const a = createAuthority(
      { policies: [operator([G.exec], [])], roots: ROOTS },
      { store: STORE, ids: ids(), header: headerSeam().header, egress: () => [] },
    );
    const run = a.ok
      ? await a.value.admit({
          runId: "run-1",
          facts: FACTS,
          placements,
          backend: fakeBackend(),
        } as RunAdmission)
      : a;
    return run.ok ? "admitted" : (run.error as { refusal?: { code: string } }).refusal?.code;
  };

  it("reads the root alone, after every rule, and never writes it or its parent, under a write grant over /**", async () => {
    const before = await profileOf(EXEC);
    const p = await profileOf({ ...EXEC, readOnly: [ROOT] });
    const under = (path: string) => path === PARENT || path.startsWith(`${PARENT}/`);
    // `read.allow` is the placement's own rules, then the root: not its parent, not a skill root.
    expect(p?.fs?.read?.allow).toEqual([
      ...(before?.fs?.read?.allow ?? []),
      { path: ROOT, match: "subtree" },
    ]);
    expect(p?.fs?.write?.deny).toEqual(
      expect.arrayContaining([
        { path: ROOT, match: "subtree" },
        { path: PARENT, match: "subtree" },
      ]),
    );
    expect((before?.fs?.write?.allow ?? []).filter((r) => under(r.path))).toHaveLength(2);
    expect((p?.fs?.write?.allow ?? []).filter((r) => under(r.path))).toEqual([]);
    expect(p?.fs?.write?.allow).toEqual(
      (before?.fs?.write?.allow ?? []).filter((r) => !under(r.path)),
    );
  });

  it("compiles a placement with no read-only root byte for byte as before", async () => {
    const before = await profileOf(EXEC);
    expect(JSON.stringify(await profileOf({ ...EXEC, readOnly: [] }))).toBe(JSON.stringify(before));
    // The canonical digest of this profile at T94n.4c's close (bd0d688a), before the member existed.
    expect(unwrap(digest(before), "profile")).toBe(BASE_PROFILE);
  });

  it("refuses config_invalid a relative root, one on an mcp-stdio placement and one overlapping a workspace", async () => {
    expect(await code([{ ...EXEC, readOnly: [ROOT] }])).toBe("admitted");
    for (const placements of [
      [{ ...EXEC, readOnly: ["fixture/temp/skills/run-1"] }],
      [{ ...EXEC, readOnly: [`${PARENT}/../run-1`] }],
      [EXEC, { ...MCP, workspace: [], readOnly: [ROOT] }],
      [{ ...EXEC, readOnly: [WORK] }],
      [{ ...EXEC, readOnly: [`${WORK}/skills`] }],
      [{ ...EXEC, readOnly: ["/fixture"] }],
      [
        { ...EXEC, readOnly: [ROOT] },
        { ...MCP, workspace: [`${ROOT}/w`] },
      ],
    ] as PlacementInput[][]) {
      expect(await code(placements), JSON.stringify(placements)).toBe("config_invalid");
    }
  });
});

describe("an mcp-stdio placement's egress (T94n.5b AC1; ADR-354)", () => {
  const { credential: _c, ...OPEN } = { ...PRESET_BODY.routes[0], id: "open-registry" };
  const MIRROR = {
    id: "mirror",
    from: {},
    match: { host: "mirror.example.org", port: 443, protocol: "https" },
    verdict: "permit",
    mode: "tunnel",
  };
  const sealed = (id: string, destinations: readonly object[], routes: readonly object[]) => {
    const body = { ...PRESET_BODY, id: `heniochos/egress-preset/${id}@1`, destinations, routes };
    return { ...body, digest: unwrap(digest(body), "fixture") } as unknown as EgressPreset;
  };
  // A destination, a credentialed route and an uncredentialed one; then the uncredentialed one alone.
  const MIXED = sealed("fixture-mixed", [MIRROR], [...PRESET_BODY.routes, OPEN]);
  const OPEN_ONLY = sealed("fixture-open", [MIRROR], [OPEN]);
  // Decision 1's tunnel grant on a literal no `net.fetch` grant names, and a fetch grant with a literal.
  const CONNECT = {
    kind: "net.connect",
    scope: {
      host: "198.51.100.7",
      port: 443,
      protocol: "https",
      origin: { run: { scope: STORE, run: "run-1" }, ordinal: 1 },
    },
    mode: "permit",
  };
  const FETCH = {
    kind: "net.fetch",
    scope: { hosts: ["192.0.2.10:443", "api.example.org:443"], methods: ["GET"] },
    mode: "permit",
  };
  const compiled = async (presets?: readonly EgressPreset[]) => {
    const placements = [EXEC, presets ? { ...MCP, presets } : MCP];
    const { run } = await admitted([G.read, G.write, CONNECT, FETCH], placements);
    const [exec, mcp] = run.compile().placements;
    return { exec, mcp };
  };

  it("compiles a bound preset's credentialed routes only, with no destination, no write and the fetch grants' literals", async () => {
    const { exec, mcp } = await compiled([MIXED]);
    expect(mcp?.egress.routes.map((r) => [r.id, r.from])).toEqual([
      ["preset:npm-registry", { preset: MIXED.id }],
    ]);
    expect(mcp?.egress.destinations).toEqual([]);
    expect(mcp?.egress.presets).toEqual([{ id: MIXED.id, digest: MIXED.digest }]);
    expect(mcp?.egress.addresses.literals).toEqual(["192.0.2.10"]);
    expect(mcp?.profile.fs?.write).toBeUndefined();
    expect(mcp?.profile.net).toEqual({ mode: "broker", endpoints: BROKER });
    // The same grants give the exec placement both literals, each a tunnel destination.
    expect(exec?.egress.addresses.literals).toEqual(["192.0.2.10", "198.51.100.7"]);
    expect(exec?.egress.destinations.map((d) => d.match.host)).toEqual(
      expect.arrayContaining(["198.51.100.7", "192.0.2.10"]),
    );
  });

  it("compiles no literal without a route, and no egress with no preset", async () => {
    for (const [presets, ids] of [
      [[OPEN_ONLY], [OPEN_ONLY.id]],
      [undefined, []],
    ] as const) {
      const e = (await compiled(presets)).mcp;
      expect([e?.egress.destinations, e?.egress.routes, e?.egress.addresses.literals]).toEqual([
        [],
        [],
        [],
      ]);
      expect(e?.egress.presets.map((p) => p.id)).toEqual(ids);
      expect(e?.profile.net).toEqual({ mode: "none" });
    }
  });
});
