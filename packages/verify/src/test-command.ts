/**
 * The test-command validator (SD-140; ADR-282; REQ-KRN-610, REQ-KRN-618; K6 §4.1, §4.4). It runs one
 * protected command as its own effect, with its own explicit authority: the validator's
 * `DecisionContext`, never the subject's, through the injected `EffectGate`, whose decision point
 * alone confers authority, and the validator's sandboxed `ExecHandle`. Each attempt makes exactly
 * one `exec` call and nothing else: no cleanup command runs outside the recorded effect. Its
 * predicate is an assertion group: the command exits 0 and its receipt (the last line of its output,
 * a JSON object) reports at least `minExecuted` executed assertions and no failure. Exit 0 with too
 * few assertions demonstrates nothing (not-scorable `evidence_incomplete`); an exit code and a
 * receipt that disagree are `inconclusive`. An outcome in doubt (a lost response, or a cooperative
 * stop nobody acknowledged) is held (T89; REQ-KRN-619): the attempt keeps its effect's identity and
 * its holds, and no record or verdict is made until an authoritative result resolves it. An
 * irreversible step is never run again after it. The command runs on the `sandboxed-exec` path
 * (K7 §4.4): one sandboxed command per call, each call its own decided effect. The same command also
 * serves as a scorer, over a frozen subject, with the shared record only. A command that declares its
 * protected entries is strong verification (T89a; REQ-KRN-628): it runs nothing unless the oracle's
 * protection holds over the two admissions' view, and a protected entry that changed is never a pass.
 * A declared custody scope keeps every captured output keyed in it (REQ-KRN-629).
 */
import {
  type ByteStream,
  type CallOptions,
  type Digest,
  type ImmutableRef,
  type JsonSchema,
  type Refusal,
  RefusedError,
  type Result,
  canonicalize,
  digest,
  err,
  refusal,
  requireSeams,
  unwrap,
  validateConfig,
} from "@heniochos/contracts";
import type {
  CapabilityRequirement,
  DecisionContext,
  ErasureScopeRef,
  LabeledRef,
} from "@heniochos/contracts/authority";
import type { ComponentPlacement } from "@heniochos/contracts/compose";
import type { Command, ExecHandle, HolderGeneration } from "@heniochos/contracts/compute";
import type {
  ScoreRecord,
  ScorerDeclaration,
  ValidatorDeclaration,
} from "@heniochos/contracts/measurement";
import type {
  AttemptRef,
  DispatchPermit,
  EffectGate,
  EffectOutcome,
  EffectProposal,
  EffectSpec,
  EffectView,
  TerminalOutcome,
} from "@heniochos/contracts/run";
import { PART, type Requirement } from "./contract.js";
import {
  CUSTODY_SCHEMA,
  ORACLE_FILES_SCHEMA,
  type OracleFiles,
  type ProtectionView,
  checkProtection,
  inCustody,
  intact,
} from "./protect.js";
import { type Observed, type ValidatorBinding, checkValidator, shareRecord } from "./record.js";
import {
  type JudgedValidation,
  type TaskValidator,
  type ValidationTarget,
  handlingOf,
  judged,
  verdictOf,
} from "./verdict.js";

/** The tool id a test-command effect is proposed and settled under. */
export const TEST_COMMAND_TOOL = "verify.test-command";
/** The placement a test command runs on (K7 §4.4, the C0 test-command validator's path): one sandboxed command per call, each call an effect. */
export const TEST_COMMAND_PLACEMENT: Extract<ComponentPlacement, "sandboxed-exec"> =
  "sandboxed-exec";
/** The validator's component kind, which a task contract's oracle names exactly. */
export const TEST_COMMAND_KIND = "@heniochos/verify#testCommand" as const;
/** A test command may change what its placement lets it touch, so by default it is never re-run or presumed undone. */
export const TEST_COMMAND_SPEC: EffectSpec = Object.freeze({
  class: "irreversible",
  idempotency: "none",
  boundary: "workspace",
});
/** K6 §4.4's C0 bounds: 60 s per executable, and 1 MiB of output read per attempt. */
export const TEST_COMMAND_LIMITS = Object.freeze({ timeoutMs: 60_000, outputBytes: 1_048_576 });

export interface TestCommandConfig {
  /** The validator instance a task contract's `oracle.instance` and `binding.stopOn` name. */
  readonly instance: string;
  readonly version: string;
  readonly implDigest: Digest;
  /** The protected command: an absolute program, then plain words. */
  readonly argv: readonly string[];
  readonly cwd: string;
  readonly timeoutMs: number;
  /** The receipt's keys: the executed and the failed assertion counts. */
  readonly receipt: { readonly executed: string; readonly failed: string };
  /** The admitted coverage: the fewest executed assertions that can demonstrate the predicate. */
  readonly minExecuted: number;
  /** The pass rule and the not-scorable policy (T86's declaration). */
  readonly validator: ValidatorDeclaration;
  readonly onFail: Requirement["onFail"];
  readonly environment?: Readonly<Record<string, string>>;
  /** The effect's declared class (default `TEST_COMMAND_SPEC`). */
  readonly spec?: EffectSpec;
  /** Strong verification (T89a): the oracle's protected code and expectations, part of its identity. */
  readonly oracleFiles?: OracleFiles;
  /** The custody scope every captured output must be keyed in (T89a). */
  readonly custody?: ErasureScopeRef;
}
/** The one command an attempt runs, as its effect names it. */
export interface TestCommandIntent {
  readonly tool: typeof TEST_COMMAND_TOOL;
  readonly placement: typeof TEST_COMMAND_PLACEMENT;
  readonly instance: string;
  readonly argv: readonly string[];
  readonly requirement: CapabilityRequirement;
  readonly spec: EffectSpec;
  readonly timeoutMs: number;
  /** REQ-KRN-133's purpose: `validation` inside the subject's run, `judge` for an offline score. */
  readonly purpose: "validation" | "judge";
}
/** The budget's answer to one attempt: admitted, stopped with the ceiling's own exit, or refused. */
export type ValidationAdmission =
  | { readonly kind: "admit" }
  | {
      readonly kind: "stop";
      readonly outcome: Extract<TerminalOutcome, { readonly kind: "budget_exhausted" }>;
    }
  | Refusal;
/** Admits each attempt's spend before it is decided; the composition binds it to the right account. */
export interface ValidationBudget {
  admit(intent: TestCommandIntent, options?: CallOptions): Promise<ValidationAdmission>;
}
/** What the validator runs under, all of it its own: the gate, its decision context, its placement and its budget. */
export interface TestCommandDeps {
  readonly gate: Pick<EffectGate, "run">;
  readonly context: DecisionContext;
  readonly exec: ExecHandle;
  readonly fence: HolderGeneration;
  readonly budget: ValidationBudget;
  /** The gate proposal for the intent, with the intent stored as its arguments and preview. */
  readonly propose: (intent: TestCommandIntent) => Promise<EffectProposal>;
  /** The command's output, captured as labelled content. */
  readonly capture: (bytes: Uint8Array) => Promise<Result<LabeledRef, Refusal>>;
  /** The two admissions' view (T89a), required with `oracleFiles`: the protection is checked through it before each attempt. */
  readonly protection?: (options?: CallOptions) => Promise<ProtectionView | Refusal>;
}
export interface TestCommand extends TaskValidator {
  /** The scorer face (REQ-KRN-608): the same command over a frozen subject, under a scorer's declaration, giving the shared record only. */
  score(
    target: ImmutableRef,
    declaration: ScorerDeclaration,
    options?: CallOptions,
  ): Promise<Result<ScoreRecord, Refusal>>;
}

const WORD = { type: "string", minLength: 1, maxLength: 4096, pattern: "^[^\\u0000]*$" };
const ABSOLUTE = { ...WORD, pattern: "^/[^\\u0000]*$" };
const KEY = { type: "string", pattern: "^[A-Za-z_][A-Za-z0-9_]{0,63}$" };
const CONFIG: JsonSchema = {
  type: "object",
  required: ["instance", "version", "implDigest", "argv", "cwd", "timeoutMs", "receipt"],
  additionalProperties: false,
  properties: {
    instance: { type: "string", minLength: 1, maxLength: 256 },
    version: { type: "string", pattern: "^[0-9A-Za-z.+-]{1,64}$" },
    implDigest: { type: "string", pattern: "^sha256:[0-9a-f]{64}$" },
    argv: { type: "array", minItems: 1, maxItems: 256, prefixItems: [ABSOLUTE], items: WORD },
    cwd: ABSOLUTE,
    timeoutMs: { type: "integer", minimum: 1, maximum: TEST_COMMAND_LIMITS.timeoutMs },
    receipt: {
      type: "object",
      required: ["executed", "failed"],
      additionalProperties: false,
      properties: { executed: KEY, failed: KEY },
    },
    minExecuted: { type: "integer", minimum: 1 },
    validator: { type: "object" },
    onFail: {},
    environment: { type: "object", additionalProperties: { type: "string" } },
    spec: { type: "object", required: ["class", "idempotency", "boundary"] },
    oracleFiles: ORACLE_FILES_SCHEMA,
    custody: CUSTODY_SCHEMA,
  },
} as JsonSchema;

const enc = new TextEncoder();
const TOOL = TEST_COMMAND_TOOL as EffectOutcome["tool"];
const canon = (v: unknown): string | undefined => {
  const c = canonicalize(v);
  return c.ok ? c.value : undefined;
};
/** The settled outcome no fresh attempt may follow for a non-retryable class: a stopped command may have partly run. */
const PARTLY_RUN = new Set<EffectOutcome["kind"]>(["timeout"]);
const RETRYABLE = new Set<EffectSpec["class"]>(["pure", "observe", "idempotent"]);

/** The output, up to the cap; a longer output reads as truncated, which never demonstrates anything. */
async function read(stream: ByteStream): Promise<Uint8Array | undefined> {
  const chunks: Uint8Array[] = [];
  let size = 0;
  for await (const c of stream) {
    size += c.byteLength;
    if (size > TEST_COMMAND_LIMITS.outputBytes) {
      return undefined;
    }
    chunks.push(c);
  }
  return Buffer.concat(chunks);
}
/** The receipt's two counts from the output's last line, or undefined when there is none or it is malformed. */
function receiptOf(
  output: Uint8Array,
  keys: TestCommandConfig["receipt"],
): { readonly executed: number; readonly failed: number } | undefined {
  const line = new TextDecoder().decode(output).trimEnd().split("\n").at(-1) ?? "";
  try {
    const v: unknown = JSON.parse(line);
    const r = v as Readonly<Record<string, unknown>>;
    const [executed, failed] = [r[keys.executed], r[keys.failed]];
    const counts = [executed, failed].every((n) => Number.isSafeInteger(n) && (n as number) >= 0);
    return counts ? { executed: executed as number, failed: failed as number } : undefined;
  } catch {
    return undefined;
  }
}

/** What a settled attempt gives: an observation, a step that did not run, or an attempt held in doubt. */
type Seen = Observed | { readonly notRun: string } | { readonly held: true };
/** The facts one attempt observed beside its effect outcome. */
export interface TestCommandFacts {
  exit?: number | "killed";
  output?: Uint8Array | undefined;
  /** Every output the attempt captured. */
  readonly captured: LabeledRef[];
}
type Facts = TestCommandFacts;
/** A test command's intent for a purpose, and its one-command attempt under a dispatch's permit. */
export interface TestCommandAttempt {
  readonly intent: (purpose: TestCommandIntent["purpose"]) => TestCommandIntent;
  readonly attempt: (permit: DispatchPermit, facts: TestCommandFacts) => Promise<EffectOutcome>;
}

/**
 * `testCommandAttempt` (T94n; ADR-335): a test command's intent and its one-command attempt, the ones
 * `createTestCommand` proposes and runs, so a composition's recovery re-executes the same command on the
 * same requirement and never a copy. A configuration outside its schema refuses `config_invalid`, and a
 * missing seam `seam_missing`; each throws `RefusedError`.
 */
export function testCommandAttempt(
  config: TestCommandConfig,
  deps: Pick<TestCommandDeps, "exec" | "fence" | "capture">,
): TestCommandAttempt {
  const c = validateConfig<TestCommandConfig>(PART, CONFIG, config);
  requireSeams(PART, deps, ["exec", "fence", "capture"]);
  const spec = c.spec ?? TEST_COMMAND_SPEC;
  const intentOf = (purpose: TestCommandIntent["purpose"]): TestCommandIntent => ({
    tool: TEST_COMMAND_TOOL,
    placement: TEST_COMMAND_PLACEMENT,
    instance: c.instance,
    argv: c.argv,
    requirement: {
      kind: "exec",
      scope: {
        program: c.argv[0] as string,
        commands: [c.argv.map((w) => [w])],
        cwd: { include: [c.cwd], except: [] },
        network: "none",
        pty: false,
      },
    } as CapabilityRequirement,
    spec,
    timeoutMs: c.timeoutMs,
    purpose,
  });

  /** One dispatched attempt: exactly one command through the validator's own placement. */
  async function attempt(permit: DispatchPermit, facts: Facts): Promise<EffectOutcome> {
    const command: Command = { kind: "argv", argv: c.argv };
    const result = await deps.exec.exec(
      command,
      {
        cwd: c.cwd,
        fence: deps.fence,
        stop: "hard",
        timeoutMs: c.timeoutMs,
        environment: { allowlist: { ...c.environment }, exposures: [] },
        writeSet: "none",
      },
      { signal: permit.signal },
    );
    const captured = async (bytes: Uint8Array) => {
      const ref = await deps.capture(bytes);
      if (ref.ok) {
        facts.captured.push(ref.value);
      }
      return ref.ok ? ref.value : undefined;
    };
    if (result.kind === "refused") {
      const message = await captured(enc.encode(`${result.code}: ${result.reason}`));
      return message
        ? {
            kind: "tool_error",
            tool: TOOL,
            errorClass: "sandbox_refused",
            message: message.content,
          }
        : { kind: "unknown", tool: TOOL, reason: "output_not_captured" };
    }
    const [stdout] = await Promise.all([read(result.stdout), read(result.stderr)]);
    const exit = result.completion.exit;
    if (exit.kind === "killed" && exit.by === "timeout") {
      return { kind: "timeout", tool: TOOL, stop: "hard", acknowledged: true };
    }
    facts.exit = exit.kind === "code" ? exit.code : "killed";
    facts.output = stdout;
    const out = await captured(stdout ?? new Uint8Array());
    if (!out) {
      return { kind: "unknown", tool: TOOL, reason: "output_not_captured" };
    }
    return facts.exit === 0
      ? { kind: "ok", tool: TOOL, result: out }
      : { kind: "tool_error", tool: TOOL, errorClass: "execution_failed", message: out.content };
  }
  return { intent: intentOf, attempt };
}

/**
 * `createTestCommand`: the validator and its scorer face. A configuration outside its schema refuses
 * `config_invalid`; a validator without its pass rule or either policy refuses with
 * `checkValidator`'s code; a missing seam refuses `seam_missing`. Each throws `RefusedError`.
 */
export function createTestCommand(config: TestCommandConfig, deps: TestCommandDeps): TestCommand {
  const c = validateConfig<TestCommandConfig>(PART, CONFIG, config);
  requireSeams(PART, deps, [
    "gate",
    "context",
    "exec",
    "fence",
    "budget",
    "propose",
    "capture",
    ...(c.oracleFiles ? (["protection"] as const) : []),
  ]);
  const spec = c.spec ?? TEST_COMMAND_SPEC;
  const binding: ValidatorBinding = Object.freeze({
    instance: c.instance as ValidatorBinding["instance"],
    component: { kind: TEST_COMMAND_KIND, version: c.version, implDigest: c.implDigest },
    configDigest: unwrap(digest(c), PART),
    validator: c.validator,
    onFail: c.onFail,
  });
  const checked = checkValidator(binding);
  if (!checked.ok) {
    throw new RefusedError(PART, checked.error);
  }
  const minExecuted = c.minExecuted ?? 1;
  const { intent: intentOf, attempt } = testCommandAttempt(c, deps);

  /**
   * What one settled attempt observed, over T5's outcomes. An `unknown` outcome and a cooperative
   * stop nobody acknowledged leave the attempt in doubt: held, with nothing observed (REQ-KRN-619).
   */
  function observe(view: EffectView, facts: Facts): Seen {
    const o = view.outcome;
    if (o.kind === "denied" || o.kind === "abandoned" || o.kind === "cancelled") {
      return { notRun: o.kind === "denied" ? "validation_denied" : `validation_${o.kind}` };
    }
    if (o.kind === "unknown" || (o.kind === "timeout" && !o.acknowledged)) {
      return { held: true };
    }
    if (o.kind === "timeout") {
      return { kind: "not-scorable", reason: "verifier_timeout", cause: "instrument" };
    }
    if (o.kind === "tool_error" && facts.exit === undefined) {
      return { kind: "not-scorable", reason: "oracle_unavailable", cause: "infrastructure" };
    }
    if (facts.exit === "killed") {
      return { kind: "errored", code: "command_killed" };
    }
    const receipt = facts.output ? receiptOf(facts.output, c.receipt) : undefined;
    if (facts.exit === 0) {
      if (!receipt) {
        return { kind: "errored", code: "receipt_invalid" };
      }
      if (receipt.failed > 0) {
        return { kind: "not-scorable", reason: "inconclusive", cause: "instrument" };
      }
      return receipt.executed < minExecuted
        ? { kind: "not-scorable", reason: "evidence_incomplete", cause: "task" }
        : { kind: "scored", value: { kind: "assertion", value: true } };
    }
    return receipt?.failed === 0 && receipt.executed > 0
      ? { kind: "not-scorable", reason: "inconclusive", cause: "instrument" }
      : { kind: "scored", value: { kind: "assertion", value: false } };
  }

  /**
   * A judged attempt's reading once it settled (T89a): a protected entry read again and found changed
   * is tampered evidence, and a capture outside the declared custody scope is not scored. A held
   * attempt, or a step that did not run, is as it was.
   */
  async function settled(seen: Seen, facts: Facts, options: CallOptions): Promise<Seen> {
    if ("held" in seen || "notRun" in seen) {
      return seen;
    }
    if (c.oracleFiles && !(await intact(c.oracleFiles, deps.exec, options))) {
      return { kind: "not-scorable", reason: "evidence_tampered", cause: "instrument" };
    }
    if (c.custody && !inCustody(c.custody, facts.captured)) {
      return { kind: "not-scorable", reason: "scope_mismatch", cause: "infrastructure" };
    }
    return seen;
  }

  /** Runs the command once as its effect, after the protection, budget and proposal checks. */
  async function run(
    purpose: TestCommandIntent["purpose"],
    options: CallOptions,
  ): Promise<
    | { readonly notRun: string; readonly exhausted?: JudgedValidation["exhausted"] }
    | { readonly view: EffectView; readonly observed: Seen }
  > {
    if ((deps.exec.capabilities?.isolation ?? "none") === "none") {
      return { notRun: "sandbox_unavailable" };
    }
    if (c.oracleFiles) {
      const refused = await checkProtection(c.oracleFiles, deps.exec, deps.protection, options);
      if (refused) {
        return { notRun: refused };
      }
    }
    const intent = intentOf(purpose);
    const admitted = await deps.budget.admit(intent, options);
    if (admitted.kind === "refused") {
      return { notRun: admitted.code };
    }
    if (admitted.kind === "stop") {
      return { notRun: "budget_exhausted", exhausted: admitted.outcome };
    }
    const proposal = await deps.propose(intent);
    const isThisCall =
      proposal?.tool?.id === TEST_COMMAND_TOOL &&
      proposal.timeoutMs === c.timeoutMs &&
      canon(proposal.spec) === canon(spec) &&
      canon(proposal.requirements) === canon([intent.requirement]);
    if (!isThisCall) {
      return { notRun: "proposal_mismatch" };
    }
    const facts: Facts = { captured: [] };
    const view = await deps.gate.run(
      proposal,
      deps.context,
      (permit) => attempt(permit, facts),
      options,
    );
    if (!view.ok) {
      return { notRun: view.error.code };
    }
    // An `ask` leaves the effect pending its approval: nothing ran, and no approval is awaited here.
    return view.value.state === "pending_approval"
      ? { notRun: "validation_pending" }
      : { view: view.value, observed: await settled(observe(view.value, facts), facts, options) };
  }

  return {
    binding,
    async validate(requirement: Requirement, target: ValidationTarget, options: CallOptions = {}) {
      const declaration = c.validator.declaration;
      const subject = judged(target);
      const supported = requirement.predicate.kind === "assertion-group";
      const ran = supported
        ? await run("validation", options)
        : {
            observed: { kind: "not-scorable", reason: "unsupported", cause: "task" } as Observed,
          };
      const effect = "view" in ran ? ran.view : undefined;
      const observed: Seen = "observed" in ran ? ran.observed : { notRun: ran.notRun };
      if ("held" in observed && effect) {
        // In doubt: the effect's identity and holds stand, and nothing is recorded (REQ-KRN-619).
        const attempt = effect.attempts as AttemptRef["attempt"];
        return { held: { effect: effect.effect, attempt }, effect };
      }
      const seen = observed as Observed | { readonly notRun: string };
      const recorded = "notRun" in seen ? undefined : shareRecord(declaration, subject, seen);
      if (recorded && !recorded.ok) {
        throw new RefusedError(PART, recorded.error);
      }
      const record = recorded?.value;
      const verdict = verdictOf(
        requirement,
        declaration,
        record ? { record } : (seen as { notRun: string }),
      );
      const unrepeatable =
        effect !== undefined && PARTLY_RUN.has(effect.outcome.kind) && !RETRYABLE.has(spec.class);
      return {
        verdict,
        handling: handlingOf(verdict, binding, unrepeatable),
        ...(record ? { record } : {}),
        ...(effect ? { effect } : {}),
        ...("exhausted" in ran && ran.exhausted ? { exhausted: ran.exhausted } : {}),
      };
    },
    async score(target: ImmutableRef, declaration: ScorerDeclaration, options: CallOptions = {}) {
      const ran = await run("judge", options);
      if ("notRun" in ran || "notRun" in ran.observed) {
        const why = "notRun" in ran ? ran.notRun : (ran.observed as { notRun: string }).notRun;
        return err(refusal("not_run", `the scoring command did not run: ${why}`, ["score"]));
      }
      if ("held" in ran.observed) {
        return err(refusal("attempt_held", "the scoring command's outcome is in doubt", ["score"]));
      }
      return shareRecord(declaration, target, ran.observed);
    },
  };
}
