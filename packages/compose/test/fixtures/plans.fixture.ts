// Code-built plan fixtures for compose (T22; AC1–AC8): synthetic declarations of every C0 slot kind,
// the bound seams' records, a run and its store scope, and admission records. Component kinds,
// knobs and digests are illustrative; nothing here names a real package's code.
import { type Digest, type RunRef, digest, unwrap } from "@heniochos/contracts";
import type { AdmittedSubject } from "@heniochos/contracts/authority";
import {
  type ComponentDeclaration,
  type ResolvedPlan,
  SLOT_KEYS,
} from "@heniochos/contracts/compose";
import type { CodePlan, PlanComponent } from "@heniochos/compose";

export const H = (c: string): Digest => `sha256:${c.repeat(64)}`;
/** A stable code digest per kind, as a host reads it from install metadata. */
export const codeOf = (kind: string): Digest => unwrap(digest({ code: kind }));

export const SCOPE = {
  deployment: "dep-1",
  tenant: "ten-1",
  store: "store-1",
  storeEpoch: 1,
} as RunRef["scope"];
export const RUN = { scope: SCOPE, run: "run-1" } as RunRef;
export const OTHER_RUN = { scope: SCOPE, run: "run-2" } as RunRef;

export const ENVELOPE: ResolvedPlan["bindings"]["envelope"] = {
  profile: "default@1",
  budget: {
    steps: 60,
    model_calls: 80,
    input_tokens: 400000,
    output_tokens: 40000,
    total_tokens: 440000,
    cost_usd: { coefficient: "200", scale: 2 },
    turn_wall_ms: 1800000,
    run_wall_ms: 3600000,
    sandbox_ms: 1800000,
    tool_calls: 200,
    spawns: 0,
    recursion_depth: 1,
    ledger_events: "not-enforced",
  },
  onExhausted: "end",
  guards: {
    maxConsecutiveMalformed: 3,
    maxConsecutiveToolErrors: 5,
    maxIdenticalToolErrors: 3,
    noProgressMs: 600000,
    maxParallelCalls: 4,
  },
  timeouts: {
    modelFirstChunkMs: 60000,
    modelCallMs: 600000,
    toolCallMs: 120000,
    stepMs: 900000,
    approvalDeadlineMs: 3600000,
  },
  retry: {
    retryable: ["rate_limited", "overloaded", "provider_error", "timeout", "transport"],
    maxAttempts: 4,
    backoff: { initialMs: 1000, factor: 2, capMs: 30000, jitter: true, honorRetryAfter: true },
  },
  validation: { maxRepairAttempts: 2 },
  steering: { maxQueued: 8, followUpWhenIdle: true },
  streamRecovery: "retry_step",
};

export const BINDINGS: ResolvedPlan["bindings"] = {
  model: {
    ref: { endpoint: "fixture", model: "fake-model" },
    adapter: { kind: "@heniochos/model#fixtureAdapter", version: "0.1.0", implDigest: H("3") },
  },
  authority: { policyDigest: H("4"), vocabulary: "heniochos/capability@2" },
  sandbox: { backend: "local", configDigest: H("5"), workspaceManifest: H("6") },
  envelope: ENVELOPE,
  effects: { policyDigest: H("7") },
  secrets: [],
};

type Kind = ComponentDeclaration["kind"];
/** A declaration filling `slot`, in process, with no knobs, needs or kinds unless `extra` says so. */
export const declare = (
  kind: Kind,
  slot: string,
  extra: Partial<ComponentDeclaration> = {},
): ComponentDeclaration => ({
  kind,
  version: "0.1.0",
  fills: [slot as ComponentDeclaration["fills"][number]],
  knobs: [],
  needs: [],
  emits: [],
  placement: "in-process",
  ...extra,
});
/** A use of `declaration` with its code digest, unless `extra` overrides it. */
export const use = (
  declaration: ComponentDeclaration,
  extra: Partial<PlanComponent> = {},
): PlanComponent => ({ declaration, implDigest: codeOf(declaration.kind), ...extra });

/** The two slots every native plan fills: neither has a default (K7 §3.4). */
export const ASSEMBLE = declare("@heniochos/context#stableAssembly", SLOT_KEYS.contextAssemble, {
  knobs: [
    {
      name: "budgetTokens",
      schema: { type: "integer", minimum: 1 },
      default: 8000,
      effect: [{ observable: "model-request" }],
      effectTest: "context.assemble.budget",
    },
  ],
});
export const OUTPUT = declare("@heniochos/tools#spillOutput", SLOT_KEYS.toolsOutput);
export const REQUIRED: readonly PlanComponent[] = [use(ASSEMBLE), use(OUTPUT)];

/** A component of each of the five slot kinds (REQ-KRN-202). */
export const STRATEGY = declare("@heniochos/strategies#toolLoop", SLOT_KEYS.controlStrategy);
export const VERIFY_RETRY = declare("@heniochos/strategies#verifyRetry", SLOT_KEYS.controlStrategy);
export const CACHE = declare("@heniochos/model#cacheBreakpoints", SLOT_KEYS.modelRequest, {
  ordering: { position: "outermost" },
});
export const TOOLS = declare("@heniochos/tools#codingTools", SLOT_KEYS.toolsProvider, {
  needs: ["exec"],
});
export const FINISH = declare("@heniochos/kernel#finishTurn", SLOT_KEYS.finishTurn);
export const PROGRESS = declare("@heniochos/trace#progress", SLOT_KEYS.observeOutcome);
export const FIVE_KINDS: readonly PlanComponent[] = [
  ...REQUIRED,
  use(STRATEGY),
  use(CACHE),
  use(TOOLS),
  use(FINISH),
  use(PROGRESS),
];

/** A tool-argument chain: repair, then validate, then strict, declared out of order. */
export const STRICT = declare("@heniochos/tools#strictArgs", SLOT_KEYS.toolsArgs, {
  ordering: { position: "innermost" },
});
export const REPAIR = declare("@heniochos/tools#repairArgs", SLOT_KEYS.toolsArgs, {
  ordering: { wraps: ["@heniochos/tools#validateArgs"] },
});
export const VALIDATE = declare("@heniochos/tools#validateArgs", SLOT_KEYS.toolsArgs, {
  ordering: {
    wrappedBy: ["@heniochos/tools#repairArgs"],
    requires: ["@heniochos/tools#codingTools"],
  },
});

/** A compaction component with two knobs, one research-only. */
export const COMPACT = declare("@heniochos/context#summarizeOldest", SLOT_KEYS.contextCompact, {
  knobs: [
    {
      name: "keepLast",
      schema: { type: "integer", minimum: 1 },
      default: 4,
      effect: [{ observable: "model-request" }],
      effectTest: "context.compact.keep-last",
    },
    {
      name: "aggressive",
      schema: { type: "boolean" },
      default: false,
      effect: [{ observable: "model-request" }],
      effectTest: "context.compact.aggressive",
      researchOnly: true,
    },
  ],
  needs: ["model"],
});

/** A code-built plan over `components`, with the fixture bindings. */
export const plan = (
  components: readonly PlanComponent[],
  extra: Partial<CodePlan> = {},
): CodePlan => ({ components, bindings: BINDINGS, ...extra });

/** Every code digest a plan names, as if an installed Heniochos release listed them all (first-party). */
export const firstPartyOf = (p: CodePlan): Digest[] =>
  [...p.components, ...(p.overlays ?? []).flatMap((o) => o.components ?? [])].flatMap(
    (c) => c.implDigest ?? [],
  );

/** An admission record for `kind`'s code, admitted in the run's scope, out of process unless `tcb` is given. */
export const admission = (kind: string, extra: Partial<AdmittedSubject> = {}): AdmittedSubject => ({
  scope: SCOPE,
  admission: `adm-${kind.slice(kind.indexOf("#") + 1)}` as AdmittedSubject["admission"],
  subject: {
    kind: "executable",
    closure: { schema: { id: "heniochos/closure@1", digest: H("c") }, digest: H("d") },
    installedTree: codeOf(kind),
    transport: H("e"),
  },
  evidence: { schema: { id: "heniochos/evidence-bundle@1", digest: H("a") }, digest: H("b") },
  policy: { schema: { id: "heniochos/trust-policy/extension@1", digest: H("a") }, digest: H("f") },
  state: "admitted",
  ...extra,
});
export const TCB = { inProcess: true, keys: "in-memory-reachable" } as const;
