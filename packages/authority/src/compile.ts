/**
 * One compile per grant-set version (REQ-SEC-215; SD-113; S3 §3.7 `CompiledAuthority`, §4.8; ADR-187).
 * A version compiles into three artifacts, each stamped with its grant-set digest: the monitor table
 * (kind-indexed grants and forbids for `decide`), one backend-neutral `heniochos/sandbox-profile@1`
 * per placement (T11's shape: a base, plus per-authorization extensions, of which C0 holds none
 * because every weaker mode is refused), and one `heniochos/egress-policy@1` per placement. The
 * compile is pure and total over its input; what the input leaves out compiles to the deny value: no
 * read or write rule, no network and no egress rule. Issues it can see without a backend are returned
 * with the artifacts, and the enforceability check adds the backend's (enforce.ts).
 */
import {
  type Digest,
  type Refusal,
  type Result,
  digest,
  err,
  ok,
  refusal,
  unwrap,
} from "@heniochos/contracts";
import {
  CREDENTIAL_LISTS,
  type CapabilityKind,
  type EgressDestinationRule,
  type EgressPolicy,
  type EgressPreset,
  type EgressRouteRule,
  type ProtectedRoot,
  type SandboxProfile,
} from "@heniochos/contracts/authority";
import type { ForbidRule, Grant, GrantSetView } from "./grants.js";
import { MONITOR_VERSION_PARTS, monitorVersionDigest } from "./monitor.js";

/** The placements C0 compiles a profile for; `component-host` and `hosted-participant` are refused at C0 (T22). */
export const PLACEMENT_KINDS = ["exec", "mcp-stdio", "browser"] as const;
export type PlacementKind = (typeof PLACEMENT_KINDS)[number];
type PathRule = { readonly path: string; readonly match: "exact" | "subtree" };
export type BrokerEndpoint = Extract<
  NonNullable<SandboxProfile["net"]>,
  { readonly mode: "broker" }
>["endpoints"][number];
/** One placement of the run as the composition states it: its id and kind, its workspace roots, the bound workspace's read forbids (D-T48-4) and the egress preset documents bound to it. */
export interface PlacementInput {
  readonly id: string;
  readonly kind: PlacementKind;
  readonly workspace?: readonly string[];
  /** An `exec` placement's read-only roots (T94n.5; ADR-352): each read, and with its parent never written. */
  readonly readOnly?: readonly string[];
  readonly forbids?: readonly PathRule[];
  readonly presets?: readonly EgressPreset[];
  /**
   * `none`: the placement has no network, whatever the version's network grants (FIX.17; ADR-425). It
   * compiles no egress destination, so its profile's network is `none` and it raises no broker issue,
   * and a preset bound to it is refused. Left out, the grants decide.
   */
  readonly network?: "none";
}
/** What a version compiles against beside its grants: the placements, the configured protected roots and the broker's endpoints. */
export interface CompileContext {
  readonly placements: readonly PlacementInput[];
  readonly roots: readonly ProtectedRoot[];
  readonly broker?: readonly BrokerEndpoint[];
}
export interface MonitorTable {
  readonly grantSet: Digest;
  readonly version: number;
  readonly monitorVersion: Digest;
  readonly floor: Digest;
  readonly unmatched: "ask" | "deny";
  readonly grants: Readonly<Partial<Record<CapabilityKind, readonly Grant[]>>>;
  readonly forbids: Readonly<Partial<Record<CapabilityKind | "*", readonly ForbidRule[]>>>;
}
export interface PlacementCompile {
  readonly placement: string;
  readonly kind: PlacementKind;
  readonly profile: SandboxProfile;
  readonly egress: EgressPolicy;
}
/** A static issue the compile found: a grant's bound the compiled artifacts cannot express. */
export interface CompileIssue {
  readonly code: "unenforceable_bound";
  readonly rule: string;
  readonly placement: string;
  readonly reason: string;
}
/** The three artifacts of one version, each stamped with `grantSet`, and the digests admission records. */
export interface CompiledAuthority {
  readonly grantSet: Digest;
  readonly version: number;
  readonly monitor: MonitorTable;
  readonly placements: readonly PlacementCompile[];
  readonly profileDigest: Digest;
  readonly egressDigest: Digest;
  readonly issues: readonly CompileIssue[];
}

const freeze = <T>(v: T): T => {
  if (typeof v === "object" && v !== null && !Object.isFrozen(v)) {
    for (const k of Reflect.ownKeys(v)) {
      freeze((v as Record<string | symbol, unknown>)[k]);
    }
    Object.freeze(v);
  }
  return v;
};
const scopeOf = (g: { readonly scope: unknown }) => g.scope as Readonly<Record<string, unknown>>;
const pathSet = (g: { readonly scope: unknown }) =>
  (scopeOf(g).paths ?? { include: [], except: [] }) as {
    readonly include: readonly string[];
    readonly except: readonly string[];
  };
const ruleOf = (p: string, deny: boolean): PathRule[] => {
  if (p.endsWith("/**")) {
    return [{ path: p.slice(0, -3) || "/", match: "subtree" }];
  }
  if (p.endsWith("/*")) {
    return deny ? [{ path: p.slice(0, -2) || "/", match: "subtree" }] : [];
  }
  return [{ path: p, match: "exact" }];
};
/** A path pattern as profile rules: `dir/**` a subtree, an exact path itself; `dir/*` has no rule form, so an allow drops it (narrower) and a deny takes the subtree (wider). */
const rulesOf = (patterns: readonly string[], deny: boolean): PathRule[] =>
  patterns.flatMap((p) => ruleOf(p, deny));
/** Path order, then `exact` before `subtree`. */
const byRule = (a: PathRule, b: PathRule): number => {
  if (a.path !== b.path) {
    return a.path < b.path ? -1 : 1;
  }
  return a.match < b.match ? -1 : 1;
};
const unique = (rules: readonly PathRule[]): PathRule[] =>
  [...new Map(rules.map((r) => [`${r.match}:${r.path}`, r])).values()].sort(byRule);
const subtree = (path: string): PathRule => ({ path, match: "subtree" });
/** The directory holding absolute path `path`. */
const parentOf = (path: string): string => path.slice(0, path.lastIndexOf("/")) || "/";
/** Whether rule `r`'s path is `dir` or inside it. */
const atOrInside = (r: PathRule, dir: string): boolean =>
  dir === "/" || r.path === dir || r.path.startsWith(`${dir}/`);
const sealedBody = (p: EgressPreset) => {
  const { digest: _d, ...body } = p;
  return body;
};
const IP = /^(?:\d{1,3}(?:\.\d{1,3}){3}|\[[0-9a-f:.]+\])$/u;
/** A host egress-policy@1 can name: an exact name, an IP literal, or `*.domain` of two or more labels. */
const expressible = (host: string) =>
  !host.startsWith("*.") || host.slice(2).split(".").length >= 2;

/** The profile of one placement under `view`'s permits (S3 §4.8's base): reads, writes for an exec placement, the credential lists, and a network only with egress rules. */
function profileFor(
  view: GrantSetView,
  p: PlacementInput,
  ctx: CompileContext,
  egress: EgressPolicy,
): SandboxProfile {
  const permits = view.grants().filter((g) => g.mode === "permit");
  const forbids = view.forbids();
  const roots = ctx.roots.map((r) => subtree(r.root));
  const workspace = (p.workspace ?? []).map(subtree);
  // A read-only root is read alone, after every other rule; it and its parent are never written (T94n.5).
  const readOnly = (p.readOnly ?? []).map(subtree);
  const parents = (p.readOnly ?? []).map((r) => subtree(parentOf(r)));
  const isReadOnly = (r: PathRule) =>
    readOnly.some((o) => o.path === r.path && o.match === r.match);
  const of = (kind: CapabilityKind) => permits.filter((g) => g.kind === kind);
  const forbidden = (kind: CapabilityKind) =>
    forbids
      .filter((f) => f.kind === kind && f.capability)
      .flatMap((f) => rulesOf(pathSet(f.capability as never).include, true));
  const bound = p.forbids ?? [];
  const read = {
    allow: [
      ...unique([
        ...workspace,
        ...of("fs.read").flatMap((g) => rulesOf(pathSet(g).include, false)),
      ]).filter((r) => !isReadOnly(r)),
      ...unique(readOnly),
    ],
    deny: unique([
      ...roots,
      ...forbidden("fs.read"),
      ...of("fs.read").flatMap((g) => rulesOf(pathSet(g).except, true)),
      ...bound,
    ]),
    unmatched: "deny" as const,
  };
  const writeAllow =
    p.kind === "exec"
      ? unique([
          ...workspace,
          ...of("fs.write").flatMap((g) => rulesOf(pathSet(g).include, false)),
        ]).filter((r) => !parents.some((d) => atOrInside(r, d.path)))
      : [];
  const protectedPaths = view.floor.protected.flatMap((c) => rulesOf(pathSet(c).include, true));
  const write = {
    allow: writeAllow,
    deny: unique([
      ...roots,
      ...protectedPaths,
      ...forbidden("fs.write"),
      ...of("fs.write").flatMap((g) => rulesOf(pathSet(g).except, true)),
      ...bound,
      ...readOnly,
      ...parents,
    ]),
  };
  const networked = [...egress.destinations, ...egress.routes].some(
    (r) => r.verdict === "permit" || r.verdict === "ask",
  );
  return {
    placement: p.id,
    grantSet: view.digest,
    fs: { read, ...(writeAllow.length > 0 ? { write } : {}), forbid: [...CREDENTIAL_LISTS] },
    net:
      networked && (ctx.broker ?? []).length > 0
        ? { mode: "broker", endpoints: [...(ctx.broker as BrokerEndpoint[])] }
        : { mode: "none" },
  } as unknown as SandboxProfile;
}

/**
 * The egress policy of one placement. An exec placement's: tunnel destinations from `net.connect` and
 * `net.fetch` grants, none with `network: "none"` (FIX.17), and the rules of its bound presets. An
 * `mcp-stdio` placement's (T94n.5b; ADR-354): its bound presets' credentialed routes only, and, with a
 * route, the `net.fetch` grants' IP literals.
 */
function egressFor(
  view: GrantSetView,
  p: PlacementInput,
  issues: CompileIssue[],
): Result<EgressPolicy, Refusal> {
  const destinations: EgressDestinationRule[] = [];
  const routes: EgressRouteRule[] = [];
  const literals = new Set<string>();
  const presets: { id: string; digest: Digest }[] = [];
  const add = (
    g: Grant,
    i: number | null,
    host: string,
    port: number,
    protocol: "https" | "http" | "tcp",
  ) => {
    const id = i === null ? g.id.id : `${g.id.id}:${i}`;
    if (!expressible(host)) {
      return void issues.push({
        code: "unenforceable_bound",
        rule: g.id.id,
        placement: p.id,
        reason:
          "egress-policy@1 names a wildcard only over two or more labels, so this host's bound cannot be held",
      });
    }
    if (IP.test(host)) {
      literals.add(host);
    }
    destinations.push({
      id,
      from: { grant: g.id.id },
      match: { host, port, protocol },
      verdict: g.mode,
      mode: "tunnel",
    } as EgressDestinationRule);
  };
  if (p.kind === "exec" && p.network !== "none") {
    for (const g of view.grants()) {
      const s = scopeOf(g);
      if (g.kind === "net.connect") {
        if (s.sni !== undefined && s.sni !== s.host) {
          issues.push({
            code: "unenforceable_bound",
            rule: g.id.id,
            placement: p.id,
            reason:
              "a tunnel pins the TLS server name to its CONNECT host, so a different server name cannot be held",
          });
        }
        add(g, null, s.host as string, s.port as number, s.protocol as "https" | "http" | "tcp");
      } else if (g.kind === "net.fetch") {
        for (const [i, entry] of (s.hosts as readonly string[]).entries()) {
          const at = entry.lastIndexOf(":");
          add(g, i, entry.slice(0, at), Number(entry.slice(at + 1)), "https");
        }
      }
    }
  }
  if (p.kind === "exec" || p.kind === "mcp-stdio") {
    const exec = p.kind === "exec";
    for (const [i, doc] of (p.presets ?? []).entries()) {
      const d = digest(sealedBody(doc));
      if (!d.ok || d.value !== doc.digest) {
        return err(
          refusal(
            "digest_mismatch",
            "an egress preset document's digest is computed from its body",
            ["placements", p.id, "presets", i],
          ),
        );
      }
      presets.push({ id: doc.id, digest: doc.digest });
      for (const r of exec ? doc.destinations : []) {
        destinations.push({ ...r, id: `preset:${r.id}`, from: { ...r.from, preset: doc.id } });
      }
      for (const r of doc.routes.filter((route) => exec || route.credential !== undefined)) {
        routes.push({ ...r, id: `preset:${r.id}`, from: { ...r.from, preset: doc.id } });
      }
    }
  }
  // A literal admits an address, never a destination: an `mcp-stdio` placement's are the `net.fetch`
  // grants' IP literals, never a `net.connect` grant's, and none without a route.
  if (p.kind === "mcp-stdio" && routes.length > 0) {
    for (const g of view.grants({ kind: "net.fetch" })) {
      for (const entry of scopeOf(g).hosts as readonly string[]) {
        const host = entry.slice(0, entry.lastIndexOf(":"));
        if (IP.test(host)) {
          literals.add(host);
        }
      }
    }
  }
  return ok({
    schema: "heniochos/egress-policy@1",
    placement: p.id,
    grantSet: view.digest,
    version: view.version,
    default: "deny",
    destinations,
    routes,
    addresses: { literals: [...literals].sort() },
    presets,
  } as EgressPolicy);
}

/** The monitor table: the version's grants and forbids indexed by kind, with the floor, the unmatched default and the monitor's version. */
function monitorFor(view: GrantSetView): MonitorTable {
  const grants: Partial<Record<CapabilityKind, Grant[]>> = {};
  for (const g of view.grants()) {
    (grants[g.kind] ??= []).push(g);
  }
  const forbids: Partial<Record<CapabilityKind | "*", ForbidRule[]>> = {};
  for (const f of view.forbids()) {
    (forbids[f.kind] ??= []).push(f);
  }
  return {
    grantSet: view.digest,
    version: view.version,
    monitorVersion: unwrap(monitorVersionDigest(MONITOR_VERSION_PARTS), "authority"),
    floor: view.floor.digest,
    unmatched: view.unmatched,
    grants,
    forbids,
  };
}

/**
 * Compiles one version; a placement id given twice, a preset bound to a placement with no network, or a
 * preset whose digest is not its body's refuses.
 */
export function compileAuthority(
  view: GrantSetView,
  ctx: CompileContext,
): Result<CompiledAuthority, Refusal> {
  const ids = ctx.placements.map((p) => p.id);
  if (new Set(ids).size !== ids.length) {
    return err(refusal("config_invalid", "each placement is compiled once", ["placements"]));
  }
  const issues: CompileIssue[] = [];
  const placements: PlacementCompile[] = [];
  for (const p of ctx.placements) {
    if (p.network === "none" && (p.presets ?? []).length > 0) {
      return err(
        refusal("config_invalid", "a placement with no network binds no egress preset", [
          "placements",
          p.id,
          "presets",
        ]),
      );
    }
    const egress = egressFor(view, p, issues);
    if (!egress.ok) {
      return egress;
    }
    const networked = [...egress.value.destinations, ...egress.value.routes].some(
      (r) => r.verdict === "permit" || r.verdict === "ask",
    );
    if (networked && (ctx.broker ?? []).length === 0) {
      issues.push({
        code: "unenforceable_bound",
        rule: "broker",
        placement: p.id,
        reason:
          "the placement has egress rules and no broker endpoint is configured, so its network bound cannot be held",
      });
    }
    placements.push({
      placement: p.id,
      kind: p.kind,
      profile: profileFor(view, p, ctx, egress.value),
      egress: egress.value,
    });
  }
  const profileDigest = unwrap(digest(placements.map((c) => c.profile)), "authority");
  const egressDigest = unwrap(digest(placements.map((c) => c.egress)), "authority");
  return ok(
    freeze({
      grantSet: view.digest,
      version: view.version,
      monitor: monitorFor(view),
      placements,
      profileDigest,
      egressDigest,
      issues,
    }),
  );
}
