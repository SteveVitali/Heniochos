/**
 * The surface compiler (REQ-KRN-423, -408, -417, -406, -409; REQ-POS-301; SD-135; ADR-201, ADR-202; K3
 * §5.1–§5.4, §7.7–§7.8). `compileSurface` is pure: the registry snapshot, the directive's toolset, the
 * resolved profile rules (none at C0), the model capability record, the exposure policy and the
 * hydration state, with the tools knobs read through their registration, give one byte-stable surface
 * and its digest. Surface names are unique after mangling, and an MCP tool's name comes from its
 * configured server id, never the server's own. Strict is requested per tool where the record says so
 * and the schema is representable, otherwise recorded `unrepresentable` and sent non-strict.
 * `recordSurface` gives the `tools.surface.recorded` draft for the step's pre-dispatch group whenever
 * the surface differs from the last recorded one, and replay reads the declared set back.
 */
import {
  type Digest,
  type JsonObject,
  type JsonValue,
  type Refusal,
  type Result,
  canonicalize,
  digest,
  err,
  ok,
} from "@heniochos/contracts";
import { type KnobRegistration, type KnobSpec, readKnobs } from "@heniochos/contracts/compose";
import type {
  ModelCallRequestedBody,
  ModelCapabilities,
  StrictState,
  ToolDeclaration,
  ToolObservability,
  ToolsSurfaceRecordedBody,
} from "@heniochos/contracts/model";
import type { EventDraft, StructuralRef } from "@heniochos/contracts/run";
import type { ToolRegistry } from "./definition.js";
import { SURFACE_TOOL_LIMIT, draft, refuse } from "./kinds.js";

const STRICT = ["auto", "off"] as const;
const EXPOSURE = ["direct", "hidden"] as const;
/**
 * The tools knobs (REQ-KRN-409; ADR-125): `strict` (`auto` requests strict where the capability record
 * says strict schemas are supported and the schema is representable; `off` never does) and `exposure`
 * (per configured server id or tool id, `direct` or `hidden`; `deferred` and `code-only` are C1). The
 * compiler reads them only through these readers, and each effect test fails when its knob is ignored.
 */
export const TOOLS_KNOBS: KnobRegistration = Object.freeze({
  knobs: Object.freeze([
    {
      name: "strict",
      schema: { enum: [...STRICT] },
      default: "auto",
      effect: [
        { observable: "model-request" },
        { observable: "event", kind: "tools.surface.recorded", fields: ["tools"] },
      ],
      effectTest: "tools.strict",
    },
    {
      name: "exposure",
      schema: { type: "object", additionalProperties: { enum: [...EXPOSURE] } },
      default: {},
      effect: [
        { observable: "model-request" },
        { observable: "event", kind: "tools.surface.recorded", fields: ["tools", "removed"] },
      ],
      effectTest: "tools.exposure",
    },
  ]) as unknown as readonly KnobSpec[],
  readers: Object.freeze({
    strict: (c: JsonObject) => c.strict,
    exposure: (c: JsonObject) => c.exposure,
  }),
  effectTests: Object.freeze(["tools.strict", "tools.exposure"]),
});

export interface SurfaceRequest {
  readonly registry: ToolRegistry;
  /** K1's `model_step.toolset`, by tool id. */
  readonly toolset: "all" | "none" | readonly string[];
  /** The resolved profile's tool-surface rule ids; the rules are C1, so a C0 surface takes none. */
  readonly profileRules: readonly string[];
  readonly capabilities: ModelCapabilities;
  /** Deferred tools already discovered in this run; deferral is C1, so at C0 this changes the digest only. */
  readonly hydrated: readonly string[];
  /** The tools knobs' values (`TOOLS_KNOBS`); an unset knob takes its default. */
  readonly config: JsonObject;
}
/** One declared tool as the surface record carries it. */
export interface SurfaceTool {
  readonly tool: string;
  readonly version: string;
  readonly surfaceName: string;
  readonly observability: ToolObservability;
  readonly strict: StrictState;
}
export interface ToolSurface {
  readonly digest: Digest;
  readonly registry: Digest;
  /** Provider-neutral declarations, in provider order then tool id: what `ModelRequest.tools` carries. */
  readonly declarations: readonly ToolDeclaration[];
  readonly tools: readonly SurfaceTool[];
  /** Surface name → tool id; intake resolves names through it. */
  readonly nameMap: Readonly<Record<string, string>>;
  readonly strictState: Readonly<Record<string, StrictState>>;
  readonly deferred: { readonly mode: "none" };
  readonly rules: readonly string[];
  /** The inputs besides the registry, in the digest: the capability record's digest, the toolset, the hydration state and the knobs. */
  readonly basis: {
    readonly capabilities: Digest;
    readonly toolset: SurfaceRequest["toolset"];
    readonly hydrated: readonly string[];
    readonly knobs: JsonObject;
  };
}

const SURFACE_NAME = /^[A-Za-z0-9_-]{1,64}$/u;
const isObject = (v: unknown): v is Record<string, JsonValue> =>
  typeof v === "object" && v !== null && !Array.isArray(v);
/** A canonical name in the strictest C0 dialect rule (K3 §5.4 rule 2): dots become `__`. */
export const mangle = (name: string): string => name.replaceAll(".", "__");

/**
 * Whether `schema` is in the part's C0 strict subset: `type`, `properties`, `required`, `items`, `enum`,
 * `const`, `description`, `title` and a root `$schema`, with every object closed by
 * `additionalProperties: false`. No provider's documented subset is recorded yet, so the subset is the
 * part's own and conservative: any other keyword is `unrepresentable` and the tool is sent non-strict.
 */
export function strictRepresentable(schema: unknown, root = true): boolean {
  if (!isObject(schema)) {
    return false;
  }
  const allowed = [
    "type",
    "properties",
    "required",
    "items",
    "enum",
    "const",
    "description",
    "title",
    "additionalProperties",
    ...(root ? ["$schema"] : []),
  ];
  if (Object.keys(schema).some((k) => !allowed.includes(k))) {
    return false;
  }
  const types = Array.isArray(schema.type)
    ? schema.type
    : schema.type === undefined
      ? []
      : [schema.type];
  if (
    !types.every(
      (t) =>
        typeof t === "string" &&
        ["object", "array", "string", "number", "integer", "boolean", "null"].includes(t),
    )
  ) {
    return false;
  }
  const props = schema.properties;
  if (types.includes("object") || props !== undefined) {
    if (schema.additionalProperties !== false || (props !== undefined && !isObject(props))) {
      return false;
    }
    if (!Object.values(props ?? {}).every((p) => strictRepresentable(p, false))) {
      return false;
    }
  } else if (schema.additionalProperties !== undefined) {
    return false;
  }
  return schema.items === undefined || strictRepresentable(schema.items, false);
}

/** The knob values the compiler runs under, each read through its registered reader and checked against its schema. */
function knobValues(
  config: JsonObject,
): Result<
  { strict: (typeof STRICT)[number]; exposure: Record<string, (typeof EXPOSURE)[number]> },
  Refusal
> {
  const extra = Object.keys(config).find((k) => !TOOLS_KNOBS.knobs.some((n) => n.name === k));
  if (extra !== undefined) {
    return err(
      refuse("knob_undeclared", "the configuration sets a field no tools knob declares", [
        "config",
        extra,
      ]),
    );
  }
  const v = readKnobs(TOOLS_KNOBS, config);
  if (!(STRICT as readonly unknown[]).includes(v.strict)) {
    return err(refuse("knob_value_invalid", "strict is auto or off", ["config", "strict"]));
  }
  if (
    !isObject(v.exposure) ||
    Object.values(v.exposure).some((x) => !(EXPOSURE as readonly unknown[]).includes(x))
  ) {
    return err(
      refuse("knob_value_invalid", "exposure maps a server or tool id to direct or hidden", [
        "config",
        "exposure",
      ]),
    );
  }
  return ok(v as never);
}

/** The surface one model sees at one step. Pure: equal inputs give byte-equal surfaces, and any input change gives a new digest. */
export function compileSurface(req: SurfaceRequest): Result<ToolSurface, Refusal> {
  if (req.profileRules.length > 0) {
    return err(
      refuse(
        "feature_unavailable",
        "profile tool-surface rules are C1 (REQ-KRN-423's later slice); a C0 surface takes none",
        ["profileRules"],
      ),
    );
  }
  const knobs = knobValues(req.config);
  if (!knobs.ok) {
    return knobs;
  }
  const ids = req.registry.tools.map((t) => t.definition.id);
  const named = typeof req.toolset === "string" ? [] : req.toolset;
  const missing = [...named, ...req.hydrated].find((id) => !ids.includes(id));
  if (missing !== undefined) {
    return err(
      refuse("tool_not_registered", `${missing} is not in the registry snapshot`, ["toolset"]),
    );
  }
  const { exposure, strict } = knobs.value;
  const offered = req.capabilities.tools.providerTools;
  const selected = req.registry.tools.filter(({ definition: d }) => {
    const p = d.provenance;
    if (req.toolset === "none" || (req.toolset !== "all" && !named.includes(d.id))) {
      return false;
    }
    if (exposure[d.id] === "hidden" || (p.kind === "mcp" && exposure[p.server] === "hidden")) {
      return false;
    }
    return p.kind !== "provider" || (Array.isArray(offered) && offered.includes(p.providerTool));
  });
  if (selected.length > SURFACE_TOOL_LIMIT) {
    return err(
      refuse("bounds_exceeded", `a C0 surface declares at most ${SURFACE_TOOL_LIMIT} tools`, [
        "toolset",
      ]),
    );
  }
  if (selected.length > 0 && !req.capabilities.tools.supported) {
    return err(
      refuse("capability_unsupported", "the model's capability record marks tools unsupported", [
        "capabilities",
        "tools",
        "supported",
      ]),
    );
  }
  const strictOn = strict === "auto" && req.capabilities.tools.strictSchemas === true;
  const names = new Map<string, string>();
  const strictState = new Map<string, StrictState>();
  const tools: SurfaceTool[] = [];
  const declarations: ToolDeclaration[] = [];
  for (const { definition: d } of selected) {
    const surfaceName = mangle(d.model.name);
    if (!SURFACE_NAME.test(surfaceName)) {
      return err(
        refuse(
          "surface_name_invalid",
          `${d.id}'s surface name ${JSON.stringify(surfaceName.slice(0, 80))} is outside [A-Za-z0-9_-]{1,64}`,
          ["tools", d.id],
        ),
      );
    }
    const prior = names.get(surfaceName);
    if (prior !== undefined) {
      return err(
        refuse(
          "surface_name_collision",
          `${prior} and ${d.id} both take the surface name ${surfaceName}; a collision is refused, never renamed`,
          ["tools", d.id],
        ),
      );
    }
    const s: StrictState = !strictOn
      ? "not-requested"
      : strictRepresentable(d.model.input.schema)
        ? "requested"
        : "unrepresentable";
    names.set(surfaceName, d.id);
    strictState.set(d.id, s);
    tools.push(
      Object.freeze({
        tool: d.id,
        version: d.version,
        surfaceName,
        observability: Object.freeze({ otelType: d.observability.otelType }),
        strict: s,
      }),
    );
    declarations.push(
      Object.freeze({
        surfaceName,
        description: d.model.description,
        input: Object.freeze({
          form: "json",
          schema: d.model.input.schema,
          strict: s === "requested",
        }),
      }),
    );
  }
  const capabilities = digest(req.capabilities);
  if (!capabilities.ok) {
    return capabilities;
  }
  const toolset = typeof req.toolset === "string" ? req.toolset : [...new Set(req.toolset)].sort();
  const basis = {
    capabilities: capabilities.value,
    toolset,
    hydrated: [...new Set(req.hydrated)].sort(),
    knobs: { strict, exposure } as JsonObject,
  };
  // Own properties from entries: a surface name such as `__proto__` or `constructor` is a key like any other.
  const body = {
    registry: req.registry.digest,
    declarations,
    nameMap: Object.fromEntries(names),
    strictState: Object.fromEntries(strictState),
    deferred: { mode: "none" as const },
    rules: [] as string[],
    basis,
  };
  const d = digest(body);
  if (!d.ok) {
    return err(refuse("tool_schema_invalid", "a declaration is not plain data", ["declarations"]));
  }
  return ok(
    Object.freeze({ digest: d.value, ...body, tools: Object.freeze(tools) }) as ToolSurface,
  );
}

/** The surface's declarations as a structural artifact (plain sha256 over its JCS bytes, R2 §4.3): the bytes to store and their reference. */
export function surfaceArtifact(surface: ToolSurface): {
  readonly bytes: Uint8Array;
  readonly ref: StructuralRef;
} {
  const value = {
    declarations: surface.declarations,
    nameMap: surface.nameMap,
    strictState: surface.strictState,
  };
  const text = canonicalize(value);
  const d = digest(value);
  if (!text.ok || !d.ok) {
    throw new TypeError("a compiled surface is plain data");
  }
  const bytes = new TextEncoder().encode(text.value);
  return Object.freeze({
    bytes,
    ref: Object.freeze({
      digest: d.value,
      digestDomain: "structural@1",
      byteLength: bytes.length,
    }) as StructuralRef,
  });
}

/**
 * The `tools.surface.recorded` draft to commit in the step's pre-dispatch group, before
 * `model.call.requested`, or `undefined` when `next` is the last recorded surface (no event). `last` is
 * the last recorded body, read from the ledger on resume. A changed registry reads `list_changed`; the
 * caller names any other cause (hydration, a model change or a toolset change; default the last).
 */
export function recordSurface(
  last: ToolsSurfaceRecordedBody | undefined,
  next: ToolSurface,
  cause: "hydrated" | "model_changed" | "toolset_changed" = "toolset_changed",
): EventDraft | undefined {
  if (last?.surface === next.digest) {
    return undefined;
  }
  const before = (last?.tools ?? []).map((t) => t.surfaceName);
  const after = next.tools.map((t) => t.surfaceName);
  return draft("tools.surface.recorded", {
    surface: next.digest,
    registry: next.registry,
    reason:
      last === undefined ? "initial" : last.registry !== next.registry ? "list_changed" : cause,
    tools: next.tools as ToolsSurfaceRecordedBody["tools"],
    added: after.filter((n) => !before.includes(n)).sort(),
    removed: before.filter((n) => !after.includes(n)).sort(),
    profileRules: [...next.rules],
    declarations: surfaceArtifact(next).ref,
  });
}

/** Replay: the surface a request was sent under is the last `tools.surface.recorded` before it, in stream order. */
export function lastSurface(
  events: readonly { readonly kind: string; readonly payload: unknown }[],
): ToolsSurfaceRecordedBody | undefined {
  return events.findLast((e) => e.kind === "tools.surface.recorded")?.payload as
    ToolsSurfaceRecordedBody | undefined;
}
/** The declarations a recorded surface declared, from its stored artifact bytes, refused when the bytes are not the recorded ones. */
export function readSurfaceArtifact(
  body: ToolsSurfaceRecordedBody,
  bytes: Uint8Array,
): Result<
  {
    readonly declarations: readonly ToolDeclaration[];
    readonly nameMap: Readonly<Record<string, string>>;
  },
  Refusal
> {
  try {
    const value = JSON.parse(new TextDecoder().decode(bytes)) as {
      declarations: ToolDeclaration[];
      nameMap: Record<string, string>;
    };
    const d = digest(value);
    if (
      !d.ok ||
      d.value !== body.declarations.digest ||
      bytes.length !== body.declarations.byteLength
    ) {
      return err(
        refuse("digest_mismatch", "the stored declarations are not the recorded surface's", [
          "declarations",
        ]),
      );
    }
    return ok(value);
  } catch {
    return err(refuse("digest_mismatch", "the stored declarations do not parse", ["declarations"]));
  }
}

/** A strict-echo check's state, and its warnings in the model plane's warning shape (`{ code, detail }`). */
export interface StrictEchoCheck {
  readonly state: "consistent" | "downgraded" | "unconfirmed";
  readonly warnings: readonly {
    readonly code: "strict_downgraded" | "strict_not_requested" | "strict_unasked";
    readonly detail: JsonObject;
  }[];
}
/**
 * The surface's requested strict state per tool against the call's echo, T35's per-call record
 * (`model.call.requested`'s `strict`, requested and applied; REQ-DX-152). A request that strict was
 * applied to nothing the surface asked for is a downgrade, and a warning; an echo of `unknown` is
 * unconfirmed, never assumed either way (REQ-KRN-417; OL-118).
 */
export function checkStrictEcho(
  surface: Pick<ToolSurface, "tools">,
  echo: ModelCallRequestedBody["strict"],
): StrictEchoCheck {
  const asked = surface.tools.filter((t) => t.strict === "requested").map((t) => t.surfaceName);
  if (asked.length === 0) {
    return echo.requested
      ? { state: "downgraded", warnings: [{ code: "strict_unasked", detail: { requested: true } }] }
      : { state: "consistent", warnings: [] };
  }
  if (!echo.requested) {
    return {
      state: "downgraded",
      warnings: [{ code: "strict_not_requested", detail: { tools: asked } }],
    };
  }
  if (echo.applied === false) {
    return {
      state: "downgraded",
      warnings: [{ code: "strict_downgraded", detail: { tools: asked } }],
    };
  }
  return { state: echo.applied === "unknown" ? "unconfirmed" : "consistent", warnings: [] };
}
