/**
 * Compiling the instruction set a run binds (K5 §3.2–§3.4; REQ-KRN-701, -704, -719, -733, -734,
 * REQ-SEC-328, REQ-SCOPE-206, REQ-POS-1406; ADR-198, ADR-199). Every explicit root is inventoried for
 * root and nested `AGENTS.md` (selection), each file is read bound to the identity selection saw, and
 * its path, scope, bytes and flow label are captured as encrypted content before anything is
 * recorded. A repository source is untrusted whatever the workspace decision; explicit principal
 * guidance follows it in precedence. Version bindings are resolved here, once, and the set's digest
 * enters the source configuration and `instruction.discovered`.
 */
import { createHash } from "node:crypto";
import {
  type CallOptions,
  type ContentRef,
  type Digest,
  type Refusal,
  type Result,
  canonicalize,
  digest,
  err,
  ok,
} from "@heniochos/contracts";
import type { FlowLabel, GenerationTuple } from "@heniochos/contracts/authority";
import { SLOT_KEYS } from "@heniochos/contracts/compose";
import type { InstructionItem, InstructionSet } from "@heniochos/contracts/harness";
import type {
  ArtifactRef,
  ContentInput,
  ContentResult,
  EventDraft,
} from "@heniochos/contracts/run";
import {
  C0_CAPS,
  type InstructionAccounting,
  type InstructionBudget,
  type TokenCounter,
  selectWithinBudget,
  wrapInstruction,
} from "./budget.js";
import { type InstructionFiles, type ListedEntry, foldName, within } from "./files.js";
import {
  EXCLUSION_REASON,
  INSTRUCTION_REASONS,
  INSTRUCTION_SCHEMAS,
  draft,
  refuse,
} from "./kinds.js";

export interface WorkspaceRoot {
  readonly id: string;
  readonly path: string;
  /** Whether its `AGENTS.md` files are required (the default) or optional, excluded whole when they do not fit. */
  readonly required?: boolean;
}
export interface PrincipalInstruction {
  readonly text: string;
  readonly required?: boolean;
}
export type VersionSubject = InstructionSet["bindings"][number]["subject"];
export interface VersionRequest {
  readonly subject: VersionSubject;
  readonly channel: string;
}
export interface InstructionSelection {
  readonly roots: readonly WorkspaceRoot[];
  readonly principal?: readonly PrincipalInstruction[];
  readonly versions?: readonly VersionRequest[];
  /** The workspace decision seen at compile: recorded on the set, and never a repository source's trust (REQ-SEC-328). */
  readonly workspace?: "trusted" | "untrusted";
  /** The current generations, carried by every source's label. */
  readonly generation: GenerationTuple;
  readonly budget?: InstructionBudget;
}
/**
 * The run's content port: captures are encrypted keyed content, committed with the first append
 * that references them. A capture's `children` commit with it: the stored set names every ref it
 * holds (ADR-319).
 */
export interface ContentPort {
  capture(
    input: ContentInput,
    options?: CallOptions & { readonly children?: readonly ContentRef[] },
  ): Promise<Result<{ readonly ref: ArtifactRef }, Refusal>>;
  read(ref: ContentRef, options?: CallOptions): Promise<ContentResult>;
}
/** Resolves a channel to one exact version, at compile only. */
export interface ChannelResolver {
  resolve(request: VersionRequest, options?: CallOptions): Promise<Result<Digest, Refusal>>;
}
export interface CompileDeps {
  readonly files: InstructionFiles;
  readonly content: ContentPort;
  readonly channels?: ChannelResolver;
  readonly counter?: TokenCounter;
}
export type InstructionEntry = InstructionSet["items"][number];
/** A bound source as the process holds it. `dir` and `fingerprint` live in memory only: paths and bytes are content. */
export interface BoundSource {
  readonly entry: InstructionEntry;
  readonly dir?: readonly string[];
  readonly fingerprint: string;
}
export interface BoundRoot {
  readonly id: string;
  readonly real: string;
}
export interface BoundInstructions {
  readonly set: InstructionSet;
  readonly digest: Digest;
  readonly sources: readonly BoundSource[];
  readonly roots: readonly BoundRoot[];
  readonly suppressed: ReadonlySet<string>;
}

/**
 * The native C0 profile: root and nested `AGENTS.md` only (K5 §3.1; the AGENTS.md spec pinned at A2,
 * 217be548739f), with its compatibility deviations stated (REQ-DX-616): no link is followed, a case
 * variant of the name is refused, and a nested repository is not traversed.
 */
export const NATIVE_PROFILE = Object.freeze({
  name: "agents-md",
  file: "AGENTS.md",
  spec: "217be548739f",
  precedence: "nearest-file",
  principal: "overrides",
  deviations: Object.freeze([
    "links-refused",
    "case-variants-refused",
    "nested-repositories-not-traversed",
  ]),
});
const PROFILE_DIGEST = (digest(NATIVE_PROFILE) as { readonly value: Digest }).value;
const PROFILE = Object.freeze({
  schema: { id: "heniochos/instructions/profile@1", digest: PROFILE_DIGEST },
  digest: PROFILE_DIGEST,
});
/** The slot the set's source configuration fills; its instance's knobs carry the set digest into the plan identity. */
export const INSTRUCTIONS_SLOT = SLOT_KEYS.instructionsSource;
const PRINCIPAL_ROOT = "principal";
const ROOT_ID = /^[A-Za-z0-9][A-Za-z0-9._~:-]{0,127}$/u;
const CHANNEL = /^[a-z0-9][a-z0-9._/-]{0,127}$/u;
const enc = new TextEncoder();
const sha = (b: Uint8Array) => createHash("sha256").update(b).digest("hex");
const byPath = (a: readonly string[], b: readonly string[]) =>
  Buffer.compare(Buffer.from(a.join("/")), Buffer.from(b.join("/")));
/** A source's captured path, qualified by its root so two roots' files never share an id. */
export const sourcePath = (root: string, path: readonly string[]): string =>
  `${root}:${path.join("/")}`;
/** A source's opaque id: 32 hex digits of its captured path's keyed digest. */
export const sourceId = (path: ContentRef): string => `src-${path.digest.slice(12, 44)}`;

/** The source configuration for `INSTRUCTIONS_SLOT`: the set digest, so the plan identity changes with the set. */
export const sourceConfiguration = (bound: BoundInstructions): { readonly set: Digest } => ({
  set: bound.digest,
});

interface Found {
  readonly root: BoundRoot & { readonly required: boolean };
  readonly dir: readonly string[];
  readonly entry: ListedEntry;
}
/** Selection: one root's `AGENTS.md` files, breadth first, refusing aliases, links and nested repositories' contents. */
export async function inventory(
  files: InstructionFiles,
  root: Found["root"],
  options: CallOptions,
): Promise<Result<Found[], Refusal>> {
  const found: Found[] = [];
  const queue: (readonly string[])[] = [[]];
  let entries = 0;
  for (let dir = queue.shift(); dir; dir = queue.shift()) {
    options.signal?.throwIfAborted();
    const listed = await files.list(root.real, dir);
    if (!listed.ok) {
      return listed;
    }
    if (!listed.value) {
      return err(refuse("source_changed", "a selected directory disappeared", [root.id]));
    }
    if (dir.length > 0 && listed.value.some((e) => e.name === ".git")) {
      continue;
    } // a nested repository is never traversed
    if ((entries += listed.value.length) > C0_CAPS.entries) {
      return err(refuse("bounds_exceeded", "too many entries under a root", [root.id]));
    }
    const folded = new Set<string>();
    for (const e of listed.value) {
      const key = foldName(e.name);
      if (folded.has(key)) {
        return err(
          refuse(
            "path_ambiguous",
            "two entries of one directory differ only by case or normalization",
            [root.id],
          ),
        );
      }
      folded.add(key);
      if (key === "agents.md") {
        if (e.kind === "link") {
          return err(
            e.inside
              ? refuse("path_ambiguous", "an AGENTS.md link inside the root names another file", [
                  root.id,
                ])
              : refuse("path_escape", "an AGENTS.md link leaves its root", [root.id]),
          );
        }
        if (e.name !== "AGENTS.md" || e.kind !== "file") {
          return err(
            refuse(
              "path_ambiguous",
              "an instruction file is a regular file named exactly AGENTS.md",
              [root.id],
            ),
          );
        }
        found.push({ root, dir, entry: e });
      } else if (e.kind === "directory" && e.name !== ".git") {
        if (dir.length >= C0_CAPS.depth) {
          return err(
            refuse("bounds_exceeded", "a directory is deeper than the C0 depth cap", [root.id]),
          );
        }
        queue.push([...dir, e.name]);
      }
    }
  }
  return ok(found);
}

async function captureAll(
  content: ContentPort,
  inputs: readonly Uint8Array[],
  mediaType: string,
  options: NonNullable<Parameters<ContentPort["capture"]>[1]>,
): Promise<Result<ContentRef[], Refusal>> {
  const out: ContentRef[] = [];
  for (const bytes of inputs) {
    const c = await content.capture({ bytes, mediaType, class: "content" }, options);
    if (!c.ok) {
      return c;
    }
    if ((c.value.ref as { digestDomain?: string }).digestDomain !== "keyed-content@1") {
      return err(refuse("content_ref_invalid", "instruction content is captured as keyed content"));
    }
    out.push(c.value.ref as ContentRef);
  }
  return ok(out);
}

/** Compiles `selection` into the bound set, its accounting and the `instruction.discovered` draft to commit before first use. */
export async function compileInstructions(
  selection: InstructionSelection,
  deps: CompileDeps,
  options: CallOptions = {},
): Promise<
  Result<
    {
      readonly bound: BoundInstructions;
      readonly accounting: InstructionAccounting;
      readonly drafts: readonly EventDraft[];
    },
    Refusal
  >
> {
  if (!deps?.files || !deps.content) {
    return err(refuse("seam_missing", "compile needs the file and content ports"));
  }
  const principal = selection.principal ?? [];
  const versions = selection.versions ?? [];
  if (
    selection.roots.length > C0_CAPS.roots ||
    principal.length > C0_CAPS.principal ||
    versions.length > C0_CAPS.bindings
  ) {
    return err(refuse("bounds_exceeded", "too many roots, principal sources or version bindings"));
  }
  if (versions.length > 0 && !deps.channels) {
    return err(refuse("seam_missing", "a version binding needs a channel resolver"));
  }
  const roots: Found["root"][] = [];
  for (const r of selection.roots) {
    if (!ROOT_ID.test(r.id) || r.id === PRINCIPAL_ROOT) {
      return err(refuse("root_ambiguous", "a root id is an opaque id other than `principal`"));
    }
    const real = await deps.files.root(r.path);
    if (!real.ok) {
      return real;
    }
    if (
      roots.some((x) => x.id === r.id || within(x.real, real.value) || within(real.value, x.real))
    ) {
      return err(refuse("root_ambiguous", "roots repeat an id or overlap", [r.id]));
    }
    roots.push({ id: r.id, real: real.value, required: r.required ?? true });
  }
  const found: Found[] = [];
  for (const r of roots) {
    const f = await inventory(deps.files, r, options);
    if (!f.ok) {
      return f;
    }
    found.push(...f.value);
  }
  if (found.length > C0_CAPS.files) {
    return err(refuse("bounds_exceeded", "more AGENTS.md files than the C0 cap"));
  }
  found.sort(
    (a, b) =>
      roots.indexOf(a.root) - roots.indexOf(b.root) ||
      a.dir.length - b.dir.length ||
      byPath(a.dir, b.dir),
  );
  // Read: each file only while it is the file selection saw; an oversized one is never read.
  const fileCap = selection.budget?.fileBytes ?? C0_CAPS.fileBytes;
  const raw: {
    readonly dir?: readonly string[];
    readonly root: string;
    readonly path: string;
    readonly bytes: Uint8Array;
    readonly size: number;
    readonly required: boolean;
  }[] = [];
  for (const f of found) {
    if (f.entry.size > fileCap && f.root.required) {
      return err(
        refuse(
          "required_over_budget",
          "a required AGENTS.md exceeds the per-file cap; nothing is truncated",
          [f.root.id],
        ),
      );
    }
    const read =
      f.entry.size > fileCap
        ? ok(new Uint8Array(0))
        : await deps.files.read(f.root.real, [...f.dir, f.entry.name], f.entry.identity);
    if (!read.ok) {
      return err({ ...read.error, path: [f.root.id] });
    }
    raw.push({
      dir: f.dir,
      root: f.root.id,
      path: sourcePath(f.root.id, [...f.dir, f.entry.name]),
      bytes: read.value,
      size: f.entry.size,
      required: f.root.required,
    });
  }
  principal.forEach((p, n) =>
    raw.push({
      root: PRINCIPAL_ROOT,
      path: sourcePath(PRINCIPAL_ROOT, [String(n + 1)]),
      bytes: enc.encode(p.text),
      size: enc.encode(p.text).length,
      required: p.required ?? true,
    }),
  );
  // Capture paths, scope bases, bytes and labels as encrypted content.
  const paths = await captureAll(
    deps.content,
    raw.map((r) => enc.encode(r.path)),
    "text/plain",
    options,
  );
  if (!paths.ok) {
    return paths;
  }
  const bases = await captureAll(
    deps.content,
    raw.map((r) => enc.encode(r.dir?.join("/") ?? "")),
    "text/plain",
    options,
  );
  if (!bases.ok) {
    return bases;
  }
  const bodies = await captureAll(
    deps.content,
    raw.map((r) => r.bytes),
    "text/markdown",
    options,
  );
  if (!bodies.ok) {
    return bodies;
  }
  const targets = await captureAll(deps.content, [enc.encode("**")], "text/plain", options);
  if (!targets.ok) {
    return targets;
  }
  const integrity = (r: (typeof raw)[number]) =>
    r.root === PRINCIPAL_ROOT ? "endorsed" : "untrusted";
  const labels = await captureAll(
    deps.content,
    raw.map((r, i) =>
      enc.encode(
        (
          canonicalize({
            integrity: integrity(r),
            readers: { kind: "unknown" },
            coverage: "closed",
            sources: [
              { provenance: paths.value[i] as ContentRef, generation: selection.generation },
            ],
          } satisfies FlowLabel) as { value: string }
        ).value,
      ),
    ),
    "application/json",
    options,
  );
  if (!labels.ok) {
    return labels;
  }
  const ids = paths.value.map(sourceId);
  const versionOf = (i: number) =>
    (
      digest({ path: paths.value[i]?.digest, content: bodies.value[i]?.digest }) as {
        readonly value: Digest;
      }
    ).value;
  const accounting = selectWithinBudget(
    raw.map((r, i) => ({
      source: ids[i] as string,
      version: versionOf(i),
      required: r.required,
      bytes: r.bytes,
      size: r.size,
      wrapper: wrapInstruction(
        ids[i] as string,
        r.root === PRINCIPAL_ROOT ? "principal" : "repository",
        integrity(r),
        "",
      ),
      loadStage: r.root === PRINCIPAL_ROOT ? "startup" : "on-demand",
    })),
    selection.budget ?? {},
    deps.counter,
  );
  if (!accounting.ok) {
    return accounting;
  }
  const sources: BoundSource[] = raw.map((r, i) => {
    const excluded = r.size > fileCap || accounting.value.segments[i]?.inclusion === "excluded";
    const item: InstructionItem = {
      id: ids[i] as InstructionItem["id"],
      version: { schema: INSTRUCTION_SCHEMAS.item, digest: versionOf(i) },
      path: paths.value[i] as ContentRef,
      root: r.root as InstructionItem["root"],
      scope: {
        base: bases.value[i] as ContentRef,
        targets: targets.value[0] as ContentRef,
        actions: ["read", "write", "delete", "rename", "execute"],
      },
      profile: PROFILE,
      content: bodies.value[i] as ContentRef,
      bytes: r.bytes.length,
      required: r.required,
      precedence: {
        sourceRank: r.root === PRINCIPAL_ROOT ? 1 : 0,
        depth: r.dir?.length ?? 0,
        ordinal: i,
      },
      truncation: excluded
        ? {
            state: "excluded",
            reason: { code: EXCLUSION_REASON, schema: INSTRUCTION_REASONS },
            originalBytes: r.size,
          }
        : { state: "none", originalBytes: r.size },
    } as InstructionItem;
    const entry = {
      item,
      origin: r.root === PRINCIPAL_ROOT ? "principal" : "repository",
      integrity: integrity(r),
      label: labels.value[i] as ContentRef,
    } as InstructionEntry;
    return { entry, ...(r.dir ? { dir: r.dir } : {}), fingerprint: sha(r.bytes) };
  });
  const bindings: InstructionSet["bindings"][number][] = [];
  for (const v of versions) {
    if (!CHANNEL.test(v.channel)) {
      return err(refuse("bounds_exceeded", "a channel name is a bounded lower-case name"));
    }
    const resolved = await deps.channels?.resolve(v, options);
    if (!resolved?.ok) {
      return err(
        resolved?.error ?? refuse("seam_missing", "a version binding needs a channel resolver"),
      );
    }
    bindings.push({ subject: v.subject, channel: v.channel, version: resolved.value });
  }
  const set = {
    items: sources.map((s) => s.entry),
    profile: PROFILE,
    workspace: selection.workspace ?? "unknown",
    bindings,
  } as InstructionSet;
  const setDigest = digest(set);
  if (!setDigest.ok) {
    return setDigest;
  }
  // The stored set last, naming every ref it holds as its children, so the store commits each
  // item's path, scope base, body and label, and the targets, with the append that references the
  // set (ADR-319).
  const children = sources.flatMap(({ entry: { item, label } }) => [
    item.path,
    item.scope.base,
    item.scope.targets,
    item.content,
    label,
  ]);
  const stored = await captureAll(
    deps.content,
    [enc.encode((canonicalize(set) as { value: string }).value)],
    "application/json",
    { ...options, children },
  );
  if (!stored.ok) {
    return stored;
  }
  const loaded = sources.map(({ entry: { item, origin } }) => ({
    id: item.id,
    version: item.version.digest,
    origin,
    required: item.required,
    ...(item.truncation.state === "none"
      ? { state: "bound" as const }
      : { state: "excluded" as const, reason: item.truncation.reason.code }),
  }));
  const discovered = draft("instruction.discovered", {
    set: setDigest.value,
    stored: stored.value[0] as ContentRef,
    loaded,
    bindings,
  });
  return ok({
    bound: {
      set,
      digest: setDigest.value,
      sources,
      roots: roots.map(({ id, real }) => ({ id, real })),
      suppressed: new Set(),
    },
    accounting: accounting.value,
    drafts: [discovered],
  });
}
