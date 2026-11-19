/**
 * `@heniochos/compose`, C0 slice (spec §4.2; K7 Parts K7-A and K7-B): from a code-built plan to a
 * running assembly. Components fill typed slots by package-scoped, versioned keys; their declared
 * ordering is sorted for chains and creation; the run seams stay bound; every instance and the plan
 * are identified by content (SD-050); each placement is checked against trust, refused and never
 * moved (SD-051) (T22). A run's plan is stored as an artifact and bound by digest before its first
 * model call, and a resumed run reads that plan back; `assemble` builds the plan's components all or
 * nothing, guards every call and tears down in reverse; compose records its own C0 events; the
 * envelope is resolved through an injected resolver; and the composition census checks a composition
 * on one fixture run, with its missing-binder mutants (SD-046, SD-052) (T26). Every knob is declared as
 * a `KnobSpec` and set within its schema, dormant knobs are reported, a production composition refuses
 * a research-only plan, executables are argv data handed on as `sandboxed-exec` requests, and a
 * credential value or code anywhere in a plan is refused at compile (SD-053, SD-201) (T27). It depends
 * on `contracts` alone, and nothing runs at import.
 */
export {
  ASSEMBLY_REFUSAL_CODES,
  type AssemblyRefusalCode,
  type ComposeIssueCode,
  COMPOSE_ISSUE_CODES,
} from "./issues.js";
export {
  type InstanceIdInput,
  componentInstanceId,
  configDigest,
  planDigest,
  resolveKnobs,
} from "./identity.js";
export { C0_PLACEMENTS } from "./placement.js";
export { resolvePlan, toPlan } from "./resolve.js";
export { namesRunSeam } from "./slots.js";
export type {
  CodePlan,
  CompileOptions,
  ComponentKind,
  ComponentOrigin,
  PlacementAdmission,
  PlanBindings,
  PlanComponent,
  PlanOverlay,
  PlanResolution,
  ResolveContext,
} from "./source.js";
export { COMPOSE_KNOBS, type DormantKnob, type SandboxedExecRequest } from "./knobs.js";
export { type CredentialCheck, credentialIssues } from "./secrets.js";
export {
  type ExecutionEnvelopeResolver,
  bindExecutionEnvelope,
  checkEffectiveExecutionEnvelope,
  childExecutionEnvelope,
} from "./envelope.js";
export {
  type BoundPlan,
  COMPOSE_EVENT_SCHEMAS,
  type ComposeEventKind,
  type PlanBinder,
  type PlanBinderDeps,
  type PlanStore,
  type StoredPlan,
  createPlanBinder,
  planBoundDraft,
  planResolvedBody,
} from "./bind.js";
export {
  type AssembleDeps,
  type AssemblySinks,
  type RunAssembly,
  assemble,
  componentProducer,
} from "./assemble.js";
export {
  type CensusEntry,
  type CensusEvidence,
  type CensusFixture,
  type CensusReport,
  type CensusResult,
  type CensusRow,
  type CensusSubject,
  type Invariant,
  type MissingBinder,
  checkCensus,
  runCensus,
} from "./census.js";
