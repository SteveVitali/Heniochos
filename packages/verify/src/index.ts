/**
 * `@heniochos/verify`, T87's slice (SD-140; ADR-282; spec §9.4): the task contract's C0 slice bound
 * immutably by version with its identity; validators and scorers over `contracts`' shared score
 * record with distinct control contracts; declared pass rules and block, retry or escalate policies,
 * with unsupported, inconclusive, not-scorable, not-run and instrument-error verdicts kept apart from
 * behavioural failure; the test-command validator under its own authority through the decision,
 * effect and sandbox gates; and the completion gate, `contracts`' `CompletionGate`, whose decisions
 * are values, each carrying its verdict drafts, `verify.requirement.verdict` and `verify.task.verdict`
 * (T87a), which the caller commits before it acts. `contracts` is its only dependency, and importing
 * it does nothing. The kit and the docs page are T89's.
 */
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
  TEST_COMMAND_KIND,
  TEST_COMMAND_LIMITS,
  TEST_COMMAND_SPEC,
  TEST_COMMAND_TOOL,
  type TestCommand,
  type TestCommandConfig,
  type TestCommandDeps,
  type TestCommandIntent,
  type ValidationAdmission,
  type ValidationBudget,
  createTestCommand,
} from "./test-command.js";
export {
  HANDLINGS,
  type Handling,
  type RequirementVerdict,
  type TaskValidator,
  UNPROVEN_DETAILS,
  type UnprovenDetail,
  VERDICT_STATUSES,
  type ValidationResult,
  type ValidationTarget,
  handlingOf,
  judged,
  verdictOf,
} from "./verdict.js";
