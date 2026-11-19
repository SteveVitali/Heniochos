/**
 * The keystore's vocabulary and configuration (SD-122; REQ-SEC-432, -433, REQ-PLAT-311, -517; S4
 * §5.4, §5.6). Construction checks the configuration only: the C0 custody root is `kek-file`, the
 * backup profile is `no-escrow`, and the keystore and custody roots lie apart from each other and
 * outside every workload root. Opening the roots is the first call's (so construction does no I/O).
 */
import { isAbsolute, relative, resolve, sep } from "node:path";
import {
  type ContentRef,
  type JsonSchema,
  RefusedError,
  refusal,
  validateConfig,
} from "@heniochos/contracts";
import type { ErasureScopeRef } from "@heniochos/contracts/authority";

export const PART = "keystore";
/** The key classes S4 §5.2 names at C0, in the order the custody report lists them. Only `scope-key` ever leaves custody. */
export const KEY_CLASSES = ["kek", "scope-key", "secret", "master"] as const;
export type KeyClass = (typeof KEY_CLASSES)[number];
/**
 * The custody providers of S4 §5.6: the key classes each may hold, and its tier. The custody root holds
 * the KEK, so only a C0 provider that holds the KEK is admitted, which is `kek-file` alone: the macOS
 * file-based login keychain is no custody provider (REQ-SEC-433 as revised), and `env-import` holds
 * provider keys only, never the KEK.
 */
export const CUSTODY_PROVIDERS = Object.freeze({
  "kek-file": { holds: ["kek"], tier: "C0" },
  "macos-keychain": { holds: ["kek"], tier: "none" },
  "secret-service": { holds: ["kek"], tier: "C1" },
  "windows-dpapi": { holds: ["kek"], tier: "C1" },
  kms: { holds: ["kek"], tier: "C1" },
  "env-import": { holds: ["secret"], tier: "C0" },
} as const satisfies Record<
  string,
  { readonly holds: readonly KeyClass[]; readonly tier: "C0" | "C1" | "none" }
>);
export type CustodyProvider = keyof typeof CUSTODY_PROVIDERS;
/** The backup profiles (REQ-SEC-432): `no-escrow` at C0; `recovery-key` and `kms` are C1 opt-ins. There is no `os-backup` profile. */
export const BACKUP_PROFILES = Object.freeze({
  "no-escrow": "C0",
  "recovery-key": "C1",
  kms: "C1",
} as const);
export type BackupProfile = keyof typeof BACKUP_PROFILES;
/** The largest secret value the keystore wraps. */
export const MAX_SECRET_BYTES = 16_384;
/** The purpose-tagged MAC masters (REQ-SEC-435): one per purpose, never released, escrowed or exported. */
export const MAC_PURPOSES = ["grant-token", "server-session"] as const;
export type MacPurpose = (typeof MAC_PURPOSES)[number];
/** The most bytes one MAC covers. */
export const MAX_MAC_BYTES = 65_536;

export interface KeystoreConfig {
  /** The keystore directory, which holds `keys.db` (0700). A relative path resolves against the working directory at construction. */
  readonly dir: string;
  /** The `kek-file` custody directory, which holds the KEK (0700, its files 0600); apart from `dir`. */
  readonly custodyDir: string;
  /** Where custody runs: `in-process` (default, the standalone mode) or `sidecar`, the custody child over `deps.channel`. */
  readonly custody?: "in-process" | "sidecar";
  /** The custody root's provider: `kek-file` (default); every other name is refused at C0. */
  readonly provider?: string;
  /** The backup profile: `no-escrow` (default); every other name is refused at C0. */
  readonly backup?: string;
  /** The content writer this port serves (default: a fresh id); it holds one scope's keys at a time. */
  readonly writer?: string;
  /** Paths a workload can reach (workspace, sandbox-readable paths); both roots must lie outside each of them. */
  readonly workloadRoots?: readonly string[];
  /** The bound on one sidecar call (default 15 s), after which it refuses `custody_unavailable`. */
  readonly callTimeoutMs?: number;
}

const ID = "^[A-Za-z0-9][A-Za-z0-9._~:-]{0,127}$";
const PATH = { type: "string", minLength: 1, maxLength: 4096, pattern: "^[^\\u0000]*$" } as const;
const NAME = { type: "string", minLength: 1, maxLength: 64 } as const;
const CONFIG_SCHEMA = {
  type: "object",
  additionalProperties: false,
  required: ["dir", "custodyDir"],
  properties: {
    dir: PATH,
    custodyDir: PATH,
    custody: { enum: ["in-process", "sidecar"] },
    provider: NAME,
    backup: NAME,
    writer: { type: "string", pattern: ID },
    workloadRoots: { type: "array", maxItems: 64, items: PATH },
    callTimeoutMs: { type: "integer", minimum: 1, maximum: 600_000 },
  },
} as const satisfies JsonSchema;

const refuse = (code: string, reason: string, path: readonly (string | number)[]) =>
  new RefusedError(PART, refusal(code, reason, path));
const ID_RE = new RegExp(ID, "u");
/** Whether `v` is a safe, non-negative epoch. */
export const isEpoch = (v: unknown): v is number => Number.isSafeInteger(v) && (v as number) >= 0;
/** Whether `v` has the shape of an `ErasureScopeRef`: a store scope's three ids and epoch, and an erasure-scope id. */
export function isScopeRef(v: unknown): v is ErasureScopeRef {
  const s = v as {
    readonly scope?: Readonly<Record<string, unknown>>;
    readonly erasureScope?: unknown;
  } | null;
  return (
    typeof s?.erasureScope === "string" &&
    ID_RE.test(s.erasureScope) &&
    ["deployment", "tenant", "store"].every(
      (k) => typeof s.scope?.[k] === "string" && ID_RE.test(s.scope[k] as string),
    ) &&
    isEpoch(s.scope?.storeEpoch)
  );
}
/** Whether `v` has the shape of a keyed `ContentRef`. */
export const isContentRef = (v: unknown): v is ContentRef => {
  const r = v as Partial<Record<keyof ContentRef, unknown>> | null;
  return (
    isScopeRef({ scope: r?.origin, erasureScope: r?.erasureScope }) &&
    isEpoch(r?.epoch) &&
    isEpoch(r?.byteLength) &&
    r?.digestDomain === "keyed-content@1" &&
    typeof r.digest === "string" &&
    /^hmac-sha256:[0-9a-f]{64}$/u.test(r.digest)
  );
};
/** Whether `inner` is `outer` or lies inside it. */
export const within = (outer: string, inner: string): boolean => {
  const r = relative(outer, inner);
  return r === "" || (r !== ".." && !r.startsWith(`..${sep}`) && !isAbsolute(r));
};
/** Refuses roots that overlap each other or a workload root (`custody_root_overlap`, `custody_root_in_workload`). */
export function checkRoots(
  dir: string,
  custodyDir: string,
  workloadRoots: readonly string[],
): void {
  if (within(dir, custodyDir) || within(custodyDir, dir)) {
    throw refuse(
      "custody_root_overlap",
      "the keystore and custody directories lie apart, so a copy of one never carries the other",
      ["config", "custodyDir"],
    );
  }
  for (const [i, w] of workloadRoots.map((p) => resolve(p)).entries()) {
    if ([dir, custodyDir].some((r) => within(w, r) || within(r, w))) {
      throw refuse(
        "custody_root_in_workload",
        "keys and custody roots lie outside every path a workload can reach",
        ["config", "workloadRoots", i],
      );
    }
  }
}

/** The configuration once it is valid data with an admitted provider and profile and apart roots; otherwise a typed `RefusedError`. */
export function admitConfig(config: KeystoreConfig): KeystoreConfig {
  const c = validateConfig<KeystoreConfig>(PART, CONFIG_SCHEMA, config);
  const provider = c.provider ?? "kek-file";
  const p = Object.hasOwn(CUSTODY_PROVIDERS, provider)
    ? CUSTODY_PROVIDERS[provider as CustodyProvider]
    : undefined;
  if (!p) {
    throw refuse("custody_provider_not_admitted", "not a custody provider", ["config", "provider"]);
  }
  if (!(p.holds as readonly string[]).includes("kek")) {
    throw refuse(
      "custody_class_restricted",
      "this provider holds provider keys only, never the KEK, so it cannot be the custody root",
      ["config", "provider"],
    );
  }
  if (p.tier !== "C0") {
    const why =
      p.tier === "none"
        ? "the macOS file-based login keychain is no custody provider: it is a file in OS backups by design (REQ-SEC-433)"
        : "a C1 custody provider, not admitted at C0";
    throw refuse("custody_provider_not_admitted", why, ["config", "provider"]);
  }
  const backup = c.backup ?? "no-escrow";
  if (backup !== "no-escrow") {
    const why =
      backup === "os-backup"
        ? "there is no os-backup profile: no custody provider is backed up by the OS (REQ-SEC-432)"
        : Object.hasOwn(BACKUP_PROFILES, backup)
          ? "an escrow profile of C1, not admitted at C0"
          : "not a backup profile";
    throw refuse("backup_profile_not_admitted", why, ["config", "backup"]);
  }
  const [dir, custodyDir] = [resolve(c.dir), resolve(c.custodyDir)];
  checkRoots(dir, custodyDir, c.workloadRoots ?? []);
  return Object.freeze({
    ...c,
    dir,
    custodyDir,
    provider,
    backup,
    custody: c.custody ?? "in-process",
  });
}
