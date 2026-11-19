/**
 * `@heniochos/contracts/compose`, C0 slice: the component model (SD-040; ADR-064, ADR-065; spec
 * §4.1, §4.2; U1 §3.5 and §5.1–§5.5; K7 Parts K7-A and K7-B). Slot keys and their constants, the
 * slot catalogue, slot contracts and kinds, ordering, `KnobSpec`, component identity, declarations
 * and instances, `heniochos/plan@1` with its behaviour projection, `RunSettings`, `Component` with
 * `CreatedComponent`, `Assembly`, the knob readers and parity check, the YAML parse seam, and the
 * bodies of the C0 `compose.*` events. Types and pure
 * functions only: a component-only part depends on `contracts`, never on `compose` (REQ-KRN-204).
 */
export type { Assembly, Component, CreatedComponent, YamlParser } from "./seams.js";
export {
  KNOB_PARITY_CODES,
  type KnobReader,
  type KnobRegistration,
  knobParity,
  readKnobs,
} from "./knobs.js";
export { PLAN_REPORTED_MEMBERS, type PlanBehavior, behaviorProjection } from "./rules.js";
export {
  COMPONENT_PLACEMENTS,
  PLAN_INSTANCE_LIMIT,
  RUN_SEAM_NAMES,
  SLOT_CATALOGUE,
  SLOT_KEYS,
  SLOT_KINDS,
  YAML_REFUSAL_CODES,
  type YamlRefusalCode,
} from "./vocabulary.js";
export type {
  ComponentDeclaration,
  ComponentFailed,
  ComponentIdentity,
  ComponentInstance,
  ComponentPlacement,
  ComponentPlaced,
  KnobSpec,
  Ordering,
  PlanBound,
  PlanResolved,
  ProfileBinding,
  ResolvedPlan,
  RunSettings,
  SlotContract,
  SlotKey,
  SlotKind,
} from "../generated/types.js";
