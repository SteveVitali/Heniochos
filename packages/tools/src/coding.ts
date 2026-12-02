/**
 * The C0 built-in coding tools (REQ-ARCH-102, REQ-KRN-427; SD-139; ADR-239; K3 §6.1, §6.8): `read`,
 * `write`, `edit`, `glob`, `grep`, `shell` and, when a final-output schema is declared, `submit`, as
 * one first-party provider. Every file and command tool runs through the call's `ExecHandle` under
 * the default-on sandbox, so no built-in touches the host filesystem, spawns a process or opens a
 * connection from the harness process; `submit` runs in-process and touches nothing. `codingTools`
 * works with any `ExecHandle`, a hand-rolled loop's included.
 */
import {
  type CallOptions,
  type JsonObject,
  type JsonSchema,
  RefusedError,
} from "@heniochos/contracts";
import type { Authorization, CapabilityRequirement } from "@heniochos/contracts/authority";
import type { KnobRegistration, KnobSpec } from "@heniochos/contracts/compose";
import type { ExecHandle, HolderGeneration } from "@heniochos/contracts/compute";
import type { CallConcurrency } from "@heniochos/contracts/harness";
import type { EffectClass, EffectSpec } from "@heniochos/contracts/run";
import type { ToolDefinition, ToolSource } from "./definition.js";
import type { ToolExecutor, ToolRun } from "./dispatch.js";
import {
  type Precondition,
  editRequires,
  prepareMutation,
  readRequires,
  runMutation,
  runRead,
  runSearch,
  writeRequires,
} from "./files.js";
import { PART, refuse } from "./kinds.js";
import { DEFAULT_REPAIRS } from "./repair.js";
import { fsRead, resolvePath } from "./requirements.js";
import {
  SHELL_SCHEMA,
  SHELL_TIMEOUT_MS,
  classifyShell,
  runShell,
  shellConcurrency,
  shellRequirement,
} from "./shell.js";
import type { ToolOutputStrategy } from "./assembly.js";
import {
  DEFAULT_OUTPUT_BUDGET,
  type OutputBudget,
  type SpillSeam,
  present,
  presentingWith,
} from "./spill.js";
import type { ToolPlacement } from "./stop.js";

/** The C0 built-in set, in K3 §6.1's order (REQ-KRN-427). */
export const BUILTIN_TOOLS = Object.freeze([
  "read",
  "write",
  "edit",
  "glob",
  "grep",
  "shell",
  "submit",
] as const);
export type BuiltinTool = (typeof BUILTIN_TOOLS)[number];
export const BUILTIN_PROVIDER = "heniochos.coding";

export interface CodingToolsConfig {
  /** The workspace's absolute root, as the sandbox profile binds it: requirements resolve under it. */
  readonly root: string;
  /** The placement's holder generation, which every command carries. */
  readonly fence: HolderGeneration;
  /** The child environment's allowlist, names and values; nothing else reaches a child (REQ-POS-211). */
  readonly environment?: Readonly<Record<string, string>>;
  /** The model-visible budget of every built-in (default 30,000 characters or 2,000 lines). */
  readonly output?: OutputBudget;
  /** The task's final-output schema; `submit` is declared only with one (K3 §6.7). */
  readonly submit?: JsonSchema;
}
export interface CodingToolsDeps {
  /** The content store and handle table that spilled output goes to. */
  readonly spill: SpillSeam;
}
/** One call as the built-ins run it: the tool, its validated arguments and its clamped timeout. */
export interface BuiltinCall {
  readonly tool: string;
  readonly args: JsonObject;
  readonly timeoutMs?: number;
}
/** What one call runs under: the call's own `ExecHandle` (the kernel's `permit.exec`), its authorization, its stop signal and any recorded digest pair. */
export interface BuiltinRun {
  readonly exec: ExecHandle;
  readonly authorization?: Authorization;
  readonly signal?: AbortSignal;
  readonly precondition?: Precondition;
}
/** The configuration and the one call's run, as each built-in reads them. */
export interface BuiltinContext extends BuiltinRun {
  readonly root: string;
  readonly fence: HolderGeneration;
  readonly environment: Readonly<Record<string, string>>;
  readonly budget: OutputBudget;
  readonly spill: SpillSeam;
  readonly options: CallOptions;
}
export interface CodingTools {
  /** The provider's definitions, for `createToolRegistry`. */
  readonly source: ToolSource;
  /** Runs one permitted call: one `ToolRun`, never a throw. */
  run(call: BuiltinCall, run: BuiltinRun): Promise<ToolRun>;
  /** A `write` or `edit` call's digest pair before it runs, for the gate's precondition; undefined for any other tool or a failing call. */
  prepare(call: BuiltinCall, run: BuiltinRun): Promise<Precondition | undefined>;
  /** T68's executor over one `ExecHandle`, stamping each call with its permit's authorization. */
  executor(exec: ExecHandle): ToolExecutor;
}

/** The built-ins' knobs (REQ-KRN-409): the output budget and the child environment, each with its effect test. */
export const CODING_KNOBS: KnobRegistration = Object.freeze({
  knobs: Object.freeze([
    {
      name: "output",
      schema: {
        type: "object",
        properties: {
          chars: { type: "integer", minimum: 1 },
          lines: { type: "integer", minimum: 1 },
        },
        required: ["chars", "lines"],
        additionalProperties: false,
      },
      default: { ...DEFAULT_OUTPUT_BUDGET },
      effect: [{ observable: "model-request" }],
      effectTest: "tools.output",
    },
    {
      name: "environment",
      schema: { type: "object", additionalProperties: { type: "string" } },
      default: {},
      effect: [{ observable: "exec-arguments" }],
      effectTest: "tools.environment",
    },
  ]) as unknown as readonly KnobSpec[],
  readers: Object.freeze({
    output: (c: JsonObject) => c.output,
    environment: (c: JsonObject) => c.environment,
  }),
  effectTests: Object.freeze(["tools.output", "tools.environment"]),
});

const VERSION = "1.0.0";
const REQUIRES = "heniochos/tools/coding@1";
const path = { type: "string", minLength: 1, maxLength: 4096 } as const;
const count = (max: number) => ({ type: "integer", minimum: 0, maximum: max }) as const;
const schema = (properties: JsonObject, required: readonly string[] = []): JsonSchema =>
  ({ type: "object", properties, required, additionalProperties: false }) as unknown as JsonSchema;
const DIGEST = { type: "string", pattern: "^(?:sha256:[0-9a-f]{64}|absent)$" };
const SCHEMAS: Readonly<Record<Exclude<BuiltinTool, "shell" | "submit">, JsonSchema>> = {
  read: {
    ...(schema({
      path,
      handle: { type: "string", pattern: "^(?:out|hist):[1-9][0-9]{0,15}$" },
      offset: count(Number.MAX_SAFE_INTEGER),
      limit: { type: "integer", minimum: 1 },
    }) as JsonObject),
    oneOf: [{ required: ["path"] }, { required: ["handle"] }],
  } as unknown as JsonSchema,
  write: schema({ path, content: { type: "string" }, expectPreimage: DIGEST }, ["path", "content"]),
  edit: schema(
    {
      path,
      edits: {
        type: "array",
        minItems: 1,
        maxItems: 64,
        items: schema(
          {
            old_text: { type: "string" },
            new_text: { type: "string" },
            replace_all: { type: "boolean" },
          },
          ["old_text", "new_text"],
        ),
      },
    },
    ["path", "edits"],
  ),
  glob: schema(
    {
      pattern: { ...path, maxLength: 1024 },
      path,
      ignored: { type: "boolean" },
      max: count(10_000),
    },
    ["pattern"],
  ),
  grep: schema(
    {
      pattern: { ...path, maxLength: 1024 },
      path,
      glob: { ...path, maxLength: 1024 },
      context: count(20),
      ignored: { type: "boolean" },
      max: count(10_000),
    },
    ["pattern"],
  ),
};
const DESCRIPTIONS: Readonly<Record<BuiltinTool, string>> = {
  read: "Read a workspace file (offset and limit count lines), or page a stored output by its handle (offset and limit count bytes).",
  write:
    "Write a whole workspace file. Set expectPreimage to the digest you last saw, or to absent for a new file.",
  edit: "Replace exact text in one file. Each old_text must match once, or set replace_all; the edits apply together or not at all.",
  glob: "List workspace files matching a glob, respecting .gitignore unless ignored is true.",
  grep: "Search workspace files for a regular expression, with line numbers, respecting .gitignore unless ignored is true.",
  shell:
    "Run one command in the sandbox: argv runs with no shell, command runs under /bin/sh -c. The exit code is part of the result.",
  submit: "Submit the task's final output.",
};
const spec = (
  c: EffectClass,
  idempotency: EffectSpec["idempotency"],
  boundary: EffectSpec["boundary"],
) => ({ class: c, idempotency, boundary }) as EffectSpec;
const shared = (keys: readonly string[]): CallConcurrency => ({ mode: "shared", keys: [...keys] });
const fileKey = (root: string, args: JsonObject) =>
  `fs:${resolvePath(root, typeof args.path === "string" ? args.path : ".")}`;

/** One built-in definition. */
function builtin(
  id: BuiltinTool,
  input: JsonSchema,
  parts: {
    readonly effect: EffectSpec & {
      readonly classify?: (a: JsonObject) => EffectClass;
      readonly classifier?: string;
    };
    readonly requires: (a: JsonObject) => readonly CapabilityRequirement[];
    readonly placement: ToolPlacement;
    readonly timeoutMs: { readonly default: number; readonly max: number };
    readonly concurrency?: (a: JsonObject) => CallConcurrency;
    readonly budget: OutputBudget;
  },
): ToolDefinition {
  return {
    id,
    version: VERSION,
    provenance: { kind: "builtin", package: "@heniochos/tools" },
    model: { name: id, description: DESCRIPTIONS[id], input: { form: "json", schema: input } },
    effect: parts.effect,
    authority: {
      requires: parts.requires,
      version: REQUIRES,
      risk: id === "shell" ? "high" : "low",
      openWorld: false,
      outputTrust: "untrusted",
    },
    execution: {
      timeoutMs: parts.timeoutMs,
      placement: parts.placement,
      ...(parts.concurrency
        ? { concurrency: { classify: parts.concurrency, version: REQUIRES } }
        : {}),
    },
    output: { chars: parts.budget.chars, lines: parts.budget.lines },
    cost: { kind: "compute", dimensions: ["tool_calls", "sandbox_ms"] },
    observability: { otelType: "function" },
    validation: { repairs: [...DEFAULT_REPAIRS] },
    knobs: CODING_KNOBS.knobs,
    tier: "C0",
  };
}

const missing = (code: "seam_missing" | "config_invalid", field: string, reason: string): never => {
  throw new RefusedError(PART, refuse(code, reason, [field]));
};

/**
 * The built-in provider over `config` and `deps`. Refuses, at construction, a root that is not an
 * absolute path, a missing fence or spill seam, and a budget outside its knob's schema.
 */
export function codingTools(config: CodingToolsConfig, deps: CodingToolsDeps): CodingTools {
  return codingToolsWithOutput(config, deps, present);
}

/**
 * The built-in provider over `config` and `deps`, each built-in presenting its output through `output`
 * (T94k.3; ADR-323): a composition passes its plan's `tools/output@1` filler, so every presentation is
 * a call on that instance. `codingTools` is this over `present`. Refuses as `codingTools` does, and a
 * missing `output` as `seam_missing`.
 */
export function codingToolsWithOutput(
  config: CodingToolsConfig,
  deps: CodingToolsDeps,
  output: ToolOutputStrategy,
): CodingTools {
  if (typeof output !== "function") {
    missing("seam_missing", "output", "the coding tools take the composition's output strategy");
  }
  if (typeof config?.root !== "string" || !config.root.startsWith("/")) {
    missing("config_invalid", "root", "the coding tools take the workspace's absolute root");
  }
  if (typeof config.fence !== "object" || config.fence === null) {
    missing("config_invalid", "fence", "the coding tools take the placement's holder generation");
  }
  if (typeof deps?.spill?.store !== "function" || typeof deps.spill.bind !== "function") {
    missing("seam_missing", "spill", "the coding tools take the content store and handle seam");
  }
  const budget = config.output ?? DEFAULT_OUTPUT_BUDGET;
  if (![budget.chars, budget.lines].every((n) => Number.isSafeInteger(n) && n >= 1)) {
    missing(
      "config_invalid",
      "output",
      "an output budget is a positive count of characters and lines",
    );
  }
  const root = config.root;
  const environment = Object.freeze({ ...config.environment });
  const files = {
    placement: "sandboxed-exec",
    budget,
    timeoutMs: { default: 30_000, max: 120_000 },
  } as const;
  const search = { ...files, timeoutMs: { default: 60_000, max: 300_000 } } as const;
  const definitions: ToolDefinition[] = [
    builtin("read", SCHEMAS.read, {
      ...files,
      effect: spec("observe", "natural", "workspace"),
      requires: readRequires(root),
      concurrency: (a) =>
        typeof a.path === "string" ? shared([fileKey(root, a)]) : shared(["*-read"]),
    }),
    builtin("write", SCHEMAS.write, {
      ...files,
      effect: spec("idempotent", "precondition", "workspace"),
      requires: writeRequires(root),
      concurrency: (a) => ({ mode: "exclusive", keys: [fileKey(root, a)] }),
    }),
    builtin("edit", SCHEMAS.edit, {
      ...files,
      effect: spec("idempotent", "precondition", "workspace"),
      requires: editRequires(root),
      concurrency: (a) => ({ mode: "exclusive", keys: [fileKey(root, a)] }),
    }),
    ...(["glob", "grep"] as const).map((id) =>
      builtin(id, SCHEMAS[id], {
        ...search,
        effect: spec("observe", "natural", "workspace"),
        requires: (a) => [fsRead(root, [typeof a.path === "string" ? a.path : "."])],
        concurrency: () => shared(["*-read"]),
      }),
    ),
    builtin("shell", SHELL_SCHEMA, {
      ...files,
      timeoutMs: SHELL_TIMEOUT_MS,
      effect: {
        ...spec("irreversible", "none", "workspace"),
        classify: classifyShell,
        classifier: "heniochos/tools/shell-readonly@1",
      },
      requires: (a) => [shellRequirement(root, a)],
      concurrency: shellConcurrency,
    }),
    ...(config.submit === undefined
      ? []
      : [
          builtin("submit", config.submit, {
            placement: "in-process",
            budget,
            timeoutMs: { default: 5_000, max: 5_000 },
            effect: spec("pure", "natural", "none"),
            requires: () => [],
          }),
        ]),
  ];
  const context = (r: BuiltinRun): BuiltinContext =>
    presentingWith(
      {
        ...r,
        root,
        fence: config.fence,
        environment,
        budget,
        spill: deps.spill,
        options: r.signal ? { signal: r.signal } : {},
      },
      output,
    );
  const known = (tool: string): tool is BuiltinTool => definitions.some((d) => d.id === tool);
  async function run(call: BuiltinCall, r: BuiltinRun): Promise<ToolRun> {
    const ctx = context(r);
    const tool = known(call.tool) ? call.tool : undefined;
    const ms =
      call.timeoutMs ?? definitions.find((d) => d.id === tool)?.execution.timeoutMs.default;
    try {
      switch (tool) {
        case "read":
          return await runRead(ctx, call.args);
        case "write":
        case "edit":
          return await runMutation(ctx, tool, call.args);
        case "glob":
        case "grep":
          return await runSearch(ctx, tool, call.args, ms ?? 0);
        case "shell":
          return await runShell(ctx, call.args, ms ?? 0);
        case "submit":
          return { kind: "result", content: "submitted", structured: call.args };
        case undefined:
          return {
            kind: "error",
            errorClass: "execution_failed",
            message: `${call.tool} is not a built-in`,
          };
      }
    } catch (e) {
      const reason = e instanceof RefusedError ? e.refusal.reason : "the built-in failed";
      return { kind: "error", errorClass: "execution_failed", message: reason };
    }
  }
  return Object.freeze({
    source: Object.freeze({ provider: BUILTIN_PROVIDER, tools: Object.freeze(definitions) }),
    run,
    prepare: (call: BuiltinCall, r: BuiltinRun) =>
      call.tool === "write" || call.tool === "edit"
        ? prepareMutation(context(r), call.tool, call.args)
        : Promise.resolve(undefined),
    executor:
      (exec: ExecHandle): ToolExecutor =>
      (call, permit, options) =>
        run(
          { tool: call.tool.definition.id, args: call.args, timeoutMs: call.timeoutMs },
          {
            exec,
            authorization: permit.authorization,
            ...(options?.signal ? { signal: options.signal } : {}),
          },
        ),
  });
}
