/**
 * `@heniochos/egress`, the minimal C0 egress policy (SD-099; REQ-SEC-411, -415, -416, -417, -441,
 * -442, -443): the matcher over `heniochos/egress-policy@1` with deny over ask over permit in any rule
 * order and every decision's `egress.basis@1`; the resolved-address classes for the broker; the
 * versioned presets, narrowed only by repository and definition layers; model endpoints compiled to
 * routes; and the egress half of the enforceability check. The broker that enforces it is T59's.
 */
export { ADDRESS_CLASSES, type AddressClass, type CanonicalHost, addressClass, canonicalHost, hostWithin, ruleHost } from "./hosts.js";
export { type CompiledEndpoint, type EgressEndpoint, compileEndpoint } from "./endpoints.js";
export { type EgressAdmission, type EgressAdmissionRefusal, type EgressIssue, type EgressMode, type ReachableModes, admitEgress, checkEnforceability } from "./enforce.js";
export {
  EGRESS_BASES,
  EGRESS_POLICY_SCHEMA,
  type EgressBasis,
  type EgressDecision,
  type EgressRequest,
  checkAddresses,
  checkPolicy,
  decide,
  networkMode,
  originOf,
  pathAdmitted,
  pathRefused,
} from "./policy.js";
export { EGRESS_PRESETS, EGRESS_PRESET_IDS, type PresetLayer, narrowPreset, presetDocument } from "./presets.js";
export { EGRESS_REFUSALS, type EgressRefusalCode, refusalClass } from "./refusals.js";
