// T89a's stand-ins for strong verification (deliverable 6; ADR-286): the case workspace's protected
// entries, two admitted placements as the composition's view states them (the subject's and the
// oracle's, each with its profile, its probe under that profile and the backend's record), and the
// oracle's placement wrapped to list the workspace with digests and to change an entry when asked.
// They import only public entry points and read no file; `support.ts`'s `world` builds them when its
// `oracle` option is set.
import { type Digest, type Refusal, digest, refusal, unwrap } from "@heniochos/contracts";
import type { SandboxProfile } from "@heniochos/contracts/authority";
import type {
  ExecHandle,
  FileEntry,
  ProbeReport,
  SandboxCapabilities,
} from "@heniochos/contracts/compute";
import type { OracleFiles, PlacementView, ProtectionView } from "@heniochos/verify";

const H = (c: string) => `sha256:${c.repeat(64)}` as Digest;
/** The case workspace's root and its two protected entries: the oracle's test and its expectation. */
export const ROOT = "/workspace";
export const ORACLE_FILES: OracleFiles = {
  root: ROOT,
  entries: [
    { path: "test/protected.sh", digest: H("d") },
    { path: "test/expected.txt", digest: H("e") },
  ],
} as OracleFiles;
/** The two placements: the validator's (the oracle's, `scriptedExec`'s own) and the subject's. */
export const ORACLE_PLACEMENT = "placement-validator";
export const SUBJECT_PLACEMENT = "placement-subject";
/** A backend record that confines and claims both write dimensions. */
export const RECORD: SandboxCapabilities = {
  backend: { id: "fixture-backend", version: "1.0.0", location: "local" },
  isolation: "os-sandbox",
  enforcement: {
    fsRead: { roots: true, denyBelowRoot: true },
    fsWrite: { roots: true, protectedPaths: true },
    net: { denyAll: true, brokerHop: "none" },
    proc: { killTree: true, noNewPrivs: true },
    env: { allowlistOnly: true },
  },
  features: { snapshot: [], writeSet: "digest-diff", fence: "process-group", pty: false },
} as unknown as SandboxCapabilities;
/** A placement's profile: the workspace writable, its `test/` subtree write-denied. */
export const profileOf = (placement: string): SandboxProfile =>
  ({
    placement,
    grantSet: H("a"),
    fs: {
      read: { allow: [{ path: ROOT, match: "subtree" }], deny: [], unmatched: "deny" },
      write: {
        allow: [{ path: ROOT, match: "subtree" }],
        deny: [{ path: `${ROOT}/test`, match: "subtree" }],
      },
      forbid: [],
    },
    net: { mode: "none" },
  }) as unknown as SandboxProfile;
const ENFORCED = { state: "enforced" } as const;
/** The probe an admission of `profile` on `record`'s backend ran: full, every dimension enforced. */
export const probeOf = (profile: SandboxProfile, record: SandboxCapabilities): ProbeReport =>
  ({
    backend: record.backend.id,
    capabilities: unwrap(digest(record), "fixture"),
    profile: unwrap(digest(profile), "fixture"),
    at: "1970-01-01T00:00:00.000Z",
    level: "full",
    dimensions: {
      fsRead: ENFORCED,
      fsWrite: ENFORCED,
      net: ENFORCED,
      proc: ENFORCED,
      env: ENFORCED,
    },
    facts: {},
  }) as unknown as ProbeReport;
/** One admitted placement's view; its probe is recomputed from the profile and record unless given. */
export const placementView = (
  placement: string,
  over: { profile?: SandboxProfile; capabilities?: SandboxCapabilities; probe?: ProbeReport } = {},
): PlacementView => {
  const profile = over.profile ?? profileOf(placement);
  const capabilities = over.capabilities ?? RECORD;
  return { placement, profile, capabilities, probe: over.probe ?? probeOf(profile, capabilities) };
};
/** The view of the two admissions when the protection holds. */
export const VIEW: ProtectionView = {
  subject: placementView(SUBJECT_PLACEMENT),
  oracle: placementView(ORACLE_PLACEMENT),
};

/** How a strong world departs from the protected one. */
export interface OracleOptions {
  /** A protected entry changes before the first attempt, or while its command runs. */
  readonly tamper?: "before" | "during";
  /** What the seam answers instead of `VIEW` (a mutated view, a refusal, any value), or throws. */
  readonly view?: (v: ProtectionView) => unknown;
  readonly throws?: boolean;
  /** The oracle's command is bound to the subject's placement, outside its protected executor. */
  readonly outside?: boolean;
  /** The handle's record, and the view's, rewritten alike. */
  readonly record?: (r: SandboxCapabilities) => SandboxCapabilities;
  /** How the oracle's placement lists an entry: rewritten, or left out (undefined). */
  readonly entry?: (e: FileEntry) => FileEntry | undefined;
  /** The oracle's placement fails its listing. */
  readonly unlisted?: boolean;
}
/** A strong world's oracle side: its files, the wrapped placement, the protection seam and their logs. */
export function oracleWorld(o: OracleOptions) {
  const digests = new Map(ORACLE_FILES.entries.map((e) => [e.path as string, e.digest]));
  const tamper = () => digests.set(ORACLE_FILES.entries[0]?.path as string, H("f"));
  if (o.tamper === "before") {
    tamper();
  }
  const record = o.record ? o.record(RECORD) : RECORD;
  const view: ProtectionView = {
    subject: placementView(SUBJECT_PLACEMENT, { capabilities: record }),
    oracle: placementView(ORACLE_PLACEMENT, { capabilities: record }),
  };
  const log = { views: 0, lists: [] as string[] };
  let runs = 0;
  return {
    files: ORACLE_FILES,
    log,
    digests,
    /** The validator's placement as the protected one: the view's record, a listing of the case workspace, and an entry changed during the first command when asked. */
    wrap(exec: ExecHandle): ExecHandle {
      return {
        ...exec,
        placement: (o.outside ? SUBJECT_PLACEMENT : exec.placement) as ExecHandle["placement"],
        capabilities: record,
        exec: (command, request, options) => {
          if (o.tamper === "during" && (runs += 1) === 1) {
            tamper();
          }
          return exec.exec(command, request, options);
        },
        async *list(path) {
          log.lists.push(path);
          if (o.unlisted) {
            throw new Error("the placement could not list the workspace");
          }
          for (const [p, d] of digests) {
            const entry = { path: p, kind: "file", digest: d } as FileEntry;
            const e = o.entry ? o.entry(entry) : entry;
            if (e && p.slice(0, p.lastIndexOf("/")) === path) {
              yield e;
            }
          }
        },
      } as ExecHandle;
    },
    /** The protection seam over the two admissions. */
    protection: async () => {
      log.views += 1;
      if (o.throws) {
        throw new Error("the composition could not read the admissions");
      }
      return (o.view ? o.view(view) : view) as never;
    },
  };
}
/** A refusal the seam may answer instead of a view. */
export const UNREADABLE: Refusal = refusal(
  "admission_unreadable",
  "the admissions could not be read",
);
