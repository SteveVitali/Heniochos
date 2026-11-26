/**
 * The tool definition and the registry snapshot (REQ-KRN-400, -401, -402; SD-135; ADR-201; K3 §3.3,
 * §3.4, §3.9, §7.7). Every tool a run can call, whether built-in, package, MCP-imported,
 * provider-executed or host-authored, is one `ToolDefinition` in one snapshot: a model-facing core, an
 * effect spec, capability requirements, execution, output, cost, observability and validation
 * metadata, knobs, tier and provenance. A duplicate id is refused, never last-writer-wins. First-party
 * and package definitions need an effect spec under `effects`' registry rule; a foreign tool (MCP or
 * provider-executed) with no admitted mapping, and a package tool with no admission record, is
 * `irreversible`, whatever it claims. The snapshot's digest covers every structural field and no
 * function. Pure and synchronous: providers list first.
 */
import {
  type Digest,
  type Issue,
  type JsonObject,
  type JsonSchema,
  type Refusal,
  type Result,
  digest,
  err,
  normalizeSchema,
  ok,
} from "@heniochos/contracts";
import type { CapabilityRequirement } from "@heniochos/contracts/authority";
import type { KnobSpec } from "@heniochos/contracts/compose";
import type { CallConcurrency } from "@heniochos/contracts/harness";
import type { ToolObservability } from "@heniochos/contracts/model";
import {
  EFFECT_BOUNDARIES,
  EFFECT_CLASSES,
  type EffectClass,
  type EffectSpec,
  IDEMPOTENCY_MODES,
} from "@heniochos/contracts/run";
import { refuse } from "./kinds.js";
import { lintToolSchema } from "./lint.js";
import { TOOL_PLACEMENTS, type ToolPlacement } from "./stop.js";

/**
 * An admitted MCP server's reading of one tool (K3 §7.7, admitted row; REQ-KRN-440): the class and
 * concurrency its admission record's mapping states. Only the mapping lowers them, never the
 * server's annotations alone; `pure` and `compensable` are no reading of an annotation.
 */
export interface McpMapping {
  readonly class: "observe" | "idempotent" | "irreversible";
  readonly concurrency: "shared" | "exclusive";
}
export const MCP_MAPPING_CLASSES = Object.freeze([
  "observe",
  "idempotent",
  "irreversible",
] as const);
/** Where a tool comes from (K3 `ToolProvenance`). An MCP tool names its configured server id, and an admitted one its admission and mapping (T82). */
export type ToolProvenance =
  | { readonly kind: "builtin"; readonly package: string }
  | {
      readonly kind: "package";
      readonly package: string;
      readonly implDigest: Digest;
      readonly admission?: Digest;
    }
  | {
      readonly kind: "mcp";
      readonly server: string;
      readonly toolName: string;
      readonly listDigest: Digest;
      readonly revision: string;
      readonly trust: "unadmitted";
    }
  | {
      readonly kind: "mcp";
      readonly server: string;
      readonly toolName: string;
      readonly listDigest: Digest;
      readonly revision: string;
      readonly trust: "admitted";
      /** The `admission@1` id whose MCP mapping (by digest) admitted this reading. */
      readonly admission: string;
      readonly mapping: McpMapping;
    }
  | { readonly kind: "provider"; readonly dialect: string; readonly providerTool: string }
  | { readonly kind: "host"; readonly seam: "kernel" | "verify" };
/** T9's `EffectSpec` and the per-call classifier: pure over validated arguments, versioned so the snapshot digest moves with it. */
export interface ToolEffectSpec extends EffectSpec {
  readonly classify?: (args: JsonObject) => EffectClass;
  readonly classifier?: string;
}
/** K3's `AuthoritySpec`: inputs to `authority`, never grants. `requires` is pure and total over validated arguments. */
export interface ToolAuthoritySpec {
  readonly requires: (args: JsonObject) => readonly CapabilityRequirement[];
  readonly version: string;
  readonly risk: "low" | "medium" | "high";
  readonly openWorld: boolean;
  readonly outputTrust: "trusted" | "untrusted";
}
export interface ToolDefinition {
  readonly id: string;
  readonly version: string;
  readonly provenance: ToolProvenance;
  /** The canonical, provider-neutral model-facing core; `text` input forms are C1. */
  readonly model: {
    readonly name: string;
    readonly description: string;
    readonly input: { readonly form: "json"; readonly schema: JsonSchema };
  };
  /** Required for first-party and package tools; a foreign or unadmitted package tool's is set aside for `irreversible` (REQ-KRN-402). */
  readonly effect?: ToolEffectSpec;
  /** Required except for MCP tools, whose requirement is `mcp.call` on themselves. */
  readonly authority?: ToolAuthoritySpec;
  readonly execution: {
    readonly timeoutMs: { readonly default: number; readonly max: number };
    /** Where the tool runs (K3 §4.7); its stop kind follows from it (SD-139, `stopKindOf`). Absent: `placementOf`'s default. */
    readonly placement?: ToolPlacement;
    /** What a timeout yields (REQ-POS-602): a typed `timeout` result to the model (the default), or the run's failure. */
    readonly onTimeout?: "error_as_result" | "fail_run";
    /** The per-call concurrency classifier (REQ-KRN-418): never model-visible; absent, every call is `exclusive`. */
    readonly concurrency?: {
      readonly classify: (args: JsonObject) => CallConcurrency;
      readonly version: string;
    };
  };
  /** The model-visible budget, and the declared schema a structured result must meet (K3 §4.8). */
  readonly output: { readonly chars: number; readonly lines: number; readonly schema?: JsonSchema };
  readonly cost: {
    readonly kind: "none" | "compute" | "model" | "metered";
    readonly dimensions: readonly string[];
  };
  readonly observability: ToolObservability;
  /** The repair rule ids this tool enables (`REPAIR_RULES`), and the aliases name repair resolves to it (N3). */
  readonly validation: {
    readonly repairs: readonly string[];
    readonly aliases?: readonly string[];
  };
  readonly knobs: readonly KnobSpec[];
  readonly tier: "C0" | "C1" | "C2";
}
/** One definition in a snapshot: its provider and position, the effect spec its calls follow, and whether it is foreign. */
export interface RegisteredTool {
  readonly definition: ToolDefinition;
  readonly provider: string;
  readonly effect: EffectSpec;
  readonly foreign: boolean;
}
export interface ToolRegistry {
  readonly digest: Digest;
  readonly vocabularies: {
    readonly effectClass: "heniochos/effect-class@1";
    readonly capability: "heniochos/capability@2";
  };
  /** In provider order, then by tool id within a provider. */
  readonly tools: readonly RegisteredTool[];
  /** The schema lint's warnings (REQ-ARCH-1400), by tool id. */
  readonly lint: Readonly<Record<string, readonly Issue[]>>;
}
/** One provider's listed definitions. */
export interface ToolSource {
  readonly provider: string;
  readonly tools: readonly ToolDefinition[];
}

const ID = /^[A-Za-z0-9][A-Za-z0-9._~:-]{0,127}$/u;
const SEMVER =
  /^(?:0|[1-9][0-9]*)\.(?:0|[1-9][0-9]*)\.(?:0|[1-9][0-9]*)(?:-[0-9A-Za-z.-]+)?(?:\+[0-9A-Za-z.-]+)?$/u;
/** A configured MCP server id: the operator's name, never `serverInfo.name` (REQ-KRN-408). */
export const MCP_SERVER_ID = /^[a-z0-9][a-z0-9.-]{0,31}$/u;
const MCP_TOOL = /^[A-Za-z0-9_.-]{1,128}$/u;
/** An MCP tool's id: `mcp:<configured server id>:<listed name>`; `:` is in neither, so the id is unambiguous. */
export const mcpToolId = (server: string, toolName: string): string => `mcp:${server}:${toolName}`;
/** The foreign default (K3 §7.7, unadmitted): irreversible, no safe repeat, reaching outside the run. */
const FOREIGN: EffectSpec = Object.freeze({
  class: "irreversible",
  idempotency: "none",
  boundary: "external",
});
const FIRST_PARTY = ["builtin", "package", "host"];

const isObject = (v: unknown): v is Record<string, unknown> =>
  typeof v === "object" && v !== null && !Array.isArray(v);
const uint = (v: unknown): boolean => Number.isSafeInteger(v) && (v as number) >= 0;
const member = (xs: readonly unknown[], v: unknown): boolean => xs.includes(v);

/** `effects`' registry rule for an effect spec (REQ-RUN-311), under its codes; testkit's `EFFECT_SPEC_VECTORS` hold the two parts equal. */
export function checkEffectSpec(spec: unknown): Result<EffectSpec, Refusal> {
  if (!isObject(spec)) {
    return err(
      refuse(
        "effect_spec_invalid",
        "an effect spec is an object with a class, an idempotency mode and a boundary",
      ),
    );
  }
  if (!member(EFFECT_CLASSES, spec.class)) {
    return err(
      refuse("effect_class_unknown", "an effect class is a value of heniochos/effect-class@1", [
        "class",
      ]),
    );
  }
  if (!member(IDEMPOTENCY_MODES, spec.idempotency)) {
    return err(
      refuse(
        "idempotency_mode_unknown",
        "an idempotency mode is natural, key, precondition or none",
        ["idempotency"],
      ),
    );
  }
  if (!member(EFFECT_BOUNDARIES, spec.boundary)) {
    return err(
      refuse("effect_boundary_unknown", "a boundary is none, workspace, host or external", [
        "boundary",
      ]),
    );
  }
  if (spec.class === "idempotent" && spec.idempotency === "none") {
    return err(
      refuse(
        "idempotency_mode_required",
        "an idempotent tool declares natural, precondition or key",
        ["idempotency"],
      ),
    );
  }
  return ok(spec as unknown as EffectSpec);
}

/** The first field of `d` outside REQ-KRN-400's shape, as a path, or undefined. */
function shapeIssue(d: ToolDefinition): readonly (string | number)[] | undefined {
  const p = d.provenance as unknown as Record<string, unknown>;
  const checks: [boolean, readonly (string | number)[]][] = [
    [typeof d.id === "string" && ID.test(d.id), ["id"]],
    [typeof d.version === "string" && SEMVER.test(d.version), ["version"]],
    [
      isObject(p) && member(["builtin", "package", "mcp", "provider", "host"], p.kind),
      ["provenance"],
    ],
    [
      p?.kind !== "mcp" ||
        (typeof p.server === "string" &&
          MCP_SERVER_ID.test(p.server) &&
          typeof p.toolName === "string" &&
          MCP_TOOL.test(p.toolName) &&
          d.id === mcpToolId(p.server, p.toolName)),
      ["provenance", "server"],
    ],
    [
      p?.kind !== "mcp" ||
        p.trust === "unadmitted" ||
        (p.trust === "admitted" &&
          typeof p.admission === "string" &&
          p.admission.length > 0 &&
          isObject(p.mapping) &&
          member(MCP_MAPPING_CLASSES, p.mapping.class) &&
          member(["shared", "exclusive"], p.mapping.concurrency)),
      ["provenance", "trust"],
    ],
    [
      isObject(d.model) &&
        typeof d.model.name === "string" &&
        d.model.name.length > 0 &&
        d.model.name.length <= 128 &&
        typeof d.model.description === "string" &&
        isObject(d.model.input),
      ["model"],
    ],
    [
      isObject(d.execution?.timeoutMs) &&
        uint(d.execution.timeoutMs.default) &&
        uint(d.execution.timeoutMs.max) &&
        d.execution.timeoutMs.default <= d.execution.timeoutMs.max,
      ["execution"],
    ],
    [isObject(d.output) && uint(d.output.chars) && uint(d.output.lines), ["output"]],
    [
      isObject(d.cost) &&
        member(["none", "compute", "model", "metered"], d.cost.kind) &&
        Array.isArray(d.cost.dimensions),
      ["cost"],
    ],
    [
      isObject(d.observability) &&
        member(["function", "extension", "datastore"], d.observability.otelType),
      ["observability"],
    ],
    [
      isObject(d.validation) &&
        Array.isArray(d.validation.repairs) &&
        (d.validation.aliases === undefined || Array.isArray(d.validation.aliases)),
      ["validation"],
    ],
    [
      member([undefined, "error_as_result", "fail_run"], d.execution?.onTimeout) &&
        member([undefined, ...TOOL_PLACEMENTS], d.execution?.placement) &&
        (d.execution?.concurrency === undefined ||
          typeof d.execution.concurrency.classify === "function"),
      ["execution"],
    ],
    [Array.isArray(d.knobs), ["knobs"]],
    [member(["C0", "C1", "C2"], d.tier), ["tier"]],
    [
      p?.kind === "mcp" ||
        (isObject(d.authority) &&
          typeof d.authority.requires === "function" &&
          typeof d.authority.version === "string" &&
          member(["low", "medium", "high"], d.authority.risk) &&
          typeof d.authority.openWorld === "boolean" &&
          member(["trusted", "untrusted"], d.authority.outputTrust)),
      ["authority"],
    ],
  ];
  return checks.find(([holds]) => !holds)?.[1];
}

/** The definition's admitted entry: its shape, schema and effect spec checked, and a foreign tool's class set to `irreversible`. */
function admit(d: ToolDefinition, provider: string): Result<RegisteredTool, Refusal> {
  if (!isObject(d)) {
    return err(refuse("tool_definition_invalid", "a tool definition is an object"));
  }
  const at = shapeIssue(d);
  if (at) {
    return err(
      refuse(
        "tool_definition_invalid",
        `the definition's ${at.join(".")} is missing or outside its shape`,
        at,
      ),
    );
  }
  if (d.model.input.form !== "json") {
    return err(
      refuse("feature_unavailable", "text input forms are C1; a C0 tool takes JSON input", [
        "model",
        "input",
        "form",
      ]),
    );
  }
  const schema = normalizeSchema(d.model.input.schema);
  if (!schema.ok || !isObject(schema.value) || schema.value.type !== "object") {
    return err(
      refuse(
        "tool_schema_invalid",
        "a tool's input schema is a JSON Schema 2020-12 document whose root type is object",
        ["model", "input", "schema"],
      ),
    );
  }
  const foreign = !FIRST_PARTY.includes(d.provenance.kind);
  if (d.provenance.kind === "mcp" && d.provenance.trust === "admitted") {
    // REQ-KRN-440: only the admission record's mapping lowers an MCP tool's class; it never runs a classifier.
    const c = d.provenance.mapping.class;
    const effect: EffectSpec = {
      ...FOREIGN,
      class: c,
      idempotency: c === "idempotent" ? "natural" : "none",
    };
    return ok(Object.freeze({ definition: d, provider, effect: Object.freeze(effect), foreign }));
  }
  if (foreign) {
    return ok(Object.freeze({ definition: d, provider, effect: FOREIGN, foreign }));
  }
  if (d.effect === undefined) {
    return err(
      refuse("effect_spec_missing", "a first-party or package tool declares its effect spec", [
        "effect",
      ]),
    );
  }
  const spec = checkEffectSpec(d.effect);
  if (!spec.ok) {
    return err({ ...spec.error, path: ["effect", ...(spec.error.path ?? [])] });
  }
  if (d.effect.classify !== undefined && typeof d.effect.classify !== "function") {
    return err(
      refuse("tool_definition_invalid", "a classifier is a function", ["effect", "classify"]),
    );
  }
  // K3 §3.10: a package tool with no S6 admission record is third-party code, capped at irreversible like a foreign tool.
  if (d.provenance.kind === "package" && d.provenance.admission === undefined) {
    return ok(Object.freeze({ definition: d, provider, effect: FOREIGN, foreign: true }));
  }
  const { class: c, idempotency, boundary, compensation, probe } = d.effect;
  return ok(
    Object.freeze({
      definition: d,
      provider,
      effect: Object.freeze({
        class: c,
        idempotency,
        boundary,
        ...(compensation ? { compensation } : {}),
        ...(probe ? { probe } : {}),
      }),
      foreign,
    }),
  );
}

/** A definition's structural fields: everything but its functions, with the effect spec its calls follow. Throws on a value JSON cannot hold. */
const structural = (t: RegisteredTool): JsonObject => {
  const { effect: _e, authority, ...rest } = t.definition;
  const a =
    authority && t.definition.provenance.kind !== "mcp"
      ? {
          version: authority.version,
          risk: authority.risk,
          openWorld: authority.openWorld,
          outputTrust: authority.outputTrust,
        }
      : { derived: t.definition.provenance.kind };
  return JSON.parse(
    JSON.stringify({
      provider: t.provider,
      ...rest,
      effect: { ...t.effect, classifier: t.definition.effect?.classifier ?? null },
      authority: a,
    }),
  ) as JsonObject;
};

/**
 * One registry snapshot over providers' listed definitions, in the given provider order. Refuses a
 * duplicate id with both providers named, and any definition outside its shape. The digest is
 * sha256 over JCS of every structural field in order, so it moves with a schema, class, classifier
 * version, requirement-function version or knob, and never with a function's body.
 */
export function createToolRegistry(sources: readonly ToolSource[]): Result<ToolRegistry, Refusal> {
  const tools: RegisteredTool[] = [];
  const seen = new Map<string, string>();
  for (const s of sources) {
    const listed: RegisteredTool[] = [];
    for (const d of s.tools) {
      const r = admit(d, s.provider);
      if (!r.ok) {
        return err({
          ...r.error,
          reason: `${d?.id ?? "a tool"} from ${s.provider}: ${r.error.reason}`,
        });
      }
      const first = seen.get(d.id);
      if (first !== undefined) {
        return err(
          refuse("tool_duplicate", `tool ${d.id} is listed by ${first} and by ${s.provider}`, [
            "tools",
            d.id,
          ]),
        );
      }
      seen.set(d.id, s.provider);
      listed.push(r.value);
    }
    tools.push(...listed.sort((a, b) => (a.definition.id < b.definition.id ? -1 : 1)));
  }
  let fields: JsonObject[];
  try {
    fields = tools.map(structural);
  } catch {
    return err(
      refuse("tool_definition_invalid", "a definition's structural fields are not plain data"),
    );
  }
  const d = digest(fields);
  if (!d.ok) {
    return err(
      refuse("tool_definition_invalid", "a definition's structural fields are not plain data"),
    );
  }
  const lint = Object.fromEntries(
    tools
      .map((t): [string, readonly Issue[]] => [
        t.definition.id,
        Object.freeze(lintToolSchema(t.definition.model.input.schema)),
      ])
      .filter(([, w]) => w.length > 0),
  );
  return ok(
    Object.freeze({
      digest: d.value,
      vocabularies: Object.freeze({
        effectClass: "heniochos/effect-class@1",
        capability: "heniochos/capability@2",
      }),
      tools: Object.freeze(tools),
      lint: Object.freeze(lint),
    }) as ToolRegistry,
  );
}

/** A configured MCP server's listed tool as a definition: namespaced by the configured id, unadmitted, its effect and requirements derived. */
export interface McpListedTool {
  readonly server: string;
  readonly name: string;
  readonly description: string;
  readonly inputSchema: JsonSchema;
  readonly listDigest: Digest;
  readonly revision: string;
  /** The server's configured call timeouts (T82's provider knobs); never guessed here. */
  readonly timeoutMs: { readonly default: number; readonly max: number };
  /** The admission and its mapping's reading of this tool, when the server's admission maps it (T82); absent, the tool is unadmitted. */
  readonly admitted?: { readonly admission: string; readonly mapping: McpMapping };
}
/**
 * The definition of a listed MCP tool. Its version is `0.0.0-<negotiated revision>`, so every effect
 * intent's `tool.version` and every surface record carry the revision the call ran under (T82; ADR-270).
 */
export function mcpTool(t: McpListedTool): ToolDefinition {
  const trust = t.admitted
    ? {
        trust: "admitted",
        admission: t.admitted.admission,
        mapping: Object.freeze({ ...t.admitted.mapping }),
      }
    : { trust: "unadmitted" };
  return Object.freeze({
    id: mcpToolId(t.server, t.name),
    version: `0.0.0-${t.revision}`,
    provenance: Object.freeze({
      kind: "mcp",
      server: t.server,
      toolName: t.name,
      listDigest: t.listDigest,
      revision: t.revision,
      ...trust,
    }),
    model: Object.freeze({
      name: `mcp.${t.server}.${t.name}`,
      description: t.description,
      input: Object.freeze({ form: "json", schema: t.inputSchema }),
    }),
    execution: Object.freeze({ timeoutMs: Object.freeze({ ...t.timeoutMs }) }),
    // REQ-KRN-421's default model-visible budget.
    output: Object.freeze({ chars: 30_000, lines: 2_000 }),
    cost: Object.freeze({ kind: "none", dimensions: Object.freeze(["tool_calls"]) }),
    observability: Object.freeze({ otelType: "extension" }),
    validation: Object.freeze({ repairs: Object.freeze([]) }),
    knobs: Object.freeze([]),
    tier: "C0",
  }) as ToolDefinition;
}
