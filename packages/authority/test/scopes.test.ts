// T29 AC2: `contains` is total over every pair of scope forms (it always returns, never throws) and
// decidable; reflexive and transitive on generated scopes; attenuation through it never widens a grant;
// free text and regular-expression conditions are refused. The normal forms are checked against the
// committed `capability-requirement@1` schema, and the path, host and argv forms against brute force.
import { readFileSync } from "node:fs";
import { type JsonSchema, normalizeSchema, validator } from "@heniochos/contracts";
import { CAPABILITY_KINDS, type CapabilityRequirement } from "@heniochos/contracts/authority";
import {
  attenuate,
  commandsWithin,
  contains,
  normalizeCapability,
  normalizeCommands,
  prefixMatches,
} from "@heniochos/authority";
import { CAPABILITY_VECTORS, HOST_VECTORS } from "@heniochos/testkit";
import { describe, expect, it } from "vitest";
import {
  SCOPE_OF,
  SEGMENTS,
  capability,
  garbage,
  narrow,
  pathSet,
  rng,
} from "./fixtures/capabilities.fixture.js";

const SCHEMA = JSON.parse(
  readFileSync(
    new URL("../../contracts/schemas/capability-requirement.1.json", import.meta.url),
    "utf8",
  ),
) as JsonSchema;
const valid = ((n) => (n.ok ? validator(n.value) : () => ({ ok: false })))(normalizeSchema(SCHEMA));
const fs = (include: string[], except: string[] = []) =>
  ({ kind: "fs.read", scope: { paths: { include, except } } }) as CapabilityRequirement;
const fetch = (hosts: string[]) =>
  ({ kind: "net.fetch", scope: { hosts, methods: ["GET"] } }) as CapabilityRequirement;
const code = (v: unknown) => {
  const r = normalizeCapability(v);
  return r.ok ? "ok" : r.error.code;
};

describe("totality and decidability (AC2)", () => {
  it("always returns a boolean over every pair of scope forms, valid or not, and never throws", () => {
    const r = rng(29);
    const pool: unknown[] = [
      ...CAPABILITY_KINDS.flatMap((k) => [capability(r, k), capability(r, k)]),
      ...Array.from({ length: 40 }, () => garbage(r)),
    ];
    let pairs = 0;
    for (const a of pool) {
      for (const b of pool) {
        expect(typeof contains(a as never, b as never)).toBe("boolean");
        pairs += 1;
      }
    }
    expect(pairs).toBe(pool.length ** 2);
    for (const g of pool.slice(32)) {
      expect(() => normalizeCapability(g)).not.toThrow();
    }
    const shared = Array.from({ length: 1000 }, () => "git");
    const dag = {
      kind: "exec",
      scope: { ...SCOPE_OF.exec(r), commands: Array.from({ length: 1000 }, () => [shared]) },
    };
    expect(
      code(dag),
      "a value whose visited size passes the bound is refused, whatever it shares",
    ).toBe("capability_invalid");
  }, 30_000);

  it("admits exactly normal forms the committed schema accepts, and refuses what it refuses", () => {
    const r = rng(7);
    for (let n = 0; n < 400; n++) {
      const c = capability(r);
      expect(valid(c).ok, JSON.stringify(c)).toBe(true);
      const norm = normalizeCapability(c);
      expect(norm.ok, JSON.stringify(c)).toBe(true);
      if (norm.ok) {
        expect(valid(norm.value).ok).toBe(true);
      }
      const [key] = Object.keys(c.scope);
      const missing = {
        kind: c.kind,
        scope: Object.fromEntries(Object.entries(c.scope).filter(([k]) => k !== key)),
      };
      const extra = { kind: c.kind, scope: { ...c.scope, unexpected: 1 } };
      for (const bad of [extra, ...(SCHEMA_REQUIRES(c.kind, key) ? [missing] : [])]) {
        expect([valid(bad).ok, normalizeCapability(bad).ok]).toEqual([false, false]);
      }
    }
  });
});
const SCHEMA_REQUIRES = (kind: string, key: string | undefined) => {
  const member = (
    SCHEMA as {
      anyOf: { properties: { kind: { const: string }; scope: { required: string[] } } }[];
    }
  ).anyOf.find((m) => m.properties.kind.const === kind);
  return key !== undefined && (member?.properties.scope.required ?? []).includes(key);
};

describe("reflexive, transitive, and attenuation never widens (AC2)", () => {
  it("is reflexive on every generated scope of every kind", () => {
    const r = rng(11);
    for (const k of CAPABILITY_KINDS) {
      for (let n = 0; n < 40; n++) {
        const c = capability(r, k);
        expect(contains(c, c), JSON.stringify(c)).toBe(true);
      }
    }
  });

  it("is transitive along attenuation chains and over random triples", () => {
    const r = rng(13);
    for (const k of CAPABILITY_KINDS) {
      for (let n = 0; n < 60; n++) {
        const a = capability(r, k);
        const b = narrow(r, a);
        const c = narrow(r, b);
        expect([contains(a, b), contains(b, c), contains(a, c)], JSON.stringify([a, b, c])).toEqual(
          [true, true, true],
        );
      }
    }
    let premises = 0;
    for (const k of CAPABILITY_KINDS) {
      for (let n = 0; n < 300; n++) {
        const [a, b, c] = [capability(r, k), capability(r, k), capability(r, k)];
        if (contains(a, b) && contains(b, c)) {
          premises += 1;
          expect(contains(a, c), JSON.stringify([a, b, c])).toBe(true);
        }
      }
    }
    expect(premises).toBeGreaterThan(100);
  }, 30_000);

  it("never widens: whatever an attenuated child contains, its parent contains", () => {
    const r = rng(17);
    for (const k of CAPABILITY_KINDS) {
      for (let n = 0; n < 40; n++) {
        const parent = capability(r, k);
        for (const child of [narrow(r, parent), capability(r, k)]) {
          const a = attenuate(parent, child);
          if (!a.ok) {
            expect(a.error.code === "attenuation_widens" && !contains(parent, child)).toBe(true);
            continue;
          }
          for (let m = 0; m < 10; m++) {
            const req = narrow(r, capability(r, k));
            const isHeld = !contains(a.value, req) || contains(parent, req);
            expect(isHeld, JSON.stringify([parent, child, req])).toBe(true);
          }
          for (let m = 0; m < 5; m++) {
            const req = narrow(r, child);
            expect(contains(parent, req)).toBe(true);
          }
        }
      }
    }
    expect(attenuate(fs(["/work/**"]), fs(["/**"]))).toMatchObject({
      ok: false,
      error: { code: "attenuation_widens" },
    });
  });
});

describe("the path set is exact (AC2)", () => {
  /** Every path the sets could tell apart: the bases' segments plus one fresh name, to depth four. */
  const universe = (() => {
    const segs = [...SEGMENTS, "zz"];
    const out: string[][] = [[]];
    for (let d = 1; d <= 4; d++) {
      for (const p of out.filter((x) => x.length === d - 1)) {
        for (const s of segs) {
          out.push([...p, s]);
        }
      }
    }
    return out;
  })();
  const inPattern = (p: string[], q: string) => {
    const segs = q === "/" ? [] : q.split("/").slice(1);
    const last = segs.at(-1);
    const base = last === "**" || last === "*" ? segs.slice(0, -1) : segs;
    const under = base.every((s, i) => p[i] === s) && p.length >= base.length;
    return last === "**"
      ? under
      : last === "*"
        ? under && p.length === base.length + 1
        : under && p.length === base.length;
  };
  const member = (p: string[], s: { include: string[]; except: string[] }) =>
    s.include.some((q) => inPattern(p, q)) && !s.except.some((q) => inPattern(p, q));

  it("agrees with brute-force inclusion over every path the patterns can tell apart", () => {
    const r = rng(19);
    let both = [0, 0];
    for (let n = 0; n < 1500; n++) {
      const [o, i] = [pathSet(r), pathSet(r)];
      const brute = universe.every((p) => !member(p, i) || member(p, o));
      expect(
        contains(fs(o.include, o.except), fs(i.include, i.except)),
        JSON.stringify([o, i]),
      ).toBe(brute);
      both = brute
        ? [(both[0] as number) + 1, both[1] as number]
        : [both[0] as number, (both[1] as number) + 1];
    }
    expect(Math.min(...both)).toBeGreaterThan(100);
  }, 30_000);

  it("reads `dir/**` as the subtree with its root, `dir/*` as one level, and `except` as removal", () => {
    expect([
      contains(fs(["/w/**"]), fs(["/w"])),
      contains(fs(["/w/**"]), fs(["/w/a/b"])),
      contains(fs(["/w/*"]), fs(["/w/a"])),
      contains(fs(["/w/*"]), fs(["/w/a/b"])),
      contains(fs(["/w/*"]), fs(["/w"])),
    ]).toEqual([true, true, true, false, false]);
    expect([
      contains(fs(["/w/**"], ["/w/.env"]), fs(["/w/.env"])),
      contains(fs(["/w/**"], ["/w/.git/**"]), fs(["/w/.git"])),
      contains(fs(["/w/**"], ["/w/.git/**"]), fs(["/w/src/**"])),
    ]).toEqual([false, false, true]);
    expect(contains(fs(["/w/**"], ["/w/.env"]), fs(["/w/**"], ["/w/.env", "/w/tmp/**"]))).toBe(
      true,
    );
    expect(contains(fs(["/w/**"], ["/w/.env"]), fs(["/w/**"]))).toBe(false);
  });
});

describe("hosts, argv patterns and the other forms (AC2)", () => {
  it("matches an exact host:port, a wildcard at any depth below its domain, and never an IP under a wildcard", () => {
    const g = fetch(["*.example.com:443", "localhost:8080"]);
    const table: [string, boolean][] = [
      ["api.example.com:443", true],
      ["a.b.example.com:443", true],
      ["example.com:443", false],
      ["api.example.com:80", false],
      ["API.Example.COM:443", true],
      ["localhost:8080", true],
      ["localhost:80", false],
      ["evilexample.com:443", false],
      ["*.api.example.com:443", true],
      ["*.com:443", false],
    ];
    for (const [h, want] of table) {
      expect(contains(g, fetch([h])), h).toBe(want);
    }
    expect(contains(fetch(["*.0.0.1:443"]), fetch(["10.0.0.1:443"]))).toBe(false);
    expect(contains(fetch(["[::1]:443"]), fetch(["[0:0:0:0:0:0:0:1]:443"]))).toBe(true);
    expect([
      code(fetch(["example.com:0"])),
      code(fetch(["example.com:0443"])),
      code(fetch(["999.1.1.1:80"])),
      code(fetch(["*.[::1]:80"])),
      code(fetch(["example.com"])),
    ]).toEqual([
      "scope_invalid",
      "scope_invalid",
      "scope_invalid",
      "scope_invalid",
      "scope_invalid",
    ]);
    expect(normalizeCapability(fetch(["*.Example.COM:443", "[0:0::1]:80"]))).toMatchObject({
      ok: true,
      value: { scope: { hosts: ["*.example.com:443", "[::1]:80"] } },
    });
  });

  it("reads the tools part's derived requirements as stated, on testkit's shared capability vectors (ADR-202)", () => {
    expect(CAPABILITY_VECTORS.length).toBeGreaterThan(10);
    for (const { requirement, grant, within } of CAPABILITY_VECTORS) {
      const req = requirement as unknown as CapabilityRequirement;
      expect(normalizeCapability(req), JSON.stringify(req)).toEqual({ ok: true, value: req });
      expect(
        contains(grant as unknown as CapabilityRequirement, req),
        `${JSON.stringify(grant)} ⊇ ${JSON.stringify(req)}`,
      ).toBe(within);
    }
  });

  it("agrees with egress's host matcher on testkit's shared host vectors (D-T29-6; ADR-183)", () => {
    expect(HOST_VECTORS.length).toBeGreaterThan(10);
    for (const { grant, request, within } of HOST_VECTORS) {
      expect(contains(fetch([grant]), fetch([request])), `${grant} ⊇ ${request}`).toBe(within);
    }
  });

  it("refines an argv pattern by a longer prefix and fewer alternatives, and matches argv by prefix", () => {
    const tokens = ["git", "status", "log", "rm"];
    const argvs = [
      [],
      ...tokens.map((t) => [t]),
      ...tokens.flatMap((a) => tokens.map((b) => [a, b])),
      ...tokens.flatMap((a) => tokens.flatMap((b) => tokens.map((c) => [a, b, c]))),
    ];
    const r = rng(23);
    const pattern = () => Array.from({ length: 1 + r.int(3) }, () => r.some(tokens).slice(0, 2));
    for (let n = 0; n < 500; n++) {
      const [o, i] = [[pattern()], [pattern()]];
      const brute = argvs.every(
        (a) => !i.some((p) => prefixMatches(p, a)) || o.some((p) => prefixMatches(p, a)),
      );
      if (commandsWithin(o, i)) {
        expect(brute, JSON.stringify([o, i])).toBe(true);
      }
    }
    expect(commandsWithin([[["git"]]], [[["git"], ["status", "log"]]])).toBe(true);
    expect(commandsWithin([[["git"], ["status"]]], [[["git"]]])).toBe(false);
    expect([
      commandsWithin("opaque", [[["rm"]]]),
      commandsWithin([[["rm"]]], "opaque"),
      commandsWithin("opaque", "opaque"),
    ]).toEqual([true, false, true]);
    expect(normalizeCommands([[["b", "a", "b"]], [["b", "a"]]])).toEqual({
      ok: true,
      value: [[["a", "b"]]],
    });
  });

  it("orders exec's network and pty by authority, and reads each optional member by its rule", () => {
    const exec = (network: string, pty: boolean) =>
      ({
        kind: "exec",
        scope: {
          program: "bash",
          commands: "opaque",
          cwd: { include: ["/w/**"], except: [] },
          network,
          pty,
        },
      }) as CapabilityRequirement;
    expect([
      contains(exec("proxy", true), exec("none", false)),
      contains(exec("none", false), exec("proxy", false)),
      contains(exec("none", false), exec("none", true)),
    ]).toEqual([true, false, false]);
    const model = (s: Record<string, unknown>) =>
      ({ kind: "model.call", scope: { purpose: "main", ...s } }) as CapabilityRequirement;
    const cost = (c: string, scale = 0) => ({ coefficient: c, scale });
    expect([
      contains(model({}), model({ provider: "p1" })),
      contains(model({ provider: "p1" }), model({})),
      contains(model({ maxCost: cost("5") }), model({ maxCost: cost("499", 2) })),
      contains(model({ maxCost: cost("5") }), model({ maxCost: cost("501", 2) })),
      contains(model({ maxCost: cost("5") }), model({})),
    ]).toEqual([true, false, true, false, false]);
    const weaken = (s: Record<string, unknown>) =>
      ({
        kind: "sandbox.weaken",
        scope: { mode: "write-outside-roots", placement: "exec", ...s },
      }) as CapabilityRequirement;
    expect([
      contains(weaken({}), weaken({ paths: { include: ["/tmp/x"], except: [] } })),
      contains(weaken({ paths: { include: ["/tmp/**"], except: [] } }), weaken({})),
      contains(
        weaken({ paths: { include: ["/tmp/**"], except: [] } }),
        weaken({ paths: { include: ["/tmp/x"], except: [] } }),
      ),
    ]).toEqual([false, true, true]);
    const connect = (s: Record<string, unknown>) =>
      ({
        kind: "net.connect",
        scope: {
          host: "example.com",
          port: 443,
          protocol: "https",
          origin: {
            run: { scope: { deployment: "d", tenant: "t", store: "s", storeEpoch: 0 }, run: "r" },
            ordinal: 1,
          },
          ...s,
        },
      }) as CapabilityRequirement;
    expect([
      contains(connect({}), connect({ sni: "example.com" })),
      contains(connect({ sni: "example.com" }), connect({})),
      contains(connect({ sni: "a.example.com" }), connect({ sni: "a.example.com" })),
    ]).toEqual([false, false, true]);
    const mcp = (tool: string) =>
      ({
        kind: "mcp.call",
        scope: { server: "s1", tool, admitted: true },
      }) as CapabilityRequirement;
    expect([
      contains(mcp("*"), mcp("read")),
      contains(mcp("read"), mcp("*")),
      contains(mcp("read"), mcp("write")),
    ]).toEqual([true, false, false]);
    const tool = (versions: string, implDigest?: string) =>
      ({
        kind: "code.exec",
        scope: {
          isolate: "q",
          limits: {
            schema: { id: "heniochos/x@1", digest: `sha256:${"1".repeat(64)}` },
            digest: `sha256:${"2".repeat(64)}`,
          },
          bindings: [{ tool: "read", versions, ...(implDigest ? { implDigest } : {}) }],
        },
      }) as unknown as CapabilityRequirement;
    const d = `sha256:${"3".repeat(64)}`;
    expect([
      contains(tool("^1.0.0"), tool("1.4.2")),
      contains(tool("^1.0.0"), tool("2.0.0")),
      contains(tool("~1.2.0"), tool("^1.2.0")),
      contains(tool("^0.2.0"), tool("~0.2.5")),
      contains(tool(">=1.0.0 <2.0.0"), tool("^1.9.0")),
      contains(tool("*"), tool(">=3.0.0")),
      contains(tool(">=1.0.0"), tool("*")),
      contains(tool("^1.0.0", d), tool("1.0.0")),
      contains(tool("^1.0.0"), tool("1.0.0", d)),
    ]).toEqual([true, false, false, true, true, true, false, false, true]);
  });
});

describe("free text and conditions are never a scope (AC2)", () => {
  it("refuses free text where a structured form belongs, and a version range in no closed form", () => {
    const exec = SCOPE_OF.exec(rng(3));
    expect([
      code({ kind: "fs.read", scope: "everything in my project" }),
      code(fs("my project folder" as never)),
      code({ kind: "fs.read", scope: { paths: "/work/**" } }),
      code({ kind: "exec", scope: { ...exec, commands: "git status" } }),
      code({ kind: "net.fetch", scope: { hosts: "example.com:443", methods: ["GET"] } }),
    ]).toEqual(Array(5).fill("scope_free_text"));
    const tool = (versions: string) =>
      code({
        kind: "code.exec",
        scope: {
          isolate: "q",
          limits: {
            schema: { id: "heniochos/x@1", digest: `sha256:${"1".repeat(64)}` },
            digest: `sha256:${"2".repeat(64)}`,
          },
          bindings: [{ tool: "read", versions }],
        },
      });
    expect(
      [
        "latest",
        "any recent version",
        "1.2",
        "1.2.3-beta.1",
        "^01.2.3",
        ">=2.0.0 <1.0.0",
        "1.x",
      ].map(tool),
    ).toEqual(Array(7).fill("scope_free_text"));
  });

  it("refuses a regular-expression or attribute condition as C1, wherever it is written", () => {
    const exec = SCOPE_OF.exec(rng(5));
    for (const v of [
      { kind: "exec", scope: { ...exec, match: "^git " } },
      { kind: "exec", scope: { ...exec, program: { regex: "^git$" } } },
      {
        kind: "fs.read",
        scope: { paths: { include: ["/a"], except: [] } },
        conditions: [{ when: "weekday" }],
      },
      { kind: "fs.read", scope: { paths: { include: [{ pattern: "/a/.*" }], except: [] } } },
    ]) {
      expect(code(v), JSON.stringify(v)).toBe("scope_condition_c1");
    }
  });

  it("refuses paths that are not resolved, and normalises the rest", () => {
    expect([
      code(fs(["/a/../etc"])),
      code(fs(["/a/./b"])),
      code(fs(["relative/path"])),
      code(fs(["/a/*b"])),
      code(fs([])),
    ]).toEqual([
      "scope_invalid",
      "scope_invalid",
      "scope_invalid",
      "scope_invalid",
      "scope_invalid",
    ]);
    expect(normalizeCapability(fs(["/b/", "/a", "/a"], ["/a/x"]))).toEqual({
      ok: true,
      value: { kind: "fs.read", scope: { paths: { include: ["/a", "/b"], except: ["/a/x"] } } },
    });
    expect(
      normalizeCapability({
        kind: "budget.extend",
        scope: { dimension: "money", by: { coefficient: "1500", scale: 3 } },
      }),
    ).toEqual({
      ok: true,
      value: {
        kind: "budget.extend",
        scope: { dimension: "money", by: { coefficient: "15", scale: 1 } },
      },
    });
    expect(
      code({
        kind: "budget.extend",
        scope: { dimension: "money", by: { coefficient: "-1", scale: 0 } },
      }),
    ).toBe("scope_invalid");
  });
});
