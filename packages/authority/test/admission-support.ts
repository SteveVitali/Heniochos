// Fixtures for T49's admission, compile and enforceability tests and kit cases. Every backend is a
// fake: its probe never runs a process, reads no host path and touches no keychain, bus or socket; it
// answers with a fixed report for the profile it is given. The protected roots and the broker socket
// are fictitious absolute paths, never the real home or a real custody root.
import { type RecordRef, type StoreScope, digest, unwrap } from "@heniochos/contracts";
import type { ProtectedRoot, SandboxProfile } from "@heniochos/contracts/authority";
import {
  CUSTODY_TARGETS,
  type DimensionProbe,
  PROBE_DIMENSIONS,
  type ProbeReport,
  type SandboxCapabilities,
} from "@heniochos/contracts/compute";
import {
  type AuthorityConfig,
  type BrokerEndpoint,
  type EnforcementBackend,
  POLICY_SCHEMA,
} from "@heniochos/authority";

export const STORE = {
  deployment: "dep-1",
  tenant: "ten-1",
  store: "store-t49",
  storeEpoch: 0,
} as StoreScope;
export const WORK = "/fixture/work";
export const ROOTS: readonly ProtectedRoot[] = [
  {
    root: "/fixture/custody",
    purpose: "custody",
    backup: { excluded: true, exclusion: { kind: "unobserved" } },
  },
  {
    root: "/fixture/keystore",
    purpose: "keystore",
    backup: { excluded: true, exclusion: { kind: "unobserved" } },
  },
] as ProtectedRoot[];
export const BROKER: readonly BrokerEndpoint[] = [
  { kind: "unix", path: "/fixture/run/broker.sock" },
] as BrokerEndpoint[];
export const FACTS = {
  mode: "interactive",
  channel: true,
  principal: "p-1",
  writableRoots: [WORK],
} as const;
export const EXEC = { id: "exec-1", kind: "exec", workspace: [WORK] } as const;
export const MCP = { id: "mcp-1", kind: "mcp-stdio", workspace: [WORK] } as const;

const paths = (include: string[], except: string[] = []) => ({ include, except });
export const G = {
  read: {
    kind: "fs.read",
    scope: { paths: paths(["/fixture/data/**"], ["/fixture/data/private/**"]) },
    mode: "permit",
  },
  write: {
    kind: "fs.write",
    scope: { paths: paths([`${WORK}/out/**`]), mode: "modify" },
    mode: "permit",
  },
  exec: {
    kind: "exec",
    scope: {
      program: "bash",
      commands: "opaque",
      cwd: paths([`${WORK}/**`]),
      network: "none",
      pty: false,
    },
    mode: "permit",
  },
  fetch: {
    kind: "net.fetch",
    scope: { hosts: ["api.example.org:443"], methods: ["GET"] },
    mode: "permit",
  },
  ask: { kind: "fs.read", scope: { paths: paths(["/fixture/ask/**"]) }, mode: "ask" },
} as const;
export const FORBID_READ = {
  kind: "fs.read",
  scope: { paths: paths(["/fixture/data/secret/**"]) },
  id: "no-secret",
} as const;
export const operator = (grants: readonly object[], forbid: readonly object[] = []) => ({
  layer: "operator",
  document: { schema: POLICY_SCHEMA, grants, forbid },
});
export const config = (
  grants: readonly object[],
  extra: Partial<AuthorityConfig> = {},
): AuthorityConfig =>
  ({ policies: [operator(grants)], roots: ROOTS, broker: BROKER, ...extra }) as AuthorityConfig;

export const CAPABILITIES: SandboxCapabilities = {
  backend: { id: "fixture-backend", version: "1.0.0", location: "local" },
  isolation: "os-sandbox",
  enforcement: {
    fsRead: { roots: true, denyBelowRoot: true },
    fsWrite: { roots: true, protectedPaths: true },
    net: { denyAll: true, brokerHop: "unix" },
    proc: { killTree: true, noNewPrivs: true },
    env: { allowlistOnly: true },
  },
  features: { snapshot: [], writeSet: "digest-diff", fence: "process-group", pty: false },
} as unknown as SandboxCapabilities;
export const withEnforcement = (patch: Record<string, object>): SandboxCapabilities =>
  ({
    ...CAPABILITIES,
    enforcement: { ...CAPABILITIES.enforcement, ...patch },
  }) as unknown as SandboxCapabilities;
const UNREACHABLE = Object.fromEntries(
  CUSTODY_TARGETS.map((t) => [t, "unreachable"]),
) as NonNullable<ProbeReport["custody"]>;

export interface FakeOptions {
  readonly capabilities?: SandboxCapabilities;
  readonly dimensions?: Partial<Record<(typeof PROBE_DIMENSIONS)[number], DimensionProbe>>;
  readonly level?: ProbeReport["level"];
  readonly custody?: ProbeReport["custody"] | null;
}
/** A fake backend whose probe reports `options` for whatever profile it is given, and keeps every profile it saw. */
export function fakeBackend(
  options: FakeOptions = {},
): EnforcementBackend & { readonly seen: SandboxProfile[]; set(o: FakeOptions): void } {
  let o = options;
  const seen: SandboxProfile[] = [];
  return {
    get capabilities() {
      return o.capabilities ?? CAPABILITIES;
    },
    seen,
    set: (next) => void (o = next),
    probe: async (profile) => {
      seen.push(profile);
      const caps = o.capabilities ?? CAPABILITIES;
      const dimensions = Object.fromEntries(
        PROBE_DIMENSIONS.map((d) => [d, o.dimensions?.[d] ?? { state: "enforced" }]),
      ) as ProbeReport["dimensions"];
      return {
        backend: caps.backend.id,
        capabilities: unwrap(digest(caps), "fixture"),
        profile: unwrap(digest(profile), "fixture"),
        at: "1970-01-01T00:00:00.000Z",
        level: o.level ?? "full",
        dimensions,
        facts: {},
        ...(o.custody === null ? {} : { custody: o.custody ?? UNREACHABLE }),
      } as ProbeReport;
    },
  };
}
/** A missing helper on every dimension: macOS with `/usr/bin/sandbox-exec` removed, or Windows with no helper. */
export const missing = (prerequisite: "helper_missing" | "os_unsupported"): FakeOptions => ({
  level: "none",
  dimensions: Object.fromEntries(PROBE_DIMENSIONS.map((d) => [d, { state: "none", prerequisite }])),
});

/** A header seam that records each grants-bound payload and answers with a committed reference. */
export function headerSeam() {
  const log: { schema: unknown; payload: Record<string, unknown> }[] = [];
  const appended: unknown[] = [];
  let seq = 0;
  const ref = () =>
    ({
      stream: { kind: "run", ref: { scope: STORE, run: "run-1" } },
      seq: (seq += 1),
      hash: `sha256:${"a".repeat(64)}`,
    }) as unknown as RecordRef;
  return {
    log,
    appended,
    header: async (g: { schema: unknown; payload: unknown }) => (log.push(g as never), ref()),
    append: async (d: unknown) => (appended.push(d), ref()),
  };
}
export const ids = () => {
  let n = 0;
  return () => `g-${(n += 1)}`;
};
