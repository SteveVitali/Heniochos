/**
 * `@heniochos/egress`, the minimal C0 egress policy (SD-099; REQ-SEC-411, -415, -416, -417, -441,
 * -442, -443): the matcher over `heniochos/egress-policy@1` with deny over ask over permit in any rule
 * order and every decision's `egress.basis@1`; the resolved-address classes for the broker; the
 * versioned presets, narrowed only by repository and definition layers; model endpoints compiled to
 * routes; and the egress half of the enforceability check. T59 adds the broker that enforces it (SD-100,
 * SD-190; REQ-SEC-105, -106, -413, -418, -420, -421, -423, -424, -521): the broker module of the
 * custody+broker sidecar with its process protocol and lifeline, the orchestrator's client and
 * `EgressDecider`, the four C0 record drafts, and the public resolver stub and scripted upstream hop.
 * T60 adds the secret broker inside that module (SD-101, SD-102; REQ-SEC-400–407, -412, -428, -440,
 * -447): bindings compiled from `secret.use` grants, placeholders, the header strip and slot-only
 * injection, the streaming reflection scrub, keyed-fingerprint provisioning, brokered handles, the C0
 * export refusal, the credential census and the four C0 `secrets.*` record drafts.
 */
export {
  BROKER_CHANNEL,
  BROKER_ENFORCEMENT,
  BROKER_LIMITS,
  BROKER_VERSION,
  type BrokerChannel,
  type BrokerDeps,
  type BrokerEndpoint,
  type BrokerLeases,
  type BrokerObservation,
  type BrokerRequest,
  type BrokerServer,
  type EgressRequestFacts,
  type EgressVerdict,
  serveBroker,
} from "./broker.js";
export {
  type BrokerClientDeps,
  type BrokerStart,
  type EgressBrokerHandle,
  type EgressDecider,
  type EgressDeciderDeps,
  type SecretUseDeciderDeps,
  connectBroker,
  createEgressDecider,
  createSecretUseDecider,
  egressEffect,
  secretUseEffect,
  startEgressBroker,
} from "./client.js";
export {
  type BrokerNetwork,
  type BrokerSocket,
  type UpstreamFaultHop,
  type UpstreamScript,
  type UpstreamSeen,
  clientHelloServerName,
  resolverStub,
  systemNetwork,
  upstreamFaultHop,
} from "./network.js";
export {
  EGRESS_EVENT_SCHEMAS,
  type EgressKind,
  SECRET_BINDINGS_REVISION,
  SECRET_EVENT_SCHEMAS,
  type SecretKind,
  bindingsBoundDraft,
  brokerLifecycleDraft,
  custodyBoundDraft,
  journalGapDraft,
  placementMintedDraft,
  placementRevokedDraft,
  policyLoadedDraft,
  reflectionScrubbedDraft,
  requestDecidedDraft,
} from "./records.js";
export {
  CREDENTIAL_HEADERS,
  PLACEHOLDER_PATTERN,
  PLACEHOLDER_PREFIX,
  SCRUBBED,
  type BrokeredHandle,
  type CredentialPlan,
  type HeldBinding,
  type Scrubber,
  type SecretExport,
  type SecretSource,
  type SecretUseGrant,
  admitCredentialHandle,
  brokeredHandle,
  compileBindings,
  createScrubber,
  credentialCensus,
  credentialPlan,
  exportCredential,
  fingerprintCheck,
  mintPlaceholder,
  scrubHeaders,
  withinBinding,
} from "./secrets.js";
export {
  ADDRESS_CLASSES,
  type AddressClass,
  type CanonicalHost,
  addressClass,
  canonicalHost,
  hostWithin,
  ruleHost,
} from "./hosts.js";
export { type CompiledEndpoint, type EgressEndpoint, compileEndpoint } from "./endpoints.js";
export {
  type EgressAdmission,
  type EgressAdmissionRefusal,
  type EgressIssue,
  type EgressMode,
  type ReachableModes,
  admitEgress,
  checkEnforceability,
} from "./enforce.js";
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
  serverNamePinned,
} from "./policy.js";
export {
  EGRESS_PRESETS,
  EGRESS_PRESET_IDS,
  type PresetLayer,
  narrowPreset,
  presetDocument,
} from "./presets.js";
export { EGRESS_REFUSALS, type EgressRefusalCode, refusalClass } from "./refusals.js";
