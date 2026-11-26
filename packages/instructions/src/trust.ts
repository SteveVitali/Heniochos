/**
 * The C0 extension trust rules at load (T80; SD-142; ADR-264; spec §9.2, §3.7 "Extensions at C0"):
 * every extension C0 loads is identified by content digest (REQ-SEC-302), each load of an admitted
 * artifact recomputes its tree with no exclusion list before any byte runs or enters context
 * (REQ-SEC-303), and nothing here can install: no source type runs code, a declared or packaged
 * install step is refused with T15's code and reasons, and no install tool is offered (REQ-SEC-313).
 * C0 admission is digest-only (the tree digest and no install scripts); registry integrity, signatures,
 * provenance and the age floor are C1. Paths and file names stay in memory: only digests are recorded.
 */
import { createHash } from "node:crypto";
import {
  type CallOptions,
  type Digest,
  type Refusal,
  type Result,
  type SchemaRef,
  digest,
  err,
  ok,
} from "@heniochos/contracts";
import type { AdmittedSubject } from "@heniochos/contracts/authority";
import type { EventDraft } from "@heniochos/contracts/run";
import type { InstructionFiles } from "./files.js";
import { refuse, trustDraft } from "./kinds.js";

/** The extension kinds C0 loads, and the HTTP MCP server C0 refuses (Amendment 1, A-16). */
export const EXTENSION_KINDS = ["skill", "plugin", "package", "mcp-stdio", "mcp-http"] as const;
export type ExtensionKind = (typeof EXTENSION_KINDS)[number];
/** The digests each kind is identified by (REQ-SEC-302): a tree, an installed tree, or a stdio server's binary and package. */
export const IDENTITY_DIGESTS = Object.freeze({
  skill: ["tree"],
  plugin: ["tree"],
  package: ["installed-tree"],
  "mcp-stdio": ["binary", "package"],
} as const);
/** The forms an extension is asked for in: each but `digest` is a resolution input, resolved to a digest before verification and never the identity. */
export const RESOLUTION_FORMS = ["digest", "range", "latest", "tag", "branch", "path"] as const;
export type ResolutionForm = (typeof RESOLUTION_FORMS)[number];

/** An extension as a definition, a configuration or a repository names it. */
export interface ExtensionRef {
  readonly kind: ExtensionKind;
  readonly source: { readonly form: ResolutionForm; readonly value: string };
  /** A declared install step: always refused at C0, and never executed. */
  readonly install?: { readonly admitted?: boolean };
}
/** Where a resolved extension is installed: its tree, and a stdio server's executable file. */
export interface InstalledExtension {
  readonly root: string;
  readonly binary?: { readonly dir: string; readonly name: string };
}
/** Resolves an extension's input to the installed location it names, once and before verification; it runs no code. */
export interface ExtensionResolver {
  resolve(ref: ExtensionRef, options?: CallOptions): Promise<Result<InstalledExtension, Refusal>>;
}
/** One regular file of a tree, as read: the bytes a verified load hands on are the bytes it hashed. */
export interface TreeFile {
  readonly path: readonly string[];
  readonly bytes: Uint8Array;
}
export interface Tree {
  readonly digest: Digest;
  readonly files: readonly TreeFile[];
}
/** An extension's identity: digests only. */
export interface ExtensionIdentity {
  readonly kind: Exclude<ExtensionKind, "mcp-http">;
  /** The tree of a skill or plugin, the installed tree of a package, or a stdio server's package. */
  readonly tree: Digest;
  /** A stdio server's executable. */
  readonly binary?: Digest;
}
export interface IdentifyDeps {
  readonly files: InstructionFiles;
  readonly resolver: ExtensionResolver;
}

/** The C0 caps on one extension's tree; past one the tree is refused, never cut. */
export const TREE_LIMITS = Object.freeze({ entries: 4096, depth: 32, bytes: 64 * 1024 * 1024 });
const sha = (b: Uint8Array): Digest => `sha256:${createHash("sha256").update(b).digest("hex")}`;
const known = (v: unknown): Digest => (digest(v) as { readonly value: Digest }).value;
/** The schema an identity's closure reference names: the digest scheme below, by its digest. */
export const IDENTITY_SCHEME = Object.freeze({
  scheme: "heniochos/instructions/extension-identity",
  tree: "every entry in byte order of its path: a directory by path, a regular file by path, size and sha256; links refused; nothing excluded",
});
const IDENTITY_SCHEMA: SchemaRef = Object.freeze({
  id: "heniochos/instructions/extension-identity@1",
  digest: known(IDENTITY_SCHEME),
}) as SchemaRef;

/**
 * The tree digest of `root` (SD-142): every entry below it, dot files, `.git` and `node_modules`
 * included, in byte order of its path. A link or a special file is refused rather than followed or
 * skipped, and each file is read once, bound to the identity its listing saw.
 */
export async function treeDigest(
  files: InstructionFiles,
  root: string,
  options: CallOptions = {},
): Promise<Result<Tree, Refusal>> {
  const real = await files.root(root);
  if (!real.ok) {
    return real;
  }
  const entries: {
    readonly path: string;
    readonly kind: string;
    readonly size?: number;
    readonly sha?: Digest;
  }[] = [];
  const out: TreeFile[] = [];
  const stack: (readonly string[])[] = [[]];
  let bytes = 0;
  for (let dir = stack.pop(); dir; dir = stack.pop()) {
    options.signal?.throwIfAborted();
    const listed = await files.list(real.value, dir);
    if (!listed.ok) {
      return listed;
    }
    if (!listed.value) {
      return err(refuse("source_changed", "a directory of the tree disappeared while it was read"));
    }
    for (const e of listed.value) {
      const path = [...dir, e.name];
      if (e.kind === "link" || e.kind === "other") {
        return err(refuse("path_ambiguous", "an extension tree holds only directories and files"));
      }
      if (entries.length >= TREE_LIMITS.entries || path.length > TREE_LIMITS.depth) {
        return err(
          refuse("bounds_exceeded", "an extension tree is past the C0 entry or depth cap"),
        );
      }
      if (e.kind === "directory") {
        entries.push({ path: path.join("/"), kind: "directory" });
        stack.push(path);
        continue;
      }
      if ((bytes += e.size) > TREE_LIMITS.bytes) {
        return err(refuse("bounds_exceeded", "an extension tree is past the C0 byte cap"));
      }
      const read = await files.read(real.value, path, e.identity);
      if (!read.ok) {
        return read;
      }
      entries.push({
        path: path.join("/"),
        kind: "file",
        size: read.value.length,
        sha: sha(read.value),
      });
      out.push({ path, bytes: read.value });
    }
  }
  entries.sort((a, b) => Buffer.compare(Buffer.from(a.path), Buffer.from(b.path)));
  return ok({ digest: known(entries), files: out });
}

/** The sha256 of one file, read bound to the identity its listing saw. */
async function fileDigest(
  files: InstructionFiles,
  at: { readonly dir: string; readonly name: string },
): Promise<Result<Digest, Refusal>> {
  const dir = await files.root(at.dir);
  const listed = dir.ok ? await files.list(dir.value, []) : dir;
  if (!listed.ok) {
    return listed;
  }
  const e = listed.value?.find((x) => x.name === at.name);
  if (e?.kind !== "file" || !dir.ok) {
    return err(refuse("path_ambiguous", "a stdio server's executable is a regular file"));
  }
  const read = await files.read(dir.value, [at.name], e.identity);
  return read.ok ? ok(sha(read.value)) : read;
}

/**
 * T15's install hooks (tooling/admission/policy/distribution.json `installHooks` and
 * `sourceInstallHooks`): a local install runs both, so an extension tree is held to both.
 */
export const INSTALL_HOOKS = Object.freeze([
  "preinstall",
  "install",
  "postinstall",
  "prepare",
  "preprepare",
  "postprepare",
] as const);
/** T15's reasons for its one C0 decision on any install step (SD-013; ADR-087): refused, never executed. */
export const INSTALL_REASONS = Object.freeze({
  lifecycle: "lifecycle-script",
  native: "native-build-step",
  admitted: "admitted-step-not-executable-at-c0",
} as const);
const installRefusal = (reason: string, path?: readonly string[]): Refusal =>
  refuse("install_script", reason, path);
/** Every install step a tree packages: a package manifest's install hook, or a native build. */
export function installSteps(tree: Tree): readonly Refusal[] {
  const out: Refusal[] = [];
  for (const f of tree.files) {
    const name = f.path.at(-1);
    if (name === "binding.gyp") {
      out.push(installRefusal(INSTALL_REASONS.native));
    } else if (name === "package.json") {
      let m: { readonly scripts?: Record<string, unknown>; readonly gypfile?: unknown } | null;
      try {
        m = JSON.parse(new TextDecoder().decode(f.bytes)) as typeof m;
      } catch {
        m = null;
      }
      for (const hook of INSTALL_HOOKS) {
        if (typeof m?.scripts?.[hook] === "string") {
          out.push(installRefusal(INSTALL_REASONS.lifecycle, ["scripts", hook]));
        }
      }
      if (m?.gypfile === true) {
        out.push(installRefusal(INSTALL_REASONS.native, ["gypfile"]));
      }
    }
  }
  return out;
}

/**
 * Identifies `ref` by digest (REQ-SEC-302). An HTTP MCP server is refused before anything is
 * resolved or read; a declared install step is refused and never executed; any other input is
 * resolved to its installed location, which is then digested, and a `digest` input must equal what
 * is on disk. A packaged install step refuses the extension (C0 admission: the tree digest and no
 * install scripts).
 */
export async function identify(
  ref: ExtensionRef,
  deps: IdentifyDeps,
  options: CallOptions = {},
): Promise<Result<{ readonly identity: ExtensionIdentity; readonly tree: Tree }, Refusal>> {
  if (ref.kind === "mcp-http") {
    return err(
      refuse(
        "feature_unavailable",
        "C0 refuses an HTTP MCP server; its origin, TLS server name and issuer identity is C1 (Amendment 1, A-16)",
        ["kind"],
      ),
    );
  }
  if (!(RESOLUTION_FORMS as readonly string[]).includes(ref.source.form)) {
    return err(refuse("extension_invalid", "an extension names one resolution form", ["source"]));
  }
  if (ref.install !== undefined) {
    return err(
      installRefusal(ref.install.admitted ? INSTALL_REASONS.admitted : INSTALL_REASONS.lifecycle, [
        "install",
      ]),
    );
  }
  if (!deps?.files || !deps.resolver) {
    return err(
      refuse("seam_missing", "identifying an extension needs the file port and a resolver"),
    );
  }
  const at = await deps.resolver.resolve(ref, options);
  if (!at.ok) {
    return at;
  }
  const tree = await treeDigest(deps.files, at.value.root, options);
  if (!tree.ok) {
    return tree;
  }
  if (ref.source.form === "digest" && ref.source.value !== tree.value.digest) {
    return err(
      refuse("digest_mismatch", "the installed tree is not the digest asked for", ["source"]),
    );
  }
  const steps = installSteps(tree.value);
  if (steps.length > 0) {
    return err(steps[0] as Refusal);
  }
  let binary: Digest | undefined;
  if (ref.kind === "mcp-stdio") {
    const b = at.value.binary ? await fileDigest(deps.files, at.value.binary) : undefined;
    if (!b?.ok) {
      return err(b?.error ?? refuse("extension_invalid", "a stdio server names its executable"));
    }
    binary = b.value;
  }
  return ok({
    identity: { kind: ref.kind, tree: tree.value.digest, ...(binary ? { binary } : {}) },
    tree: tree.value,
  });
}

/** The `admission@1` subject of an identity: its closure by digest, its tree, and the executable (or, for a tree alone, the same tree) as its transport. */
export const subjectOf = (identity: ExtensionIdentity): AdmittedSubject["subject"] => ({
  kind: "executable",
  closure: { schema: IDENTITY_SCHEMA, digest: known(identity) },
  installedTree: identity.tree,
  transport: identity.binary ?? identity.tree,
});

export type LoadVerified = { readonly tree: Tree; readonly draft: EventDraft };
export type LoadRefused = { readonly refusal: Refusal; readonly draft: EventDraft };
/**
 * Each load of an admitted artifact (REQ-SEC-303): the tree is recomputed now, from bytes read once,
 * with no exclusion list, before any byte is executed or enters context, and compared with the
 * admitted digest. A match hands on exactly those bytes with `trust.load.verified`; a mismatch, an
 * unreadable tree or an admission that is not active refuses with `trust.load.refused`. On `resume`,
 * a superseded admission still serves the run whose plan bound it, as compose's placement check rules.
 */
export async function verifyLoad(
  admission: AdmittedSubject,
  at: InstalledExtension,
  files: InstructionFiles,
  options: CallOptions & { readonly resume?: boolean } = {},
): Promise<Result<LoadVerified, LoadRefused>> {
  const refused = (
    issue: "digest_mismatch" | "not_admitted" | "revoked",
    recomputed: Digest | "unknown",
    reason: string,
  ): Result<LoadVerified, LoadRefused> =>
    err({
      refusal: refuse(issue, reason),
      draft: trustDraft("trust.load.refused", {
        admission: admission.admission,
        recomputedDigest: recomputed,
        result: "refused",
        issue,
      }),
    });
  if (!(admission.state === "admitted" || (admission.state === "superseded" && options.resume))) {
    return admission.state === "revoked" || admission.state === "quarantined"
      ? refused("revoked", "unknown", "the admission is revoked or quarantined")
      : refused("not_admitted", "unknown", "only an active admission is loaded");
  }
  if (admission.subject.kind !== "executable") {
    return refused("not_admitted", "unknown", "a remote-service admission loads no code");
  }
  const tree = await treeDigest(files, at.root, options);
  if (!tree.ok) {
    return refused("digest_mismatch", "unknown", "the installed tree could not be read whole");
  }
  if (tree.value.digest !== admission.subject.installedTree) {
    return refused(
      "digest_mismatch",
      tree.value.digest,
      "the installed tree is not the admitted one",
    );
  }
  if (admission.subject.transport !== admission.subject.installedTree) {
    const b = at.binary ? await fileDigest(files, at.binary) : undefined;
    if (!b?.ok || b.value !== admission.subject.transport) {
      return refused(
        "digest_mismatch",
        tree.value.digest,
        "the executable is not the admitted one",
      );
    }
  }
  return ok({
    tree: tree.value,
    draft: trustDraft("trust.load.verified", {
      admission: admission.admission,
      recomputedDigest: tree.value.digest,
      result: "verified",
    }),
  });
}

/** A tool name that would install, add or fetch an extension (REQ-SEC-313: no such tool is offered). */
const INSTALL_TOOL =
  /install|(?:^|[^a-z])(?:add|register|enable|fetch|download)[_.-]?(?:skills?|plugins?|extensions?|packages?|mcp|servers?)(?:$|[^a-z])/iu;
/** The install tools an offered tool set holds: none, in every C0 surface. */
export const offersInstall = (names: readonly string[]): readonly string[] =>
  names.filter((n) => INSTALL_TOOL.test(n));
