/**
 * The probe vocabularies (SD-090, SD-113; ADR-176, ADR-188; REQ-SEC-501, REQ-SEC-101, REQ-SEC-438).
 * T46 declared the first two in `sandbox`; T49 moves them here unchanged, beside the probe report,
 * so that `authority`'s admission reads a probe without importing `sandbox`. `sandbox` re-exports them.
 */

/** The enforcement half of the capability record (REQ-SEC-501), each a dimension the probe re-checks. */
export const PROBE_DIMENSIONS = ["fsRead", "fsWrite", "net", "proc", "env"] as const;
export type ProbeDimension = (typeof PROBE_DIMENSIONS)[number];
/** The prerequisites REQ-SEC-101 names: a probe that cannot establish a dimension names one of them. */
export const PREREQUISITES = [
  "helper_missing",
  "user_namespaces_unavailable",
  "procfs_unavailable",
  "os_unsupported",
] as const;
export type Prerequisite = (typeof PREREQUISITES)[number];
/**
 * What every compiled profile denies and the probe asserts unreachable (REQ-SEC-438; S4:1432): the
 * custody directory, the keystore, keychain services (macOS), the session bus and unapproved Unix
 * sockets (Linux), and other processes' memory and environment. A probe reports each on every
 * platform; where a target does not exist it is unreachable by construction.
 */
export const CUSTODY_TARGETS = [
  "custodyDirectory",
  "keystore",
  "keychainServices",
  "sessionBus",
  "unixSockets",
  "processMemory",
  "processEnvironment",
] as const;
export type CustodyTarget = (typeof CUSTODY_TARGETS)[number];
/**
 * The secret broker's vocabularies (SD-101, SD-102; ADR-212; REQ-SEC-401, -403, -447; S4 §3.3–§3.5,
 * §3.9). The secret classes are closed: a class outside `SECRET_CLASSES` is refused. A secret's name is
 * the plan's reference name, the same grammar `heniochos/plan@1` holds in `bindings.secrets` (T22), so a
 * plan, a policy's grant and a binding name a secret one way. Custody kinds are where the broker
 * resolved a bound value. `SECRET_LIMITS` are the C0 caps: bindings per run, sized so that
 * `secrets.bindings.bound` fits one store record of 65,536 bytes (ADR-212's cap, which a later ticket
 * reopens), and REQ-SEC-406's three reflections before a binding is revoked.
 */
export const SECRET_CLASSES = [
  "provider-key",
  "service-token",
  "oauth-token-set",
  "run-capability",
] as const;
export const SECRET_NAME_PATTERN = "^[A-Z][A-Z0-9_]{0,127}$";
export const SECRET_CUSTODY_KINDS = ["keystore", "macos-keychain", "env-import"] as const;
export const SECRET_LIMITS = Object.freeze({ bindings: 16, reflections: 3 } as const);
