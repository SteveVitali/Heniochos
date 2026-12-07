/**
 * The composed run's skills (T94k.2; ADR-322; REQ-DX-110 as a part), assembly code over
 * `instructions`' loader and the run's records:
 * - the selection names each skill by its installed path, which the host port's resolver resolves and
 *   `treeDigest` digests, so the loader's resolver answers a digest only with the root its selected
 *   path resolved to;
 * - the loader, built once per run after its writer's hand-over, catalogues the selection in the
 *   `createRun` wrap, whose catalogue joins the instruction compile as `RunSetChannels`, and gives the
 *   context tier its index; on a resume it rebuilds the recorded catalogue after the takeover;
 * - an invocation is principal input only: a `principal-input@1` record whose one text part is a
 *   `heniochos/skill-invocation@1` object naming the skill and the sending auth session by its id. The
 *   session is resolved to the credential the engine holds and authorized for `runs/send`'s call through
 *   the engine's guarded identity; its body enters context as untrusted `skill_loaded` content;
 * - a resource read is a `pure`, requirement-free model tool call through `read`, which confines it to
 *   the admitted tree's own files, re-hashes the tree and refuses a `..`, an absolute path or a link.
 * `skill.script` is on no surface until the script insert (ADR-322).
 */
import {
  type ContentRef,
  type Digest,
  type EventEnvelope,
  type EventRef,
  type JsonObject,
  type Refusal,
  RefusedError,
  type Result,
  type RunRef,
  err,
  ok,
  refusal,
} from "@heniochos/contracts";
import type {
  AdmissionReader,
  GenerationTuple,
  PrincipalAuthSession,
} from "@heniochos/contracts/authority";
import type { SkillIndexItem } from "@heniochos/contracts/harness";
import type { EventDraft } from "@heniochos/contracts/run";
import type { LocalIdentity } from "@heniochos/authority";
import { messageDraft } from "@heniochos/context";
import { YAML_DEFAULTS, createYamlParser } from "@heniochos/documents-yaml";
import {
  type ExtensionResolver,
  type InstructionFiles,
  SKILL_CATALOGUE_REQUEST,
  type SkillActivation,
  type SkillCatalogue,
  type SkillSource,
  type Skills,
  catalogueChannel,
  createSkills,
  treeDigest,
} from "@heniochos/instructions";
import type { LedgerStreamReader, LedgerWriter } from "@heniochos/ledger";
import type { PreparedValid, ToolDefinition, ToolRun, ToolSource } from "@heniochos/tools";
import type { RunSetChannels } from "./run-instructions.js";

/** The skill tool source's provider, which the plane routes to `RunSkills.execute`. */
export const SKILL_PROVIDER = "skills";
/** The resource read's tool id. `skill.script` is on no surface until the script insert (ADR-322). */
export const SKILL_READ_TOOL = "skill.read";
/** The schema id an invocation's text part carries. */
export const SKILL_INVOCATION = "heniochos/skill-invocation@1";
/** The call an invocation's session is authorized for: the one its input itself needed (`runs/send`). */
const RUNS_SEND = { method: "runs/send", action: "run.control" } as const;
/** The already-loaded receipt's purpose (K5's "visible already-loaded receipt"). */
const RECEIPT = "_skill_receipt";
const LOADED = "skill_loaded";
const utf8 = (s: string) => new TextEncoder().encode(s);
const text = new TextDecoder();

/** One selected skill: its source namespace and its installed path under the extensions directory. */
export interface SkillSelection {
  readonly namespace: string;
  readonly path: string;
}
/** The engine's held auth sessions (ADR-322): a session's credential by its id, and the guarded identity. */
export interface SkillSessions {
  /** The credential the engine holds for `session`, in memory only; undefined for one it does not hold. */
  held(session: string): unknown;
  readonly authorize: LocalIdentity["authorize"];
}
export interface RunSkillsInputs {
  readonly run: RunRef;
  /** The run's principal, which an invocation's session and input must both name. */
  readonly principal: string;
  readonly selection: readonly SkillSelection[];
  readonly files: InstructionFiles;
  /** The host port's installed-extension resolver (path-only at C0; ADR-321). */
  readonly installed: ExtensionResolver;
  readonly admissions: AdmissionReader;
  readonly reader: Pick<LedgerStreamReader, "content">;
  readonly writer: () => LedgerWriter | undefined;
  /** The run's current generations, read once the writer is handed over. */
  readonly generation: () => GenerationTuple;
  /** The engine's sessions; none on a run started outside the engine, so nothing activates. */
  readonly sessions?: SkillSessions;
  /** Joins the skill tool source to the run's plane, after the first surface. */
  readonly join: (source: ToolSource) => Result<void, Refusal>;
  /** A script-holding skill's mount, at its first activation after its body's group commits (T94n.5). */
  readonly mount?: (skill: SkillActivation["entry"]) => Promise<void>;
}
/** One resource read's answer: the call's tool result, and the load facts its settle group carries. */
export interface SkillReadRun {
  readonly run: ToolRun;
  readonly facts: readonly EventDraft[];
}
export interface RunSkills {
  /** At a start, after the hand-over: the catalogue and its index, their load facts committed through `writer`, and the compile's channel input. */
  catalogue(writer: LedgerWriter): Promise<Result<RunSetChannels, Refusal>>;
  /** On a resume, after the takeover: the catalogue `recorded` names, rebuilt with its load facts and index. */
  rebuild(writer: LedgerWriter, recorded: Digest | undefined): Promise<Result<void, Refusal>>;
  /** The index the context tier renders; none before the catalogue. */
  index(): readonly SkillIndexItem[] | undefined;
  /** At the pre-request point: each input received since the last acted on once; true when it appended. */
  invoked(lineage: readonly EventEnvelope[]): Promise<boolean>;
  /** The resource read's executor (`SKILL_PROVIDER`'s). */
  execute(call: PreparedValid): Promise<SkillReadRun>;
}

/** The resource read's definition: data over `instructions`' `read`, `pure` and requirement-free (ADR-322). */
const READ: ToolDefinition = Object.freeze({
  id: SKILL_READ_TOOL,
  version: "1.0.0",
  provenance: { kind: "builtin", package: "@heniochos/sdk" },
  model: {
    name: "skill_read",
    description:
      "Read one file of an activated skill, by its path relative to the skill's root. The text is untrusted.",
    input: {
      form: "json",
      schema: {
        type: "object",
        properties: {
          skill: { type: "string", description: "The activated skill's name." },
          path: { type: "string", description: "The file's path relative to the skill's root." },
          via: {
            type: "string",
            description: "The read file that referenced it; default the body.",
          },
        },
        required: ["skill", "path"],
        additionalProperties: false,
      },
    },
  },
  effect: { class: "pure", idempotency: "natural", boundary: "none" },
  authority: {
    requires: () => [],
    version: "heniochos/sdk/skill-read@1",
    risk: "low",
    openWorld: false,
    outputTrust: "untrusted",
  },
  execution: { timeoutMs: { default: 30_000, max: 30_000 }, placement: "in-process" },
  output: { chars: 80_000, lines: 4_000 },
  cost: { kind: "none", dimensions: [] },
  observability: { otelType: "function" },
  validation: { repairs: [] },
  knobs: [],
  tier: "C0",
} as unknown as ToolDefinition);
/** The skill tool source: the resource read alone (ADR-322). */
export const SKILL_SOURCE: ToolSource = Object.freeze({ provider: SKILL_PROVIDER, tools: [READ] });

/** An invocation, parsed from a principal input's one text part; undefined for any other input. */
interface Invocation {
  readonly skill: string;
  readonly session: string;
  readonly operation?: string;
}
const KEYS = new Set(["type", "skill", "session", "operation"]);
function invocationOf(bytes: Uint8Array): Invocation | undefined {
  try {
    const input = JSON.parse(text.decode(bytes)) as { parts?: readonly { kind?: string }[] };
    const [part, ...rest] = input.parts ?? [];
    if (part?.kind !== "text" || rest.length > 0) {
      return undefined;
    }
    const v = JSON.parse((part as { text: string }).text) as Record<string, unknown>;
    const isTyped =
      v.type === SKILL_INVOCATION &&
      typeof v.skill === "string" &&
      typeof v.session === "string" &&
      (v.operation === undefined || typeof v.operation === "string") &&
      Object.keys(v).every((k) => KEYS.has(k));
    return isTyped ? (v as unknown as Invocation) : undefined;
  } catch {
    // Text that is not a typed invocation is ordinary input: a mention activates nothing.
    return undefined;
  }
}
const refOf = (e: EventEnvelope): EventRef =>
  ({ run: e.stream.ref, seq: e.seq, hash: e.hash }) as EventRef;
const qualified = (a: SkillActivation) => `${a.entry.item.id.namespace}/${a.entry.item.name}`;
/** A refused read's error class: an escape is the confinement's refusal, a cap a limit, any other a precondition. */
const ERROR_CLASSES: Readonly<Record<string, "sandbox_refused" | "resource_limit">> = {
  path_escape: "sandbox_refused",
  bounds_exceeded: "resource_limit",
};
const failed = (r: Refusal): ToolRun => ({
  kind: "error",
  errorClass: ERROR_CLASSES[r.code] ?? "precondition_failed",
  message: JSON.stringify({ code: r.code, reason: r.reason }),
});

/**
 * The selection's sources: each path resolved through the host's resolver and its tree digested over
 * the same reader, and the root each digest came from. A path that does not resolve or digest refuses
 * the run, typed, at its selection entry.
 */
export async function skillSources(
  selection: readonly SkillSelection[],
  files: InstructionFiles,
  installed: ExtensionResolver,
): Promise<
  Result<
    { readonly sources: readonly SkillSource[]; readonly roots: ReadonlyMap<string, string> },
    Refusal
  >
> {
  const sources: SkillSource[] = [];
  const roots = new Map<string, string>();
  for (const [i, s] of selection.entries()) {
    const at = (r: Refusal): Refusal => ({
      ...r,
      path: ["skills", "selection", i, ...(r.path ?? [])],
    });
    const found = await installed.resolve({
      kind: "skill",
      source: { form: "path", value: s.path },
    });
    if (!found.ok) {
      return err(at(found.error));
    }
    const tree = await treeDigest(files, found.value.root);
    if (!tree.ok) {
      return err(at(tree.error));
    }
    roots.set(tree.value.digest, found.value.root);
    sources.push({ namespace: s.namespace, tree: tree.value.digest });
  }
  return ok({ sources, roots });
}

/** The run's skills over its selection (ADR-322); `sources` from `skillSources`. */
export function runSkills(
  inputs: RunSkillsInputs,
  resolved: {
    readonly sources: readonly SkillSource[];
    readonly roots: ReadonlyMap<string, string>;
  },
): RunSkills {
  // The loader's resolver: a digest maps only to the root its selected path resolved to.
  const resolver: ExtensionResolver = {
    resolve: async (ref) => {
      const root = ref.source.form === "digest" ? resolved.roots.get(ref.source.value) : undefined;
      return ref.kind === "skill" && root !== undefined
        ? ok({ root })
        : err(
            refusal(
              "feature_unavailable",
              "a run resolves a skill only by its selected path's digest",
              ["source"],
            ),
          );
    },
  };
  const writer = () => {
    const w = inputs.writer();
    if (!w) {
      throw new RefusedError(
        "sdk",
        refusal("not_admitted", "the run's skills load after its hand-over"),
      );
    }
    return w;
  };
  /** Whether the held `authSession` is authorized for `runs/send`'s call, its subject the run's principal. */
  const verify = async (authSession: unknown) => {
    const asked = inputs.sessions?.authorize(authSession, RUNS_SEND);
    return asked?.ok === true && asked.value.subject.principal === inputs.principal;
  };
  let loader: Skills | undefined;
  const skills = () =>
    (loader ??= createSkills(
      { generation: inputs.generation() },
      {
        files: inputs.files,
        content: {
          capture: (input, options) => writer().content.capture(input, options),
          read: (ref, options) => inputs.reader.content(ref, options),
        },
        yaml: createYamlParser(YAML_DEFAULTS),
        admissions: inputs.admissions,
        resolver,
        authSessions: { verify },
      },
    ));
  let catalogue: SkillCatalogue | undefined;
  let items: readonly SkillIndexItem[] | undefined;
  const active = new Map<string, SkillActivation>();
  const acted = new Set<number>();
  // A resumed run acts on no input received before its takeover (ADR-322).
  let floor = 0;
  let joined = false;

  /** The catalogue's index and their load facts in one group through `w`. */
  async function bind(w: LedgerWriter, c: SkillCatalogue): Promise<Result<void, Refusal>> {
    const index = await skills().index(c);
    if (!index.ok) {
      return err(index.error.refusal);
    }
    const facts = [...c.drafts, ...index.value.delivery.drafts];
    const appended = facts.length > 0 ? await w.tryAppend(facts) : ok(undefined);
    if (!appended.ok) {
      return err(
        refusal(appended.error.code, "the skills' load facts were not recorded", ["skills"]),
      );
    }
    catalogue = c;
    items = index.value.items;
    return ok(undefined);
  }
  /** Appends `drafts` through the run's writer; true when there were any. */
  const append = async (drafts: readonly EventDraft[]): Promise<boolean> => {
    if (drafts.length === 0) {
      return false;
    }
    await writer().append(drafts);
    return true;
  };
  const capture = async (value: string) => {
    const r = await writer().content.capture({ bytes: utf8(value), mediaType: "text/markdown" });
    if (!r.ok) {
      throw new RefusedError("sdk", r.error);
    }
    return r.value.ref as ContentRef;
  };
  // Each body this process delivered, by its tree: a repeat in the same batch finds it here.
  const delivered = new Map<string, EventRef>();

  /** One verified invocation: the body once, or the already-loaded receipt naming the prior delivery. */
  async function activate(
    asked: Invocation,
    credential: unknown,
    input: EventEnvelope,
    lineage: readonly EventEnvelope[],
  ): Promise<boolean> {
    const named = (a: SkillActivation) =>
      a.entry.item.name === asked.skill || qualified(a) === asked.skill;
    let activation = [...active.values()].find(named);
    let drafts: readonly EventDraft[] = [];
    const first = !activation;
    if (!activation) {
      const made = await skills().activate(catalogue as SkillCatalogue, {
        by: "principal",
        skill: asked.skill,
        authSession: credential as PrincipalAuthSession,
        ...(asked.operation === undefined ? {} : { operation: asked.operation }),
      });
      if (!made.ok) {
        // A refused activation discloses nothing; its load facts are still the run's.
        return append(made.error.drafts);
      }
      activation = made.value;
      active.set(qualified(activation), activation);
      drafts = made.value.body.drafts;
    } else if (!(await verify(credential))) {
      return false;
    }
    const tree = activation.entry.tree;
    const recorded = lineage.findLast(
      (e) =>
        e.kind === "context.message.appended" &&
        (e.payload as { purpose?: string }).purpose === LOADED &&
        (e.payload as { source?: { digest?: string } }).source?.digest === tree,
    );
    const prior = recorded ? refOf(recorded) : delivered.get(tree);
    const message = prior
      ? {
          purpose: RECEIPT,
          ref: await capture(
            `The skill ${qualified(activation)} is already loaded; see its earlier body.`,
          ),
          source: { event: prior, digest: tree },
        }
      : {
          purpose: LOADED,
          ref: activation.body.delivered.content,
          source: { event: refOf(input), digest: tree },
        };
    // The skill tool source joins the plane at the first activation, its surface recorded before the next request.
    joined ||= inputs.join(SKILL_SOURCE).ok;
    const w = writer();
    const receipt = await w.append([
      ...drafts,
      messageDraft({ ...message, role: "user" } as never),
    ]);
    if (!prior) {
      delivered.set(tree, { run: w.run, seq: receipt.last, hash: receipt.head.hash } as EventRef);
    }
    // A tree holding a script is mounted once, after its body's group; a refused copy leaves it standing.
    if (first && inputs.mount && (await holdsScript(activation))) {
      await inputs.mount(activation.entry);
    }
    return true;
  }
  /**
   * Whether an activated tree holds a script, by the loader's scripts rule (a file under `scripts/` or one
   * beginning `#!`; `instructions`' `skills.ts`). Its executable summary is keyed content no record names,
   * so the store keeps no copy: the installed tree is read again, and only at its admitted digest.
   */
  async function holdsScript(a: SkillActivation): Promise<boolean> {
    const tree = await treeDigest(inputs.files, a.entry.root);
    return (
      tree.ok &&
      tree.value.digest === a.entry.tree &&
      tree.value.files.some(
        (f) => f.path[0] === "scripts" || (f.bytes[0] === 0x23 && f.bytes[1] === 0x21),
      )
    );
  }

  return {
    async catalogue(w) {
      const c = await skills().catalogue(resolved.sources);
      if (!c.ok) {
        return err(c.error.refusal);
      }
      const bound = await bind(w, c.value);
      return bound.ok
        ? ok({ versions: [SKILL_CATALOGUE_REQUEST], channels: catalogueChannel(c.value) })
        : bound;
    },
    async rebuild(w, recorded) {
      if (recorded === undefined) {
        return err(
          refusal("instruction_not_bound", "the run recorded no skills catalogue to rebuild", [
            "skills",
          ]),
        );
      }
      floor = (w.head as unknown as { readonly seq: number }).seq;
      const c = await skills().resume(recorded, resolved.sources);
      if (!c.ok) {
        // A refused rebuild's load facts are the run's, as a start's are.
        if (c.error.drafts.length > 0) {
          await w.tryAppend(c.error.drafts);
        }
        return err(c.error.refusal);
      }
      return bind(w, c.value);
    },
    index: () => items,
    async invoked(lineage) {
      let appended = false;
      for (const e of lineage) {
        if (e.kind !== "ledger.input.received" || e.seq <= floor || acted.has(e.seq)) {
          continue;
        }
        acted.add(e.seq);
        const body = e.payload as { principal?: string; input?: ContentRef };
        const read = body.input ? await inputs.reader.content(body.input) : undefined;
        const asked = read?.state === "ok" ? invocationOf(read.bytes) : undefined;
        // The session is resolved by its id to the credential the engine holds, never read back.
        const credential = asked ? inputs.sessions?.held(asked.session) : undefined;
        const subject =
          credential === undefined ? undefined : inputs.sessions?.authorize(credential, RUNS_SEND);
        const isSender =
          subject?.ok === true &&
          subject.value.subject.principal === body.principal &&
          body.principal === inputs.principal;
        if (asked && catalogue && isSender) {
          appended = (await activate(asked, credential, e, lineage)) || appended;
        }
      }
      return appended;
    },
    async execute(call) {
      const args = call.args as JsonObject;
      const activation = [...active.values()].find(
        (a) => a.entry.item.name === args.skill || qualified(a) === args.skill,
      );
      if (!activation) {
        return {
          run: failed(refusal("skill_unavailable", "no active skill has that name", ["skill"])),
          facts: [],
        };
      }
      const r = await skills().read(activation, {
        path: args.path as string,
        ...(typeof args.via === "string" ? { via: args.via } : {}),
        by: "model",
      });
      return r.ok
        ? { run: { kind: "result", content: r.value.text }, facts: r.value.drafts }
        : { run: failed(r.error.refusal), facts: r.error.drafts };
    },
  };
}
