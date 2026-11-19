// Seeded generators of `capability@2` values for the containment properties (REQ-SEC-207; ADR-129): a
// valid capability of every kind, a narrowing that builds a capability its input contains by the
// attenuation rules of S3 §3.4 (independently of `contains`), concrete requirements, and garbage. Data
// and pure functions only.
import {
  CAPABILITY_KINDS,
  type CapabilityKind,
  type CapabilityRequirement,
} from "@heniochos/contracts/authority";

/** mulberry32: a small deterministic generator, so every property run is reproducible from its seed. */
export function rng(seed: number) {
  let a = seed >>> 0;
  const next = () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const int = (n: number) => Math.floor(next() * n);
  const pick = <T>(xs: readonly T[]): T => xs[int(xs.length)] as T;
  const some = <T>(xs: readonly T[], min = 1): T[] => {
    const out = xs.filter(() => next() < 0.5);
    return out.length >= min ? out : xs.slice(0, min);
  };
  return { next, int, pick, some, chance: (p: number) => next() < p };
}
export type Rng = ReturnType<typeof rng>;
type Scope = Record<string, unknown>;
const H = (c: string) => `sha256:${c.repeat(64)}`;

export const SEGMENTS = ["a", "b", "src", ".env", "x y"] as const;
const TOKENS = ["git", "status", "log", "-v", "ls", "rm"] as const;
const HOSTS = [
  "example.com",
  "api.example.com",
  "a.b.example.com",
  "localhost",
  "10.0.0.1",
  "[::1]",
] as const;
const PORTS = [80, 443] as const;
const VERSIONS = [
  "*",
  "1.2.3",
  "^1.2.3",
  "~1.2.0",
  ">=1.0.0 <2.0.0",
  ">=0.5.0",
  "^0.2.1",
  "0.0.1",
] as const;
const EFFECT = {
  run: {
    scope: { deployment: "local", tenant: "local", store: "local", storeEpoch: 0 },
    run: "run-1",
  },
  ordinal: 1,
};

export const pathPattern = (r: Rng): string => {
  const base = Array.from({ length: r.int(3) }, () => r.pick(SEGMENTS));
  const tail = r.pick(["", "/**", "/*"]);
  return base.length === 0 ? (tail === "" ? "/" : tail) : `/${base.join("/")}${tail}`;
};
export const pathSet = (r: Rng) => ({
  include: Array.from({ length: 1 + r.int(2) }, () => pathPattern(r)),
  except: Array.from({ length: r.int(2) }, () => pathPattern(r)),
});
const hostEntry = (r: Rng) => {
  const h = r.pick(HOSTS);
  const wild = !h.startsWith("[") && !/^[0-9.]+$/u.test(h) && r.chance(0.3);
  return `${wild ? "*." : ""}${h}:${r.pick(PORTS)}`;
};
const hosts = (r: Rng) => [...new Set(Array.from({ length: 1 + r.int(2) }, () => hostEntry(r)))];
const argv = (r: Rng) => Array.from({ length: 1 + r.int(3) }, () => r.some(TOKENS).slice(0, 2));
const commands = (r: Rng) =>
  r.chance(0.2) ? "opaque" : Array.from({ length: r.int(3) }, () => argv(r));
const decimal = (r: Rng) => ({ coefficient: String(r.int(1000)), scale: r.int(3) });
const toolRef = (r: Rng) => ({
  tool: r.pick(["read", "grep"]),
  versions: r.pick(VERSIONS),
  ...(r.chance(0.3) ? { implDigest: H("d") } : {}),
});
const imm = (r: Rng) => ({
  schema: { id: "heniochos/fixture@1", digest: H(r.pick(["1", "2"])) },
  digest: H("3"),
});

/** One valid scope per kind, at random. */
export const SCOPE_OF: Readonly<Record<CapabilityKind, (r: Rng) => Scope>> = {
  "fs.read": (r) => ({ paths: pathSet(r) }),
  "fs.write": (r) => ({ paths: pathSet(r), mode: r.pick(["create", "modify", "delete"]) }),
  exec: (r) => ({
    program: r.pick(["bash", "git"]),
    commands: commands(r),
    cwd: pathSet(r),
    network: r.pick(["none", "proxy"]),
    pty: r.chance(0.5),
  }),
  "sandbox.weaken": (r) => ({
    mode: r.pick(["none", "write-outside-roots"]),
    placement: "exec",
    ...(r.chance(0.5) ? { paths: pathSet(r) } : {}),
    ...(r.chance(0.3) ? { socket: pathPattern(r) } : {}),
  }),
  "net.fetch": (r) => ({ hosts: hosts(r), methods: r.some(["GET", "POST", "PUT"]) }),
  "net.connect": (r) => ({
    host: r.pick(["example.com", "10.0.0.1"]),
    port: r.pick(PORTS),
    protocol: r.pick(["https", "tcp"]),
    ...(r.chance(0.3) ? { sni: "example.com" } : {}),
    origin: EFFECT,
  }),
  "net.search": (r) => ({ provider: r.pick(["p1", "p2"]) }),
  browser: (r) => ({ origins: hosts(r), actions: r.some(["click", "type", "read"]) }),
  "mcp.call": (r) => ({
    server: r.pick(["s1", "s2"]),
    tool: r.pick(["*", "read", "write"]),
    admitted: r.chance(0.5),
  }),
  "model.call": (r) => ({
    purpose: r.pick(["main", "judge"]),
    ...(r.chance(0.5) ? { provider: "p1" } : {}),
    ...(r.chance(0.3) ? { model: "m1" } : {}),
    ...(r.chance(0.5) ? { maxCost: decimal(r) } : {}),
  }),
  "secret.use": (r) => ({
    name: r.pick(["TOKEN", "KEY"]),
    destination: hosts(r),
    exposure: r.pick(["header", "process-env"]),
  }),
  "principal.ask": (r) => ({ channel: r.pick(["cli", "web"]) }),
  spawn: (r) => ({
    definition: r.chance(0.5)
      ? { kind: "digest", digest: H("5") }
      : { kind: "component", component: "@heniochos/fixture#Child", versions: r.pick(VERSIONS) },
    requestDigest: H("6"),
    carve: imm(r),
    isolation: "process",
  }),
  "code.exec": (r) => ({
    isolate: "quickjs",
    limits: imm(r),
    bindings: Array.from({ length: r.int(3) }, () => toolRef(r)),
  }),
  "state.write": (r) => ({
    store: r.pick(["memory", "skills", "_acme-notes"]),
    owner: r.pick(["p1", "p2"]),
  }),
  "budget.extend": (r) => ({ dimension: r.pick(["model_calls", "money"]), by: decimal(r) }),
};
export const capability = (r: Rng, kind: CapabilityKind = r.pick(CAPABILITY_KINDS)) =>
  ({ kind, scope: SCOPE_OF[kind](r) }) as unknown as CapabilityRequirement;

// ---- Narrowing by S3 §3.4's attenuation rules, independent of `contains` ----

const parts = (p: string) => {
  const segs = p === "/" ? [] : p.split("/").slice(1);
  const last = segs.at(-1);
  return {
    base: last === "**" || last === "*" ? segs.slice(0, -1) : segs,
    kind: last === "**" ? "subtree" : last === "*" ? "children" : "exact",
  };
};
const join = (base: readonly string[], tail = "") =>
  base.length ? `/${base.join("/")}${tail}` : tail || "/";
/** A pattern lying under pattern `p`. */
const under = (r: Rng, p: string): string => {
  const { base, kind } = parts(p);
  if (kind === "exact") {
    return p;
  }
  if (kind === "children") {
    return join([...base, r.pick(SEGMENTS)]);
  }
  const deeper = [...base, ...Array.from({ length: r.int(3) }, () => r.pick(SEGMENTS))];
  return r.pick([join(deeper), join(deeper, "/**"), join(deeper, "/*")]);
};
/** Each child include under a parent include, and every parent except kept, plus perhaps one more. */
const narrowPaths = (r: Rng, s: { include: string[]; except: string[] }) => ({
  include: r.some(s.include).map((p) => under(r, p)),
  except: [...s.except, ...(r.chance(0.3) ? [pathPattern(r)] : [])],
});
const narrowHosts = (r: Rng, xs: string[]) => [
  ...new Set(
    r
      .some(xs)
      .map((e) =>
        e.startsWith("*.") && r.chance(0.5) ? `${r.pick(["x", "y.z"])}.${e.slice(2)}` : e,
      ),
  ),
];
const narrowArgv = (r: Rng, p: string[][]): string[][] => [
  ...p.map((alts) => r.some(alts)),
  ...(r.chance(0.4) ? [[r.pick(TOKENS) as string]] : []),
];
const narrowCommands = (r: Rng, c: unknown) =>
  c === "opaque" ? commands(r) : r.some(c as string[][][], 0).map((p) => narrowArgv(r, p));
const narrowDecimal = (r: Rng, d: { coefficient: string; scale: number }) =>
  r.chance(0.5)
    ? d
    : { coefficient: String(Math.floor(Number(d.coefficient) / 2)), scale: d.scale };
/** A version range inside `v`: itself, or its lower end as an exact version. */
const narrowVersion = (r: Rng, v: string) => {
  if (r.chance(0.5)) {
    return v;
  }
  const m = /([0-9]+)\.([0-9]+)\.([0-9]+)/u.exec(v);
  return m ? `${m[1]}.${m[2]}.${m[3]}` : r.pick(VERSIONS);
};
const narrowTool = (r: Rng, t: { tool: string; versions: string; implDigest?: string }) => ({
  ...t,
  versions: narrowVersion(r, t.versions),
  ...(t.implDigest === undefined && r.chance(0.3) ? { implDigest: H("e") } : {}),
});

/** A capability `cap` contains, built by the attenuation rules alone. */
export function narrow(r: Rng, cap: CapabilityRequirement): CapabilityRequirement {
  const s = cap.scope as Scope;
  const k = cap.kind;
  const n: Scope = { ...s };
  if ("paths" in s && s.paths) {
    n.paths = narrowPaths(r, s.paths as { include: string[]; except: string[] });
  }
  if (k === "exec") {
    n.commands = narrowCommands(r, s.commands);
    n.cwd = narrowPaths(r, s.cwd as { include: string[]; except: string[] });
    if (s.network === "proxy" && r.chance(0.5)) {
      n.network = "none";
    }
    if (s.pty === true && r.chance(0.5)) {
      n.pty = false;
    }
  }
  if (k === "sandbox.weaken" && s.paths && r.chance(0.3)) {
    delete n.paths;
  }
  if (k === "net.fetch" || k === "browser" || k === "secret.use") {
    const key = k === "net.fetch" ? "hosts" : k === "browser" ? "origins" : "destination";
    n[key] = narrowHosts(r, s[key] as string[]);
  }
  if (k === "net.fetch") {
    n.methods = r.some(s.methods as string[]);
  }
  if (k === "browser") {
    n.actions = r.some(s.actions as string[]);
  }
  if (k === "mcp.call" && s.tool === "*") {
    n.tool = r.pick(["*", "read"]);
  }
  if (k === "model.call") {
    if (s.provider === undefined && r.chance(0.5)) {
      n.provider = "p2";
    }
    if (s.maxCost === undefined && r.chance(0.5)) {
      n.maxCost = decimal(r);
    } else if (s.maxCost) {
      n.maxCost = narrowDecimal(r, s.maxCost as { coefficient: string; scale: number });
    }
  }
  if (k === "spawn" && (s.definition as Scope).kind === "component") {
    n.definition = {
      ...(s.definition as Scope),
      versions: narrowVersion(r, (s.definition as { versions: string }).versions),
    };
  }
  if (k === "code.exec") {
    n.bindings = r.some(s.bindings as never[], 0).map((t) => narrowTool(r, t));
  }
  if (k === "budget.extend") {
    n.by = narrowDecimal(r, s.by as { coefficient: string; scale: number });
  }
  return { kind: k, scope: n } as unknown as CapabilityRequirement;
}

/** Values outside every closed form: wrong shapes, free text, conditions, hostile objects. */
export function garbage(r: Rng): unknown {
  const cyclic: Record<string, unknown> = { kind: "fs.read" };
  cyclic.scope = cyclic;
  const throwing = Object.defineProperty({ kind: "fs.read" }, "scope", {
    get: () => {
      throw new Error("hostile getter");
    },
    enumerable: true,
  });
  const proxy = new Proxy(
    {},
    {
      ownKeys: () => {
        throw new Error("hostile proxy");
      },
      getOwnPropertyDescriptor: () => {
        throw new Error("hostile proxy");
      },
    },
  );
  const sparse: unknown[] = [];
  sparse.length = 2 ** 31;
  return r.pick<unknown>([
    null,
    undefined,
    42,
    "fs.read",
    [],
    {},
    { kind: "fs.read" },
    { kind: "fs.read", scope: "anything under my home" },
    { kind: "exec", scope: { ...SCOPE_OF.exec(r), commands: "git status" } },
    { kind: "exec", scope: { ...SCOPE_OF.exec(r), program: { match: "^git" } } },
    { kind: "fs.read", scope: { paths: { include: ["/a/../etc"], except: [] } } },
    { kind: "fs.read", scope: { paths: { include: sparse, except: [] } } },
    { kind: "net.fetch", scope: { hosts: ["example.com"], methods: ["GET"] } },
    { kind: "net.listen", scope: {} },
    {
      kind: "fs.read",
      scope: { paths: { include: ["/a"], except: [] } },
      conditions: [{ regex: ".*" }],
    },
    cyclic,
    throwing,
    proxy,
    Object.create({ kind: "fs.read" }),
  ]);
}
