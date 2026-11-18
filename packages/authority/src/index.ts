/**
 * `@heniochos/authority`, T29's slice: the pure core every decision rests on (SD-104, SD-105;
 * ADR-129, ADR-130). The `heniochos/capability@2` vocabulary with the `@1` mapping and unknown-kind
 * denial; the closed scope forms with their normal forms and the one total, decidable `contains`
 * that serves matching and attenuation; and the exec decomposition grammar with literal extraction
 * for floor and forbid rules, the interpreter and wrapper rule and the parser version. It imports
 * only `@heniochos/contracts`. `createAuthority` (T49) and `decide` (T55) build on it.
 *
 * T30's slice (SD-106 to SD-109; ADR-131 to ADR-135): `heniochos/policy@1` parsed as closed inert data
 * and layered operator, user, definition, repository; the `heniochos/floor@1` rules with their binding
 * at admission; the read-only `GrantSetView` (the grant table itself is internal, so no other part
 * holds a mutator); and the six authority kinds with their body convention.
 */
export { CAPABILITY_V1_KINDS, CAPABILITY_VOCABULARY, admitCapabilityKind, fromCapabilityV1, planAuthorityBinding } from "./vocabulary.js";
export { type ArgvPattern, CONDITION_MEMBERS, CONTAINMENT_VERSION, type ExecCommands, SCOPE_REFUSALS, attenuate, commandsWithin, contains, normalizeCapability, normalizeCommands, prefixMatches } from "./scopes.js";
export { EXEC_JOINERS, EXEC_LIMITS, EXEC_PARSER_VERSION, type ExecDecomposition, type ExecJoiner, OPAQUE_CAUSES, type OpaqueCause, decomposeArgv, decomposeCommand, execCommands } from "./exec.js";
export { EXEC_INTERPRETERS, EXEC_VERDICTS, EXEC_WRAPPERS, type ExecMatcher, type ExecMatcherConfig, type ExecRule, type ExecRuleMatch, type ExecVerdict, LITERAL_LIMITS, createExecMatcher, denyViews, indirectionOf, literalWords, matchExecRules } from "./literals.js";
export { MONITOR_VERSION_PARTS, type MonitorVersionParts, monitorVersionDigest } from "./monitor.js";
export { type BoundFloor, FLOOR_RULES, FLOOR_SCHEMA, type FloorChange, type FloorContext, type FloorMatch, type FloorProbe, type FloorRuleId, GIT_PUSH, GIT_REWRITE, PROTECTED_PATHS, bindFloor, matchFloor } from "./floor.js";
export {
  type AdmissionFacts,
  type ApprovalClass,
  EXECUTABLE_MEMBERS,
  type GrantMode,
  type GrantOrigin,
  type InputLayer,
  POLICY_LAYERS,
  POLICY_LIMITS,
  POLICY_SCHEMA,
  type PolicyApprovals,
  type PolicyDocument,
  type PolicyForbid,
  type PolicyGrant,
  type PolicyLayer,
  type PolicyLayerInput,
  type PolicyRequest,
  type PolicyResolution,
  type RequestOutcome,
  type ResolvedForbid,
  type ResolvedGrant,
  parsePolicy,
  resolvePolicy,
} from "./policy.js";
export type { ForbidRule, Grant, GrantSetView } from "./grants.js";
export { AUTHORITY_EVENT_SCHEMAS, AUTHORITY_KINDS, type AuthorityKind, approvalRequestedDraft, checkAuthorityBody, grantRevokedDraft } from "./kinds.js";
