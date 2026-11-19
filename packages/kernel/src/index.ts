/**
 * `@heniochos/kernel` (spec §9.6; K1 §3): the optional kernel composition, its C0 driver core (T51;
 * SD-126, SD-127; ADR-191 to ADR-193). `createKernel` is a native `Participant` over a `RunSpec` and
 * injected seams; the handling table maps every observed fact to a transition or a typed terminal
 * outcome; the four C0 host seams have defaults and are guarded into `failed/seam_fault`. Run
 * admission (T64; SD-128; ADR-220) refuses in the header, records the effective envelope and admits the
 * run's closure. Its authority and sandbox seams (T64a; ADR-221, ADR-222) admit through the injected
 * admission seam, decide every effect through the run's decision point and run every command through
 * `ExecHandle`. No part depends on the kernel, and it links no provider, sandbox or store.
 */
export {
  type CallRecorder,
  type GuardFactory,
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
  type StepRecord,
  createKernel,
} from "./kernel.js";
export { type ClosingSchemas, type ClosureReserve, LIMIT_CHECKS, admitClosure } from "./admission.js";
export { HOST_SEAMS, type HostSeams, type SeamName, type StepView, type TurnView, defaultSeams, policyRetry } from "./seams.js";
export { FACT_CLASSES, type FactClass, HANDLING, type Handling, TRANSITIONS, type Transition, directiveFact, errorFact, handle, stopFact } from "./table.js";
export {
  type AdmissionAnswer,
  type AdmissionRequest,
  type DecisionInputs,
  type KernelAdmission,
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
