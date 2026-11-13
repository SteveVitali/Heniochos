/**
 * `@heniochos/authority`, T29's slice: the pure core every decision rests on (SD-104, SD-105;
 * ADR-129, ADR-130). The `heniochos/capability@2` vocabulary with the `@1` mapping and unknown-kind
 * denial; the closed scope forms with their normal forms and the one total, decidable `contains`
 * that serves matching and attenuation; and the exec decomposition grammar with literal extraction
 * for floor and forbid rules, the interpreter and wrapper rule and the parser version. It imports
 * only `@heniochos/contracts`. Policy, the floor and the grant table (T30), `createAuthority` (T49)
 * and `decide` (T55) build on it.
 */
export { CAPABILITY_V1_KINDS, CAPABILITY_VOCABULARY, admitCapabilityKind, fromCapabilityV1, planAuthorityBinding } from "./vocabulary.js";
export { type ArgvPattern, CONDITION_MEMBERS, CONTAINMENT_VERSION, type ExecCommands, SCOPE_REFUSALS, attenuate, commandsWithin, contains, normalizeCapability, normalizeCommands, prefixMatches } from "./scopes.js";
export { EXEC_JOINERS, EXEC_LIMITS, EXEC_PARSER_VERSION, type ExecDecomposition, type ExecJoiner, OPAQUE_CAUSES, type OpaqueCause, decomposeArgv, decomposeCommand, execCommands } from "./exec.js";
export { EXEC_INTERPRETERS, EXEC_VERDICTS, EXEC_WRAPPERS, type ExecMatcher, type ExecMatcherConfig, type ExecRule, type ExecRuleMatch, type ExecVerdict, LITERAL_LIMITS, createExecMatcher, indirectionOf, literalWords, matchExecRules } from "./literals.js";
export { MONITOR_VERSION_PARTS, type MonitorVersionParts, monitorVersionDigest } from "./monitor.js";
