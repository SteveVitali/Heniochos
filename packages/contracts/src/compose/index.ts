/**
 * `@heniochos/contracts/compose`, C0 slice: the component model (SD-040; ADR-064, ADR-065; spec
 * §4.1, §4.2; U1 §3.5 and §5.1–§5.5; K7 Parts K7-A and K7-B). Slot keys and their constants, the
 * slot catalogue, slot contracts and kinds, ordering, `KnobSpec`, component identity, declarations
 * and instances, `heniochos/plan@1` with its behaviour projection, `RunSettings`, `Assembly` and
 * the `compose.plan.bound` payload. Types and pure functions only: a component-only part depends on
 * `contracts`, never on `compose` (REQ-KRN-204).
 */
export type { Assembly, Component } from "./seams.js";
export { PLAN_REPORTED_MEMBERS, type PlanBehavior, behaviorProjection } from "./rules.js";
export { COMPONENT_PLACEMENTS, RUN_SEAM_NAMES, SLOT_CATALOGUE, SLOT_KEYS, SLOT_KINDS } from "./vocabulary.js";
export type {
  ComponentDeclaration,
  ComponentIdentity,
  ComponentInstance,
  ComponentPlacement,
  KnobSpec,
  Ordering,
  PlanBound,
  ProfileBinding,
  ResolvedPlan,
  RunSettings,
  SlotContract,
  SlotKey,
  SlotKind,
} from "../generated/types.js";
