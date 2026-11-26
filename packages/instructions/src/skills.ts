/**
 * Agent Skills at C0 (T81; K5 §4.1, §4.3–§4.4; REQ-KRN-708, -709, -710, -711, -712, -735,
 * REQ-SEC-321). A catalogue binds each selected skill by a qualified logical name and its admitted
 * immutable tree, through T80's admission reader and load check, and refuses two skills that share a
 * name. Disclosure is progressive: complete metadata at start-up, the full body only on an
 * authenticated explicit invocation, and bounded resources on request inside the immutable root. Each
 * delivery is untrusted third-party text with a flow label, a provenance record and its attribution.
 * Every disclosure and script call re-reads the admission and re-hashes the tree first, on a resumed
 * catalogue too, while the catalogue's version stays the one the run recorded through T53's
 * `skill-catalogue` binding. Scripts run only as per-call effects (`scripts.ts`).
 */
import { createHash } from "node:crypto";
import {
  type CallOptions,
  type ContentRef,
  type Digest,
  type JsonObject,
  type Refusal,
  RefusedError,
  type Result,
  canonicalize,
  digest,
  err,
  ok,
} from "@heniochos/contracts";
import type {
  AdmissionReader,
  FlowLabel,
  GenerationTuple,
  LabeledRef,
  PrincipalAuthSession,
} from "@heniochos/contracts/authority";
import type { YamlParser } from "@heniochos/contracts/compose";
import type { SkillIndexItem } from "@heniochos/contracts/harness";
import type { EventDraft } from "@heniochos/contracts/run";
import type { ChannelResolver, ContentPort, VersionRequest } from "./compile.js";
import { type InstructionFiles, foldName, segments } from "./files.js";
import { readSkillFile, SKILLS_PROFILE, SKILLS_PROFILE_DIGEST, SKILLS_PIN } from "./frontmatter.js";
import { type SkillRefusalCode, refuseSkill } from "./kinds.js";
import { type ScriptOutcome, type ScriptRequest, type ScriptRun, scriptEffect } from "./scripts.js";
import {
  type ExtensionResolver,
  IDENTITY_SCHEME,
  type Tree,
  type TreeFile,
  treeDigest,
  verifyLoad,
} from "./trust.js";

/** The C0 caps (K5 §4.4's proposed limits, with byte caps where K5 counts tokens): past one, the operation refuses and nothing is cut. */
export const SKILL_LIMITS = Object.freeze({
  sources: 128,
  entries: 64,
  indexBytes: 65_536,
  files: 256,
  treeBytes: 8 * 1024 * 1024,
  bodyBytes: 65_536,
  resourceBytes: 65_536,
  depth: 4,
  reads: 32,
});
export type SkillLimits = { readonly [K in keyof typeof SKILL_LIMITS]: number };
/** Where a delivery's text sits in context: the skill, its version and stage, always untrusted. */
export const SKILL_WRAPPER = Object.freeze({
  open: '<skill source="{source}" version="{version}" stage="{stage}" trust="untrusted">',
  close: "</skill>",
});
/** The version request T53's `compileInstructions` resolves through `catalogueChannel`, recording the catalogue's digest in `instruction.discovered`. */
export const SKILL_CATALOGUE_REQUEST: VersionRequest = Object.freeze({
  subject: "skill-catalogue",
  channel: "skills",
});

/** One selected skill: its source namespace and the digest of the tree its admission names. */
export interface SkillSource {
  readonly namespace: string;
  readonly tree: Digest;
}
/** Verifies the auth session an explicit invocation carries; the composition binds it to the engine's authentication. */
export interface AuthSessionCheck {
  verify(authSession: PrincipalAuthSession, options?: CallOptions): Promise<boolean>;
}
export interface SkillsConfig {
  /** The run's current generations, which every delivery's label carries. */
  readonly generation: GenerationTuple;
  /** Tighter caps than `SKILL_LIMITS`; a larger one is refused at construction. */
  readonly limits?: Partial<SkillLimits>;
}
export interface SkillsDeps {
  readonly files: InstructionFiles;
  readonly content: ContentPort;
  readonly yaml: YamlParser;
  readonly admissions: AdmissionReader;
  readonly resolver: ExtensionResolver;
  readonly authSessions: AuthSessionCheck;
}
/** One catalogue entry. `root` is held in memory only: paths are never recorded. */
export interface SkillEntry {
  readonly item: SkillIndexItem;
  /** The admitted tree's digest: the skill's immutable directory version. */
  readonly tree: Digest;
  readonly root: string;
  /** The body's UTF-8 offset in the bound `SKILL.md`. */
  readonly bodyAt: number;
}
/** A refusal with the load facts it produced, and, for a refused `SKILL.md`, its input bytes as content. */
export interface SkillRefused {
  readonly refusal: Refusal;
  readonly drafts: readonly EventDraft[];
  readonly source?: SkillSource;
  readonly input?: ContentRef;
}
export interface SkillCatalogue {
  /** The catalogue's version: the digest of every entry's identity, admission state aside. */
  readonly digest: Digest;
  readonly entries: readonly SkillEntry[];
  /** Each selected skill left out, with its typed refusal. */
  readonly refused: readonly SkillRefused[];
  /** The `trust.load.*` facts of every load, for the loading run's group. */
  readonly drafts: readonly EventDraft[];
}
/** Who caused a delivery: the catalogue at start-up, or the authenticated principal and what it activated. */
export interface SkillAttribution {
  readonly by: "catalogue" | "principal" | "model";
  readonly catalogue: Digest;
  readonly activation?: Digest;
  readonly principal?: PrincipalAuthSession["subject"];
  readonly authSession?: PrincipalAuthSession["session"];
}
/** One delivery into context: its text, the content and label as stored, the label, and its attribution. */
export interface SkillDelivery {
  readonly stage: "metadata" | "body" | "resource";
  readonly text: string;
  readonly delivered: LabeledRef;
  readonly label: FlowLabel;
  readonly attribution: SkillAttribution;
  readonly bytes: number;
  readonly drafts: readonly EventDraft[];
}
/** The start-up index: every passing entry's complete metadata, and no body. */
export interface SkillIndex {
  readonly items: readonly SkillIndexItem[];
  readonly delivery: SkillDelivery;
  readonly refused: readonly SkillRefused[];
}
/** What asks for an activation. Only `principal`, with a verified auth session, activates. */
export type SkillInvocation =
  | {
      readonly by: "principal";
      readonly skill: string;
      readonly authSession: PrincipalAuthSession;
      readonly operation?: string;
    }
  | { readonly by: "model"; readonly skill: string }
  | { readonly by: "mention"; readonly text: string };
export interface SkillActivation {
  readonly id: Digest;
  readonly catalogue: Digest;
  readonly entry: SkillEntry;
  readonly body: SkillDelivery;
}
/** A resource read: a path from the skill root, the delivered resource that referenced it (the body when absent), and the bound it must fit. */
export interface ResourceRequest {
  readonly path: string;
  readonly via?: string;
  readonly by: "model" | "principal";
  readonly maxBytes?: number;
}
export interface Skills {
  catalogue(
    selection: readonly SkillSource[],
    options?: CallOptions,
  ): Promise<Result<SkillCatalogue, SkillRefused>>;
  /** Rebuilds a recorded catalogue on resume without re-admitting anything; it must equal `recorded`. */
  resume(
    recorded: Digest,
    selection: readonly SkillSource[],
    options?: CallOptions,
  ): Promise<Result<SkillCatalogue, SkillRefused>>;
  index(
    catalogue: SkillCatalogue,
    options?: CallOptions,
  ): Promise<Result<SkillIndex, SkillRefused>>;
  activate(
    catalogue: SkillCatalogue,
    invocation: SkillInvocation,
    options?: CallOptions,
  ): Promise<Result<SkillActivation, SkillRefused>>;
  read(
    activation: SkillActivation,
    request: ResourceRequest,
    options?: CallOptions,
  ): Promise<Result<SkillDelivery, SkillRefused>>;
  script(
    activation: SkillActivation,
    request: ScriptRequest,
    run: ScriptRun,
    options?: CallOptions,
  ): Promise<Result<ScriptOutcome, SkillRefused>>;
}

const DEPS = ["files", "content", "yaml", "admissions", "resolver", "authSessions"] as const;
const ID = /^[A-Za-z0-9][A-Za-z0-9._~:-]{0,127}$/u;
const DIGEST = /^sha256:[0-9a-f]{64}$/u;
const SKILL_FILE = "SKILL.md";
const enc = new TextEncoder();
const known = (v: unknown): Digest => (digest(v) as { readonly value: Digest }).value;
const canon = (v: unknown): string => (canonicalize(v) as { readonly value: string }).value;
const sha = (b: Uint8Array): Digest => `sha256:${createHash("sha256").update(b).digest("hex")}`;
const no = (
  code: SkillRefusalCode,
  reason: string,
  path: readonly (string | number)[],
  extra: Partial<SkillRefused> = {},
): Result<never, SkillRefused> =>
  err({ refusal: refuseSkill(code, reason, path), drafts: [], ...extra });
const immutable = (kind: string, scheme: unknown, value: Digest): SkillIndexItem["tree"] =>
  ({
    schema: { id: `heniochos/instructions/skill-${kind}@1`, digest: known(scheme) },
    digest: value,
  }) as SkillIndexItem["tree"];
const wrap = (source: string, version: string, stage: string, text: string): string =>
  `${SKILL_WRAPPER.open.replace("{source}", source).replace("{version}", version).replace("{stage}", stage)}\n${text}\n${SKILL_WRAPPER.close}`;
const qualified = (item: SkillIndexItem): string => `${item.id.namespace}/${item.id.name}`;
const pathKey = (f: TreeFile): string => f.path.join("/");
/** The fields that make a skill's identity: its qualified id, tree and validated metadata. */
const identity = (item: SkillIndexItem) => {
  const { executableSummary: _summary, origin: _origin, scope: _scope, ...rest } = item;
  return rest;
};

/** A ChannelResolver that resolves T53's `skill-catalogue` request to `catalogue`'s digest, and every other request through `next`. */
export function catalogueChannel(
  catalogue: SkillCatalogue,
  next?: ChannelResolver,
): ChannelResolver {
  return {
    async resolve(request, options) {
      if (request.subject === SKILL_CATALOGUE_REQUEST.subject) {
        return ok(catalogue.digest);
      }
      return next
        ? next.resolve(request, options)
        : err(refuseSkill("seam_missing", "no resolver for this version request", ["channel"]));
    },
  };
}

/** The bound limits: each configured cap a positive integer at or below its C0 cap. */
function limitsOf(config: SkillsConfig): SkillLimits {
  const out: Record<string, number> = { ...SKILL_LIMITS };
  for (const [key, value] of Object.entries(config.limits ?? {})) {
    const cap = (SKILL_LIMITS as Record<string, number | undefined>)[key];
    if (cap === undefined || !Number.isInteger(value) || value < 1 || value > cap) {
      throw new RefusedError(
        "instructions",
        refuseSkill(
          "config_invalid",
          "a configured cap is a positive integer at or below its C0 cap",
          ["limits", key],
        ),
      );
    }
    out[key] = value;
  }
  return out as SkillLimits;
}

/** The SKILL.md of `tree`: exactly one root entry folding to `skill.md`, named exactly `SKILL.md`. */
function skillFile(tree: Tree): Result<TreeFile, Refusal> {
  const keys = tree.files.map((f) => foldName(pathKey(f)));
  if (new Set(keys).size !== keys.length) {
    return err(
      refuseSkill("path_ambiguous", "two files of the tree differ only by case or normalization", [
        "tree",
      ]),
    );
  }
  const at = tree.files.findIndex(
    (f) => f.path.length === 1 && foldName(f.path[0] as string) === "skill.md",
  );
  const file = tree.files[at];
  if (!file) {
    return err(
      refuseSkill("skill_file_missing", "a skill directory holds a SKILL.md at its root", ["tree"]),
    );
  }
  return file.path[0] === SKILL_FILE
    ? ok(file)
    : err(refuseSkill("path_ambiguous", "the skill file is named exactly SKILL.md", ["tree"]));
}

/** A resource path as its key: relative to the skill root, contained, never absolute or a URL. */
function relative(path: unknown): Result<string, Refusal> {
  const given = typeof path === "string" ? path : "";
  const parts = segments(given);
  const isExternal = /^[A-Za-z][A-Za-z0-9+.-]*:/u.test(given) || given.startsWith("/");
  return !isExternal && parts.ok && parts.value.length > 0
    ? ok(parts.value.join("/"))
    : err(
        refuseSkill("path_escape", "a resource is a relative path inside the skill root", ["path"]),
      );
}

/** The verified tree's file at `key`: its exact spelling, never a case or normalization alias. */
function resource(tree: Tree, key: string): Result<TreeFile, Refusal> {
  const exact = tree.files.find((f) => pathKey(f) === key);
  if (exact) {
    return ok(exact);
  }
  return tree.files.some((f) => foldName(pathKey(f)) === foldName(key))
    ? err(
        refuseSkill("path_ambiguous", "a resource path names its file by its exact spelling", [
          "path",
        ]),
      )
    : err(refuseSkill("resource_missing", "the verified tree holds no such file", ["path"]));
}

/** Builds the skills loader. A missing seam or configuration key, or an out-of-range cap, refuses at construction. */
export function createSkills(config: SkillsConfig, deps: SkillsDeps): Skills {
  if (!config?.generation) {
    throw new RefusedError(
      "instructions",
      refuseSkill("seam_missing", "the run's generations are configured", ["generation"]),
    );
  }
  for (const name of DEPS) {
    if (!deps?.[name]) {
      throw new RefusedError(
        "instructions",
        refuseSkill("seam_missing", "the skills loader needs this seam", [name]),
      );
    }
  }
  const limits = limitsOf(config);
  const reads = new WeakMap<
    SkillActivation,
    { count: number; parents: Map<string, string | null> }
  >();

  async function capture(bytes: Uint8Array, mediaType: string, options: CallOptions) {
    const c = await deps.content.capture({ bytes, mediaType, class: "content" }, options);
    if (!c.ok) {
      return c;
    }
    return (c.value.ref as { digestDomain?: string }).digestDomain === "keyed-content@1"
      ? ok(c.value.ref as ContentRef)
      : err(
          refuseSkill("content_ref_invalid", "skill content is captured as keyed content", [
            "content",
          ]),
        );
  }

  /** One labelled delivery: the provenance record, the label naming it, and the text, each captured as content. */
  async function deliver(
    stage: SkillDelivery["stage"],
    text: string,
    provenance: JsonObject,
    attribution: SkillAttribution,
    drafts: readonly EventDraft[],
    options: CallOptions,
  ): Promise<Result<SkillDelivery, SkillRefused>> {
    const bytes = enc.encode(text);
    const origin = await capture(
      enc.encode(canon({ stage, ...provenance })),
      "application/json",
      options,
    );
    if (!origin.ok) {
      return err({ refusal: origin.error, drafts });
    }
    const label: FlowLabel = {
      integrity: "untrusted",
      readers: { kind: "unknown" },
      coverage: "closed",
      sources: [{ provenance: origin.value, generation: config.generation }],
    };
    const [content, labelRef] = [
      await capture(bytes, "text/markdown", options),
      await capture(enc.encode(canon(label)), "application/json", options),
    ];
    if (!content.ok) {
      return err({ refusal: content.error, drafts });
    }
    if (!labelRef.ok) {
      return err({ refusal: labelRef.error, drafts });
    }
    return ok({
      stage,
      text,
      delivered: { content: content.value, label: labelRef.value },
      label,
      attribution,
      bytes: bytes.length,
      drafts,
    });
  }

  /** The recheck at every boundary (REQ-KRN-735): the admission read now, then T80's load check over freshly read bytes. */
  async function recheck(
    entry: SkillEntry,
    options: CallOptions,
  ): Promise<
    Result<
      { readonly tree: Tree; readonly admission: string; readonly drafts: readonly EventDraft[] },
      SkillRefused
    >
  > {
    const record = await deps.admissions.current(entry.tree, options);
    if (!record) {
      return no("not_admitted", "the skill's tree has no active admission now", ["admission"]);
    }
    const v = await verifyLoad(record, { root: entry.root }, deps.files, options);
    return v.ok
      ? ok({ tree: v.value.tree, admission: record.admission, drafts: [v.value.draft] })
      : err({ refusal: v.error.refusal, drafts: [v.error.draft] });
  }

  /** One selected skill: admitted (or, on resume, its tree only), within the caps, its SKILL.md valid. */
  async function load(
    source: SkillSource,
    resume: boolean,
    options: CallOptions,
  ): Promise<
    Result<{ readonly entry: SkillEntry; readonly drafts: readonly EventDraft[] }, SkillRefused>
  > {
    if (!ID.test(source?.namespace ?? "") || !DIGEST.test(source?.tree ?? "")) {
      return no(
        "skill_source_invalid",
        "a source is a namespace id and a tree digest",
        ["namespace"],
        { source },
      );
    }
    const at = await deps.resolver.resolve(
      { kind: "skill", source: { form: "digest", value: source.tree } },
      options,
    );
    const real = at.ok ? await deps.files.root(at.value.root) : at;
    if (!at.ok || !real.ok) {
      return err({
        refusal: real.ok
          ? refuseSkill("skill_source_invalid", "the tree is not installed", ["tree"])
          : real.error,
        drafts: [],
        source,
      });
    }
    const record = await deps.admissions.current(source.tree, options);
    let tree: Tree;
    let drafts: readonly EventDraft[] = [];
    if (record) {
      const v = await verifyLoad(record, at.value, deps.files, { ...options, resume });
      if (!v.ok) {
        return err({ refusal: v.error.refusal, drafts: [v.error.draft], source });
      }
      [tree, drafts] = [v.value.tree, [v.value.draft]];
    } else if (resume) {
      const t = await treeDigest(deps.files, at.value.root, options);
      if (!t.ok || t.value.digest !== source.tree) {
        return no("digest_mismatch", "the installed tree is not the recorded one", ["tree"], {
          source,
        });
      }
      tree = t.value;
    } else {
      return no(
        "not_admitted",
        "a skill enters a catalogue only with an active admission of its tree",
        ["tree"],
        { source },
      );
    }
    const size = tree.files.reduce((n, f) => n + f.bytes.length, 0);
    if (tree.files.length > limits.files || size > limits.treeBytes) {
      return no("bounds_exceeded", "a skill tree is past its file or byte cap", ["tree"], {
        source,
        drafts,
      });
    }
    const file = skillFile(tree);
    const parsed = file.ok
      ? await readSkillFile(
          file.value.bytes,
          real.value.split("/").at(-1) ?? "",
          deps.yaml,
          options,
        )
      : file;
    if (!parsed.ok) {
      const input = file.ok ? await capture(file.value.bytes, "text/markdown", options) : undefined;
      return err({
        refusal: parsed.error,
        drafts,
        source,
        ...(input?.ok ? { input: input.value } : {}),
      });
    }
    const scripts = tree.files
      .filter((f) => f.path[0] === "scripts" || (f.bytes[0] === 0x23 && f.bytes[1] === 0x21))
      .map(pathKey);
    const summary = await capture(enc.encode(canon({ scripts })), "application/json", options);
    if (!summary.ok) {
      return err({ refusal: summary.error, drafts, source });
    }
    const f = parsed.value;
    const item = {
      id: { namespace: source.namespace, name: f.name },
      tree: immutable("tree", IDENTITY_SCHEME, source.tree),
      format: SKILLS_PROFILE.format,
      validationProfile: immutable("profile", SKILLS_PIN, SKILLS_PROFILE_DIGEST),
      files: immutable(
        "files",
        "every file by path, size and sha256",
        known(tree.files.map((x) => [pathKey(x), x.bytes.length, sha(x.bytes)]).sort()),
      ),
      name: f.name,
      description: f.description,
      metadata: f.metadata,
      requestedTools: f.requestedTools,
      executableSummary: summary.value,
      origin: immutable(
        "origin",
        "the selected source: its namespace and admitted tree",
        known(source),
      ),
      scope: immutable(
        "scope",
        "the source namespace a catalogue selects",
        known(source.namespace),
      ),
      validity: "valid",
    } as SkillIndexItem;
    return ok({ entry: { item, tree: source.tree, root: real.value, bodyAt: f.bodyAt }, drafts });
  }

  async function build(
    selection: readonly SkillSource[],
    resume: boolean,
    options: CallOptions,
  ): Promise<Result<SkillCatalogue, SkillRefused>> {
    if (selection === undefined || selection.length > limits.sources) {
      return no("bounds_exceeded", "a catalogue selects at most its source cap", ["selection"]);
    }
    const loaded: Awaited<ReturnType<typeof load>>[] = [];
    for (const source of selection) {
      loaded.push(await load(source, resume, options));
    }
    const drafts = loaded.flatMap((r) => (r.ok ? r.value.drafts : r.error.drafts));
    const passed = loaded.flatMap((r) => (r.ok ? [r.value.entry] : []));
    const named = new Map<string, number>();
    for (const e of passed) {
      named.set(e.item.name, (named.get(e.item.name) ?? 0) + 1);
    }
    const entries: SkillEntry[] = [];
    const refused: SkillRefused[] = loaded.flatMap((r) => (r.ok ? [] : [r.error]));
    for (const e of passed) {
      if ((named.get(e.item.name) ?? 0) > 1) {
        refused.push({
          refusal: refuseSkill("skill_ambiguous", "another skill in reach has this logical name", [
            "name",
          ]),
          drafts: [],
          source: { namespace: e.item.id.namespace, tree: e.tree },
        });
      } else {
        entries.push(e);
      }
    }
    const index = enc.encode(canon(entries.map((e) => e.item))).length;
    if (entries.length > limits.entries || index > limits.indexBytes) {
      return no(
        "bounds_exceeded",
        "the catalogue's entries or index are past their cap; no description is trimmed",
        ["entries"],
        { drafts },
      );
    }
    return ok({
      digest: known(entries.map((e) => identity(e.item))),
      entries,
      refused,
      drafts,
    });
  }

  async function catalogue(selection: readonly SkillSource[], options: CallOptions = {}) {
    return build(selection, false, options);
  }
  async function resume(
    recorded: Digest,
    selection: readonly SkillSource[],
    options: CallOptions = {},
  ) {
    const c = await build(selection, true, options);
    if (!c.ok || c.value.digest === recorded) {
      return c;
    }
    return no(
      "digest_mismatch",
      "the resumed catalogue is not the version the run recorded",
      ["catalogue"],
      { drafts: c.value.drafts },
    );
  }

  async function index(
    c: SkillCatalogue,
    options: CallOptions = {},
  ): Promise<Result<SkillIndex, SkillRefused>> {
    const items: SkillIndexItem[] = [];
    const refused: SkillRefused[] = [];
    const drafts: EventDraft[] = [];
    const seen: JsonObject[] = [];
    for (const e of c.entries) {
      const fresh = await recheck(e, options);
      drafts.push(...(fresh.ok ? fresh.value.drafts : fresh.error.drafts));
      if (fresh.ok) {
        items.push(e.item);
        seen.push({ skill: e.item.id, tree: e.tree, admission: fresh.value.admission });
      } else {
        refused.push({ ...fresh.error, source: { namespace: e.item.id.namespace, tree: e.tree } });
      }
    }
    const lines = items.map((i) => `- ${i.name} (${qualified(i)}): ${i.description}`).join("\n");
    const attribution: SkillAttribution = { by: "catalogue", catalogue: c.digest };
    const d = await deliver(
      "metadata",
      wrap("catalogue", c.digest, "metadata", lines),
      { catalogue: c.digest, skills: seen },
      attribution,
      drafts,
      options,
    );
    return d.ok ? ok({ items, delivery: d.value, refused }) : d;
  }

  async function activate(
    c: SkillCatalogue,
    invocation: SkillInvocation,
    options: CallOptions = {},
  ): Promise<Result<SkillActivation, SkillRefused>> {
    if (invocation?.by !== "principal") {
      return no(
        "invocation_not_explicit",
        "a model proposal or a mention of a skill activates nothing",
        ["by"],
      );
    }
    if (!(await deps.authSessions.verify(invocation.authSession, options))) {
      return no("not_authenticated", "the invocation's auth session did not verify", [
        "authSession",
      ]);
    }
    const entry = c.entries.find(
      (e) => qualified(e.item) === invocation.skill || e.item.name === invocation.skill,
    );
    if (!entry) {
      return no("skill_unavailable", "no skill of this catalogue has that name", ["skill"]);
    }
    const fresh = await recheck(entry, options);
    if (!fresh.ok) {
      return fresh;
    }
    // The verified tree is the admitted one, whose SKILL.md the catalogue bound.
    const file = fresh.value.tree.files.find((f) => pathKey(f) === SKILL_FILE) as TreeFile;
    const body = file.bytes.subarray(entry.bodyAt);
    if (body.length > limits.bodyBytes) {
      return no("bounds_exceeded", "the body is past its cap; it is never cut", ["body"], {
        drafts: fresh.value.drafts,
      });
    }
    const id = known({
      catalogue: c.digest,
      skill: entry.item.id,
      tree: entry.tree,
      authSession: invocation.authSession.session,
      operation: invocation.operation ?? null,
    });
    const attribution: SkillAttribution = {
      by: "principal",
      catalogue: c.digest,
      activation: id,
      principal: invocation.authSession.subject,
      authSession: invocation.authSession.session,
    };
    const text = wrap(qualified(entry.item), entry.tree, "body", new TextDecoder().decode(body));
    const d = await deliver(
      "body",
      text,
      {
        skill: entry.item.id,
        tree: entry.tree,
        admission: fresh.value.admission,
        path: SKILL_FILE,
      },
      attribution,
      fresh.value.drafts,
      options,
    );
    if (!d.ok) {
      return d;
    }
    const activation: SkillActivation = { id, catalogue: c.digest, entry, body: d.value };
    reads.set(activation, { count: 0, parents: new Map() });
    return ok(activation);
  }

  async function read(
    activation: SkillActivation,
    request: ResourceRequest,
    options: CallOptions = {},
  ): Promise<Result<SkillDelivery, SkillRefused>> {
    const state = reads.get(activation);
    if (!state) {
      return no("skill_unavailable", "the activation is not one this loader made", ["activation"]);
    }
    const key = relative(request?.path);
    if (!key.ok) {
      return err({ refusal: key.error, drafts: [] });
    }
    const at = key.value;
    if (request.via !== undefined && !state.parents.has(request.via)) {
      return no("resource_unreached", "the referrer is a resource this activation delivered", [
        "via",
      ]);
    }
    const chain: string[] = [SKILL_FILE];
    for (let p = request.via ?? null; p !== null; p = state.parents.get(p) ?? null) {
      chain.push(p);
    }
    if (chain.includes(at)) {
      return no("resource_cyclic", "the read returns to its own reference chain", ["path"]);
    }
    if (chain.length > limits.depth || state.count >= limits.reads) {
      return no("bounds_exceeded", "the read is past the reference depth or the read count", [
        chain.length > limits.depth ? "via" : "reads",
      ]);
    }
    const fresh = await recheck(activation.entry, options);
    if (!fresh.ok) {
      return fresh;
    }
    const file = resource(fresh.value.tree, at);
    const cap = Math.min(request.maxBytes ?? limits.resourceBytes, limits.resourceBytes);
    if (!file.ok || file.value.bytes.length > cap) {
      return err({
        refusal: file.ok
          ? refuseSkill("bounds_exceeded", "the resource is past its read bound; it is never cut", [
              "maxBytes",
            ])
          : file.error,
        drafts: fresh.value.drafts,
      });
    }
    state.count += 1;
    state.parents.set(at, request.via ?? null);
    const e = activation.entry;
    const attribution: SkillAttribution = { ...activation.body.attribution, by: request.by };
    const text = wrap(
      qualified(e.item),
      e.tree,
      "resource",
      new TextDecoder().decode(file.value.bytes),
    );
    return deliver(
      "resource",
      text,
      {
        skill: e.item.id,
        tree: e.tree,
        admission: fresh.value.admission,
        path: at,
        via: request.via ?? SKILL_FILE,
      },
      attribution,
      fresh.value.drafts,
      options,
    );
  }

  async function script(
    activation: SkillActivation,
    request: ScriptRequest,
    run: ScriptRun,
    options: CallOptions = {},
  ): Promise<Result<ScriptOutcome, SkillRefused>> {
    if (!reads.has(activation)) {
      return no("skill_unavailable", "the activation is not one this loader made", ["activation"]);
    }
    const key = relative(request?.path);
    if (!key.ok) {
      return err({ refusal: key.error, drafts: [] });
    }
    const fresh = await recheck(activation.entry, options);
    if (!fresh.ok) {
      return fresh;
    }
    const file = resource(fresh.value.tree, key.value);
    if (!file.ok) {
      return err({ refusal: file.error, drafts: fresh.value.drafts });
    }
    const e = activation.entry;
    // A script's output is untrusted text too: its label names the skill, tree and script it came from.
    const labelled = async (bytes: Uint8Array): Promise<Result<LabeledRef, Refusal>> => {
      const provenance = { skill: e.item.id, tree: e.tree, script: sha(file.value.bytes) };
      const d = await deliver(
        "resource",
        new TextDecoder().decode(bytes),
        provenance,
        activation.body.attribution,
        [],
        options,
      );
      return d.ok ? ok(d.value.delivered) : err(d.error.refusal);
    };
    const out = await scriptEffect(
      {
        skill: e.item.id,
        tree: e.tree,
        file: file.value,
        request,
        run,
        labelled,
        capture: (b) => capture(b, "text/plain", options),
      },
      options,
    );
    return out.ok
      ? ok({ ...out.value, drafts: fresh.value.drafts })
      : err({ refusal: out.error, drafts: fresh.value.drafts });
  }

  return { catalogue, resume, index, activate, read, script };
}
