/**
 * The sandbox's typed refusals (SD-090; ADR-176; REQ-SEC-101, REQ-POS-811, REQ-SCOPE-111, -310). Every
 * code is a `heniochos/refusal@1` snake_case code. Codes another part already spells are reused
 * exactly: T31's `presence_verifier_not_admitted` and `operator_setting_mid_run`, T30's
 * `widening_layer` and `layer_unknown`, T10's spawn-guard codes and the `unauthorized` and
 * `stale_fence` of the compute seam, and `not_admitted`, the code part of `trust/not_admitted`, for an
 * admission this sandbox did not record. The workspace codes are S2 §5.8's, with T31's
 * `feature_unavailable` for a later slice, `forbidden` (the code part of `engine/forbidden`) for the
 * floor's unattended rule, and the gate's `recovery_required` (T37) for a materialisation in doubt
 * (ADR-184, ADR-185). Each code is transient (a retry may succeed) or permanent; a code
 * this table does not know, a backend's own included, reads as permanent, so nothing retries blind.
 */
import { type Refusal, digest, refusal, unwrap } from "@heniochos/contracts";
import { PRESENCE_VERIFIER_NOT_ADMITTED } from "@heniochos/contracts/authority";

/** The prerequisites REQ-SEC-101 names: a probe that cannot establish a dimension names one of them. */
export const PREREQUISITES = ["helper_missing", "user_namespaces_unavailable", "procfs_unavailable", "os_unsupported"] as const;
export type Prerequisite = (typeof PREREQUISITES)[number];

export const SANDBOX_REFUSALS = Object.freeze({
  [PRESENCE_VERIFIER_NOT_ADMITTED]: "permanent",
  operator_setting_mid_run: "permanent",
  settings_mid_run: "permanent",
  widening_layer: "permanent",
  layer_unknown: "permanent",
  config_invalid: "permanent",
  invalid_params: "permanent",
  unauthorized: "permanent",
  not_admitted: "permanent",
  handle_closed: "permanent",
  stale_fence: "permanent",
  os_unsupported: "permanent",
  backend_missing: "permanent",
  unconfined_backend: "permanent",
  remote_backend_unplaced: "permanent",
  backend_refused_by_policy: "permanent",
  dimension_unclaimed: "permanent",
  grant_unenforceable: "permanent",
  enforcement_unavailable: "permanent",
  backend_unreachable: "transient",
  capability_probe_mismatch: "permanent",
  capability_unsupported: "permanent",
  exec_not_capable: "permanent",
  credential_path_forbidden: "permanent",
  credential_in_argv: "permanent",
  credential_pattern_in_environment: "permanent",
  secret_in_environment: "permanent",
  env_name_conflict: "permanent",
  not_recorded: "transient",
  manifest_invalid: "permanent",
  secret_in_manifest: "permanent",
  path_escape: "permanent",
  entry_unreachable: "permanent",
  exclusion_conflict: "permanent",
  feature_unavailable: "permanent",
  forbidden: "permanent",
  recovery_required: "transient",
  workspace_partial: "permanent",
} as const);
export type SandboxRefusalCode = keyof typeof SANDBOX_REFUSALS;

/** Whether a refusal may succeed on retry: only a code the table marks transient. */
export const refusalClass = (r: Pick<Refusal, "code">): "transient" | "permanent" => (Object.hasOwn(SANDBOX_REFUSALS, r.code) ? SANDBOX_REFUSALS[r.code as SandboxRefusalCode] : "permanent");

/** The refusal code vocabulary as a schema reference, for a `Reason` built from a sandbox code. */
export const SANDBOX_REASONS = Object.freeze({ id: "heniochos/sandbox/refusal-codes@1", digest: unwrap(digest(Object.keys(SANDBOX_REFUSALS)), "sandbox") });

export const refuse = (code: SandboxRefusalCode, reason: string, path: readonly (string | number)[] = []): Refusal => refusal(code, reason, path);

/** Freezes a record and everything in it, so an admitted or stated fact cannot change after it is recorded. */
export const deepFreeze = <T>(v: T): T => (typeof v === "object" && v !== null ? (Object.values(v).forEach(deepFreeze), Object.freeze(v)) : v);
