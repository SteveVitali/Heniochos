/**
 * `@heniochos/kernel` (spec §9.6; K1 §3): the optional kernel composition, its C0 driver core (T51;
 * SD-126, SD-127; ADR-191 to ADR-193). `createKernel` is a native `Participant` over a `RunSpec` and
 * injected seams; the handling table maps every observed fact to a transition or a typed terminal
 * outcome; the four C0 host seams have defaults and are guarded into `failed/seam_fault`. Run
 * admission (T64; SD-128; ADR-220) refuses in the header, records the effective envelope and admits the
 * run's closure. Its authority and sandbox seams (T64a; ADR-221, ADR-222) admit through the injected
 * admission seam, decide every effect through the run's decision point and run every command through
 * `ExecHandle`. Its loop control (T65; SD-129, SD-130; ADR-223 to ADR-225) adds the bounded retry
 * policy, the envelope's deadlines, output validation, principal input and the steering queue,
 * cancellation, and the durable approval wait. `createEngine` (T77; SD-141) is the optional in-process
 * engine over `contracts/engine`: the router, receipts and result classes every surface reaches the
 * kernel through. Its durability (T78; ADR-260) leaves every driver stop suspended, folds `KernelState`
 * from the ledger (`P-replay`), resumes and unparks a run through the injected resumer, recovers an
 * interrupted stream by `retry_step`, runs every side-effecting call through the effect gate, and forks.
 * Its terminal admission (T87a; SD-140; ADR-282) passes every finish through the run's completion gate,
 * typed by `contracts` alone, committing each decision's verdicts before it acts on them.
 * `createKernelFromAssembly` (T90; SD-145) builds it from the one `Assembly` type over a `PlanBinding`,
 * reading only the kernel's own slots; every other part's binder output arrives injected. Its context
 * plane (T94g; ADR-309) drives the injected compaction chain at K1's points and awaits the projection.
 * No part depends on the kernel, and it links no provider, sandbox or store.
 */
export {
  type AppliedInput,
  type CallRecorder,
  type CompletionFactory,
  type GuardFactory,
  type HostStop,
  KERNEL_PRODUCERS,
  KERNEL_SCHEMAS,
  type Kernel,
  type KernelDefinition,
  type KernelDeps,
  type KernelExit,
  type KernelRunHandle,
  type MessageProjection,
  type ProjectionView,
  REQUIRED_SEAMS,
  STOP_GRACE_MS,
  type StepRecord,
  createKernel,
} from "./kernel.js";
export { type AssemblyDeps, createKernelFromAssembly, headerProducers } from "./assembly.js";
export { type CompactionInput, type CompactionPlane } from "./compaction.js";
export { type EngineConfig, type EngineDeps, RECEIPT_HORIZON, createEngine } from "./engine.js";
export { type ResumeHandlerDeps, type ResumeMethods, resumeHandlers } from "./runs.js";
export {
  type DefinitionRef,
  type DefinitionStore,
  type StoredDefinition,
  memoryDefinitions,
  resolveDefinition,
} from "./definitions.js";
export {
  type CredentialedAuthority,
  type LaunchRequest,
  type RecordWatch,
  type RunHost,
  type RunMethodDeps,
  type RunMethods,
  c0Methods,
  credentialed,
  runHost,
  runMethods,
} from "./methods.js";
export {
  type ApprovalMediatorPort,
  type ApprovalMethodDeps,
  type ApprovalMethods,
  type EligibleView,
  type RunApprovals,
  approvalMethods,
} from "./approvals.js";
export {
  type ContentMethodDeps,
  type ContentMethods,
  EXPORT_CHUNK_BYTES,
  EXPORT_TTL_MS,
  type ExportChannel,
  type ExportDecision,
  type ExportRecord,
  type ExportRequest,
  type ReleasePort,
  contentMethods,
} from "./content.js";
export {
  STREAM_QUEUE,
  type StreamConfig,
  type StreamDeps,
  type Streams,
  createStreams,
} from "./streams.js";
export {
  type ResumeBinding,
  type ResumePort,
  type ResumeRequest,
  type Resumed,
  SUSPENDED_SCHEMA,
  type UnparkRequest,
  attemptId,
  recordedCalls,
  suspendedDraft,
} from "./resume.js";
export {
  type Divergence,
  type KernelState,
  type Position,
  foldRun,
  initialState,
  kernelState,
} from "./state.js";
export {
  type ApprovalWaits,
  type Ask,
  type Bounded,
  type InputPort,
  type OutputCheck,
  type Timer,
  bounded,
  hostTimer,
} from "./control.js";
export {
  type ClosingSchemas,
  type ClosureReserve,
  LIMIT_CHECKS,
  admitClosure,
} from "./admission.js";
export {
  DEFAULT_RETRY_LIMITS,
  HOST_SEAMS,
  type HostSeams,
  type RetryCounts,
  type RetryLimits,
  type SeamName,
  type StepView,
  type TurnView,
  defaultSeams,
  noRetry,
  policyRetry,
} from "./seams.js";
export {
  FACT_CLASSES,
  type FactClass,
  HANDLING,
  type Handling,
  TRANSITIONS,
  type Transition,
  directiveFact,
  errorFact,
  handle,
  stopFact,
} from "./table.js";
export {
  type AdmissionAnswer,
  type AdmissionRequest,
  type DecisionInputs,
  type KernelAdmission,
  type LateAdmissionAnswer,
  MODE_CEILING,
  type Materialize,
  type Permit,
  type PlaneCall,
  type Proposal,
  type ProposalFacts,
  RUN_MODES,
  type RunMode,
  type ToolPlane,
  budgetExtension,
} from "./wiring.js";
