/**
 * `@heniochos/compose`, C0 slice (spec §4.2; K7 Parts K7-A and K7-B): resolving a code-built plan.
 * Components fill typed slots by package-scoped, versioned keys; their declared ordering is sorted
 * for chains and creation; the run seams stay bound; every instance and the plan are identified by
 * content (SD-050); and each placement is checked against trust, refused and never moved (SD-051).
 * Assembly, `compose.plan.bound` and the census are T26's; knobs, data-only plans and documents
 * T27's. It depends on `contracts` alone, and nothing runs at import.
 */
export { type ComposeIssueCode, COMPOSE_ISSUE_CODES } from "./issues.js";
export { type InstanceIdInput, componentInstanceId, configDigest, planDigest, resolveKnobs } from "./identity.js";
export { C0_PLACEMENTS } from "./placement.js";
export { resolvePlan, toPlan } from "./resolve.js";
export { namesRunSeam } from "./slots.js";
export type { CodePlan, ComponentKind, ComponentOrigin, PlacementAdmission, PlanComponent, PlanOverlay, PlanResolution, ResolveContext } from "./source.js";
