// The verify cases' fixtures and stand-ins (T87 deliverable 6; ADR-282; T89's kit): they import only
// public entry points and read no file. A stand-in of T37's `EffectGate` (`run` only, `effects` being
// no edge of `verify`) asks the decision point it is built over and commits each effect's records to
// the subject run's fake ledger, one exec spy logs every handle call (the stand-in placement of the
// `sandboxed-exec` path), and a mutable workspace snapshot lets a case move the workspace mid-check.
// A world's `facts` commit what the kernel, recovery or the principal would: a decision's drafts, an
// effect's resolution, a subject call's approval request and its answer.
import {
  type ContentRef,
  type Digest,
  type EventEnvelope,
  type EventSeq,
  type ImmutableRef,
  type RunRef,
  digest,
  ok,
  refusal,
  unwrap,
} from "@heniochos/contracts";
import type {
  DecisionContext,
  DecisionPoint,
  LabeledRef,
  ProposedEffect,
} from "@heniochos/contracts/authority";
import type { ExecHandle, HolderGeneration } from "@heniochos/contracts/compute";
import type {
  CompletionDecision,
  FinishCandidate,
  TaskContract,
} from "@heniochos/contracts/harness";
import type { ValidatorDeclaration } from "@heniochos/contracts/measurement";
import type {
  DispatchPermit,
  EffectGate,
  EffectOutcome,
  EffectResolution,
  EffectSpec,
  EffectView,
  EventDraft,
  EventSink,
  TerminalOutcome,
} from "@heniochos/contracts/run";
import { createFakeDecisionPoint, createFakeLedger } from "@heniochos/testkit";
import {
  type AttemptLimits,
  TEST_COMMAND_KIND,
  type TestCommandConfig,
  type TestCommandDeps,
  type ValidationAdmission,
  createCompletionGate,
  createTestCommand,
  isHeld,
} from "@heniochos/verify";
import { type OracleOptions, oracleWorld } from "./protected-support.js";

export const H = (c: string) => `sha256:${c.repeat(64)}` as Digest;
export const SCOPE = { deployment: "dep-1", tenant: "ten-1", store: "store-1", storeEpoch: 0 };
export const RUN = { scope: SCOPE, run: "run-subject-1" } as unknown as RunRef;
export const HEAD = 7 as EventSeq;
export const content = (n: number): ContentRef =>
  ({
    digest: `hmac-sha256:${n.toString(16).padStart(64, "0")}`,
    origin: SCOPE,
    erasureScope: "es-1",
    epoch: 1,
    digestDomain: "keyed-content@1",
    byteLength: 8,
  }) as unknown as ContentRef;
const ref = (c: string): ImmutableRef => ({
  schema: { id: "heniochos/case@1", digest: H("c") },
  digest: H(c),
});

/** The test command's pass rule: a binary assertion that must hold, retried when not scorable. */
export const VALIDATOR: ValidatorDeclaration = {
  declaration: {
    scorer: { id: TEST_COMMAND_KIND, version: "0.1.0" },
    scale: { kind: "binary" },
    direction: "higher",
    gating: true,
    threshold: true,
  },
  onNotScorable: "retry",
};
export const PROGRAM = "/opt/fixture/bin/run-tests";
export const CONFIG: TestCommandConfig = {
  instance: "tests-pass",
  version: "0.1.0",
  implDigest: H("9"),
  argv: [PROGRAM, "--all"],
  cwd: "/workspace",
  timeoutMs: 30_000,
  receipt: { executed: "executed", failed: "failed" },
  minExecuted: 1,
  validator: VALIDATOR,
  onFail: "retry",
};
/** A task contract with one required assertion-group predicate whose exact oracle is `config`. */
export function taskOf(
  config: TestCommandConfig = CONFIG,
  over: Partial<TaskContract> = {},
  requirement: Partial<TaskContract["requirements"][number]> = {},
): TaskContract {
  return {
    id: "task-1",
    revision: 0,
    instruction: content(1),
    authoredBy: { kind: "principal", principal: "principal-operator" },
    scope: { workspace: ref("b"), exclusions: [] },
    requirements: [
      {
        id: "tests",
        statement: content(2),
        predicate: { kind: "assertion-group", definition: ref("f") },
        oracle: {
          component: {
            kind: TEST_COMMAND_KIND,
            version: config.version,
            implDigest: config.implDigest,
          },
          configDigest: unwrap(digest(config), "verify"),
          instance: config.instance,
        },
        evidence: [ref("e")],
        trigger: "pre-finish",
        coverage: {
          domain: content(3),
          exclusions: [],
          adequacy: "bounded-fixture",
          acceptedLimitations: [content(4)],
        },
        freshness: { workspace: "exact-generation" },
        onFail: config.onFail,
        onNotScorable: config.validator.onNotScorable,
        ...requirement,
      },
    ],
    acceptance: { required: ["tests"], mode: "all", class: "verified" },
    binding: { stopOn: [config.instance], aggregation: ref("a") },
    maxRounds: 3,
    ...over,
  } as unknown as TaskContract;
}

const context = (principal: string, policy: string): DecisionContext =>
  ({
    run: RUN,
    principal,
    generation: {
      storeEpoch: 0,
      session: 1,
      placement: 1,
      principalPolicy: 1,
      grants: 1,
      writer: 1,
      scopeFreeze: 0,
    },
    policy: ref(policy),
    residency: "unattended",
    approverEligibility: "unattended-deny",
    evaluatedAt: "1970-01-01T00:00:00.000Z",
    budgetAccount: { scope: SCOPE, id: "acct-validation" },
    taintFacts: [],
  }) as unknown as DecisionContext;
/** The subject's own authority, which a validation never uses, and the validator's. */
export const SUBJECT_CONTEXT = context("principal-subject", "3");
export const VALIDATOR_CONTEXT = context("principal-validator", "4");

/** One scripted command result: an exit code with its output, a kill, or a sandbox refusal. */
export type Script =
  | { readonly code: number; readonly stdout?: string }
  | { readonly killed: "timeout" | "stop" }
  | { readonly refused: string };
export const receipt = (executed: number, failed: number) =>
  `ran the suite\n${JSON.stringify({ executed, failed })}\n`;
const stream = (text: string) =>
  new ReadableStream<Uint8Array>({
    start: (c) => (text && c.enqueue(new TextEncoder().encode(text)), c.close()),
  });

/** An exec spy: each call answers the next script (the last repeats), and every handle call is logged. */
export function scriptedExec(
  scripts: readonly Script[],
  options: { readonly isolation?: "emulated" | "none"; readonly onExec?: () => void } = {},
) {
  const calls: string[] = [];
  let n = 0;
  const handle = {
    placement: "placement-validator",
    capabilities: { isolation: options.isolation ?? "emulated" },
    async exec(command: { readonly kind: string; readonly argv?: readonly string[] }) {
      calls.push(`exec ${command.argv?.join(" ") ?? command.kind}`);
      options.onExec?.();
      const s = scripts[Math.min(n++, scripts.length - 1)] as Script;
      if ("refused" in s) {
        return refusal(s.refused, "the sandbox refused the command");
      }
      const exit =
        "killed" in s ? { kind: "killed", by: s.killed } : { kind: "code", code: s.code };
      const out = "stdout" in s ? (s.stdout ?? "") : "";
      return {
        kind: "completed",
        completion: { exit, ms: 5 },
        stdout: stream(out),
        stderr: stream(""),
      };
    },
    readFile: async () => (calls.push("readFile"), refusal("unused", "unused")),
    writeFile: async () => (calls.push("writeFile"), refusal("unused", "unused")),
    list: () => (calls.push("list"), stream("")),
    close: async () => void calls.push("close"),
  };
  return { exec: handle as unknown as ExecHandle, calls };
}

/**
 * A stand-in of T37's gate over `decide`: it asks the decision point with the context it is given,
 * settles a deny `denied`, and otherwise dispatches once and settles the executor's outcome; with
 * `lose`, the first attempt's response is lost after the command ran and its effect settles
 * `unknown`, and with `settle`, the first attempt settles that outcome whatever the executor said. Like T37's gate it commits
 * each effect's intent, marker and settle to the run's records (`sink`) under the effect's ordinal,
 * so a durable completion gate reads its attempts back; `ordinal` numbers every effect of the run.
 */
export function standInGate(
  decide: DecisionPoint,
  options: {
    readonly lose?: boolean;
    readonly settle?: EffectOutcome;
    readonly sink?: EventSink;
    readonly ordinal?: () => number;
  } = {},
) {
  const log = {
    contexts: [] as DecisionContext[],
    markers: 0,
    settles: [] as EffectOutcome[],
  };
  let count = 0;
  const next = options.ordinal ?? (() => (count += 1));
  const record = async (n: number, kind: string, payload: unknown) => {
    await options.sink?.append([
      {
        kind,
        schema: { id: `heniochos/${kind.split(".").slice(1).join("-")}@1`, digest: H("0") },
        scope: { effect: n },
        payload,
      } as unknown as EventDraft,
    ]);
  };
  const gate: Pick<EffectGate, "run"> = {
    async run(proposal, ctx, exec) {
      const effect = { run: ctx.run, ordinal: next() };
      const n = effect.ordinal;
      const proposed = {
        origin: proposal.origin,
        effect,
        args: proposal.args,
        argsDigest: `hmac-sha256:${"a".repeat(64)}`,
        requirements: proposal.requirements,
        effectClass: proposal.spec.class,
        preview: proposal.preview,
        mediation: proposal.mediation,
      } as unknown as ProposedEffect;
      log.contexts.push(ctx);
      await record(n, "effects.effect.intended", {
        correlationId: `e${n}`,
        tool: proposal.tool,
        args: proposal.args,
        delivery: { class: proposal.spec.class },
        timeoutMs: proposal.timeoutMs,
      });
      const decision = await decide.decide(proposed, ctx);
      const tool = proposal.tool.id as unknown as EffectOutcome["tool"];
      const settle = async (outcome: EffectOutcome, state: EffectView["state"], attempts = 1) => {
        log.settles.push(outcome);
        await record(n, "effects.effect.settled", { correlationId: `e${n}`, outcome });
        return ok({ effect, state, outcome, attempts } as unknown as EffectView);
      };
      if (decision.verdict !== "permit") {
        return settle({ kind: "denied", tool }, "settled_denied", 0);
      }
      log.markers += 1;
      await record(n, "effects.effect.dispatched", { correlationId: `e${n}.a1`, attempt: 1 });
      const stop = new AbortController();
      const permit = {
        effect: n,
        attempt: 1,
        key: H("7"),
        deadline: "1970-01-01T00:01:00.000Z",
        signal: stop.signal,
        kill: stop.signal,
      } as unknown as DispatchPermit;
      const outcome: EffectOutcome = await exec(permit).catch(
        () => ({ kind: "unknown", tool, reason: "executor_failed" }) as EffectOutcome,
      );
      // `lose` and `settle` befall the first attempt only, so a later one shows what follows them.
      const first = log.markers === 1;
      const settled =
        first && options.lose
          ? ({ kind: "unknown", tool, reason: "response_lost" } as EffectOutcome)
          : ((first ? options.settle : undefined) ?? outcome);
      return settle(settled, settled.kind === "unknown" ? "settled_unknown" : "settled");
    },
  };
  return { gate, log };
}

export const EXHAUSTED: Extract<TerminalOutcome, { readonly kind: "budget_exhausted" }> = {
  kind: "budget_exhausted",
  dimension: "cost_usd",
  limit: { coefficient: "10", scale: 2 },
  observed: { coefficient: "10", scale: 2 },
  overshoot: "unknown",
  cause: "subject",
} as unknown as Extract<TerminalOutcome, { readonly kind: "budget_exhausted" }>;

export interface WorldOptions {
  readonly scripts?: readonly Script[];
  readonly config?: Partial<TestCommandConfig>;
  readonly permit?: boolean;
  readonly lose?: boolean;
  readonly isolation?: "emulated" | "none";
  readonly budget?: ValidationAdmission;
  /** Moves the workspace snapshot when the command runs (the subject wrote meanwhile). */
  readonly moveOnExec?: boolean;
  /** Called when the command runs, as the run's effect gate moving its head would be (T87a). */
  readonly onExec?: () => void;
  /** The effect settles this outcome, whatever the command did (an unacknowledged cooperative stop, say). */
  readonly settle?: EffectOutcome;
  /** The completion gate reads the run's history back (T89): its counters are the record's. */
  readonly durable?: boolean;
  /** The gate's own bounds (T89). */
  readonly limits?: AttemptLimits;
  /** Each command the placement runs advances the world's clock by this many ms. */
  readonly tick?: number;
  /** Strong verification (T89a): the command declares the protected entries, over the two admissions' view. */
  readonly oracle?: OracleOptions;
}
/** A clock the world sets: its ledger stamps commits on it, and a gate reads its deadline on it. */
export const settableClock = (t = 0) => ({
  t,
  now() {
    return this.t;
  },
});
/** One validator's world: its own decision point, gate, placement and budget, beside the subject's untouched decision point. */
export function world(options: WorldOptions = {}) {
  const oracle = options.oracle ? oracleWorld(options.oracle) : undefined;
  const config = {
    ...CONFIG,
    ...(oracle ? { oracleFiles: oracle.files } : {}),
    ...options.config,
  } as TestCommandConfig;
  const subjectDecide = createFakeDecisionPoint({ permit: ["exec"] });
  const validatorDecide = createFakeDecisionPoint({
    permit: options.permit === false ? [] : ["exec"],
  });
  const clock = settableClock();
  // The subject run's records, as the run's ledger commits them; every effect of the run numbered in turn.
  const ledger = createFakeLedger({ scope: RUN.scope }, { clock });
  const sink = ledger.sink(RUN);
  let effects = 0;
  const ordinal = () => (effects += 1);
  const { gate, log } = standInGate(validatorDecide, {
    lose: options.lose ?? false,
    sink,
    ordinal,
    ...(options.settle ? { settle: options.settle } : {}),
  });
  const workspace = { digest: H("1") };
  const { exec, calls } = scriptedExec(options.scripts ?? [{ code: 0, stdout: receipt(3, 0) }], {
    isolation: options.isolation ?? "emulated",
    onExec: () => {
      if (options.moveOnExec) {
        workspace.digest = H("2");
      }
      clock.t += options.tick ?? 0;
      options.onExec?.();
    },
  });
  const append = async (n: number, kind: string, payload: unknown) =>
    sink.append([
      {
        kind,
        schema: { id: `heniochos/${kind.split(".").slice(1).join("-")}@1`, digest: H("0") },
        scope: { effect: n },
        payload,
      } as unknown as EventDraft,
    ]);
  const facts = {
    /** Commits a decision's drafts, as the kernel does before it acts (T87a). */
    commit: async (d: CompletionDecision) => (d.drafts.length ? sink.append(d.drafts) : undefined),
    /** Commits an effect's one authoritative resolution (T37's CG-5), as recovery or the principal would. */
    resolve: (n: number, resolution: EffectResolution["resolution"], by: EffectResolution["by"]) =>
      append(n, "effects.effect.resolved", { correlationId: `e${n}`, resolution, by }),
    /** A subject call whose decision asked: its intent and its approval request, and no marker. */
    async approval() {
      const n = ordinal();
      await append(n, "effects.effect.intended", {
        correlationId: `e${n}`,
        tool: { id: "fixture.deploy", version: "0.1.0" },
        delivery: { class: "irreversible" },
      });
      await append(n, "authority.approval.requested", { approval: `approval-${n}` });
      return n;
    },
    /** The principal answered `n`'s approval: its call is dispatched once and settles. */
    async answer(n: number) {
      await append(n, "effects.effect.dispatched", { correlationId: `e${n}.a1`, attempt: 1 });
      await append(n, "effects.effect.settled", {
        correlationId: `e${n}`,
        outcome: { kind: "ok", tool: "fixture.deploy", result: content(60) },
      });
    },
    events: async () => {
      const out: EventEnvelope[] = [];
      for await (const e of ledger.events(RUN)) {
        out.push(e);
      }
      return out;
    },
  };
  const intents: unknown[] = [];
  let captured = 0;
  const deps: TestCommandDeps = {
    gate,
    context: VALIDATOR_CONTEXT,
    exec: oracle ? oracle.wrap(exec) : exec,
    fence: { holder: "holder-validator", generation: 1 } as unknown as HolderGeneration,
    budget: {
      admit: async (intent) => (intents.push(intent), options.budget ?? { kind: "admit" }),
    },
    propose: async (intent) =>
      ({
        origin: "kernel",
        tool: { id: intent.tool, version: "0.1.0" },
        args: content(10),
        timeoutMs: intent.timeoutMs,
        requirements: [intent.requirement],
        preview: content(11),
        mediation: {
          origin: "mediated",
          missing: [],
          placement: "workload",
          coverage: [],
          completeness: "complete",
        },
        spec: intent.spec as EffectSpec,
      }) as never,
    capture: async () => {
      captured += 1;
      return ok({ content: content(100 + captured), label: content(200 + captured) } as LabeledRef);
    },
    ...(oracle ? { protection: oracle.protection } : {}),
  };
  const command = createTestCommand(config, deps);
  /** One validation that must reach a verdict: a held result fails the case. */
  const judge = async (...args: Parameters<typeof command.validate>) => {
    const r = await command.validate(...args);
    if (isHeld(r)) {
      throw new Error("the validation was held");
    }
    return r;
  };
  return {
    config,
    command,
    judge,
    deps,
    log,
    calls,
    intents,
    subjectDecide,
    validatorDecide,
    workspace,
    snapshot: async () => workspace.digest,
    clock,
    ledger,
    facts,
    options,
    oracle,
  };
}

/** A finish candidate of the subject run at `head`. */
export const candidate = (over: Partial<FinishCandidate> = {}): FinishCandidate => ({
  run: RUN,
  reason: "submitted",
  result: content(50),
  head: HEAD,
  ...over,
});

/** A completion gate over a world's validator: with `durable`, over the world's run history and clock. */
export const gateIn = (w: ReturnType<typeof world>, over: Partial<TaskContract> = {}) =>
  createCompletionGate(
    { task: taskOf(w.config, over), ...(w.options.limits ? { limits: w.options.limits } : {}) },
    {
      run: RUN,
      validator: w.command,
      snapshot: w.snapshot,
      clock: w.clock,
      ...(w.options.durable ? { history: w.ledger } : {}),
    },
  );
/** A completion gate over one validator's world. */
export const gateOf = (options: WorldOptions = {}, over: Partial<TaskContract> = {}) => {
  const w = world(options);
  return { ...w, gate: gateIn(w, over) };
};
/** One decision of each value (T87a), each from its own gate: allow, retry, escalate, block, exhausted, and an unverified allow. */
export async function everyDecision() {
  const failing = [{ code: 1, stdout: receipt(3, 1) }];
  const unverified = taskOf(CONFIG, {
    acceptance: { required: [], mode: "all", class: "unverified" },
    binding: { stopOn: [], aggregation: taskOf().binding.aggregation },
  });
  return {
    allow: await gateOf().gate.beforeFinish(candidate()),
    retry: await gateOf({ scripts: failing }).gate.beforeFinish(candidate()),
    escalate: await gateOf({ scripts: failing, config: { onFail: "escalate" } }).gate.beforeFinish(
      candidate(),
    ),
    block: await gateOf({ scripts: failing, config: { onFail: "block" } }).gate.beforeFinish(
      candidate(),
    ),
    exhausted: await gateOf({ budget: { kind: "stop", outcome: EXHAUSTED } }).gate.beforeFinish(
      candidate(),
    ),
    unverified: await createCompletionGate(
      { task: unverified },
      { run: RUN, snapshot: world().snapshot },
    ).beforeFinish(candidate()),
  };
}
