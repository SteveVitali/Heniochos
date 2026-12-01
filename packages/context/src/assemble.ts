/**
 * The context assembler (SD-133; ADR-232; K2 §3.3–§3.9). It turns the P-transcript view, the plan's
 * structural material and the run's loaded context into an ordered, provenance-tagged request, and
 * records how it did so. The four tiers run in provider order:
 * - stable: plan-rendered structural content only, frozen for the run (REQ-KRN-500);
 * - context: the instruction set, the metadata-only skills index and the host snapshot, rendered
 *   once at run start (REQ-KRN-501, REQ-KRN-533);
 * - history: recorded bytes only, never re-truncated (REQ-POS-324);
 * - volatile: notices after the last history chunk, never in history (REQ-KRN-502).
 * K1's need picks the view (ADR-234): `full` renders all four tiers; `fresh` puts one prompt in
 * place of history; `metadata_only` puts a descriptor of the history spans and their handles there,
 * each with a bounded preview; `summarize` is the stable tier with tools disabled and the span.
 * One chunk per segment. The `AssemblyRecord` and the segments are a structural artifact that
 * `model.call.requested@2` references, and the chunks are the request's request-body chunks, so the
 * request rebuilds from the ledger alone (REQ-POS-204). A recorded request's stable and context chunks
 * are reused by reference, and a re-render is only a check (REQ-KRN-507).
 */
import {
  type CallOptions,
  type Digest,
  type EventRef,
  type ImmutableRef,
  type Instant,
  type JsonObject,
  type Refusal,
  type Result,
  canonicalize,
  digest,
  err,
  ok,
} from "@heniochos/contracts";
import type { ComponentIdentity, KnobRegistration, KnobSpec } from "@heniochos/contracts/compose";
import type {
  AssemblyRecord,
  AssemblySegment,
  ContextNeed,
  InstructionSet,
  SkillIndexItem,
  TokenCount,
} from "@heniochos/contracts/harness";
import type { ModelRequest, ToolDeclaration } from "@heniochos/contracts/model";
import type { ArtifactRef, StructuralRef } from "@heniochos/contracts/run";
import { type PrepareDeps, type RenderedItem, prepareHistory } from "./edits.js";
import { refuse } from "./kinds.js";
import type { TranscriptView } from "./transcript.js";

type Tier = AssemblySegment["tier"];
type Source = AssemblySegment["source"];
type Role = AssemblySegment["role"];
type Trust = AssemblySegment["trust"];

/**
 * The dialect facts the C0 layout reads (K2 T2, T5 and B4), each taken from the model's recorded
 * capabilities, never guessed. No profile `prompt-layout` rule is read at C0: `profiles` is C1.
 */
export interface DialectLayout {
  /** `hierarchical` puts the context tier in a second system block; otherwise it is a leading user message (K2 T2's default). */
  readonly systemBlocks: "hierarchical" | "flat" | "unknown";
  /** A bounded cache lookback, in chunk positions (K2 B4); absent on a dialect without one. */
  readonly lookback?: number;
  /** Whether a mid-run tool-set change renders append-only (K2 T5); otherwise it is a recorded `refresh_prefix` edit. */
  readonly toolAppend: boolean;
}
/** The stable tier's plan-rendered text: the system prompt from the plan alone, then the framework's text. */
export interface StablePlan {
  readonly plan: ImmutableRef;
  readonly system: string;
  readonly framework: readonly string[];
}
/** One recorded tool surface: its `tools.surface.recorded` event and schema, its digest, and its declarations in order. */
export interface RecordedSurface {
  readonly event: EventRef;
  readonly schema: ImmutableRef["schema"];
  readonly surface: Digest;
  readonly declarations: readonly ToolDeclaration[];
}
/** The host snapshot (K2's "runtime snapshot"): facts, never policy, and secret names only. */
export interface HostSnapshot {
  readonly workspaceRoot: string;
  readonly sandbox: string;
  readonly network: string;
  readonly platform: string;
  readonly secretNames: readonly string[];
}
/** The context tier's run-start inputs, and the run-start event they are bound to. */
export interface RunContext {
  readonly at: EventRef;
  readonly instructions?: InstructionSet;
  readonly skills?: readonly SkillIndexItem[];
  readonly host?: HostSnapshot;
}
/** The step a request is assembled for: its recorded event and that event's recorded time. */
export interface StepView {
  readonly event: EventRef;
  readonly at: Instant;
}
/** A notice provider (K2 §3.4): a pure function of the view and the step, over ledger facts only. */
export interface NoticeProvider {
  readonly id: string;
  render(
    view: TranscriptView,
    step: StepView,
  ): { readonly key: string; readonly text: string } | null;
}
/** The injected chunk counter: its method, its error bound in tokens, and a count per chunk. */
export interface ChunkCounter {
  readonly method: TokenCount["method"];
  readonly errorBound: number;
  count(bytes: Uint8Array): number;
}
/** Declared token budgets of the static tiers, enforced at admission by `admitContext`. */
export interface StaticBudgets {
  readonly stable?: number;
  readonly context?: number;
}
export interface AssemblerConfig {
  readonly assembler: ComponentIdentity;
  /** The assembler's component instance id: the provider of its own step-time notice. */
  readonly instance: string;
  readonly layout: DialectLayout;
  readonly notices?: readonly NoticeProvider[];
  /** The `stepTime` knob (`CONTEXT_KNOBS`, default off): a notice of the step's recorded time. */
  readonly stepTime?: boolean;
  /** The static tiers' declared budgets, in tokens; a tier with none is not capped. */
  readonly budgets?: StaticBudgets;
}
export interface AssemblerDeps extends PrepareDeps {
  readonly counter: ChunkCounter;
}
/** One request chunk: the segment that names it, and its bytes as the request-body chunks hold them. */
export interface Chunk {
  readonly segment: AssemblySegment;
  readonly bytes: Uint8Array;
}
/** A request the ledger recorded, as `readRequest` reads it back. */
export interface RecordedRequest {
  readonly from: EventRef;
  readonly record: AssemblyRecord;
  readonly chunks: readonly Chunk[];
  readonly allowedTools?: readonly string[];
}
export interface AssemblyInput {
  readonly view: TranscriptView;
  readonly stable: StablePlan;
  /** Every recorded surface of the lineage, in seq order; the first is the run's. */
  readonly surfaces: readonly RecordedSurface[];
  readonly context: RunContext;
  readonly step: StepView;
  readonly window: AssemblyRecord["window"];
  /** K1's need (default `full`). */
  readonly need?: ContextNeed;
  /** The lineage's last recorded request: its stable and context chunks are reused by reference. */
  readonly prior?: RecordedRequest;
  /**
   * Leaves every compaction's state block out of the history this request renders (T76; ADR-253),
   * as the summariser's request does, which carries no previous block (REQ-KRN-523, T76a).
   */
  readonly excludeStateBlock?: boolean;
  /** A `summarize` request's template and any repair nudge, rendered after the span (T76a; ADR-254). */
  readonly summary?: SummaryInstruction;
}
/**
 * The summariser's instruction (K2:706–711, :874): the template, a `framework` segment citing the
 * template by reference; and for a repair nudge, the reply it repairs (a `model` segment naming its
 * `model.call.completed`) and the nudge, a second `framework` segment.
 */
export interface SummaryInstruction {
  readonly template: ImmutableRef;
  readonly text: string;
  readonly nudge?: { readonly reply: EventRef; readonly bytes: Uint8Array; readonly text: string };
}
/** The provider-neutral request parts `model` renders for the dialect, with any allowed-tools restriction. */
export type RequestParts = Pick<ModelRequest, "system" | "messages"> & {
  readonly tools: readonly ToolDeclaration[];
  readonly allowedTools?: readonly string[];
};
/** The stored assembly's format: the record, every segment in chunk order, and the restriction. */
export const ASSEMBLY_ARTIFACT = "heniochos/context/assembly@1";
export interface AssemblyArtifact {
  readonly v: typeof ASSEMBLY_ARTIFACT;
  readonly record: AssemblyRecord;
  readonly segments: readonly AssemblySegment[];
  readonly allowedTools?: readonly string[];
}
export interface Assembled {
  readonly parts: RequestParts;
  readonly chunks: readonly Chunk[];
  readonly record: AssemblyRecord;
  /** The stored assembly that `model.call.requested@2`'s `assembly` member references. */
  readonly artifact: { readonly bytes: Uint8Array; readonly ref: StructuralRef };
}

/** The assembler's one knob: no tier holds time unless it is on, and then only the step's recorded time. */
export const CONTEXT_KNOBS: KnobRegistration = Object.freeze({
  knobs: Object.freeze([
    {
      name: "stepTime",
      schema: { type: "boolean" },
      default: false,
      effect: [{ observable: "model-request" }],
      effectTest: "context.step-time",
    },
  ]) as unknown as readonly KnobSpec[],
  readers: Object.freeze({ stepTime: (c: JsonObject) => c.stepTime }),
  effectTests: Object.freeze(["context.step-time"]),
});

/** A chunk before it is sealed: its segment's fields and bytes, and its digest when already known. */
export interface Draft {
  readonly tier: Tier;
  readonly source: Source;
  readonly ref: EventRef | ImmutableRef;
  readonly trust: Trust;
  readonly role: Role;
  readonly bytes: Uint8Array;
  readonly chunk?: AssemblySegment["chunk"];
}
const encoder = new TextEncoder();
const decoder = new TextDecoder("utf-8", { fatal: false });
const TRUST: Readonly<Record<string, Trust>> = Object.freeze({
  principal: "endorsed",
  context: "endorsed",
  model: "unknown",
  compaction: "unknown",
  tool: "untrusted",
});

/** A structural chunk: the canonical bytes of its value, digested plainly, so it is identical across runs of one plan. */
function structural(
  tier: Tier,
  role: Role,
  ref: EventRef | ImmutableRef,
  value: unknown,
  source: Source = "plan",
): Result<Draft, Refusal> {
  const text = canonicalize(value);
  const sum = digest(value);
  if (!text.ok || !sum.ok) {
    return err(refuse("content_ref_invalid", "a structural chunk is plain JSON data"));
  }
  return ok({
    tier,
    source,
    ref,
    trust: "endorsed",
    role,
    bytes: encoder.encode(text.value),
    chunk: sum.value,
  });
}
const content = (
  tier: Tier,
  source: Source,
  ref: EventRef | ImmutableRef,
  trust: Trust,
  role: Role,
  text: string,
): Draft => ({ tier, source, ref, trust, role, bytes: encoder.encode(text) });

/** The stable tier (K2 T1): the surface's tool declarations in its order, the plan's system prompt, then framework text. */
export function renderStable(
  plan: StablePlan,
  surface: RecordedSurface,
): Result<readonly Draft[], Refusal> {
  const out: Draft[] = [];
  const texts: [Source, string][] = [
    ["plan", plan.system],
    ...plan.framework.map((t): [Source, string] => ["framework", t]),
  ];
  for (const d of surface.declarations) {
    const tool = structural("stable", "tools", surface.event, d);
    if (!tool.ok) {
      return tool;
    }
    out.push(tool.value);
  }
  for (const [source, text] of texts.filter(([, t]) => t.length > 0)) {
    const part = structural("stable", "system", plan.plan, text, source);
    if (!part.ok) {
      return part;
    }
    out.push(part.value);
  }
  return ok(out);
}

const READ_CODES = Object.freeze({
  missing: "content_missing",
  corrupt: "content_corrupt",
} as const);
/** Each blob's text in order, or the refusal of the first that does not read `ok`. */
async function readTexts(
  deps: Pick<PrepareDeps, "content">,
  refs: readonly ArtifactRef[],
  options: CallOptions,
): Promise<Result<readonly string[], Refusal>> {
  const out: string[] = [];
  for (const ref of refs) {
    const read = await deps.content(ref, options);
    if (read.state !== "ok") {
      const code =
        read.state === "missing" || read.state === "corrupt"
          ? READ_CODES[read.state]
          : "content_unavailable";
      return err(refuse(code, `a context-tier blob reads ${read.state}`));
    }
    out.push(decoder.decode(read.bytes));
  }
  return ok(out);
}

/** The skills index, metadata only (name, description and location); a skill's body loads on demand. */
const skillsText = (skills: readonly SkillIndexItem[]): string =>
  [
    "Skills (metadata only; a skill loads on demand):",
    ...skills.map((s) => `- ${s.name} (${s.id.namespace}/${s.id.name}): ${s.description}`),
  ].join("\n");
const hostText = (r: HostSnapshot): string =>
  [
    "Host:",
    `- workspace root: ${r.workspaceRoot}`,
    `- sandbox: ${r.sandbox}`,
    `- network: ${r.network}`,
    `- platform: ${r.platform}`,
    `- secret names: ${r.secretNames.join(", ") || "none"}`,
  ].join("\n");

/**
 * The context tier (K2 T2, REQ-KRN-533): each delivered instruction file in K5's order, in a block
 * tagged with its path, scope and digest; the skills index; the host snapshot. A file K5 excluded
 * is not rendered (its record is K5's).
 */
export async function renderContext(
  ctx: RunContext,
  role: Role,
  deps: Pick<PrepareDeps, "content">,
  options: CallOptions,
): Promise<Result<readonly Draft[], Refusal>> {
  const out: Draft[] = [];
  for (const entry of ctx.instructions?.items ?? []) {
    const { item } = entry;
    if (item.truncation.state !== "none") {
      continue;
    }
    const read = await readTexts(deps, [item.path, item.scope.base, item.content], options);
    if (!read.ok) {
      return read;
    }
    const [path, scope, text] = read.value;
    const attrs = [
      `path=${JSON.stringify(path)}`,
      `scope=${JSON.stringify(scope)}`,
      `actions=${JSON.stringify(item.scope.actions.join(","))}`,
      `digest=${JSON.stringify(item.version.digest)}`,
      `origin=${JSON.stringify(entry.origin)}`,
      `trust=${JSON.stringify(entry.integrity)}`,
    ].join(" ");
    const block = `<instructions ${attrs}>\n${text ?? ""}\n</instructions>`;
    out.push(content("context", "instructions", item.version, entry.integrity, role, block));
  }
  const skills = (ctx.skills ?? []).filter((s) => s.validity === "valid");
  if (skills.length > 0) {
    out.push(content("context", "instructions", ctx.at, "untrusted", role, skillsText(skills)));
  }
  if (ctx.host) {
    out.push(content("context", "runtime", ctx.at, "endorsed", role, hostText(ctx.host)));
  }
  return ok(out);
}

/**
 * The surface the stable tier renders: the one a `refresh_prefix` of the stable tier bound since the
 * prior request; else the one the prior request's stable tool chunks name (a later refresh of another
 * tier leaves it); else the run's first.
 */
function boundSurface(input: AssemblyInput): RecordedSurface | undefined {
  const { prefix } = input.view;
  const prior = input.prior;
  const isRefreshed =
    prefix?.tiers.includes("stable") === true && (!prior || prefix.epoch > prior.record.epoch);
  if (isRefreshed) {
    const binding = (prefix.binding as ImmutableRef | undefined)?.digest;
    return input.surfaces.findLast((s) => s.surface === binding);
  }
  const named = prior
    ? tierChunks(prior, "stable").find((c) => c.segment.role === "tools")
    : undefined;
  const seq = (named?.segment.ref as EventRef | undefined)?.seq;
  return input.surfaces.find((s) => s.event.seq === seq) ?? input.surfaces[0];
}
/** The surface the stable tier renders, the tool chunks appended since, and the allowed-tools restriction (K2 T5). */
function toolPlan(
  input: AssemblyInput,
  layout: DialectLayout,
): Result<
  {
    readonly bound: RecordedSurface;
    readonly appended: readonly Draft[];
    readonly allowed?: readonly string[];
  },
  Refusal
> {
  const bound = boundSurface(input);
  if (!bound) {
    return err(refuse("surface_unbound", "no recorded surface is the stable tier's"));
  }
  const later = input.surfaces.filter((s) => s.event.seq > bound.event.seq);
  const last = later.at(-1);
  if (!last) {
    return ok({ bound, appended: [] });
  }
  if (!layout.toolAppend) {
    return err(
      refuse("tool_change_unrecorded", "this dialect needs a recorded `refresh_prefix` edit"),
    );
  }
  const declared = bound.declarations.map((d) => d.surfaceName);
  const appended: Draft[] = [];
  for (const s of later) {
    for (const d of s.declarations.filter((x) => !declared.includes(x.surfaceName))) {
      const tool = structural("history", "tools", s.event, d);
      if (!tool.ok) {
        return tool;
      }
      declared.push(d.surfaceName);
      appended.push(tool.value);
    }
  }
  const current = last.declarations.map((d) => d.surfaceName);
  const removed = declared.some((n) => !current.includes(n));
  return ok({
    bound,
    appended,
    ...(removed ? { allowed: declared.filter((n) => current.includes(n)) } : {}),
  });
}

/** History (K2 T4): each live item's recorded bytes, with any appended tool declarations at their recorded positions. */
async function renderHistory(
  input: AssemblyInput,
  appended: readonly Draft[],
  deps: PrepareDeps,
  options: CallOptions,
): Promise<Result<readonly Draft[], Refusal>> {
  const prepared = await prepareHistory(input.view, deps, options);
  if (!prepared.ok) {
    return prepared;
  }
  if (prepared.value.edits.length > 0) {
    return err(refuse("edits_pending", "commit `prepareHistory`'s edits and re-fold first"));
  }
  const shown = input.excludeStateBlock
    ? prepared.value.items.filter((r) => r.item.compaction !== "state")
    : prepared.value.items;
  const items = shown.map((r): Draft => {
    const answer = r.ref.digestDomain === "structural@1";
    // A typed answer has no blob: its chunk is the prior request's for the same item and bytes, else the
    // capture `seal` makes. It can echo a call's arguments, which are the model's: its trust is the
    // model's (ADR-310).
    const chunk = answer
      ? input.prior?.chunks.find(
          (c) =>
            c.segment.tier === "history" &&
            (c.segment.ref as EventRef).seq === r.item.item.event.seq &&
            sameBytes(c.bytes, r.bytes),
        )?.segment.chunk
      : r.ref.digest;
    return {
      tier: "history",
      source: r.item.source,
      ref: r.item.item.event,
      trust: answer ? "unknown" : (TRUST[r.item.source] ?? "unknown"),
      role: r.item.role,
      bytes: r.bytes,
      ...(chunk ? { chunk } : {}),
    };
  });
  const seqOf = (d: Draft) => (d.ref as EventRef).seq;
  // Items keep the view's order, so a compaction head stands where its span was (ADR-251); each
  // appended tool lands after every other item recorded before its surface.
  const out: Draft[] = [];
  let next = 0;
  for (const d of items) {
    while (
      d.source !== "compaction" &&
      next < appended.length &&
      seqOf(appended[next] as Draft) < seqOf(d)
    ) {
      out.push(appended[next] as Draft);
      next += 1;
    }
    out.push(d);
  }
  return ok([...out, ...appended.slice(next)]);
}

/** At most `max` bytes of `bytes`, cut back to a character boundary so no partial one decodes. */
function previewOf(bytes: Uint8Array, max: number): string {
  let end = Math.min(max, bytes.length);
  while (end < bytes.length && end > 0 && ((bytes[end] ?? 0) & 0xc0) === 0x80) {
    end -= 1;
  }
  return decoder.decode(bytes.subarray(0, end));
}
/**
 * The `metadata_only` descriptor (K2 §3.4): every live history span with its handle (or its item
 * when none is bound), kind, size and a preview of at most `previewBytes` bytes, never its content.
 */
function descriptorText(items: readonly RenderedItem[], previewBytes: number): string {
  const lines = items.map((r) => {
    const { item } = r.item;
    const label = r.item.handle ?? `item ${item.event.seq}.${item.item}`;
    const preview = JSON.stringify(previewOf(r.bytes, previewBytes));
    const kind = `${r.item.source} ${r.item.role}`;
    return `- ${label}: ${kind}, ${r.bytes.length} bytes; preview ${preview}`;
  });
  return [`History (metadata only; ${items.length} spans):`, ...lines].join("\n");
}
/**
 * The history tier of a view other than `full`: the appended tool declarations, then the prompt,
 * the descriptor or the span.
 */
async function renderView(
  need: Exclude<ContextNeed, { readonly view: "full" }>,
  input: AssemblyInput,
  appended: readonly Draft[],
  deps: PrepareDeps,
  options: CallOptions,
): Promise<Result<readonly Draft[], Refusal>> {
  const at = input.step.event;
  if (need.view === "fresh") {
    const prompt = await readTexts(deps, [need.prompt], options);
    return prompt.ok
      ? ok([
          ...appended,
          content("history", "context", at, "unknown", "user", prompt.value.join("")),
        ])
      : prompt;
  }
  if (need.view === "summarize") {
    const history = await renderHistory(input, [], deps, options);
    if (!history.ok) {
      return history;
    }
    // The span by position in the view: from the first item `from` recorded through the last item
    // `through` recorded. A later compaction's span starts at the earlier head, whose items carry the
    // earlier record's seq, after the kept tail's (ADR-254), so a seq range would miss it.
    const { from, through } = need.span;
    const isOf = (d: Draft, e: EventRef) => (d.ref as EventRef).seq === e.seq;
    const start = history.value.findIndex((d) => isOf(d, from));
    const end = history.value.findLastIndex((d) => isOf(d, through));
    const span = start >= 0 && end >= start ? history.value.slice(start, end + 1) : [];
    if (span.length === 0) {
      return err(refuse("span_unknown", "the span covers no live history item"));
    }
    const tail = instructionOf(input.summary);
    return tail.ok ? ok([...span, ...tail.value]) : tail;
  }
  const prepared = await prepareHistory(input.view, deps, options);
  if (!prepared.ok) {
    return prepared;
  }
  if (prepared.value.edits.length > 0) {
    return err(refuse("edits_pending", "commit `prepareHistory`'s edits and re-fold first"));
  }
  const text = descriptorText(prepared.value.items, need.previewBytes);
  return ok([...appended, content("history", "context", at, "untrusted", "user", text)]);
}

/** The summariser's instruction drafts after the span: the template, then any reply and its nudge. */
function instructionOf(s: SummaryInstruction | undefined): Result<readonly Draft[], Refusal> {
  if (!s) {
    return ok([]);
  }
  const template = structural("history", "user", s.template, s.text, "framework");
  if (!template.ok || !s.nudge) {
    return template.ok ? ok([template.value]) : template;
  }
  const reply = {
    ...content("history", "model", s.nudge.reply, "unknown", "assistant", ""),
    bytes: s.nudge.bytes,
  };
  const nudge = structural("history", "user", s.template, s.nudge.text, "framework");
  return nudge.ok ? ok([template.value, reply, nudge.value]) : nudge;
}

/** The volatile notices (K2 T6, T7): the providers' notices, then the step's recorded time when the knob is on. */
function renderNotices(
  config: AssemblerConfig,
  input: AssemblyInput,
): { readonly drafts: readonly Draft[]; readonly notices: AssemblyRecord["notices"] } {
  const rendered = (config.notices ?? []).flatMap((p) => {
    const n = p.render(input.view, input.step);
    return n ? [{ provider: p.id, ...n }] : [];
  });
  if (config.stepTime === true) {
    rendered.push({
      provider: config.instance,
      key: "step-time",
      text: `Step time: ${input.step.at}`,
    });
  }
  return {
    drafts: rendered.map((n) =>
      content("volatile", "notice", input.step.event, "endorsed", "user", n.text),
    ),
    // A provider's id is its component instance id, as the record names it.
    notices: rendered.map((n) => ({
      provider: n.provider as AssemblyRecord["notices"][number]["provider"],
      key: n.key,
    })),
  };
}

/** One tier's chunks: each draft's own digest when known, else the keyed digest its capture returns. */
async function seal(
  drafts: readonly Draft[],
  deps: AssemblerDeps,
  options: CallOptions,
): Promise<Result<readonly Chunk[], Refusal>> {
  const out: Chunk[] = [];
  for (const d of drafts) {
    let chunk = d.chunk;
    if (chunk === undefined) {
      const input = { bytes: d.bytes, mediaType: "text/plain", class: "content" } as const;
      const captured = await deps.capture(input, options);
      if (!captured.ok) {
        return captured;
      }
      if (captured.value.ref.digestDomain !== "keyed-content@1") {
        return err(refuse("content_ref_invalid", "a content chunk is captured content"));
      }
      chunk = captured.value.ref.digest;
    }
    const isStructural = d.source === "plan" || d.source === "framework";
    const segment = {
      tier: d.tier,
      source: d.source,
      ref: d.ref,
      class: isStructural ? "structural" : "content",
      trust: d.trust,
      role: d.role,
      chunk,
      tokens: { value: deps.counter.count(d.bytes), method: deps.counter.method },
    } as AssemblySegment;
    out.push({ segment, bytes: d.bytes });
  }
  return ok(out);
}

const sameBytes = (a: Uint8Array, b: Uint8Array): boolean =>
  a.length === b.length && a.every((x, i) => x === b[i]);
/** A recorded request's chunks of one tier. */
export const tierChunks = (r: RecordedRequest, tier: Tier): readonly Chunk[] =>
  r.chunks.slice(
    r.record.tiers[tier].first,
    r.record.tiers[tier].first + r.record.tiers[tier].chunks,
  );
/** A request's non-volatile chunk digests: what the prefix rule compares (REQ-KRN-503). */
export const prefixOf = (r: Pick<RecordedRequest, "chunks" | "record">): readonly string[] =>
  r.chunks.slice(0, r.record.boundaries.history).map((c) => c.segment.chunk);
export const isPrefix = (a: readonly string[], b: readonly string[]): boolean =>
  a.length <= b.length && a.every((x, i) => x === b[i]);

interface TierDrafts {
  readonly drafts: readonly Draft[];
  /** Set when the prior request's chunks were kept: whether the check's re-render disagreed. */
  readonly reused?: { readonly mismatch: boolean };
}
/** One tier: the prior request's chunks by reference unless that tier was refreshed since, re-rendered only to check. */
async function reuseOrRender(
  name: "stable" | "context",
  input: AssemblyInput,
  render: () => Promise<Result<readonly Draft[], Refusal>>,
): Promise<Result<TierDrafts, Refusal>> {
  const { prior, view } = input;
  const rendered = await render();
  if (!rendered.ok) {
    return rendered;
  }
  const isRefreshed =
    prior !== undefined &&
    view.prefix !== null &&
    view.prefix.epoch > prior.record.epoch &&
    view.prefix.tiers.includes(name);
  // A prior that rendered no context tier (a summariser request) has none to lend.
  const isLacking = name === "context" && prior?.record.need === "summarize";
  if (!prior || isRefreshed || isLacking) {
    return ok({ drafts: rendered.value });
  }
  const kept = tierChunks(prior, name);
  const fresh = rendered.value;
  const isMismatch =
    kept.length !== fresh.length ||
    kept.some((c, i) => !sameBytes(c.bytes, fresh[i]?.bytes ?? new Uint8Array()));
  return ok({
    drafts: kept.map((c) => ({ ...c.segment, bytes: c.bytes })),
    reused: { mismatch: isMismatch },
  });
}
/** The prefix reuse a request records (REQ-KRN-507): the request it reused, how many chunks, and the check's verdict. */
function reuseOf(
  prior: RecordedRequest | undefined,
  tiers: readonly TierDrafts[],
): AssemblyRecord["prefixReuse"] {
  const reused = tiers.filter((t) => t.reused !== undefined);
  if (!prior || reused.length === 0) {
    return undefined;
  }
  return {
    from: prior.from,
    chunks: reused.reduce((n, t) => n + t.drafts.length, 0),
    renderMismatch: reused.some((t) => t.reused?.mismatch === true),
  };
}

const range = (first: number, chunks: readonly Chunk[], method: TokenCount["method"]) => ({
  first,
  chunks: chunks.length,
  tokens: { value: chunks.reduce((n, c) => n + c.segment.tokens.value, 0), method },
});

/** The assembly record (REQ-KRN-504, -505): tier ranges, the three tier-end boundaries and the lookback guard, tokens by source. */
function buildRecord(
  config: AssemblerConfig,
  input: AssemblyInput,
  tiers: Readonly<Record<Tier, readonly Chunk[]>>,
  extra: {
    readonly notices: AssemblyRecord["notices"];
    readonly prefixReuse: AssemblyRecord["prefixReuse"] | undefined;
  },
  counter: ChunkCounter,
): AssemblyRecord {
  const { stable, context, history, volatile } = tiers;
  const b1 = stable.length;
  const b2 = b1 + context.length;
  const b3 = b2 + history.length;
  const prior = input.prior?.record;
  const lookback = config.layout.lookback;
  const need = input.need?.view ?? "full";
  const guarded =
    lookback !== undefined &&
    need === "full" &&
    prior?.need === "full" &&
    prior.epoch === input.view.epoch &&
    b3 - prior.boundaries.history > lookback - 1;
  const all = [...stable, ...context, ...history, ...volatile];
  const bySource: Record<string, TokenCount> = {};
  for (const c of all) {
    const n = bySource[c.segment.source]?.value ?? 0;
    bySource[c.segment.source] = { value: n + c.segment.tokens.value, method: counter.method };
  }
  const total = all.reduce((n, c) => n + c.segment.tokens.value, 0);
  return {
    assembler: config.assembler,
    need,
    epoch: input.view.epoch,
    tiers: {
      stable: range(0, stable, counter.method),
      context: range(b1, context, counter.method),
      history: range(b2, history, counter.method),
      volatile: range(b3, volatile, counter.method),
    },
    boundaries: {
      stable: b1,
      context: b2,
      history: b3,
      ...(guarded ? { lookbackGuard: prior.boundaries.history } : {}),
    },
    bySource,
    notices: extra.notices,
    ...(extra.prefixReuse ? { prefixReuse: extra.prefixReuse } : {}),
    window: input.window,
    estimate: { inputTokens: total, method: counter.method, errorBound: counter.errorBound },
  } as AssemblyRecord;
}

const messageRole = (role: Role): "user" | "assistant" => (role === "assistant" ? role : "user");
type Part = RequestParts["messages"][number]["content"][number];
/** The stored response's form (`model`'s builder; ADR-310): the assistant turn in `ModelRequest`'s parts. */
const RESPONSE_FORM = "heniochos/model/response@1";
const isJsonObject = (text: string): boolean => {
  try {
    const v: unknown = JSON.parse(text);
    return typeof v === "object" && v !== null && !Array.isArray(v);
  } catch {
    // Not JSON: a malformed call's arguments.
    return false;
  }
};
/**
 * A model chunk's turn when its bytes hold a stored response, else undefined (any other bytes render as
 * text). A malformed call replays with empty arguments, its typed error answering it; a reasoning block
 * without its continuation (redacted, or none recorded) is not replayed (ADR-310).
 */
function turnOf(text: string): readonly Part[] | undefined {
  if (!text.startsWith("{")) {
    return undefined;
  }
  let stored: { readonly v?: unknown; readonly role?: unknown; readonly content?: unknown };
  try {
    stored = JSON.parse(text) as typeof stored;
  } catch {
    // Not a stored response: the chunk renders as text.
    return undefined;
  }
  if (stored.v !== RESPONSE_FORM || stored.role !== "assistant" || !Array.isArray(stored.content)) {
    return undefined;
  }
  return (stored.content as readonly Part[]).flatMap((p): Part[] => {
    if (p.type === "tool_call") {
      return [isJsonObject(p.argumentsJson) ? p : { ...p, argumentsJson: "{}" }];
    }
    if (p.type === "reasoning") {
      return p.block.visibility !== "redacted" && p.block.continuation ? [p] : [];
    }
    return p.type === "text" && p.text.length > 0 ? [p] : [];
  });
}
/**
 * The request parts a chunk list renders (and rebuilds) as, from each chunk's bytes and segment alone:
 * tool declarations from every `tools` chunk; the stable tier's system text, then a hierarchical context
 * tier's; a leading message for a user-placed context tier; one message per history chunk; one
 * trailing user message of notices. A model chunk holding a stored response renders as that turn's
 * parts, and each `tool` chunk after it as a `tool_result` on the turn's next unanswered call, in one
 * `tool` message, `isError` for a typed answer (a `context` chunk). A `tool` chunk that answers no call
 * renders as the user's text, never as a tool message; any other chunk closes the turn (ADR-310).
 */
export function requestParts(
  chunks: readonly Chunk[],
  allowedTools?: readonly string[],
): Result<RequestParts, Refusal> {
  const system: RequestParts["system"][number][] = [];
  const tools: ToolDeclaration[] = [];
  const leading: { type: "text"; text: string }[] = [];
  const trailing: { type: "text"; text: string }[] = [];
  const history: RequestParts["messages"][number][] = [];
  // The open turn's unanswered calls, in order, and its tool message while answers follow.
  let open: string[] = [];
  let answers: Part[] | undefined;
  for (const { segment, bytes } of chunks) {
    let value: unknown = decoder.decode(bytes);
    if (segment.class === "structural") {
      try {
        value = JSON.parse(value as string) as unknown;
      } catch {
        // A structural chunk is canonical JSON; anything else is not a recorded chunk.
        return err(refuse("request_unreadable", "a structural chunk does not parse"));
      }
    }
    if (segment.role === "tools") {
      tools.push(value as ToolDeclaration);
      continue;
    }
    const part = { type: "text" as const, text: String(value) };
    if (segment.tier === "volatile") {
      trailing.push(part);
    } else if (segment.tier !== "history") {
      (segment.role === "system" ? system : leading).push(part);
    } else if (segment.role === "tool" && open.length > 0) {
      const result: Part = {
        type: "tool_result",
        call: open.shift() as string,
        content: [part],
        isError: segment.source === "context",
      };
      if (answers) {
        answers.push(result);
      } else {
        answers = [result];
        history.push({ role: "tool", content: answers });
      }
    } else {
      const turn = segment.source === "model" ? turnOf(part.text) : undefined;
      open = (turn ?? []).flatMap((p) => (p.type === "tool_call" ? [p.call] : []));
      answers = undefined;
      history.push({
        role: turn ? "assistant" : messageRole(segment.role),
        content: turn ?? [part],
      });
    }
  }
  const messages = [
    ...(leading.length > 0 ? [{ role: "user" as const, content: leading }] : []),
    ...history,
    ...(trailing.length > 0 ? [{ role: "user" as const, content: trailing }] : []),
  ];
  return ok({ system, messages, tools, ...(allowedTools ? { allowedTools } : {}) });
}

const VIEWS: readonly string[] = ["full", "fresh", "metadata_only", "summarize"];
/**
 * The context tier's placement (K2 T2): a second system block on a hierarchical dialect, else a
 * leading user message.
 */
export const roleOf = (layout: DialectLayout): Role =>
  layout.systemBlocks === "hierarchical" ? "system" : "user";

/**
 * Assembles one request (K2 §3.3) for `input.need` (default `full`). The stable and context tiers
 * come from `input.prior` by reference when it can be reused (no `refresh_prefix` of that tier
 * since), each re-rendered only to check, a mismatch recorded as `prefixReuse.renderMismatch`
 * without changing the bytes sent. A `summarize` request has no context tier and no notices, and an
 * empty allowed-tools restriction disables its tools. Refused: a view outside `ContextNeed`
 * (`feature_unavailable`), pending placeholder edits (`edits_pending`), a `summarize` span with no
 * live item (`span_unknown`), a tool-set change this dialect cannot append with no refresh recorded
 * (`tool_change_unrecorded`), and a `full` request whose non-volatile chunks do not extend a prior
 * `full` one's within one epoch (`prefix_unstable`).
 */
export async function assemble(
  config: AssemblerConfig,
  deps: AssemblerDeps,
  input: AssemblyInput,
  options: CallOptions = {},
): Promise<Result<Assembled, Refusal>> {
  const need: ContextNeed = input.need ?? { view: "full" };
  if (!VIEWS.includes(need.view)) {
    return err(refuse("feature_unavailable", "the view is not one of `ContextNeed`'s"));
  }
  const tools = toolPlan(input, config.layout);
  if (!tools.ok) {
    return tools;
  }
  const isSummary = need.view === "summarize";
  const stable = await reuseOrRender("stable", input, () =>
    Promise.resolve(renderStable(input.stable, tools.value.bound)),
  );
  if (!stable.ok) {
    return stable;
  }
  const context = isSummary
    ? ok({ drafts: [] })
    : await reuseOrRender("context", input, () =>
        renderContext(input.context, roleOf(config.layout), deps, options),
      );
  if (!context.ok) {
    return context;
  }
  const history =
    need.view === "full"
      ? await renderHistory(input, tools.value.appended, deps, options)
      : await renderView(need, input, tools.value.appended, deps, options);
  if (!history.ok) {
    return history;
  }
  const notices = isSummary ? { drafts: [], notices: [] } : renderNotices(config, input);

  const tiers: Record<Tier, readonly Chunk[]> = {
    stable: [],
    context: [],
    history: [],
    volatile: [],
  };
  const drafts: [Tier, readonly Draft[]][] = [
    ["stable", stable.value.drafts],
    ["context", context.value.drafts],
    ["history", history.value],
    ["volatile", notices.drafts],
  ];
  for (const [name, list] of drafts) {
    const sealed = await seal(list, deps, options);
    if (!sealed.ok) {
      return sealed;
    }
    tiers[name] = sealed.value;
  }
  const prefixReuse = reuseOf(input.prior, [stable.value, context.value]);
  const record = buildRecord(
    config,
    input,
    tiers,
    { notices: notices.notices, prefixReuse },
    deps.counter,
  );
  const chunks = [...tiers.stable, ...tiers.context, ...tiers.history, ...tiers.volatile];

  const prior = input.prior;
  const isUnstable =
    need.view === "full" &&
    prior?.record.need === "full" &&
    prior.record.epoch === input.view.epoch &&
    !isPrefix(prefixOf(prior), prefixOf({ chunks, record }));
  if (isUnstable) {
    return err(
      refuse("prefix_unstable", "within an epoch a request extends the last one's chunks"),
    );
  }
  return finish(chunks, record, isSummary ? [] : tools.value.allowed);
}

function finish(
  chunks: readonly Chunk[],
  record: AssemblyRecord,
  allowedTools: readonly string[] | undefined,
): Result<Assembled, Refusal> {
  const artifact: AssemblyArtifact = {
    v: ASSEMBLY_ARTIFACT,
    record,
    segments: chunks.map((c) => c.segment),
    ...(allowedTools ? { allowedTools } : {}),
  };
  const text = canonicalize(artifact);
  const sum = digest(artifact);
  const parts = requestParts(chunks, allowedTools);
  if (!text.ok || !sum.ok) {
    return err(refuse("content_ref_invalid", "an assembly record is plain JSON data"));
  }
  if (!parts.ok) {
    return parts;
  }
  const bytes = encoder.encode(text.value);
  const ref = {
    digest: sum.value,
    digestDomain: "structural@1",
    byteLength: bytes.length,
  } as StructuralRef;
  return ok({ parts: parts.value, chunks, record, artifact: { bytes, ref } });
}
