/**
 * `@heniochos/verify`, T87's slice (SD-140; ADR-282; spec §9.4): the task contract's C0 slice bound
 * immutably by version with its identity; validators and scorers over `contracts`' shared score
 * record with distinct control contracts; declared pass rules and block, retry or escalate policies,
 * with unsupported, inconclusive, not-scorable, not-run and instrument-error verdicts kept apart from
 * behavioural failure; the test-command validator under its own authority through the decision,
 * effect and sandbox gates; and the completion gate, `contracts`' `CompletionGate`, whose decisions
 * are values, each carrying its verdict drafts, `verify.requirement.verdict` and `verify.task.verdict`
 * (T87a), which the caller commits before it acts. `contracts` is its only dependency, and importing
 * it does nothing. T89 makes its verification finite and durable: rounds, attempts and the deadline
 * read back from the run's record (`foldAttempts`), an attempt in doubt held with its identity and no
 * verdict, no allow while the principal's approval is pending, and the oracle controls
 * (`ORACLE_CONTROLS`) for the leg harness. Its kit is `test/kit.ts`. T89a adds strong verification: a
 * test command that declares its protected entries runs only while the oracle's protection holds over
 * the two admissions' view, a changed entry is tampered evidence, captured output stays keyed in its
 * declared custody scope, and the tampered-evidence and outside-the-executor controls. Its docs page is
 * `README.md`.
 */
export {
  ATTEMPT_KINDS,
  type AttemptLimits,
  type OpenAttempt,
  VERIFICATION_LIMITS,
  type VerificationHistory,
  type VerificationState,
  foldAttempts,
  inDoubt,
} from "./attempts.js";
export {
  type ControlFinding,
  type ControlVerdict,
  ORACLE_CONTROLS,
  type OracleControl,
  checkControl,
  controlVerdicts,
} from "./controls.js";
export {
  type BoundTaskContract,
  C0_TASK_LIMITS,
  PART,
  type Requirement,
  bindTaskContract,
} from "./contract.js";
export {
  type TaskVerdict,
  VERDICT_KINDS,
  VERDICT_SCHEMAS,
  requirementVerdictDraft,
  taskVerdictDraft,
} from "./drafts.js";
export {
  type CompletionGateConfig,
  type CompletionGateDeps,
  type GateLimit,
  type VerifyCompletionGate,
  createCompletionGate,
} from "./gate.js";
export {
  INSTRUMENT_ERRORS,
  type InstrumentError,
  type Observed,
  RECORD_SCHEMAS,
  type ValidatorBinding,
  type VerifyReason,
  checkValidator,
  declarationDigest,
  passes,
  shareRecord,
} from "./record.js";
export {
  type OracleFiles,
  type PlacementView,
  type ProtectedEntry,
  type ProtectionRefusal,
  type ProtectionView,
} from "./protect.js";
export {
  TEST_COMMAND_KIND,
  TEST_COMMAND_LIMITS,
  TEST_COMMAND_PLACEMENT,
  TEST_COMMAND_SPEC,
  TEST_COMMAND_TOOL,
  type TestCommand,
  type TestCommandAttempt,
  type TestCommandConfig,
  type TestCommandDeps,
  type TestCommandFacts,
  type TestCommandIntent,
  type ValidationAdmission,
  type ValidationBudget,
  createTestCommand,
  testCommandAttempt,
} from "./test-command.js";
export {
  HANDLINGS,
  type Handling,
  type HeldValidation,
  type JudgedValidation,
  type RequirementVerdict,
  type TaskValidator,
  UNPROVEN_DETAILS,
  type UnprovenDetail,
  VERDICT_STATUSES,
  type ValidationResult,
  type ValidationTarget,
  handlingOf,
  isHeld,
  judged,
  verdictOf,
} from "./verdict.js";
export { validatorsFromAssembly } from "./assembly.js";
