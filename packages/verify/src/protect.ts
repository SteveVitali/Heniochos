/**
 * The protected oracle and verification content custody (T89a; ADR-286; REQ-KRN-628, REQ-KRN-629;
 * K6 §5.3). A test command that declares its protected entries, the oracle's code and expectations,
 * is strong verification: before each attempt it checks, through the two admissions' view the
 * composition injects (typed by `contracts` alone), that the subject's and the oracle's placements are
 * distinct, that each was probed under its own record and profile with writes enforced, that neither
 * profile has an extension, and that both deny writes to every entry inside a writable workspace. Then
 * each entry must list as a file with its declared digest. A structural failure, or a view that is not
 * a typed value, is `oracle_unprotected`; a changed entry is `evidence_tampered`, and is never a pass.
 * The C0 slice protects the oracle's files from writes only: controller and result-authority isolation
 * are C1, and the subject code a protected test runs can still write to the command's output.
 * A declared custody scope holds every captured output keyed in that scope (`scope_mismatch`).
 */
import { type CallOptions, type ContentRef, type Digest, digest } from "@heniochos/contracts";
import type { ErasureScopeRef, LabeledRef, SandboxProfile } from "@heniochos/contracts/authority";
import type {
  ExecHandle,
  FileEntry,
  ProbeReport,
  SandboxCapabilities,
  WorkspacePath,
} from "@heniochos/contracts/compute";

/** One protected entry: the oracle's code or one of its expectations, by workspace path, with the digest the oracle is admitted for. */
export interface ProtectedEntry {
  readonly path: WorkspacePath;
  readonly digest: Digest;
}
/** The oracle's protected files: the case workspace's root, a resolved absolute host path declared once, and its entries under it. */
export interface OracleFiles {
  readonly root: string;
  readonly entries: readonly ProtectedEntry[];
}
/** One admitted placement as the protection check reads it: its id, its admitted profile, the probe its admission ran under that profile, and the backend's capability record itself (the admission keeps only its digest). */
export interface PlacementView {
  readonly placement: string;
  readonly profile: SandboxProfile;
  readonly probe: ProbeReport;
  readonly capabilities: SandboxCapabilities;
}
/** The composition's view of the two admissions strong verification runs between. */
export interface ProtectionView {
  readonly subject: PlacementView;
  readonly oracle: PlacementView;
}
/** Why strong verification ran nothing: its oracle is not shown protected, or a protected entry changed. */
export type ProtectionRefusal = "oracle_unprotected" | "evidence_tampered";

const SEGMENT = "(?!\\.\\.?(?:/|$))[^/\\u0000]+";
const SHA256 = { type: "string", pattern: "^sha256:[0-9a-f]{64}$" };
/** `OracleFiles` inside the test command's closed configuration, so it enters the configuration digest. */
export const ORACLE_FILES_SCHEMA = {
  type: "object",
  required: ["root", "entries"],
  additionalProperties: false,
  properties: {
    root: { type: "string", minLength: 2, maxLength: 4096, pattern: `^(?:/${SEGMENT})+$` },
    entries: {
      type: "array",
      minItems: 1,
      maxItems: 64,
      items: {
        type: "object",
        required: ["path", "digest"],
        additionalProperties: false,
        properties: {
          path: { type: "string", maxLength: 4096, pattern: `^${SEGMENT}(?:/${SEGMENT})*$` },
          digest: SHA256,
        },
      },
    },
  },
};
/** A declared custody scope, `contracts`' `ErasureScopeRef`. */
export const CUSTODY_SCHEMA = {
  type: "object",
  required: ["scope", "erasureScope"],
  additionalProperties: false,
  properties: { scope: { type: "object" }, erasureScope: { type: "string", minLength: 1 } },
};

const key = (v: unknown): string | undefined => {
  const d = digest(v);
  return d.ok ? d.value : undefined;
};
const same = (a: unknown, b: unknown): boolean => {
  const x = key(a);
  return x !== undefined && x === key(b);
};
const absolute = (files: OracleFiles, path: string) => `${files.root}/${path}`;
type Rule = { readonly path: string; readonly match: "exact" | "subtree" };
/** Whether a rule covers `path`: `exact` names it, `subtree` is a prefix of it ending at a segment boundary. */
const covers = (rules: readonly Rule[] | undefined, path: string): boolean =>
  (rules ?? []).some((r) =>
    r.match === "exact"
      ? r.path === path
      : r.path === "/" || r.path === path || path.startsWith(`${r.path}/`),
  );
const placed = (v: unknown): v is PlacementView =>
  typeof v === "object" && v !== null && typeof (v as PlacementView).placement === "string";

/**
 * Whether one admitted placement holds the oracle's protection: probed for its own backend, record and
 * profile, at a level above `none` with writes enforced; a record that confines and claims both write
 * dimensions; no extension; the root a writable subtree; and every entry under a write deny.
 */
function protects(v: PlacementView, files: OracleFiles): boolean {
  const { profile, probe, capabilities: record } = v;
  const write = profile?.fs?.write;
  const fsWrite = record?.enforcement?.fsWrite;
  const profileKey = key(profile);
  const recordKey = key(record);
  return (
    profile?.placement === v.placement &&
    probe?.backend === record?.backend?.id &&
    recordKey !== undefined &&
    probe.capabilities === recordKey &&
    profileKey !== undefined &&
    probe.profile === profileKey &&
    probe.level !== "none" &&
    probe.dimensions?.fsWrite?.state === "enforced" &&
    record.isolation !== "none" &&
    fsWrite?.roots === true &&
    fsWrite.protectedPaths === true &&
    !(Array.isArray(profile.extensions) && profile.extensions.length > 0) &&
    (write?.allow ?? []).some((r) => r.match === "subtree" && r.path === files.root) &&
    files.entries.every((e) => covers(write?.deny, absolute(files, e.path)))
  );
}

/** Each entry as the oracle's own placement lists it, from its parent directory's listing with digests; undefined when a listing fails. */
async function listed(
  files: OracleFiles,
  exec: ExecHandle,
  options: CallOptions,
): Promise<ReadonlyMap<string, FileEntry> | undefined> {
  const parents = new Set(
    files.entries.map((e) =>
      e.path.includes("/") ? e.path.slice(0, e.path.lastIndexOf("/")) : ".",
    ),
  );
  const seen = new Map<string, FileEntry>();
  try {
    for (const parent of parents) {
      for await (const e of exec.list(parent as WorkspacePath, { ...options, digests: true })) {
        seen.set(e.path, e);
      }
    }
  } catch {
    return undefined;
  }
  return seen;
}
/** Whether every entry lists as a regular file, never a link, with its declared digest. */
export async function intact(
  files: OracleFiles,
  exec: ExecHandle,
  options: CallOptions = {},
): Promise<boolean> {
  const seen = await listed(files, exec, options);
  return files.entries.every((e) => {
    const s = seen?.get(e.path);
    return s?.kind === "file" && s.digest === e.digest;
  });
}

/**
 * REQ-KRN-628, before an attempt: null when the oracle's protection is established over `view`, else
 * the refusal. The oracle's placement is the command's own handle with an equal record, the subject's
 * another admitted placement; a missing, linked or unlisted entry is unprotected, and only a protected
 * entry whose digest moved is tampered.
 */
export async function checkProtection(
  files: OracleFiles,
  exec: ExecHandle,
  protection: ((options?: CallOptions) => Promise<unknown>) | undefined,
  options: CallOptions = {},
): Promise<ProtectionRefusal | null> {
  let view: unknown;
  try {
    view = await protection?.(options);
  } catch {
    return "oracle_unprotected";
  }
  const { subject, oracle } = (typeof view === "object" && view !== null ? view : {}) as Partial<
    Record<keyof ProtectionView, unknown>
  >;
  if (
    !placed(subject) ||
    !placed(oracle) ||
    oracle.placement !== exec.placement ||
    subject.placement === oracle.placement ||
    !same(oracle.capabilities, exec.capabilities) ||
    !protects(subject, files) ||
    !protects(oracle, files)
  ) {
    return "oracle_unprotected";
  }
  const seen = await listed(files, exec, options);
  if (!seen || files.entries.some((e) => seen.get(e.path)?.kind !== "file")) {
    return "oracle_unprotected";
  }
  return files.entries.every((e) => seen.get(e.path)?.digest === e.digest)
    ? null
    : "evidence_tampered";
}

/** Whether `ref` is keyed content of `scope`: a keyed digest, and the scope's store and erasure scope. */
const keyedIn = (scope: ErasureScopeRef, ref: ContentRef | undefined): boolean =>
  ref?.digestDomain === "keyed-content@1" &&
  typeof ref.digest === "string" &&
  ref.digest.startsWith("hmac-sha256:") &&
  ref.erasureScope === scope.erasureScope &&
  same(ref.origin, scope.scope);
/** REQ-KRN-629: whether every capture, its content and its label alike, is keyed in the declared custody scope. */
export const inCustody = (scope: ErasureScopeRef, captured: readonly LabeledRef[]): boolean =>
  captured.every((c) => keyedIn(scope, c?.content) && keyedIn(scope, c?.label));
