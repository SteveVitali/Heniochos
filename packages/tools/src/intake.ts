/**
 * The intake pipeline (REQ-KRN-410 to -415, REQ-POS-104, -304, -507, REQ-SCOPE-306; SD-136; ADR-235;
 * K3 §4.3–§4.5, §4.12). Every proposed call, model-issued or tool-initiated, passes the same fixed
 * stages: the truncation check, name resolution, parse, validation, schema-guided repair only after a
 * failure, the strict re-validation, then derivation. A call that validates keeps its arguments
 * unchanged. A call that fails is a typed rejection answered on its own provider call id, with its
 * model-visible text, and never reaches a decision, a gate or an executor: it carries no proposal.
 * Requirements, the effect class, the classification and the approval preview are derived from the
 * arguments as repaired, after the strict stage, and no tool metadata adds to them.
 */
import type { ContentRef, JsonObject, JsonSchema, JsonValue } from "@heniochos/contracts";
import type { CapabilityRequirement } from "@heniochos/contracts/authority";
import type {
  ArgError,
  CallConcurrency,
  CallOutcome,
  CallRejection,
  ToolsCallRejectedBody,
} from "@heniochos/contracts/harness";
import type { ModelEvent, StopReason } from "@heniochos/contracts/model";
import type { EffectClass, EventDraft } from "@heniochos/contracts/run";
import { classifyConcurrency } from "./concurrency.js";
import type { RegisteredTool, ToolRegistry } from "./definition.js";
import { type CallClass, classifyCall } from "./effect.js";
import { callRejectedDraft } from "./kinds.js";
import { DEFAULT_REPAIRS, editDistance, schemaRepair, syntaxRepair } from "./repair.js";
import { requirementsFor } from "./requirements.js";
import type { ToolSurface } from "./surface.js";
import { type Validators, argErrors, validators } from "./validate.js";

/** A proposed call as the model part emits it (`ModelEvent` `tool_call`). */
export type ProposedCall = Extract<ModelEvent, { type: "tool_call" }>;
export type RejectedOutcome = Extract<CallOutcome, { kind: "rejected" }>;
/** The default bound on tool-initiated nesting: a call five tools deep is the last admitted (ADR-235). */
export const NESTING_LIMIT = 5;

/** What a human approves: the authoritative arguments in full, never a truncation, with the repairs listed (K3 §4.8 rule 7). */
export interface ApprovalPreview {
  readonly tool: string;
  readonly version: string;
  readonly surfaceName: string;
  readonly args: JsonObject;
  readonly repairs: readonly string[];
  readonly effectClass: EffectClass;
  readonly requirements: readonly CapabilityRequirement[];
}
/** Where a call came from: the model, or a tool that initiated it under a parent call. */
interface CallOrigin {
  readonly call: string;
  readonly surfaceName: string;
  readonly model: string;
  readonly profile?: string;
  readonly origin: "model" | "nested";
  readonly parent?: string;
  readonly depth: number;
}
/** A call that passed intake: everything the decision and the executor take, derived after the strict stage. */
export interface PreparedValid extends CallOrigin {
  readonly valid: true;
  readonly tool: RegisteredTool;
  readonly args: JsonObject;
  /** Every applied repair, name to model, in stage order (REQ-KRN-411, REQ-POS-104). */
  readonly repairs: readonly string[];
  readonly effect: CallClass;
  readonly requirements: readonly CapabilityRequirement[];
  readonly concurrency: CallConcurrency;
  readonly timeoutMs: number;
  readonly preview: ApprovalPreview;
  /** The recorded `validation`-purpose model call, when model repair ran. */
  readonly modelRepair?: string;
}
/** A call that failed intake: its typed rejection, the repairs tried, and the text answered on its call id. */
export interface PreparedRejected extends CallOrigin {
  readonly valid: false;
  readonly tool?: string;
  readonly outcome: RejectedOutcome;
  readonly repairsTried: readonly string[];
  readonly nearest: readonly string[];
  readonly text: string;
}
export type PreparedCall = PreparedValid | PreparedRejected;

/** What the opt-in model repair is asked: a `validation`-purpose model call over the failing value. */
export interface ModelRepairRequest {
  readonly purpose: "validation";
  readonly tool: string;
  readonly schema: JsonSchema;
  readonly value: JsonValue;
  readonly errors: readonly ArgError[];
}
/** The model repair seam: the repaired value with the recorded model call's id, or undefined when it has none. */
export type ModelRepair = (
  request: ModelRepairRequest,
) => Promise<{ readonly value: JsonValue; readonly call: string } | undefined>;

export interface IntakeContext {
  readonly registry: ToolRegistry;
  readonly surface: Pick<ToolSurface, "nameMap">;
  /** The proposing model's id, recorded with every repair. */
  readonly model: string;
  /** The resolved profile, the unit repairs are counted by (REQ-POS-104). */
  readonly profile?: string;
  /** The run's enabled rules, each removable; default every rule but the model repair. */
  readonly rules?: readonly string[];
  /** The step's stop reason: at `max_tokens` every call is `truncated_arguments`. */
  readonly stop?: StopReason;
  /** Opt-in model repair; it runs only when bound and enabled for the run and the tool. */
  readonly modelRepair?: ModelRepair;
}

const LABEL = /^\S{1,256}$/u;
const isRecord = (v: unknown): v is JsonObject =>
  typeof v === "object" && v !== null && !Array.isArray(v);
const quote = (s: string) => `\`${s.slice(0, 128)}\``;

/** The model-visible answer to a rejection: one template per code, naming the tool and at most five errors, never a generic retry string. */
export function rejectionText(
  name: string,
  rejection: CallRejection,
  errors: readonly ArgError[],
  nearest: readonly string[] = [],
): string {
  switch (rejection) {
    case "truncated_arguments":
      return "your response hit the output limit before this call was complete; re-issue it with shorter arguments";
    case "unknown_tool": {
      const hint = nearest.length > 0 ? `; did you mean ${nearest.map(quote).join(", ")}?` : "";
      return `no tool ${quote(name)}${hint}`;
    }
    case "unparseable":
      return `${quote(name)} rejected: the arguments are not one JSON object`;
    case "invalid_arguments": {
      const each = errors.map((e) =>
        e.received === "missing"
          ? `${quote(e.pointer || "/")} is required`
          : `${quote(e.pointer || "/")} expected ${e.expected}, received ${e.received}`,
      );
      return `${quote(name)} rejected: ${each.join("; ")}.`;
    }
  }
}

/** The surface's tools by surface name, with their registry entries. */
const surfaceTools = (ctx: IntakeContext) =>
  Object.entries(ctx.surface.nameMap).flatMap(([surfaceName, id]) => {
    const tool = ctx.registry.tools.find((t) => t.definition.id === id);
    return tool ? [{ surfaceName, tool }] : [];
  });
/**
 * The proposed name resolved (REQ-KRN-412): exactly, or by the enabled name rules only when exactly
 * one tool matches under case-folding (N1), the MCP prefix a model dropped (N2) or a declared alias
 * (N3). Otherwise no tool, with up to five nearest surface names.
 */
export function resolveName(
  name: string,
  ctx: IntakeContext,
): {
  readonly tool?: RegisteredTool;
  readonly surfaceName: string;
  readonly applied: readonly string[];
  readonly nearest: readonly string[];
} {
  const tools = surfaceTools(ctx);
  const exact = tools.find((t) => t.surfaceName === name);
  if (exact) {
    return { tool: exact.tool, surfaceName: name, applied: [], nearest: [] };
  }
  const rules = ctx.rules ?? DEFAULT_REPAIRS;
  const matchers: [string, (t: (typeof tools)[number]) => boolean][] = [
    ["case-fold@1", (t) => t.surfaceName.toLowerCase() === name.toLowerCase()],
    [
      "dialect-prefix@1",
      (t) =>
        t.tool.definition.provenance.kind === "mcp" &&
        t.tool.definition.provenance.toolName === name,
    ],
    ["alias@1", (t) => t.tool.definition.validation.aliases?.includes(name) === true],
  ];
  const hits = new Map<string, { surfaceName: string; tool: RegisteredTool; rule: string }>();
  for (const [rule, matches] of matchers.filter(([r]) => rules.includes(r))) {
    for (const t of tools.filter(matches)) {
      hits.set(t.tool.definition.id, hits.get(t.tool.definition.id) ?? { ...t, rule });
    }
  }
  const [only, ...more] = [...hits.values()];
  if (only !== undefined && more.length === 0) {
    return { tool: only.tool, surfaceName: only.surfaceName, applied: [only.rule], nearest: [] };
  }
  const distance = (n: string) => editDistance(n.toLowerCase(), name.toLowerCase());
  const nearest = tools
    .map((t) => t.surfaceName)
    .sort((a, b) => distance(a) - distance(b) || (a < b ? -1 : 1))
    .slice(0, 5);
  return { surfaceName: name, applied: [], nearest };
}

function rejected(
  origin: CallOrigin,
  rejection: CallRejection,
  detail: {
    readonly errors?: readonly ArgError[];
    readonly tried?: readonly string[];
    readonly tool?: string;
    readonly nearest?: readonly string[];
  } = {},
): PreparedRejected {
  const errors = detail.errors ?? [];
  const outcome = {
    kind: "rejected",
    ...(detail.tool === undefined ? {} : { tool: detail.tool }),
    rejection,
    errors,
  } as RejectedOutcome;
  return Object.freeze({
    ...origin,
    valid: false,
    ...(detail.tool === undefined ? {} : { tool: detail.tool }),
    outcome,
    repairsTried: detail.tried ?? [],
    nearest: detail.nearest ?? [],
    text: rejectionText(origin.surfaceName, rejection, errors, detail.nearest),
  });
}

type Validated =
  | {
      readonly ok: true;
      readonly args: JsonValue;
      readonly applied: readonly string[];
      readonly modelCall?: string;
    }
  | {
      readonly ok: false;
      readonly rejection: "unparseable" | "invalid_arguments";
      readonly errors: readonly ArgError[];
      readonly applied: readonly string[];
    };
/** The model repair's answer, or undefined when it has none or fails: a failed repair keeps the value for the strict stage. */
async function askModel(repair: ModelRepair, request: ModelRepairRequest) {
  try {
    return await repair(request);
  } catch {
    // The repair is an optional aid; its failure leaves the strict stage to reject the call.
    return undefined;
  }
}
/** The value after parse (with syntactic repair only for unparseable text), validation, schema-guided repair and, opt-in, model repair. */
async function validated(
  call: ProposedCall,
  tool: RegisteredTool,
  enabled: readonly string[],
  ctx: IntakeContext & { readonly compile: Validators },
): Promise<Validated> {
  const compile = ctx.compile;
  const isMalformed = "malformed" in call.parsed;
  const parsed = isMalformed ? syntaxRepair(call.argumentsJson, enabled) : undefined;
  const value: JsonValue | undefined = isMalformed ? parsed?.value : (call.parsed as JsonObject);
  const applied = [...(parsed?.applied ?? [])];
  if (value === undefined) {
    const errors = [{ pointer: "", expected: "object", received: "text" }];
    return { ok: false, rejection: "unparseable", errors, applied };
  }
  const schema = tool.definition.model.input.schema;
  if (argErrors(schema, value, compile).length === 0) {
    return { ok: true, args: value, applied };
  }
  const repaired = schemaRepair(schema, value, enabled, compile);
  applied.push(...repaired.applied);
  let args = repaired.value;
  let errors = argErrors(schema, args, compile);
  let modelCall: string | undefined;
  if (errors.length > 0 && ctx.modelRepair && enabled.includes("model-repair@1")) {
    const request = {
      purpose: "validation",
      tool: tool.definition.id,
      schema,
      value: args,
      errors,
    } as const;
    const fixed = await askModel(ctx.modelRepair, request);
    if (fixed !== undefined) {
      applied.push("model-repair@1");
      args = fixed.value;
      modelCall = fixed.call;
      errors = argErrors(schema, args, compile);
    }
  }
  // The strict stage: the repaired value against the same canonical schema, whatever the provider did.
  if (errors.length > 0) {
    return { ok: false, rejection: "invalid_arguments", errors, applied };
  }
  return { ok: true, args, applied, ...(modelCall === undefined ? {} : { modelCall }) };
}

/** One call through every stage, in order; `origin` names where it came from. */
async function intakeCall(
  call: ProposedCall,
  ctx: IntakeContext & { readonly compile: Validators },
  origin: CallOrigin,
): Promise<PreparedCall> {
  if (ctx.stop === "max_tokens") {
    return rejected(origin, "truncated_arguments");
  }
  const name = resolveName(call.name, ctx);
  const tool = name.tool;
  const at = { ...origin, surfaceName: name.surfaceName };
  if (tool === undefined) {
    const errors = [{ pointer: "", expected: "tool", received: "unknown" }];
    return rejected(at, "unknown_tool", { errors, nearest: name.nearest });
  }
  const id = tool.definition.id;
  const run = ctx.rules ?? DEFAULT_REPAIRS;
  const enabled = tool.definition.validation.repairs.filter((r) => run.includes(r));
  const v = await validated(call, tool, enabled, ctx);
  const tried = [...name.applied, ...v.applied];
  if (!v.ok) {
    return rejected(at, v.rejection, { errors: v.errors, tried, tool: id });
  }
  const args = v.args as JsonObject;
  const requirements = requirementsFor(tool, args);
  if (!requirements.ok || !isRecord(args)) {
    const expected = requirements.ok ? "object" : requirements.error.code;
    const errors = [{ pointer: "", expected, received: "arguments" }];
    return rejected(at, "invalid_arguments", { errors, tried, tool: id });
  }
  const effect = classifyCall(tool, args);
  const limits = tool.definition.execution.timeoutMs;
  const asked =
    typeof args.timeoutMs === "number" && args.timeoutMs > 0 ? args.timeoutMs : undefined;
  const preview: ApprovalPreview = Object.freeze({
    tool: id,
    version: tool.definition.version,
    surfaceName: name.surfaceName,
    args,
    repairs: tried,
    effectClass: effect.class,
    requirements: requirements.value,
  });
  return Object.freeze({
    ...at,
    valid: true,
    tool,
    args,
    repairs: tried,
    effect,
    requirements: requirements.value,
    concurrency: classifyConcurrency(tool, args),
    timeoutMs: asked === undefined ? limits.default : Math.min(asked, limits.max),
    preview,
    ...(v.modelCall === undefined ? {} : { modelRepair: v.modelCall }),
  });
}

/**
 * A step's proposed calls through intake, in source order: one prepared call per proposal. Async only
 * because the opt-in model repair is; with none bound, no stage waits on anything.
 */
export async function intake(
  calls: readonly ProposedCall[],
  ctx: IntakeContext,
): Promise<readonly PreparedCall[]> {
  const out: PreparedCall[] = [];
  const within = { ...ctx, compile: validators() };
  for (const call of calls) {
    const origin = {
      call: call.call,
      surfaceName: call.name,
      model: ctx.model,
      ...(ctx.profile === undefined ? {} : { profile: ctx.profile }),
      origin: "model" as const,
      depth: 0,
    };
    out.push(await intakeCall(call, within, origin));
  }
  return out;
}

/**
 * A call a tool initiates (an MCP bridge, a tool calling a tool; REQ-POS-304) through the same
 * stages, carrying its parent's call id and one more level of nesting. Past `limit` (default
 * `NESTING_LIMIT`) it is refused before any stage runs, and the parent tool receives the refusal.
 */
export async function intakeNested(
  parent: Pick<PreparedValid, "call" | "depth">,
  call: ProposedCall,
  ctx: IntakeContext,
  limit = NESTING_LIMIT,
): Promise<PreparedCall | { readonly refused: "bounds_exceeded"; readonly depth: number }> {
  const depth = parent.depth + 1;
  if (depth > limit) {
    return { refused: "bounds_exceeded", depth };
  }
  const origin = {
    call: call.call,
    surfaceName: call.name,
    model: ctx.model,
    ...(ctx.profile === undefined ? {} : { profile: ctx.profile }),
    origin: "nested" as const,
    parent: parent.call,
    depth,
  };
  return intakeCall(call, { ...ctx, compile: validators() }, origin);
}

/** The `tools.call.rejected` draft for a rejected call (REQ-KRN-406, -414), with the raw call stored as content by the caller. */
export function rejectedDraft(
  rejected: PreparedRejected,
  surface: Pick<ToolSurface, "digest">,
  call: ContentRef,
): EventDraft {
  const isSurfaceName = /^[A-Za-z0-9_-]{1,64}$/u.test(rejected.surfaceName);
  // The tool id, when present, is a registry snapshot's: the body's branded id type holds it.
  const body = {
    surface: surface.digest,
    ...(isSurfaceName ? { surfaceName: rejected.surfaceName } : {}),
    ...(rejected.tool === undefined ? {} : { tool: rejected.tool }),
    rejection: rejected.outcome.rejection,
    errors: rejected.outcome.errors.map((e) => ({ ...e })),
    repairsTried: rejected.repairsTried.filter((r) => LABEL.test(r)).slice(0, 16),
    call,
  } as unknown as ToolsCallRejectedBody;
  return callRejectedDraft(body);
}

/** Applied repairs counted per profile (the model id when no profile is named) and rule id, valid and rejected calls alike (REQ-POS-104). */
export function countRepairs(
  calls: readonly PreparedCall[],
): Readonly<Record<string, Readonly<Record<string, number>>>> {
  const out: Record<string, Record<string, number>> = {};
  for (const c of calls) {
    const unit = (out[c.profile ?? c.model] ??= {});
    for (const r of c.valid ? c.repairs : c.repairsTried) {
      unit[r] = (unit[r] ?? 0) + 1;
    }
  }
  return out;
}
