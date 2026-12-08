/**
 * The workspace manifest, C0 slice (SD-092; ADR-184; REQ-SEC-516, -517, -518; S2 §5.3, §5.5, S2:769).
 * - **The document.** `loadWorkspaceManifest` takes `heniochos/workspace-manifest@1` as data and
 *   returns it frozen with its digest, the canonical digest of the document, which the plan carries
 *   as `bindings.sandbox.workspaceManifest`. C0 serves `dir`, `file` and `local` entries; every later
 *   kind, a base, a blob and the git-tracked selection refuse `feature_unavailable` by name. A
 *   credential-shaped value anywhere refuses the document (`secret_in_manifest`), and an unknown key
 *   refuses it (`manifest_invalid`), as a typed mount's credential member does.
 * - **Layers.** `narrowWorkspace` applies definition and repository layers by scope, never by order:
 *   each may drop entries, mark them read-only, drop environment names and add exclusions; anything
 *   else refuses the layer (`widening_layer`, with its path).
 * - **The walk.** `scanWorkspace` reads every entry in S2's order and applies the default exclusions
 *   (both credential lists, through T46's one matcher) and the manifest's own to every copied path. An
 *   excluded path is skipped and counted, or, where the workspace binds a source, listed as a read
 *   forbid; only the operator layer's `workspace.include` lets one in, and an entry that names an
 *   excluded path without it refuses (`credential_path_forbidden`).
 */
import { createHash } from "node:crypto";
import { lstat, mkdir, readFile, readdir, readlink, symlink, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import {
  type Digest,
  type Refusal,
  type Result,
  digest,
  err,
  findCredentials,
  ok,
  unwrap,
} from "@heniochos/contracts";
import type { SandboxProfile } from "@heniochos/contracts/authority";
import type { WorkspaceManifest } from "@heniochos/contracts/compute";
import {
  type CredentialRoots,
  compile,
  fold,
  matchesCredentialList,
  normal,
} from "./credentials.js";
import { deepFreeze, refuse } from "./refusals.js";

export const WORKSPACE_MANIFEST_SCHEMA = "heniochos/workspace-manifest@1";
/** The entry kinds C0 serves (S2:769); git, worktree, archive and mount entries are a later slice. */
export const C0_ENTRY_KINDS = ["dir", "file", "local"] as const;
export const WORKSPACE_LAYERS = ["definition", "repository"] as const;
/** A loaded workspace manifest: the frozen document and its digest. */
export interface LoadedWorkspace {
  readonly doc: WorkspaceManifest;
  readonly digest: Digest;
}
export interface WorkspaceLayer {
  readonly scope: (typeof WORKSPACE_LAYERS)[number];
  readonly workspace: unknown;
}
export type ReadForbid = { readonly path: string; readonly match: "exact" | "subtree" };
/** What a walk found: each entry's digest in walk order, the tree digest, the excluded and included counts, and the read forbids of the bound sources. */
export interface WorkspaceScan {
  readonly entries: readonly Digest[];
  readonly tree: Digest;
  readonly excluded: number;
  readonly included: number;
  readonly forbids: readonly ReadForbid[];
}
export interface ScanOptions {
  readonly roots?: CredentialRoots;
  /** The operator layer's `workspace.include`: absolute host paths an excluded path may be let in under. */
  readonly include?: readonly string[];
  /** Writes the tree under this directory; without it the walk writes nothing. */
  readonly into?: string;
  /** Binds `local` entries instead of copying them: their excluded paths become read forbids. */
  readonly bind?: boolean;
  /** Checked after every write: once aborted, the walk stops where it is. */
  readonly signal?: AbortSignal;
}

type Entry = WorkspaceManifest["entries"][string];
type Row = readonly [string, string, string | number | null, (number | null)?];
const MAX_ENTRIES = 256;
const KEYS: Readonly<Record<string, readonly string[]>> = {
  dir: ["kind", "mode"],
  file: ["kind", "content", "mode"],
  local: ["kind", "src", "select", "readOnly"],
};
const LATER = ["git", "worktree", "archive", "mount"];
const ORDER: Readonly<Record<string, number>> = { dir: 0, file: 1, local: 2 };
const ENV = /^[A-Za-z_][A-Za-z0-9_]{0,127}$/u;
const isPlain = (v: unknown): v is Record<string, unknown> =>
  typeof v === "object" && v !== null && !Array.isArray(v);
const only = (v: Record<string, unknown>, keys: readonly string[]) =>
  Object.keys(v).every((k) => keys.includes(k));
const segmentsOk = (p: string) => p.split("/").every((s) => s !== "" && s !== "." && s !== "..");
const relative = (p: string) =>
  p.length <= 4096 && !p.includes("\u0000") && (p === "." || segmentsOk(p));
const absolute = (p: unknown): p is string =>
  typeof p === "string" &&
  p.length > 1 &&
  p.length <= 4096 &&
  p.startsWith("/") &&
  !p.includes("\u0000") &&
  segmentsOk(p.slice(1));
const globs = (v: unknown) =>
  v === undefined ||
  (Array.isArray(v) &&
    v.length <= 256 &&
    new Set(v).size === v.length &&
    v.every(
      (g) =>
        typeof g === "string" &&
        g.length > 0 &&
        g.length <= 1024 &&
        !g.startsWith("/") &&
        !g.includes("\u0000") &&
        !g.split("/").includes(".."),
    ));
const sha = (bytes: Uint8Array) => `sha256:${createHash("sha256").update(bytes).digest("hex")}`;
const same = (a: unknown, b: unknown) =>
  ((x, y) => x.ok && y.ok && x.value === y.value)(digest(a ?? null), digest(b ?? null));
const withoutReadOnly = (e: Entry): unknown =>
  Object.fromEntries(Object.entries(e).filter(([k]) => k !== "readOnly"));
/** Where a string, or a key, matches a credential pattern, or null. */
const secretAt = (v: unknown, at: (string | number)[]): (string | number)[] | null => {
  if (typeof v === "string") {
    return findCredentials(v).length > 0 ? at : null;
  }
  for (const [k, x] of Array.isArray(v) ? v.entries() : isPlain(v) ? Object.entries(v) : []) {
    const hit =
      typeof k === "string" && findCredentials(k).length > 0 ? [...at, k] : secretAt(x, [...at, k]);
    if (hit) {
      return hit;
    }
  }
  return null;
};

function entryRefusal(path: string, e: unknown, excluded: readonly RegExp[]): Refusal | null {
  const at = ["entries", path];
  if (!relative(path)) {
    return refuse(
      "path_escape",
      "an entry path is relative to the root, with no empty, . or .. segment",
      at,
    );
  }
  if (!isPlain(e) || typeof e.kind !== "string") {
    return refuse("manifest_invalid", "an entry is an object with its kind", at);
  }
  if (LATER.includes(e.kind)) {
    return refuse(
      "feature_unavailable",
      `a ${e.kind} entry is a later slice; C0 serves ${C0_ENTRY_KINDS.join(", ")} entries`,
      [...at, "kind"],
    );
  }
  const keys = (C0_ENTRY_KINDS as readonly string[]).includes(e.kind) ? KEYS[e.kind] : undefined;
  if (!keys || !only(e, keys)) {
    return refuse(
      "manifest_invalid",
      keys
        ? `a ${e.kind} entry holds ${keys.join(", ")} only`
        : `an entry is one of ${C0_ENTRY_KINDS.join(", ")} at C0`,
      at,
    );
  }
  const mode = e.mode;
  if (
    mode !== undefined &&
    !(Number.isInteger(mode) && (mode as number) >= 0 && (mode as number) <= 0o7777)
  ) {
    return refuse("manifest_invalid", "a mode is an integer from 0 to 0o7777", [...at, "mode"]);
  }
  const content = e.content;
  if (e.kind === "file" && isPlain(content) && "blob" in content) {
    return refuse(
      "feature_unavailable",
      "a blob's bytes come from the content store, which the local slice does not read; give the text",
      [...at, "content"],
    );
  }
  if (
    e.kind === "file" &&
    !(
      isPlain(content) &&
      only(content, ["text"]) &&
      typeof content.text === "string" &&
      content.text.length <= 1_048_576
    )
  ) {
    return refuse("manifest_invalid", "a file entry's content is its text", [...at, "content"]);
  }
  if (e.kind === "local" && !absolute(e.src)) {
    return refuse("path_escape", "a local entry's source is an absolute, resolved host path", [
      ...at,
      "src",
    ]);
  }
  if (e.kind === "local" && e.select === "git-tracked") {
    return refuse(
      "feature_unavailable",
      "selecting the git-tracked files reads the repository's index, a later slice with the git and worktree entries; select all",
      [...at, "select"],
    );
  }
  if (
    e.kind === "local" &&
    (e.select !== "all" || !(e.readOnly === undefined || typeof e.readOnly === "boolean"))
  ) {
    return refuse("manifest_invalid", "a local entry selects all, and readOnly is a boolean", at);
  }
  return path !== "." && excluded.some((x) => x.test(fold(path)))
    ? refuse("exclusion_conflict", "the manifest both names this entry and excludes it", at)
    : null;
}

/** Loads `heniochos/workspace-manifest@1` as data: validated, frozen and digested, or a typed refusal naming the member. */
export function loadWorkspaceManifest(input: unknown): Result<LoadedWorkspace, Refusal> {
  const d = input;
  const invalid = (reason: string, path: string[]) => err(refuse("manifest_invalid", reason, path));
  if (
    !isPlain(d) ||
    !only(d, ["schema", "root", "base", "entries", "exclude", "environment", "restoreScope"])
  ) {
    return invalid(
      "a workspace manifest holds schema, root, base, entries, exclude, environment and restoreScope only",
      [],
    );
  }
  if (d.schema !== WORKSPACE_MANIFEST_SCHEMA) {
    return invalid(`the schema is ${WORKSPACE_MANIFEST_SCHEMA}`, ["schema"]);
  }
  if (d.root !== undefined && !absolute(d.root)) {
    return err(refuse("path_escape", "the root is an absolute, resolved host path", ["root"]));
  }
  if (d.base !== undefined) {
    return err(
      refuse(
        "feature_unavailable",
        "a base image, snapshot or template is a remote slice; the local slice starts from an empty root",
        ["base"],
      ),
    );
  }
  if (!globs(d.exclude)) {
    return invalid("exclude lists distinct relative globs with no .. segment", ["exclude"]);
  }
  const rs = d.restoreScope;
  if (
    rs !== undefined &&
    !(isPlain(rs) && only(rs, ["exclude"]) && rs.exclude !== undefined && globs(rs.exclude))
  ) {
    return invalid("restoreScope holds exclude, a list of relative globs", ["restoreScope"]);
  }
  const env = d.environment;
  const envOk = (v: unknown) =>
    isPlain(v) &&
    only(v, ["value", "description"]) &&
    typeof v.value === "string" &&
    v.value.length <= 4096 &&
    (v.description === undefined ||
      (typeof v.description === "string" && v.description.length <= 1024));
  if (
    env !== undefined &&
    !(
      isPlain(env) &&
      Object.keys(env).length <= 128 &&
      Object.entries(env).every(([n, v]) => ENV.test(n) && envOk(v))
    )
  ) {
    return invalid("environment maps portable names to non-secret literal values", ["environment"]);
  }
  if (!isPlain(d.entries) || Object.keys(d.entries).length > MAX_ENTRIES) {
    return invalid(`entries map workspace paths to at most ${MAX_ENTRIES} entries`, ["entries"]);
  }
  // The manifest's own exclusions read under the fold, both the glob and the path (ADR-360).
  const excluded = ((d.exclude as string[] | undefined) ?? []).map((g) => compile(fold(g)));
  for (const [p, e] of Object.entries(d.entries)) {
    const r = entryRefusal(p, e, excluded);
    if (r) {
      return err(r);
    }
  }
  const secret = secretAt(d, []);
  if (secret) {
    return err(
      refuse(
        "secret_in_manifest",
        "a workspace manifest holds no secret value; a credential-shaped value refuses the document",
        secret,
      ),
    );
  }
  const doc = deepFreeze(structuredClone(d)) as unknown as WorkspaceManifest;
  return ok(Object.freeze({ doc, digest: unwrap(digest(doc), "sandbox") }));
}

/**
 * The base manifest narrowed by definition and repository layers, whatever their order: an entry is
 * kept only where every layer keeps it, read-only where any layer marks it so; an environment name only
 * where every layer keeps it with its value; exclusions are the union. A layer that adds or changes
 * an entry, a name or the root refuses whole.
 */
export function narrowWorkspace(
  base: LoadedWorkspace,
  layers: readonly WorkspaceLayer[],
): Result<LoadedWorkspace, Refusal> {
  const b = base.doc;
  const docs: WorkspaceManifest[] = [];
  for (const [i, layer] of layers.entries()) {
    if (!(WORKSPACE_LAYERS as readonly unknown[]).includes(layer?.scope)) {
      return err(
        refuse("layer_unknown", "a workspace layer is a definition or repository layer", [
          "layers",
          i,
          "scope",
        ]),
      );
    }
    const l = loadWorkspaceManifest(layer.workspace);
    if (!l.ok) {
      return err({ ...l.error, path: ["layers", i, "workspace", ...(l.error.path ?? [])] });
    }
    const w = l.value.doc;
    const widens = (reason: string, ...p: string[]) =>
      err(
        refuse(
          "widening_layer",
          `a ${layer.scope} layer may only narrow and exclude; it ${reason}`,
          ["layers", i, "workspace", ...p],
        ),
      );
    if ((w.root ?? b.root) !== b.root) {
      return widens("changes the root", "root");
    }
    for (const [p, e] of Object.entries(w.entries)) {
      const was = b.entries[p];
      if (
        !was ||
        !same(withoutReadOnly(e), withoutReadOnly(was)) ||
        ("readOnly" in was && was.readOnly === true && !("readOnly" in e && e.readOnly === true))
      ) {
        return widens("adds or changes an entry", "entries", p);
      }
    }
    for (const [n, v] of Object.entries(w.environment ?? {})) {
      if (!same(v, b.environment?.[n])) {
        return widens("adds or changes an environment name", "environment", n);
      }
    }
    docs.push(w);
  }
  const union = (xs: readonly string[]) => [...new Set(xs)].sort();
  const kept = Object.keys(b.entries).filter((p) => docs.every((w) => Object.hasOwn(w.entries, p)));
  const entries = Object.fromEntries(
    kept.map((p) => [
      p,
      docs.some((w) => (w.entries[p] as { readOnly?: boolean }).readOnly === true)
        ? { ...b.entries[p], readOnly: true }
        : b.entries[p],
    ]),
  );
  const environment =
    b.environment &&
    Object.fromEntries(
      Object.entries(b.environment).filter(([n]) =>
        docs.every((w) => w.environment !== undefined && Object.hasOwn(w.environment, n)),
      ),
    );
  const exclude = union([...(b.exclude ?? []), ...docs.flatMap((w) => w.exclude ?? [])]);
  const restore = union([
    ...(b.restoreScope?.exclude ?? []),
    ...docs.flatMap((w) => w.restoreScope?.exclude ?? []),
  ]);
  const doc = {
    ...b,
    entries,
    ...(environment ? { environment } : {}),
    ...(exclude.length ? { exclude } : {}),
    ...(b.restoreScope || restore.length ? { restoreScope: { exclude: restore } } : {}),
  };
  return docs.length === 0 ? ok(base) : loadWorkspaceManifest(doc);
}

/**
 * Walks the workspace in S2's order (`dir`, `file`, then `local`; by path within a kind), applying the
 * exclusions to every path a `local` entry brings in, and writes the tree under `options.into` when it
 * is given. Symbolic links are kept only when they stay inside their entry.
 */
export async function scanWorkspace(
  w: LoadedWorkspace,
  options: ScanOptions = {},
): Promise<Result<WorkspaceScan, Refusal>> {
  const roots = options.roots ?? {};
  const include = (options.include ?? []).map(normal);
  const covered = (abs: string) => include.some((i) => abs === i || abs.startsWith(`${i}/`));
  const own = (w.doc.exclude ?? []).map((g) => compile(fold(g)));
  const credential = (rel: string, abs?: string) =>
    matchesCredentialList("heniochos/credential-files@1", rel, roots) ||
    (abs !== undefined && matchesCredentialList("heniochos/credential-stores@1", abs, roots));
  const rows: Row[] = [];
  const entries: Digest[] = [];
  const forbids: ReadForbid[] = [];
  let excluded = 0;
  let included = 0;
  const at = (rel: string) =>
    options.into === undefined ? undefined : rel === "." ? options.into : join(options.into, rel);
  const wrote = () => {
    if (options.signal?.aborted) {
      throw options.signal.reason ?? new Error("stopped");
    }
  };
  const put = async (rel: string, bytes: Uint8Array, mode: number) => {
    const to = at(rel);
    if (to === undefined) {
      return;
    }
    await mkdir(dirname(to), { recursive: true });
    await writeFile(to, bytes, { mode });
    wrote();
  };
  const child = (rel: string, name: string) => (rel === "." ? name : `${rel}/${name}`);
  /**
   * One path a `local` entry brings in. `depth` counts its segments below the entry, for the link
   * check; below a path `workspace.include` let in (`admitted`), nothing is excluded again.
   */
  async function bring(
    rel: string,
    abs: string,
    readOnly: boolean,
    depth: number,
    copy: boolean,
    admitted: boolean,
  ): Promise<Refusal | null> {
    const st = await lstat(abs).catch(() => null);
    if (!st) {
      return refuse("entry_unreachable", "a local entry's source is not there", ["entries", rel]);
    }
    const ownExcluded = own.some((x) => x.test(fold(rel)));
    if (!admitted && depth > 0 && (ownExcluded || credential(rel, abs))) {
      if (ownExcluded || !covered(abs)) {
        return (
          (excluded += 1),
          forbids.push({ path: abs, match: st.isDirectory() ? "subtree" : "exact" }),
          null
        );
      }
      included += 1;
      admitted = true;
    }
    if (st.isSymbolicLink()) {
      const target = await readlink(abs);
      let d = depth - 1;
      if (
        depth === 0 ||
        target.startsWith("/") ||
        target.split("/").some((s) => (d += s === ".." ? -1 : s === "" || s === "." ? 0 : 1) < 0)
      ) {
        return refuse("path_escape", "a symbolic link in a local source leads outside its entry", [
          "entries",
          rel,
        ]);
      }
      rows.push([rel, "symlink", target]);
      const to = copy ? at(rel) : undefined;
      if (to !== undefined) {
        await mkdir(dirname(to), { recursive: true })
          .then(() => symlink(target, to))
          .then(wrote);
      }
      return null;
    }
    if (st.isDirectory()) {
      for (const name of (await readdir(abs)).sort()) {
        const r = await bring(
          child(rel, name),
          join(abs, name),
          readOnly,
          depth + 1,
          copy,
          admitted,
        );
        if (r) {
          return r;
        }
      }
      return copy && at(rel) !== undefined
        ? (await mkdir(at(rel) as string, { recursive: true }), null)
        : null;
    }
    if (!st.isFile()) {
      return null;
    }
    const bytes = await readFile(abs);
    const mode = st.mode & 0o777 & (readOnly ? ~0o222 : 0o777);
    rows.push([rel, "file", sha(bytes), mode]);
    if (copy) {
      await put(rel, bytes, mode);
    }
    return null;
  }
  const ordered = Object.entries(w.doc.entries).sort(
    ([p, a], [q, b]) => (ORDER[a.kind] ?? 3) - (ORDER[b.kind] ?? 3) || (p < q ? -1 : p > q ? 1 : 0),
  );
  for (const [rel, e] of ordered) {
    const r = await walkEntry(rel, e).catch((error: unknown) => {
      if (options.signal?.aborted) {
        throw error;
      }
      return refuse(
        "entry_unreachable",
        "the entry's source could not be read, or its tree could not be written",
        ["entries", rel],
      );
    });
    if (r) {
      return err(r);
    }
  }
  const tree = unwrap(
    digest([...rows].sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))),
    "sandbox",
  );
  return ok(deepFreeze({ entries, tree, excluded, included, forbids }));
  /** One entry, recorded as its rows and their digest. */
  async function walkEntry(rel: string, e: Entry): Promise<Refusal | null> {
    const from = rows.length;
    if (e.kind === "dir") {
      rows.push([rel, "dir", e.mode ?? null]);
      const to = at(rel);
      if (to !== undefined) {
        await mkdir(to, { recursive: true, ...(e.mode === undefined ? {} : { mode: e.mode }) });
      }
    } else if (e.kind === "file" && "text" in e.content) {
      if (credential(rel)) {
        return refuse(
          "credential_path_forbidden",
          "a file entry at a credential path has no host source that workspace.include could let in",
          ["entries", rel],
        );
      }
      const bytes = new TextEncoder().encode(e.content.text);
      rows.push([rel, "file", sha(bytes), e.mode ?? null]);
      await put(rel, bytes, e.mode ?? 0o644);
    } else if (e.kind === "local") {
      const named =
        credential(rel, e.src) ||
        matchesCredentialList("heniochos/credential-files@1", e.src, roots);
      if (named && !covered(e.src)) {
        return refuse(
          "credential_path_forbidden",
          "the entry names an excluded path; only the operator layer's workspace.include lets one in",
          ["entries", rel],
        );
      }
      if (named) {
        included += 1;
      }
      const r = await bring(rel, e.src, e.readOnly === true, 0, options.bind !== true, named);
      if (r) {
        return r;
      }
    }
    entries.push(unwrap(digest(rows.slice(from)), "sandbox"));
    return null;
  }
}

/** The profile with each read forbid of a bound source added to its read and write denials. */
export function bindProfile(
  profile: SandboxProfile,
  forbids: readonly ReadForbid[],
): SandboxProfile {
  const fs = profile.fs ?? { forbid: [] };
  const read = {
    allow: fs.read?.allow ?? [],
    unmatched: fs.read?.unmatched ?? "ask",
    deny: [...(fs.read?.deny ?? []), ...forbids],
  } as const;
  return {
    ...profile,
    fs: {
      ...fs,
      read,
      ...(fs.write ? { write: { ...fs.write, deny: [...fs.write.deny, ...forbids] } } : {}),
    },
  };
}
