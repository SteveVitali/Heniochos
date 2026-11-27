// The verify kit's cases for T87 (deliverable 6; SD-140; ADR-282), written so T89's `verify` kit
// runs them in S3: AC1 to AC3 and AC4's gate-side clauses, over the stand-ins in `support.ts`. Each
// imports only public entry points and reads no file (S1). T87a adds the verdict drafts every
// decision carries and the token's head after the validation's own records (T87a ruling 2); the
// kernel's binding and the `completed` summary's recording are the kernel's. T89's cases are in
// `integrity.ts`, and `VERIFY_CASES` runs them with these; T89 holds a lost response (ADR-285).
import { type EventSeq, RefusedError, digest } from "@heniochos/contracts";
import type { TaskContract } from "@heniochos/contracts/harness";
import type { ScorerDeclaration } from "@heniochos/contracts/measurement";
import type { LoopFixture, Scenario } from "@heniochos/testkit";
import {
  type TestCommandConfig,
  bindTaskContract,
  VERDICT_KINDS,
  VERDICT_SCHEMAS,
  checkValidator,
  createCompletionGate,
  createTestCommand,
  taskVerdictDraft,
} from "@heniochos/verify";
import { INTEGRITY_CASES } from "./integrity.js";
import { PROTECTED_CASES } from "./protected-cases.js";
import {
  CONFIG,
  EXHAUSTED,
  H,
  HEAD,
  RUN,
  SUBJECT_CONTEXT,
  VALIDATOR,
  VALIDATOR_CONTEXT,
  type WorldOptions,
  candidate,
  everyDecision,
  receipt,
  taskOf,
  world,
} from "./support.js";

type Check = { readonly name: string; readonly holds: boolean };
const check = (name: string, holds: boolean): Check => ({ name, holds });
const clone = <T>(v: T): T => structuredClone(v);
/** The code and path of a construction's refusal, or `constructed`. */
const refusedBy = (f: () => unknown): string => {
  try {
    f();
    return "constructed";
  } catch (e) {
    const r = e instanceof RefusedError ? e.refusal : undefined;
    return r ? `${r.code} ${(r.path ?? []).join(".")}` : "threw";
  }
};
/** The issues binding `task` returns, as `code path` lines. */
const issues = (task: unknown): string[] => {
  const b = bindTaskContract(task);
  return b.ok ? [] : b.error.map((i) => `${i.code} ${i.path.join(".")}`);
};
const without = (task: TaskContract, path: readonly (string | number)[]): unknown => {
  const t = clone(task) as unknown as Record<string, unknown>;
  const parent = path.slice(0, -1).reduce<Record<string, unknown>>((o, k) => o[k] as never, t);
  delete parent[path.at(-1) as string];
  return t;
};
/** A gate over one validator's world. */
const gateOf = (options: WorldOptions = {}, over: Partial<TaskContract> = {}) => {
  const w = world(options);
  const gate = createCompletionGate(
    { task: taskOf(w.config, over) },
    { run: RUN, validator: w.command, snapshot: w.snapshot },
  );
  return { ...w, gate };
};
const REQUIREMENT = taskOf().requirements[0] as TaskContract["requirements"][number];

/** AC1, REQ-KRN-600: every bound field is required by name; a version or identity left out refuses. */
const boundFields: Scenario<LoopFixture> = {
  id: "verify.task-contract.bound-fields",
  async run() {
    const task = taskOf();
    const r = (i: number, ...p: string[]) => ["requirements", i, ...p];
    const cases: [string, readonly (string | number)[]][] = [
      ["predicate version", r(0, "predicate", "definition")],
      ["oracle identity", r(0, "oracle", "component", "implDigest")],
      ["oracle config", r(0, "oracle", "configDigest")],
      ["evidence", r(0, "evidence")],
      ["scope", ["scope", "workspace"]],
      ["freshness", r(0, "freshness", "workspace")],
      ["coverage", r(0, "coverage", "domain")],
      ["adequacy limits", r(0, "coverage", "acceptedLimitations")],
      ["policy", r(0, "onNotScorable")],
      ["round bound", ["maxRounds"]],
    ];
    const latest = clone(task) as unknown as {
      requirements: { freshness: { workspace: string } }[];
    };
    (latest.requirements[0] as { freshness: { workspace: string } }).freshness.workspace = "latest";
    const two = taskOf(CONFIG, {
      requirements: [REQUIREMENT, { ...REQUIREMENT, id: "lint" }],
      acceptance: { required: ["tests", "lint"], mode: "all", class: "verified" },
    });
    return [
      check("a complete contract binds", issues(task).length === 0),
      ...cases.map(([name, path]) => {
        const field = path.join(".");
        return check(
          `missing ${name} names ${field}`,
          issues(without(task, path)).includes(`verify/field_missing ${field}`),
        );
      }),
      check(
        "an invalid freshness is refused as invalid, by name",
        issues(latest).includes("verify/field_invalid requirements.0.freshness.workspace"),
      ),
      check(
        "two required predicates are C1 (feature_unavailable)",
        issues(two).includes("verify/feature_unavailable acceptance.required"),
      ),
      check(
        "contracts' binder rules still apply: a stopOn instance bound to nothing",
        issues(
          taskOf(CONFIG, {
            binding: {
              stopOn: ["tests-pass", "other"],
              aggregation: task.binding.aggregation,
            } as unknown as TaskContract["binding"],
          }),
        ).includes("verify/binder_unbound binding.stopOn.1"),
      ),
    ];
  },
};

/** AC1, REQ-KRN-600: the bound contract is immutable, and its identity moves with any predicate. */
const identity: Scenario<LoopFixture> = {
  id: "verify.task-contract.identity",
  async run() {
    const input = taskOf();
    const a = bindTaskContract(input);
    const b = bindTaskContract(taskOf());
    const changed = taskOf(
      CONFIG,
      {},
      {
        predicate: {
          kind: "assertion-group",
          definition: { schema: { id: "heniochos/case@1", digest: H("c") }, digest: H("d") },
        },
      },
    );
    const c = bindTaskContract(changed);
    if (!a.ok || !b.ok || !c.ok) {
      return [check("the fixtures bind", false)];
    }
    const before = a.value.identity;
    (input as unknown as { maxRounds: number }).maxRounds = 9;
    let frozen = false;
    try {
      (a.value.contract as unknown as { maxRounds: number }).maxRounds = 9;
    } catch {
      frozen = true;
    }
    return [
      check(
        "the identity is the canonical digest",
        digest(a.value.contract).ok &&
          a.value.identity === (digest(a.value.contract) as { value: string }).value,
      ),
      check("equal content, equal identity", a.value.identity === b.value.identity),
      check("a changed predicate version is a new identity", c.value.identity !== a.value.identity),
      check(
        "the caller's later edit changes nothing bound",
        a.value.contract.maxRounds === 3 && a.value.identity === before,
      ),
      check(
        "the bound contract is frozen",
        frozen && Object.isFrozen(a.value.contract.requirements[0]),
      ),
      check(
        "the required predicate is listed",
        a.value.required.map((x) => x.id).join() === "tests",
      ),
    ];
  },
};

/** AC1, REQ-KRN-608: a validator and a scorer emit the one shared record under distinct control contracts. */
const sharedRecord: Scenario<LoopFixture> = {
  id: "verify.shared-record.validator-and-scorer",
  async run() {
    const w = world();
    const target = { run: RUN, head: HEAD, snapshot: H("1") };
    const v = await w.judge(REQUIREMENT, target);
    const { threshold: _, ...rest } = VALIDATOR.declaration;
    const scorer: ScorerDeclaration = { ...rest, gating: false };
    const frozenSubject = { schema: { id: "heniochos/case@1", digest: H("c") }, digest: H("5") };
    const s = await w.command.score(frozenSubject, scorer);
    const keys = (o: object) => Object.keys(o).sort().join();
    const scored = s.ok ? s.value : undefined;
    return [
      check(
        "the validator's record is T86's shared record",
        v.record !== undefined && keys(v.record) === "declaration,outcome,scorer",
      ),
      check(
        "the scorer's record has the same shape",
        scored !== undefined && keys(scored) === "declaration,outcome,scorer",
      ),
      check(
        "both carry one scored outcome",
        v.record?.outcome.kind === "scored" && scored?.outcome.kind === "scored",
      ),
      check(
        "the validator adds its control: a verdict and a handling",
        v.verdict.status === "demonstrated" && v.handling === "pass",
      ),
      check(
        "the scorer's result is the record alone, its target the frozen subject with no task",
        scored?.outcome.target.digest === H("5") && !("verdict" in (scored ?? {})),
      ),
      check(
        "a scorer's non-gating declaration is no validator's",
        !checkValidator({
          ...w.command.binding,
          validator: { declaration: scorer, onNotScorable: "retry" },
        }).ok,
      ),
      check(
        "each spend is tagged by purpose: validation, then judge",
        w.intents.map((i) => (i as { purpose: string }).purpose).join() === "validation,judge",
      ),
    ];
  },
};

/** AC2, REQ-KRN-609: a validator without its pass rule or either policy is refused, and so is one that disagrees with its requirement. */
const declaredPolicy: Scenario<LoopFixture> = {
  id: "verify.validator.declared-policy",
  async run() {
    const d = world().deps;
    const config = (over: Record<string, unknown>) => ({ ...CONFIG, ...over }) as TestCommandConfig;
    const noRule = { ...VALIDATOR, declaration: { ...VALIDATOR.declaration, gating: false } };
    const noHandling = { declaration: VALIDATOR.declaration } as unknown as typeof VALIDATOR;
    const { onFail: _, ...noFail } = CONFIG;
    const w = world();
    const conflict = taskOf(CONFIG, {}, { onFail: "block" });
    const otherOracle = taskOf(
      CONFIG,
      {},
      { oracle: { ...REQUIREMENT.oracle, configDigest: H("8") } },
    );
    const gate = (task: TaskContract) => () =>
      createCompletionGate({ task }, { run: RUN, validator: w.command, snapshot: w.snapshot });
    return [
      check(
        "no pass rule: pass_rule_missing",
        refusedBy(() => createTestCommand(config({ validator: noRule }), d)) ===
          "pass_rule_missing validator.declaration",
      ),
      check(
        "no not-scorable policy: policy_missing",
        refusedBy(() => createTestCommand(config({ validator: noHandling }), d)) ===
          "policy_missing validator.onNotScorable",
      ),
      check(
        "no failure policy: policy_missing",
        refusedBy(() => createTestCommand(noFail as TestCommandConfig, d)) ===
          "policy_missing onFail",
      ),
      check(
        "a policy the requirement does not declare: policy_conflict",
        refusedBy(gate(conflict)) === "policy_conflict policy",
      ),
      check(
        "not the requirement's exact oracle: oracle_mismatch",
        refusedBy(gate(otherOracle)) === "oracle_mismatch oracle",
      ),
      check(
        "its exact oracle with the same policies binds",
        refusedBy(gate(taskOf())) === "constructed",
      ),
    ];
  },
};

/** AC2, REQ-KRN-609, -610: unsupported, inconclusive, not-run and instrument error each keep their own reason, and none is a behavioural failure. */
const reasons: Scenario<LoopFixture> = {
  id: "verify.verdict.non-behavioural-reasons",
  async run() {
    const target = { run: RUN, head: HEAD, snapshot: H("1") };
    const run = async (options: WorldOptions, requirement = REQUIREMENT) =>
      world(options).judge(requirement, target);
    const schemaPredicate = {
      ...REQUIREMENT,
      predicate: { ...REQUIREMENT.predicate, kind: "schema" as const },
    };
    const results = {
      unsupported: await run({}, schemaPredicate),
      inconclusive: await run({ scripts: [{ code: 0, stdout: receipt(3, 2) }] }),
      notRun: await run({ permit: false }),
      instrument: await run({ scripts: [{ code: 0, stdout: "no receipt\n" }] }),
      timeout: await run({ scripts: [{ killed: "timeout" }] }),
      failure: await run({ scripts: [{ code: 1, stdout: receipt(3, 2) }] }),
    };
    const line = (r: (typeof results)["unsupported"]) =>
      r.verdict.status === "unproven"
        ? `${r.verdict.detail}:${r.verdict.reason}`
        : r.verdict.status;
    const nonBehavioural = [
      results.unsupported,
      results.inconclusive,
      results.notRun,
      results.instrument,
      results.timeout,
    ];
    return [
      check("unsupported", line(results.unsupported) === "unsupported:unsupported"),
      check(
        "inconclusive: the exit code and the receipt disagree",
        line(results.inconclusive) === "inconclusive:inconclusive",
      ),
      check(
        "not run: the validator's own decision denied it",
        line(results.notRun) === "not-run:validation_denied" && results.notRun.record === undefined,
      ),
      check(
        "instrument error: no receipt",
        line(results.instrument) === "instrument-error:receipt_invalid" &&
          results.instrument.record?.outcome.kind === "errored",
      ),
      check(
        "a timeout is not-scorable verifier_timeout",
        line(results.timeout) === "not-scorable:verifier_timeout",
      ),
      check(
        "their reasons are all distinct",
        new Set(nonBehavioural.map(line)).size === nonBehavioural.length,
      ),
      check(
        "none of them is a behavioural failure",
        nonBehavioural.every((r) => r.verdict.status === "unproven"),
      ),
      check(
        "a failing suite is the behavioural failure, refuted",
        results.failure.verdict.status === "refuted" &&
          results.failure.record?.outcome.kind === "scored",
      ),
      check(
        "an unsupported predicate ran no command and blocks",
        results.unsupported.effect === undefined && results.unsupported.handling === "block",
      ),
    ];
  },
};

/** AC2, REQ-KRN-610: exit 0 with zero executed assertions does not demonstrate the predicate. */
const zeroAssertions: Scenario<LoopFixture> = {
  id: "verify.verdict.exit-zero-no-assertions",
  async run() {
    const target = { run: RUN, head: HEAD, snapshot: H("1") };
    const empty = await world({ scripts: [{ code: 0, stdout: receipt(0, 0) }] }).judge(
      REQUIREMENT,
      target,
    );
    const few = await world({
      scripts: [{ code: 0, stdout: receipt(2, 0) }],
      config: { minExecuted: 3 },
    }).judge(REQUIREMENT, target);
    const covered = await world({ scripts: [{ code: 0, stdout: receipt(3, 0) }] }).judge(
      REQUIREMENT,
      target,
    );
    const g = gateOf({ scripts: [{ code: 0, stdout: receipt(0, 0) }] });
    const decision = await g.gate.beforeFinish(candidate());
    return [
      check(
        "exit 0 and no assertion is not demonstrated",
        empty.verdict.status === "unproven" && empty.handling !== "pass",
      ),
      check(
        "it reads not demonstrated within coverage",
        empty.verdict.status === "unproven" && empty.verdict.reason === "evidence_incomplete",
      ),
      check(
        "its record is not-scorable, never a scored pass",
        empty.record?.outcome.kind === "not-scorable",
      ),
      check(
        "fewer than the admitted minimum is the same",
        few.verdict.status === "unproven" && few.verdict.reason === "evidence_incomplete",
      ),
      check(
        "the admitted coverage demonstrates, within its adequacy",
        covered.verdict.status === "demonstrated" && covered.verdict.adequacy === "bounded-fixture",
      ),
      check("the gate does not allow a finish on it", decision.kind !== "allow"),
    ];
  },
};

/** AC3, REQ-KRN-618: the validation is decided with its own authority, through the gate, in its own sandbox. */
const ownAuthority: Scenario<LoopFixture> = {
  id: "verify.test-command.own-authority",
  async run() {
    const w = world();
    await w.judge(REQUIREMENT, { run: RUN, head: HEAD, snapshot: H("1") });
    const [decision] = w.validatorDecide.journal;
    const bare = world({ isolation: "none" });
    const unboxed = await bare.judge(REQUIREMENT, {
      run: RUN,
      head: HEAD,
      snapshot: H("1"),
    });
    return [
      check(
        "the gate decided under the validator's context",
        w.log.contexts.length === 1 && w.log.contexts[0] === VALIDATOR_CONTEXT,
      ),
      check(
        "that context is not the subject's",
        VALIDATOR_CONTEXT.principal !== SUBJECT_CONTEXT.principal &&
          VALIDATOR_CONTEXT.policy.digest !== SUBJECT_CONTEXT.policy.digest,
      ),
      check(
        "the decision record is the validator's own",
        w.validatorDecide.journal.length === 1 && decision?.verdict === "permit",
      ),
      check("the subject's grants were never asked", w.subjectDecide.journal.length === 0),
      check(
        "the one requirement is exec of exactly the protected command",
        JSON.stringify((w.intents[0] as { requirement: unknown }).requirement).includes(
          `"program":"${CONFIG.argv[0]}"`,
        ),
      ),
      check(
        "the command ran once, through the gate's dispatch",
        w.log.markers === 1 && w.calls.join("|") === `exec ${CONFIG.argv.join(" ")}`,
      ),
      check(
        "a placement that does not sandbox runs nothing",
        unboxed.verdict.status === "unproven" &&
          unboxed.verdict.reason === "sandbox_unavailable" &&
          bare.calls.length === 0,
      ),
    ];
  },
};

/** AC3, REQ-KRN-618: no cleanup command runs outside the recorded effects. */
const noCleanup: Scenario<LoopFixture> = {
  id: "verify.test-command.no-cleanup",
  async run() {
    const scripts = [
      { code: 0, stdout: receipt(3, 0) },
      { code: 1, stdout: receipt(3, 1) },
      { killed: "timeout" as const },
      { refused: "unauthorized" },
    ];
    const checks: Check[] = [];
    for (const s of scripts) {
      const w = world({ scripts: [s] });
      await w.judge(REQUIREMENT, { run: RUN, head: HEAD, snapshot: H("1") });
      const label = "code" in s ? `exit ${s.code}` : "killed" in s ? "a timeout" : "a refusal";
      checks.push(
        check(
          `${label}: one exec per recorded effect, nothing else`,
          w.calls.length === w.log.settles.length &&
            w.calls.every((c) => c === `exec ${CONFIG.argv.join(" ")}`),
        ),
      );
    }
    return checks;
  },
};

/**
 * AC3, REQ-KRN-618: an irreversible validation step is not run again after an outcome in doubt. A
 * lost response is held (T89, REQ-KRN-619: no verdict until an authoritative result), and a step
 * stopped at its timeout is judged `verifier_timeout` and blocks unless its class may re-run.
 */
const noIrreversibleRetry: Scenario<LoopFixture> = {
  id: "verify.test-command.no-irreversible-retry",
  async run() {
    const g = gateOf({ lose: true });
    const first = await g.gate.beforeFinish(candidate());
    const again = await g.gate.beforeFinish(candidate());
    const stopped = gateOf({ scripts: [{ killed: "timeout" }] });
    const timedOut = await stopped.gate.beforeFinish(candidate());
    const stoppedAgain = await stopped.gate.beforeFinish(candidate());
    const idem = gateOf({
      scripts: [{ killed: "timeout" }],
      config: { spec: { class: "idempotent", idempotency: "natural", boundary: "workspace" } },
    });
    const retried = await idem.gate.beforeFinish(candidate());
    return [
      check(
        "a lost response is held: no feedback and nothing to commit",
        first.kind === "escalate" && first.feedback.length === 0 && first.drafts.length === 0,
      ),
      check(
        "a later candidate runs nothing again",
        again.kind === "escalate" && g.calls.length === 1,
      ),
      check(
        "an irreversible step stopped at its timeout blocks unavailable, as verifier_timeout",
        timedOut.kind === "block" &&
          timedOut.reason === "verification_unavailable" &&
          timedOut.feedback[0]?.kind === "not-scorable" &&
          timedOut.feedback[0].reason.code === "verifier_timeout",
      ),
      check("and is not run again", stoppedAgain.kind === "block" && stopped.calls.length === 1),
      check(
        "an idempotent step stopped at its timeout may retry its round",
        retried.kind === "retry",
      ),
    ];
  },
};

/** AC4 (gate side), REQ-KRN-612: only a demonstration on the current snapshot and head is admitted. */
const staleSnapshot: Scenario<LoopFixture> = {
  id: "verify.gate.stale-snapshot",
  async run() {
    const moving = gateOf({ moveOnExec: true });
    const during = await moving.gate.beforeFinish(candidate());
    const g = gateOf();
    const allowed = await g.gate.beforeFinish(candidate());
    if (allowed.kind !== "allow") {
      return [check("the passing fixture allows", false)];
    }
    const { token } = allowed;
    const headMoved = await g.gate.admit(token, { head: (HEAD + 1) as typeof HEAD });
    const forged = await g.gate.admit({ ...token, snapshot: H("3") }, { head: HEAD });
    g.workspace.digest = H("2");
    const wsMoved = await g.gate.admit(token, { head: HEAD });
    g.workspace.digest = H("1");
    const current = await g.gate.admit(token, { head: HEAD });
    const reused = await g.gate.admit(token, { head: HEAD });
    const code = (r: {
      ok: boolean;
      error?: { code: string; path?: readonly (string | number)[] };
    }) => (r.ok ? "ok" : `${r.error?.code} ${(r.error?.path ?? []).join(".")}`);
    return [
      check(
        "a workspace moved during the check is stale evidence, not an allow",
        during.kind === "retry" &&
          during.feedback[0]?.kind === "not-scorable" &&
          during.feedback[0].reason.code === "evidence_stale",
      ),
      check(
        "the token binds the run, the task, the head and the snapshot",
        token.head === HEAD && token.snapshot === H("1") && token.task === g.gate.task.identity,
      ),
      check("a moved head is refused", code(headMoved) === "completion_stale head"),
      check("a token this gate did not issue is refused", code(forged) === "token_invalid token"),
      check("a stale snapshot is refused", code(wsMoved) === "completion_stale snapshot"),
      check("the current snapshot and head are admitted", code(current) === "ok"),
      check("a token is admitted once", code(reused) === "token_invalid token"),
    ];
  },
};

/** AC4 (gate side), REQ-KRN-613: a valid submission stays a finish candidate until the tests pass, unrepaired. */
const finishCandidate: Scenario<LoopFixture> = {
  id: "verify.gate.finish-candidate",
  async run() {
    const g = gateOf({
      scripts: [
        { code: 1, stdout: receipt(3, 1) },
        { code: 0, stdout: receipt(3, 0) },
      ],
    });
    const submitted = candidate();
    const before = JSON.stringify(submitted);
    const first = await g.gate.beforeFinish(submitted);
    const second = await g.gate.beforeFinish(submitted);
    return [
      check(
        "before the tests pass, the submission is not allowed",
        first.kind === "retry" && first.round === 1 && first.rounds === 3,
      ),
      check("its feedback is the failing record", first.feedback[0]?.kind === "scored"),
      check(
        "the candidate is unchanged, and no decision carries a repaired result",
        JSON.stringify(submitted) === before && !("result" in first) && !("result" in second),
      ),
      check(
        "once the tests pass, it is allowed with a passed required verification",
        second.kind === "allow" &&
          second.verification.required &&
          second.verification.status === "passed",
      ),
      check("each round ran the command once", g.calls.length === 2),
    ];
  },
};

/** AC4 (gate side), REQ-KRN-617: retry exhaustion ends failed or unavailable, never allowed. */
const exhaustion: Scenario<LoopFixture> = {
  id: "verify.gate.retry-exhaustion",
  async run() {
    const failing = gateOf({
      scripts: [
        { code: 1, stdout: receipt(3, 1) },
        { code: 1, stdout: receipt(3, 1) },
        { code: 1, stdout: receipt(3, 1) },
        { code: 0, stdout: receipt(3, 0) },
      ],
    });
    const kinds: string[] = [];
    for (let i = 0; i < 4; i += 1) {
      const d = await failing.gate.beforeFinish(candidate());
      kinds.push(d.kind === "block" ? `block:${d.reason}` : d.kind);
    }
    const unscorable = gateOf(
      {
        scripts: [{ killed: "timeout" }],
        config: { spec: { class: "idempotent", idempotency: "natural", boundary: "workspace" } },
      },
      { maxRounds: 2 },
    );
    const u = [
      await unscorable.gate.beforeFinish(candidate()),
      await unscorable.gate.beforeFinish(candidate()),
    ];
    const blocked = gateOf({
      scripts: [{ code: 1, stdout: receipt(3, 1) }],
      config: { onFail: "block" },
    });
    const b = await blocked.gate.beforeFinish(candidate());
    return [
      check(
        "three rounds, then verification_failed, and it stays failed",
        kinds.join() === "retry,retry,block:verification_failed,block:verification_failed",
      ),
      check(
        "a later passing suite is never run to override it",
        failing.calls.length === 3 && failing.gate.rounds() === 3,
      ),
      check(
        "not-scorable exhaustion is verification_unavailable",
        u.map((d) => d.kind).join() === "retry,block" &&
          u[1]?.kind === "block" &&
          u[1].reason === "verification_unavailable",
      ),
      check(
        "a block policy fails at once",
        b.kind === "block" && b.reason === "verification_failed" && blocked.calls.length === 1,
      ),
    ];
  },
};

/** AC4 (gate side), REQ-SCOPE-311: a verifier the budget ceiling removed ends with the ceiling's exit, never success. */
const budgetRemoved: Scenario<LoopFixture> = {
  id: "verify.gate.budget-removed-verifier",
  async run() {
    const g = gateOf({ budget: { kind: "stop", outcome: EXHAUSTED } });
    const finish = candidate({ reason: "answered" });
    const d = await g.gate.beforeFinish(finish);
    const later = await g.gate.beforeFinish(finish);
    const refused = gateOf({
      budget: { kind: "refused", code: "budget_unpriced", reason: "the spend is unpriced" },
    });
    const r = await refused.gate.beforeFinish(finish);
    return [
      check(
        "the decision is the ceiling's own typed exit",
        d.kind === "exhausted" && d.outcome === EXHAUSTED,
      ),
      check("the verifier never ran", g.calls.length === 0 && g.log.contexts.length === 0),
      check("a later finish, whatever it claims, is the same exit", later.kind === "exhausted"),
      check(
        "a refused admission is not run and blocks unavailable",
        r.kind === "block" && r.reason === "verification_unavailable" && refused.calls.length === 0,
      ),
    ];
  },
};

/** The unverified task class: no validator is required, so the finish is allowed with verification not run. */
const unverified: Scenario<LoopFixture> = {
  id: "verify.gate.unverified-task",
  async run() {
    const w = world();
    const task = taskOf(CONFIG, {
      acceptance: { required: [], mode: "all", class: "unverified" },
      binding: { stopOn: [], aggregation: taskOf().binding.aggregation },
    });
    const gate = createCompletionGate({ task }, { run: RUN, snapshot: w.snapshot });
    const d = await gate.beforeFinish(candidate({ reason: "answered" }));
    const wrong = await gate.beforeFinish(
      candidate({ run: { ...RUN, run: "run-other" } as typeof RUN }),
    );
    return [
      check("the gate is not required", gate.required === false),
      check(
        "the finish is allowed with verification not run and not required",
        d.kind === "allow" && !d.verification.required && d.verification.status === "not-run",
      ),
      check("no command ran", w.calls.length === 0),
      check("a candidate of another run is never allowed", wrong.kind === "block"),
    ];
  },
};

/** Whether two values have one canonical form. */
const sameAs = (a: unknown, b: unknown): boolean => {
  const [x, y] = [digest(a), digest(b)];
  return x.ok && y.ok && x.value === y.value;
};
type Payload = Record<string, unknown> & {
  readonly decision?: Record<string, unknown>;
  readonly record?: Record<string, unknown>;
};
/** T87a deliverable 2, REQ-KRN-621: every decision carries its verdicts as drafts, the token on allow only. */
const verdictDrafts: Scenario<LoopFixture> = {
  id: "verify.gate.verdict-drafts",
  async run() {
    const all = await everyDecision();
    const verified = [all.allow, all.retry, all.escalate, all.block, all.exhausted];
    const payloads = (d: (typeof verified)[number]) => d.drafts.map((x) => x.payload as Payload);
    const taskOfDecision = (d: (typeof verified)[number]) => payloads(d).at(-1) as Payload;
    const kinds = verified.map((d) => d.drafts.map((x) => x.kind).join());
    const both = `${VERDICT_KINDS.requirement},${VERDICT_KINDS.task}`;
    const schemas = Object.values(all).flatMap((d) => d.drafts.map((x) => [x.kind, x.schema]));
    const named = schemas.every(([kind, schema]) =>
      kind === VERDICT_KINDS.task
        ? schema === VERDICT_SCHEMAS.task
        : schema === VERDICT_SCHEMAS.requirement,
    );
    const allow = all.allow.kind === "allow" ? all.allow : undefined;
    const token = allow ? taskOfDecision(allow).token : undefined;
    const block = all.block.kind === "block" ? all.block : undefined;
    const records = verified.map((d) => {
      const r = payloads(d)[0]?.record;
      const f = d.feedback[0];
      return f ? r?.outcome === f.kind && sameAs(r?.target, f.target) : !r;
    });
    return [
      check(
        "each verified decision carries the round's requirement verdict, then its task verdict",
        kinds.every((k) => k === both),
      ),
      check(
        "an unverified allow carries its task verdict alone",
        all.unverified.drafts.map((x) => x.kind).join() === VERDICT_KINDS.task,
      ),
      check("each draft names its committed schema", named),
      check(
        "the task verdict states the decision's kind, a block's reason and a retry's round",
        verified.every((d) => taskOfDecision(d).decision?.kind === d.kind) &&
          taskOfDecision(all.block).decision?.blocked === block?.reason &&
          taskOfDecision(all.retry).decision?.round === 1 &&
          taskOfDecision(all.retry).decision?.rounds === 3,
      ),
      check(
        "the token is recorded on allow only, as the decision's, with the fence at its head",
        sameAs(token, allow?.token) &&
          taskOfDecision(all.allow).fence === allow?.token.head &&
          [all.retry, all.escalate, all.block, all.exhausted].every(
            (d) => taskOfDecision(d).token === undefined,
          ) &&
          (
            taskVerdictDraft({
              task: H("1"),
              verdicts: [],
              decision: { kind: "retry" },
              ...(allow ? { token: allow.token } : {}),
            }).payload as Payload
          ).token === undefined,
      ),
      check(
        "the requirement verdict holds the feedback's outcome, and no record when the step did not run",
        records.every(Boolean) &&
          payloads(all.exhausted)[0]?.record === undefined &&
          payloads(all.allow)[0]?.status === "demonstrated" &&
          payloads(all.retry)[0]?.status === "refuted",
      ),
    ];
  },
};

/** T87a deliverable 3, REQ-KRN-612: the token binds the head after the validation's own records. */
const headAfterValidation: Scenario<LoopFixture> = {
  id: "verify.gate.head-after-validation",
  async run() {
    let head = HEAD;
    const moved = (HEAD + 2) as EventSeq;
    const w = world({ onExec: () => void (head = moved) });
    const gate = createCompletionGate(
      { task: taskOf(w.config) },
      { run: RUN, validator: w.command, snapshot: w.snapshot, head: async () => head },
    );
    const d = await gate.beforeFinish(candidate());
    if (d.kind !== "allow") {
      return [check("the passing fixture allows", false)];
    }
    const target = (d.drafts.at(-1)?.payload as { target?: { head?: number } }).target;
    const past = await gate.admit(d.token, { head: (moved + 1) as EventSeq });
    const at = await gate.admit(d.token, { head: moved });
    return [
      check(
        "the token binds the head the reader returns after the validation",
        d.token.head === moved,
      ),
      check("the verdict's target keeps the candidate's head", target?.head === HEAD),
      check(
        "a head past the token's is refused stale at the head",
        !past.ok && past.error.code === "completion_stale" && past.error.path?.[0] === "head",
      ),
      check("admit at the token's head passes", at.ok),
    ];
  },
};

/** Every case the verify kit runs in S3: T87's, T87a's, T89's (`INTEGRITY_CASES`) and T89a's (`PROTECTED_CASES`). */
export const VERIFY_CASES: readonly Scenario<LoopFixture>[] = [
  boundFields,
  identity,
  sharedRecord,
  declaredPolicy,
  reasons,
  zeroAssertions,
  ownAuthority,
  noCleanup,
  noIrreversibleRetry,
  staleSnapshot,
  finishCandidate,
  exhaustion,
  budgetRemoved,
  unverified,
  verdictDrafts,
  headAfterValidation,
  ...INTEGRITY_CASES,
  ...PROTECTED_CASES,
];
