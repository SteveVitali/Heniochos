/**
 * The reference agent's call map (SD-166; REQ-DX-301, REQ-DX-302; U2 §3.3, §3.4). One table maps each
 * user flow to the public engine methods it calls, or to the capability it needs where C0 serves no
 * method, with its tier in process and on the wire and the ticket whose surface it is. The same table
 * carries each served flow's operation declarations: tier, authority, idempotency and recovery.
 * - **Registration.** A flow registers only when its mapping and its declarations agree with the engine
 *   registry: each method registered, each declaration complete, its in-process tier the method's own
 *   and its wire tier C1, its authority the method's action, and a mutation keyed by its `operationId`.
 *   A flow that fails is answered with typed issues and joins no command tree. A flow with no
 *   declaration yet is listed only, for the ticket that owns its surface to register.
 * - **The refusal.** A flow C0 does not serve answers `engine/feature_unavailable`, the registry's own
 *   error, naming the flow, its mapping and its tier.
 */
import { contracts, contractsEngine, contractsRun } from "@heniochos/sdk";

/** A tier, by U2 §3.3: C0 the round-1 core, C1 and C2 later slices. */
export type FlowTierName = "C0" | "C1" | "C2";
/** A tier in process and on the wire. */
export interface FlowTier {
  readonly inProcess: FlowTierName;
  readonly wire: FlowTierName;
}
/** One operation a flow calls, declared before the flow ships (REQ-DX-302). */
export interface OperationDeclaration {
  /** The method's registry name. */
  readonly method: string;
  /** In process, the method's own tier; on the wire, C1, as every wire binding is. */
  readonly tier: FlowTier;
  /** The principal action the router asks `authority` for: the method's `MethodSpec.action`. */
  readonly authority: string;
  readonly idempotency: {
    /** `operationId` for a mutation, its idempotency key; `none` for a read, which repeats freely. */
    readonly key: "operationId" | "none";
    /** What the engine compares before it mutates. */
    readonly precondition: "expectedHead" | "none";
    /** How long the engine answers a repeat from its receipt: one engine's life, durably, or never. */
    readonly receipt: "engine-life" | "durable" | "none";
  };
  readonly recovery: {
    /** The mutation classes it answers: all four for a mutation, none for a read. */
    readonly classes: readonly string[];
    /** The typed refusals it can return. */
    readonly refusals: readonly string[];
    /**
     * How an `outcome-unknown` is reconciled: the run's records are read first and any retry keeps the
     * original `operationId`, since a receipt that lasts one engine's life is gone after a restart.
     */
    readonly unknown: "records-then-same-operation" | "none";
  };
}
/** The governance call a flow makes on the started composition, where C0 has no engine method. */
export type GovernanceCall =
  "governance.override" | "governance.holdRestored" | "governance.releaseHold" | "erasure.erase";
/** One user flow's public call map. */
export interface FlowEntry {
  /** The flow's name, and its command's name once it registers. */
  readonly flow: string;
  /** The U2 §3.4 row it maps, or the T95 note that binds it to the map. */
  readonly row: string;
  /** The engine methods it calls, by registry name. */
  readonly methods: readonly string[];
  /** What it needs that C0 serves no method for; a flow naming one is refused. */
  readonly capability?: string;
  readonly governance?: GovernanceCall;
  readonly tier: FlowTier;
  /** The ticket whose surface the flow is, where it is not this package's. */
  readonly owner?: "T95b" | "T96" | "T110";
  /** Its operations' declarations; a flow with none is listed only. */
  readonly operations?: readonly OperationDeclaration[];
}

const C0: FlowTier = { inProcess: "C0", wire: "C1" };
const C1: FlowTier = { inProcess: "C1", wire: "C1" };
const MUTATION = {
  classes: contractsEngine.MUTATION_CLASSES,
  unknown: "records-then-same-operation",
} as const;
const READ = { key: "none", precondition: "none", receipt: "none" } as const;

/** A read's declaration: repeatable, with no receipt and no mutation class. */
const readOf = (method: string, authority: string): OperationDeclaration => ({
  method,
  tier: C0,
  authority,
  idempotency: READ,
  recovery: { classes: [], refusals: ["not_found"], unknown: "none" },
});
/** `runs/resume`'s or `runs/unpark`'s declaration: keyed, at the run's head, receipted for one engine's life. */
const resumeOf = (method: "runs/resume" | "runs/unpark"): OperationDeclaration => ({
  method,
  tier: C0,
  authority: "run.control",
  idempotency: { key: "operationId", precondition: "expectedHead", receipt: "engine-life" },
  recovery: { ...MUTATION, refusals: [...contractsRun.RESUME_REFUSALS, "not_found", "conflict"] },
});
const EXPORT: OperationDeclaration = {
  method: "content/export",
  tier: C0,
  authority: "content.export",
  idempotency: { key: "operationId", precondition: "none", receipt: "engine-life" },
  recovery: {
    ...MUTATION,
    refusals: [
      "export_unconfigured",
      "plaintext_unavailable",
      "bounds_exceeded",
      "release_required",
    ],
  },
};
const RUN_GET = readOf("runs/get", "run.observe");

/** `value`, frozen to its leaves, so the map is data no caller changes. */
function frozen<T>(value: T): T {
  if (typeof value === "object" && value !== null && !Object.isFrozen(value)) {
    Object.values(value).forEach(frozen);
    Object.freeze(value);
  }
  return value;
}

/** Every flow of U2 §3.4, and the flows T95's notes bind to the map, in U2's order. */
export const FLOWS: readonly FlowEntry[] = frozen([
  {
    flow: "start",
    row: "Start coding/research",
    methods: ["runs/start", "runs/subscribe", "content/read"],
    tier: C0,
    owner: "T110",
  },
  {
    flow: "explain",
    row: "Explain selected definition and defaults",
    methods: ["server/discover", "runs/get", "runs/events"],
    tier: C0,
    owner: "T110",
  },
  { flow: "follow-up", row: "Follow-up / steer", methods: ["runs/send"], tier: C0, owner: "T110" },
  {
    flow: "sessions",
    row: "Sessions / attach",
    methods: ["runs/list", "runs/get", "runs/events", "runs/subscribe", "content/read"],
    tier: C0,
    owner: "T95b",
  },
  {
    flow: "close",
    row: "Close / cancel / detach",
    methods: ["runs/close", "runs/cancel"],
    tier: C0,
    owner: "T110",
  },
  {
    flow: "resume",
    row: "Resume / unpark",
    methods: ["runs/get", "runs/resume"],
    tier: C0,
    operations: [RUN_GET, resumeOf("runs/resume")],
  },
  {
    flow: "unpark",
    row: "Resume / unpark",
    methods: ["runs/get", "runs/unpark"],
    tier: C0,
    operations: [RUN_GET, resumeOf("runs/unpark")],
  },
  {
    flow: "fork",
    row: "Fork / continue completed run",
    methods: ["runs/subscribe"],
    capability: "runs.fork",
    tier: { inProcess: "C1", wire: "C2" },
  },
  {
    flow: "approve",
    row: "Approve / deny",
    methods: ["approvals/list", "approvals/watch", "content/read", "approvals/answer"],
    tier: C0,
    owner: "T110",
  },
  {
    flow: "diff",
    row: "Diff / patch review",
    methods: ["runs/events", "content/read"],
    tier: C0,
    owner: "T95b",
    operations: [readOf("runs/events", "run.observe"), readOf("content/read", "content.read")],
  },
  {
    flow: "diff-workspace",
    row: "Diff / patch review",
    methods: ["content/read"],
    capability: "runs/diff (workspace-current)",
    tier: C0,
    owner: "T95b",
  },
  {
    flow: "headless",
    row: "Headless run / wait / inspect",
    methods: ["runs/start", "runs/get", "runs/subscribe", "runs/events", "content/export"],
    tier: C0,
    owner: "T96",
  },
  {
    flow: "acp",
    row: "ACP agent",
    methods: ["runs/send", "runs/subscribe", "approvals/list", "approvals/answer"],
    capability: "expose",
    tier: C1,
  },
  {
    flow: "idle",
    row: "ACP agent",
    methods: ["runs/start"],
    capability: "activation: await_input",
    tier: C1,
  },
  { flow: "serve", row: "Serve local/team", methods: [], capability: "server", tier: C1 },
  {
    flow: "research",
    row: "Research evidence / child status",
    methods: ["runs/get", "runs/list", "runs/events", "content/read"],
    capability: "the research definition",
    tier: C1,
  },
  {
    flow: "notifications",
    row: "Notifications",
    methods: [],
    capability: "server.sinks",
    tier: C1,
  },
  {
    flow: "export",
    row: "T95: export",
    methods: ["content/export"],
    tier: C0,
    operations: [EXPORT],
  },
  {
    flow: "retention",
    row: "T95: governance",
    methods: [],
    governance: "governance.override",
    tier: C0,
  },
  {
    flow: "hold",
    row: "T95: governance",
    methods: [],
    governance: "governance.holdRestored",
    tier: C0,
  },
  {
    flow: "release",
    row: "T95: governance",
    methods: [],
    governance: "governance.releaseHold",
    tier: C0,
  },
  { flow: "erase", row: "T95: governance", methods: [], governance: "erasure.erase", tier: C0 },
  {
    flow: "resume-approvals",
    row: "T95: resume with pending approvals",
    methods: ["runs/get", "runs/resume", "approvals/list"],
    tier: C0,
  },
  {
    flow: "resume-mcp",
    row: "T95: resume with a required MCP server",
    methods: ["runs/get", "runs/resume"],
    tier: C0,
  },
] satisfies FlowEntry[]);
/**
 * The views' flows (T95b; ADR-372): the `sessions` row with its reads declared, and the install
 * summary over each run's records (U2:671). They join the command tree beside `FLOWS` at the
 * engine's registration point, so the map's own rows and registration stay as they are.
 */
export const VIEW_FLOWS: readonly FlowEntry[] = frozen([
  {
    flow: "sessions",
    row: "Sessions / attach",
    methods: ["runs/list", "runs/get", "runs/events"],
    tier: C0,
    operations: [RUN_GET, readOf("runs/list", "run.observe"), readOf("runs/events", "run.observe")],
  },
  {
    flow: "install",
    row: "Install and clone summary (U2:671)",
    methods: ["runs/get", "runs/events"],
    tier: C0,
    operations: [RUN_GET, readOf("runs/events", "run.observe")],
  },
] satisfies FlowEntry[]);

/** `runs/start`'s declaration: keyed by its operation id, its receipt durable across restarts. */
const START: OperationDeclaration = {
  method: "runs/start",
  tier: C0,
  authority: "run.start",
  idempotency: { key: "operationId", precondition: "none", receipt: "durable" },
  recovery: { ...MUTATION, refusals: ["not_found", "conflict", "config_invalid", "sweep_pending"] },
};
/** A keyed mutation with no head precondition, receipted for one engine's life (T96b). */
const keyedOf = (method: string, authority: string): OperationDeclaration => ({
  method,
  tier: C0,
  authority,
  idempotency: { key: "operationId", precondition: "none", receipt: "engine-life" },
  recovery: { ...MUTATION, refusals: ["not_found", "conflict"] },
});
/**
 * The headless client's flow (T96a; ADR-376): every method its run path calls, each declared, in an
 * entry beside `FLOWS` as the views' are, so the map's own `headless` row stays as landed. T96b adds
 * the signal's cancel, the resume, and the unattended deny's list and answer (ADR-377), and T96c the
 * presentation gate's export, with T95a's `EXPORT` declaration (ADR-378); the client is its own entry,
 * `runHeadless`, never a dispatched flow.
 */
export const HEADLESS_FLOWS: readonly FlowEntry[] = frozen([
  {
    flow: "headless",
    row: "Headless run / wait / inspect",
    methods: [
      "runs/start",
      "runs/get",
      "runs/subscribe",
      "runs/events",
      "runs/cancel",
      "runs/resume",
      "approvals/list",
      "approvals/answer",
      "content/export",
    ],
    tier: C0,
    operations: [
      START,
      RUN_GET,
      readOf("runs/subscribe", "run.observe"),
      readOf("runs/events", "run.observe"),
      keyedOf("runs/cancel", "run.control"),
      resumeOf("runs/resume"),
      readOf("approvals/list", "approval.answer"),
      keyedOf("approvals/answer", "approval.answer"),
      EXPORT,
    ],
  },
] satisfies FlowEntry[]);

const METHOD_NAMES = contractsEngine.ENGINE_METHODS.map((m) => m.name);
const GOVERNANCE_CALLS: readonly GovernanceCall[] = [
  "governance.override",
  "governance.holdRestored",
  "governance.releaseHold",
  "erasure.erase",
];

/**
 * The schema a declaration of `spec`'s method meets: its four parts, the registry's tier and action,
 * a mutation's key, and the `expectedHead` precondition wherever the method's params require one.
 */
function declarationSchema(spec: contractsEngine.MethodSpec): contracts.JsonSchema {
  const mutating = spec.mutating;
  const required = spec.params.required;
  const atHead = Array.isArray(required) && required.includes("expectedHead");
  const part = (required: string[], properties: contracts.JsonSchema) => ({
    type: "object",
    required,
    properties,
  });
  return part(["method", "tier", "authority", "idempotency", "recovery"], {
    tier: part(["inProcess", "wire"], { inProcess: { const: spec.tier }, wire: { const: "C1" } }),
    authority: { const: spec.action },
    idempotency: part(["key", "precondition", "receipt"], {
      key: { const: mutating ? "operationId" : "none" },
      precondition: { const: atHead ? "expectedHead" : "none" },
      receipt: mutating ? { enum: ["engine-life", "durable"] } : { const: "none" },
    }),
    recovery: part(["classes", "refusals", "unknown"], {
      classes: { const: mutating ? [...contractsEngine.MUTATION_CLASSES] : [] },
      refusals: { type: "array", items: { type: "string" } },
      unknown: { const: mutating ? "records-then-same-operation" : "none" },
    }),
  });
}
/** `value`'s issues against `schema`, each at `path` under the flow. */
function check(value: unknown, schema: contracts.JsonSchema, path: readonly (string | number)[]) {
  const checked = contracts.validator(schema)(value);
  return checked.ok ? [] : checked.error.map((i) => ({ ...i, path: [...path, ...i.path] }));
}

/** The typed issues of `entry`'s mapping and declarations against the engine registry; none when they agree. */
export function flowIssues(entry: FlowEntry): contracts.Issue[] {
  const issues = check(entry.methods, { type: "array", items: { enum: METHOD_NAMES } }, [
    entry.flow,
    "methods",
  ]);
  if (entry.governance !== undefined) {
    issues.push(...check(entry.governance, { enum: [...GOVERNANCE_CALLS] }, [entry.flow]));
  }
  for (const [n, operation] of (entry.operations ?? []).entries()) {
    const at = [entry.flow, "operations", n];
    const mapped = METHOD_NAMES.filter((m) => entry.methods.includes(m));
    const method = check(operation?.method, { enum: mapped }, [...at, "method"]);
    const spec = contractsEngine.methodSpec(operation?.method);
    issues.push(
      ...(method.length > 0 || !spec ? method : check(operation, declarationSchema(spec), at)),
    );
  }
  return issues;
}

/** What a map registers: the flows that join the command tree, and every typed issue of the rest. */
export interface FlowRegistration {
  readonly flows: readonly FlowEntry[];
  readonly issues: readonly contracts.Issue[];
}
/**
 * Registers the flows of `entries` that agree with the registry and are declared: refused by their
 * capability, made through a governance call, or with each operation declared. A flow with an issue
 * does not register, and neither does a flow with no declaration yet.
 */
export function registerFlows(entries: readonly FlowEntry[] = FLOWS): FlowRegistration {
  const flows: FlowEntry[] = [];
  const issues: contracts.Issue[] = [];
  for (const entry of entries) {
    const found = flowIssues(entry);
    const declared =
      entry.capability !== undefined ||
      entry.governance !== undefined ||
      (entry.operations?.length ?? 0) > 0;
    if (found.length === 0 && declared) {
      flows.push(entry);
    }
    issues.push(...found);
  }
  return Object.freeze({ flows: Object.freeze(flows), issues: Object.freeze(issues) });
}

/** The refusal of a flow C0 does not serve: the registry's own error, naming the flow, its mapping and its tier. */
export interface FlowUnavailable extends contracts.Refusal {
  readonly code: "engine/feature_unavailable";
  readonly flow: string;
  readonly mapping: Pick<FlowEntry, "methods" | "capability" | "governance">;
  readonly tier: FlowTier;
  /** The method or capability the engine does not serve. */
  readonly missing: string;
}
/** `entry`'s refusal, for the method or capability `missing`; by default its capability. */
export function flowUnavailable(entry: FlowEntry, missing?: string): FlowUnavailable {
  const named = missing ?? entry.capability ?? entry.flow;
  const { methods, capability, governance } = entry;
  return Object.freeze({
    kind: "refused",
    code: "engine/feature_unavailable",
    reason: `the ${entry.flow} flow needs ${named}, which this engine does not serve`,
    flow: entry.flow,
    mapping: {
      methods,
      ...(capability ? { capability } : {}),
      ...(governance ? { governance } : {}),
    },
    tier: entry.tier,
    missing: named,
  });
}
