/**
 * The issue codes `compose` returns (ADR-107 to ADR-110, ADR-122, ADR-125, ADR-126), a closed list. Each names the rule a
 * code-built plan broke; an issue's path locates it in the plan, and its message never carries a
 * value from the plan (REQ-DX-127). Placement refusals by trust use the `trust/*` spellings
 * REQ-SEC-301 reserves, from `contracts`.
 */
import type { Issue } from "@heniochos/contracts";
import type { TRUST_REFUSAL_CODES } from "@heniochos/contracts/authority";

export const COMPOSE_ISSUE_CODES = [
  // Slots (REQ-KRN-202).
  "slot_key_bare",
  "slot_unknown",
  "slot_major_mismatch",
  "slot_ambiguous",
  "slot_not_declared",
  "slot_cardinality",
  "slot_unfilled",
  "observer_alters_control_flow",
  "observer_blocks",
  // Run seams are bound, never composed (REQ-KRN-220).
  "run_seam_slotted",
  "run_seam_removed",
  "run_seam_wrapped",
  "run_seam_reordered",
  // Ordering, names and overlays (REQ-KRN-203, REQ-POS-500, REQ-POS-512).
  "ordering_cycle",
  "requires_missing",
  "duplicate_instance",
  "replace_slot_mismatch",
  "exclude_unknown",
  "exclude_non_removable",
  // Knobs (REQ-KRN-215, REQ-DX-144; ADR-125): declared only as KnobSpec, set within their schemas.
  "knob_undeclared",
  "knob_spec_invalid",
  "knob_duplicate",
  "knob_value_invalid",
  "research_only_refused",
  // Data only (REQ-KRN-211, REQ-KRN-213; ADR-125, ADR-126): executables as argv, secrets by name.
  "exec_not_argv",
  "credential_value",
  "plan_not_data",
  // Values, identity and the loop's bounds (REQ-KRN-205, REQ-POS-512).
  "config_not_json",
  "bindings_not_json",
  "recursion_only_bound",
  // The envelope, resolved at compile through the injected resolver (REQ-DX-140; ADR-122).
  "envelope_unresolved",
  "envelope_incomplete",
  // Placement (REQ-KRN-216, REQ-KRN-217, REQ-SEC-329).
  "placement_unknown",
  "placement_unavailable",
  "model_authored_in_process",
  "model_authored_same_run",
] as const;

export type ComposeIssueCode =
  (typeof COMPOSE_ISSUE_CODES)[number] | (typeof TRUST_REFUSAL_CODES)[number];

/**
 * The refusal codes of binding and assembly (ADR-120, ADR-121), a closed list. A refusal writes
 * nothing to the run and leaves nothing created; its reason never carries a value from the plan.
 */
export const ASSEMBLY_REFUSAL_CODES = [
  // Binding a run's plan and reading it back (REQ-KRN-207, REQ-KRN-218).
  "plan_already_bound",
  "plan_artifact_missing",
  "plan_artifact_mismatch",
  // Assembly (REQ-KRN-219, REQ-POS-219).
  "plan_too_large",
  "component_missing",
  "component_duplicate",
  "component_version_mismatch",
  "component_slot_mismatch",
  "seam_missing",
  "dependency_cycle",
  "create_failed",
  "events_unrecorded",
] as const;
export type AssemblyRefusalCode = (typeof ASSEMBLY_REFUSAL_CODES)[number];

export type Path = readonly (string | number)[];

export const issue = (code: ComposeIssueCode, path: Path, message: string): Issue => ({
  code,
  path: [...path],
  message,
});
