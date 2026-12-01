/**
 * `@heniochos/contracts/harness`, C0 slice: the participation and context seams (SD-039, SD-041,
 * SD-134; ADR-063, ADR-066 to ADR-068; spec §4.1; U1 §3.5; A3 §5.2, K1 §3.3, X1 §8, K5, K6).
 * `Participant` and its engine ports (`RunEnv`, `RunHandle`, `RunSpec`, `PrincipalInput`); the
 * C0 subset of `ContextControl` with its exact item, position, edit and receipt; the
 * instruction-manifest and skills-index items; and the verification `TaskContract` with its pure
 * binder-set check; the control-strategy contract (`ControlStrategy`, `Directive`, `Observation`,
 * `StrategyBinding`; SD-042, ADR-071); the closed `CallOutcome` with its guard mapping, the assembly
 * record and segments, final output, concurrency and stop kinds (SD-178 to SD-180; ADR-073 to
 * ADR-075); lineage-qualified handles, the rewind receipt and the reveal, behaviour-change,
 * revocation, memory and import records (SD-038; REQ-ARCH-215, -216; ADR-076); and R1 family 9's
 * `context.edit.recorded` and `context.message.appended` bodies (SD-131; ADR-194), with
 * `context.compaction.recorded`'s and its outcome and operation vocabularies (T75; ADR-251); and the
 * instruction set with the five `instruction.*` bodies (T53; ADR-198); and the `tools.call.rejected` and
 * `tools.mcp.*` bodies (T54; ADR-201); and the completion gate a run's finish passes, with its finish
 * candidate, decision and token (T87; SD-140; ADR-282). Types and pure functions only.
 */
export type {
  CompletionDecision,
  CompletionGate,
  CompletionToken,
  ContextControl,
  ControlStrategy,
  FinishCandidate,
  Participant,
  RunEnv,
  RunHandle,
} from "./seams.js";
export { checkRewindReceipt, checkTaskContract, narrowBy, repairRounds } from "./rules.js";
export {
  CALL_OUTCOME_GUARDS,
  CALL_OUTCOME_KINDS,
  CALL_REJECTIONS,
  COMPACTION_OPS,
  COMPACTION_OUTCOMES,
  COMPACTION_REASONS,
  CONTENT_SOURCES,
  HANDLE_KINDS,
  // eslint-disable-next-line @typescript-eslint/no-deprecated -- the deprecated value's own export from its entry point, which T2's record lists (ADR-288)
  NON_EXEC_TOOLS,
  REJECTION_GUARDS,
  STOP_KINDS,
  STRATEGY_TOOLS,
  STRUCTURAL_SOURCES,
  TIERS,
  TOOL_ERROR_CLASSES,
} from "./vocabulary.js";
export type {
  ArgError,
  AssemblyRecord,
  AssemblySegment,
  BehaviorChange,
  CallConcurrency,
  CallOutcome,
  CallRejection,
  CompactionReason,
  ContextCompactionRecordedBody,
  ContextEdit,
  ContextEditRecordedBody,
  ContextEditReceipt,
  ContextItemRef,
  ContextMessageAppendedBody,
  ContextNeed,
  ContextPosition,
  ContextRewindReceipt,
  Directive,
  FinalOutput,
  EffectSettledBodyV2,
  HandleBinding,
  HandleId,
  HandleKind,
  HandleResolution,
  InstructionChangeObservedBody,
  InstructionDiscoveredBody,
  InstructionItem,
  InstructionReveal,
  InstructionRevealedBody,
  InstructionSelectedBody,
  InstructionSet,
  InstructionSuppressedBody,
  InputReceivedBody,
  InputSteeredBody,
  InterruptAppliedBody,
  MemoryAcceptance,
  Observation,
  PrincipalInput,
  RetryAbandonedBody,
  RetryAbandonedBodyV2,
  RetryScheduledBody,
  RetryScheduledBodyV2,
  Revocation,
  RunSpec,
  SeamFaultedBody,
  SelectedImport,
  SkillIndexItem,
  StepNeed,
  StepOpenedBody,
  StopKind,
  StrategyBinding,
  StrategyBoundBody,
  StrategyContext,
  StrategyDeclaration,
  TaskContract,
  TierRange,
  TokenCount,
  ToolErrorClass,
  ToolsCallRejectedBody,
  ToolsMcpConnectedBody,
  ToolsMcpRefusedBody,
} from "../generated/types.js";
