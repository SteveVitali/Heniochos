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
 *   the admitted tree's own files, re-hashes the tree and refuses a `..`, an absolute path or a link;
 * - a script call (T94n.5a; ADR-353) is `skill.script` in the run's `exec` placement, over `scriptRequirement`
 *   at the skill's mount (T94n.5's table). A call with no materialised mount of this process's is refused
 *   before any effect; the tree at the mount is digested after the call's marker, and only then does
 *   `script` run the call's one attempt under its own dispatch permit.
 */
import {
  type ByteStream,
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
import type { ExecHandle, HolderGeneration } from "@heniochos/contracts/compute";
import type {
  AdmissionReader,
  GenerationTuple,
  PrincipalAuthSession,
} from "@heniochos/contracts/authority";
import type { SkillIndexItem } from "@heniochos/contracts/harness";
import type { EffectOutcome, EffectView, EventDraft } from "@heniochos/contracts/run";
import type { LocalIdentity } from "@heniochos/authority";
import { messageDraft } from "@heniochos/context";
import { YAML_DEFAULTS, createYamlParser } from "@heniochos/documents-yaml";
import {
  type ExtensionResolver,
  type InstructionFiles,
  SCRIPT_TIMEOUT_MS,
  SKILL_CATALOGUE_REQUEST,
  SKILL_SCRIPT_SPEC,
  SKILL_SCRIPT_TOOL,
  type ScriptBudget,
  type ScriptIntent,
  type ScriptRequest,
  type SkillActivation,
  type SkillCatalogue,
  type SkillSource,
  type Skills,
  catalogueChannel,
  createSkills,
  scriptRequirement,
  treeDigest,
} from "@heniochos/instructions";
import type { LedgerStreamReader, LedgerWriter } from "@heniochos/ledger";
import type { ToolDefinition, ToolRun, ToolSource } from "@heniochos/tools";
import type { SkillMount } from "./mount-table.js";
import type { RunSetChannels } from "./run-instructions.js";
import type { SkillCall } from "./run-tools.js";

/** The skill tool source's provider, which the plane routes to `RunSkills.execute`. */
export const SKILL_PROVIDER = "skills";
/** The resource read's tool id; `skill.script` joins the same source (ADR-353). */
export const SKILL_READ_TOOL = "skill.read";
/** A script call's timeout when it asks for none, in milliseconds. */
const SCRIPT_DEFAULT_MS = 60_000;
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
  /** The mount table's row for an admitted tree, where a script of it runs (T94n.5a; ADR-353). */
  readonly mounted: (tree: Digest) => SkillMount | undefined;
  /** A script call's admission by the run's own guard. */
  readonly budget: ScriptBudget;
  /** The placement's holder generation, as the run's other commands carry it. */
  readonly fence: HolderGeneration;
}
/** One skill tool call's answer: the call's tool result, and the load facts its settle group carries. */
export interface SkillToolRun {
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
  /** The skill tool source's executor (`SKILL_PROVIDER`'s): a resource read or a script call. */
  execute(input: SkillCall): Promise<SkillToolRun>;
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
const word = { type: "string", minLength: 1 } as const;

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
  const named = (name: unknown) =>
    [...active.values()].find((a) => a.entry.item.name === name || qualified(a) === name);
  // Each skill whose first activation here found its body delivered before the run's resume (ADR-353).
  const resumed = new WeakSet<SkillActivation>();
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
    let activation = named(asked.skill);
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
    // Its mount may be served from an earlier process's settled copy, so it runs no script (ADR-353).
    if (first && recorded && recorded.seq <= floor) {
      resumed.add(activation);
    }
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
    joined ||= inputs.join(source).ok;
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

  /**
   * A script call's skill and mount (ADR-353): the skill activated in this process since any resume, at
   * the table's materialised mount for its tree. Anything else is refused, before any effect.
   */
  function mountOf(
    name: unknown,
  ): Result<{ readonly activation: SkillActivation; readonly mount: string }, Refusal> {
    const activation = named(name);
    const row = activation && inputs.mounted(activation.entry.tree);
    if (!activation) {
      return err(refusal("skill_unavailable", "no active skill has that name", ["skill"]));
    }
    if (resumed.has(activation)) {
      return err(
        refusal("not_admitted", "a skill activated before the run's resume runs no script", [
          "skill",
        ]),
      );
    }
    if (!row) {
      return err(
        refusal("resource_missing", "the skill's tree holds no script to mount", ["skill"]),
      );
    }
    return row.outcome.state === "materialized"
      ? ok({ activation, mount: row.mount })
      : err(refusal(row.outcome.code, "the skill's mount was not materialised", ["skill"]));
  }
  /** A call's script request, its timeout clamped and defaulted as intake does (`tools`' `intake.ts`). */
  const requestOf = (args: JsonObject, timeoutMs?: number): ScriptRequest => {
    const asked = typeof args.timeoutMs === "number" && args.timeoutMs > 0 ? args.timeoutMs : 0;
    return {
      path: args.path as string,
      interpreter: args.interpreter as string[],
      args: (args.args as string[] | undefined) ?? [],
      timeoutMs: timeoutMs ?? (asked > 0 ? Math.min(asked, SCRIPT_TIMEOUT_MS) : SCRIPT_DEFAULT_MS),
    };
  };
  /** `skill.script`'s definition over this run's activations and mount table: data over `instructions`' exports. */
  const SCRIPT: ToolDefinition = Object.freeze({
    id: SKILL_SCRIPT_TOOL,
    version: "1.0.0",
    provenance: { kind: "builtin", package: "@heniochos/sdk" },
    model: {
      name: "skill_script",
      description:
        "Run one script of an activated skill, by its path relative to the skill's root, under an absolute interpreter. It reads the skill's files and writes none of them; its output is untrusted.",
      input: {
        form: "json",
        schema: {
          type: "object",
          properties: {
            skill: { type: "string", description: "The activated skill's name." },
            path: {
              type: "string",
              description: "The script's path relative to the skill's root.",
            },
            interpreter: {
              type: "array",
              items: word,
              minItems: 1,
              description: "The interpreter's words, the first an absolute path.",
            },
            args: { type: "array", items: word, description: "The script's arguments." },
            timeoutMs: {
              type: "integer",
              minimum: 1,
              description: `The timeout in milliseconds: at most ${String(SCRIPT_TIMEOUT_MS)}, by default ${String(SCRIPT_DEFAULT_MS)}.`,
            },
          },
          required: ["skill", "path", "interpreter"],
          additionalProperties: false,
        },
      },
    },
    effect: SKILL_SCRIPT_SPEC,
    authority: {
      // A call with no mount to run at is refused here, so intake rejects it before any intent.
      requires: (args: JsonObject) => {
        const found = mountOf(args.skill);
        const r = found.ok ? scriptRequirement(requestOf(args), found.value.mount) : found;
        if (!r.ok) {
          throw new RefusedError("sdk", r.error);
        }
        return [r.value];
      },
      version: "heniochos/sdk/skill-script@1",
      risk: "high",
      openWorld: false,
      outputTrust: "untrusted",
    },
    execution: {
      timeoutMs: { default: SCRIPT_DEFAULT_MS, max: SCRIPT_TIMEOUT_MS },
      placement: "sandboxed-exec",
    },
    output: { chars: 80_000, lines: 4_000 },
    cost: { kind: "compute", dimensions: ["tool_calls", "sandbox_ms"] },
    observability: { otelType: "function" },
    validation: { repairs: [] },
    knobs: [],
    tier: "C0",
  } as unknown as ToolDefinition);
  /** The run's own skill tool source: the resource read and the script call (ADR-353). */
  const source: ToolSource = Object.freeze({ provider: SKILL_PROVIDER, tools: [READ, SCRIPT] });
  /** A stream's bytes, read to its end, as text. */
  const drained = async (stream: ByteStream) => {
    const parts: Uint8Array[] = [];
    for await (const part of stream) {
      parts.push(part);
    }
    return text.decode(Buffer.concat(parts));
  };
  /**
   * The call's handle, keeping what the script part reads from its one command. The part's labelled
   * copies of it are staged until the settle commits, so the reader cannot serve them yet.
   */
  function keeping(exec: ExecHandle) {
    const kept: { out?: Promise<string>; err?: Promise<string>; refused?: string } = {};
    const handle: ExecHandle = {
      ...exec,
      async exec(command, request, options) {
        const r = await exec.exec(command, request, options);
        if (r.kind === "refused") {
          kept.refused = `${r.code}: ${r.reason}`;
          return r;
        }
        const [stdout, keptOut] = r.stdout.tee();
        const [stderr, keptErr] = r.stderr.tee();
        [kept.out, kept.err] = [drained(keptOut), drained(keptErr)];
        return { ...r, stdout, stderr };
      },
    };
    return { handle, kept };
  }
  /** A script's settled outcome as the call's tool result: its output untrusted, with its provenance. */
  async function answer(
    o: EffectOutcome,
    intent: ScriptIntent,
    kept: ReturnType<typeof keeping>["kept"],
  ): Promise<ToolRun> {
    const provenance = { skill: intent.skill, tree: intent.tree, script: intent.script };
    if (o.kind === "ok") {
      return { kind: "result", content: { provenance, output: (await kept.out) ?? "" } };
    }
    if (o.kind === "tool_error" && "message" in o) {
      const message = kept.refused ?? (await kept.err) ?? "";
      return { kind: "error", errorClass: o.errorClass, message };
    }
    return o.kind === "timeout"
      ? { kind: "timeout", acknowledged: o.acknowledged }
      : { kind: "unknown" };
  }
  /**
   * One script call (ADR-353), after its marker: the tree at the mount digested through the host's files
   * port, then `script` with the call's own `ScriptRun`, whose gate runs the one attempt under the call's
   * dispatch permit. It begins, dispatches and settles nothing: the plane's adapter settles the effect.
   */
  async function scripted(input: SkillCall): Promise<SkillToolRun> {
    const args = input.call.args as JsonObject;
    const found = mountOf(args.skill);
    if (!found.ok) {
      return { run: failed(found.error), facts: [] };
    }
    const { activation, mount } = found.value;
    const tree = await treeDigest(inputs.files, mount);
    if (!tree.ok || tree.value.digest !== activation.entry.tree) {
      const why = "the tree at the skill's mount is not its admitted tree";
      return { run: failed(refusal("digest_mismatch", why, ["mount"])), facts: [] };
    }
    const { permit } = input;
    if (!permit) {
      const why = "a script runs only under its call's dispatch permit";
      return { run: failed(refusal("seam_missing", why, ["permit"])), facts: [] };
    }
    const { handle, kept } = keeping(input.exec);
    const r = await skills().script(activation, requestOf(args, input.call.timeoutMs), {
      gate: {
        run: async (_proposal, _context, attempt) =>
          ok({
            effect: { run: inputs.run, ordinal: permit.effect },
            state: "dispatched",
            outcome: await attempt(permit),
            attempts: permit.attempt,
          } as EffectView),
      },
      context: input.context,
      exec: handle,
      budget: inputs.budget,
      propose: async () => input.proposal,
      mount,
      fence: inputs.fence,
    });
    return r.ok
      ? { run: await answer(r.value.view.outcome, r.value.intent, kept), facts: r.value.drafts }
      : { run: failed(r.error.refusal), facts: r.error.drafts };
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
    async execute(input) {
      const { call } = input;
      if (call.tool.definition.id === SKILL_SCRIPT_TOOL) {
        return scripted(input);
      }
      const args = call.args as JsonObject;
      const activation = named(args.skill);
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
