/**
 * The issue codes `compose` returns (ADR-107 to ADR-110), a closed list. Each names the rule a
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
  // Values, identity and the loop's bounds (REQ-KRN-205, REQ-POS-512).
  "knob_undeclared",
  "config_not_json",
  "bindings_not_json",
  "recursion_only_bound",
  // Placement (REQ-KRN-216, REQ-KRN-217, REQ-SEC-329).
  "placement_unknown",
  "placement_unavailable",
  "model_authored_in_process",
  "model_authored_same_run",
] as const;

export type ComposeIssueCode = (typeof COMPOSE_ISSUE_CODES)[number] | (typeof TRUST_REFUSAL_CODES)[number];

export type Path = readonly (string | number)[];

export const issue = (code: ComposeIssueCode, path: Path, message: string): Issue => ({ code, path: [...path], message });
