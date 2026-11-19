// The presence-negative fixture (REQ-ARCH-1500, REQ-SEC-615; T31 AC5; REQ-HST-220's negative, pulled
// into C0). Each entry is evidence a caller might offer as presence and the refusal code C0 gives it.
// None is presence: absent evidence, client-asserted evidence, the six signals that are never presence
// at any tier, and a well-formed proof, whose verifier C0 does not admit. Every value is synthetic.
export interface PresenceNegative {
  readonly name: string;
  readonly evidence: unknown;
  readonly code:
    | "presence_absent"
    | "presence_client_asserted"
    | "presence_not_evidence"
    | "presence_verifier_not_admitted";
}

const H = (c: string) => `sha256:${c.repeat(64)}`;
const scope = {
  deployment: "dep-fixture",
  tenant: "ten-fixture",
  store: "store-fixture",
  storeEpoch: 0,
};
/** A proof with every binding member of `heniochos/presence-proof@1`, from a verifier no C0 admission covers. */
const PROOF = {
  verifier: {
    schema: { id: "heniochos/presence-verifier-fixture@1", digest: H("1") },
    digest: H("2"),
  },
  principal: "principal-fixture",
  session: "auth-session-fixture",
  generation: 1,
  challenge: "challenge-fixture",
  target: H("3"),
  offeredScope: H("4"),
  surface: { schema: { id: "heniochos/surface-fixture@1", digest: H("5") }, digest: H("6") },
  expiresAt: "2026-11-13T00:01:00Z",
  attestation: {
    origin: scope,
    erasureScope: "es-fixture",
    epoch: 0,
    digest: `hmac-sha256:${"7".repeat(64)}`,
    digestDomain: "keyed-content@1",
    byteLength: 64,
  },
};

export const PRESENCE_NEGATIVE_CASES: readonly PresenceNegative[] = [
  { name: "no evidence", evidence: undefined, code: "presence_absent" },
  { name: "null evidence", evidence: null, code: "presence_absent" },
  { name: "a client flag", evidence: { present: true }, code: "presence_client_asserted" },
  { name: "a bare true", evidence: true, code: "presence_client_asserted" },
  {
    name: "user-presence bits from an unadmitted authenticator",
    evidence: { kind: "authenticator-bits", up: true, uv: true },
    code: "presence_client_asserted",
  },
  {
    name: "a proof missing its verifier",
    evidence: { ...PROOF, verifier: undefined },
    code: "presence_client_asserted",
  },
  { name: "a TTY", evidence: { kind: "tty", isatty: true }, code: "presence_not_evidence" },
  { name: "a keystroke", evidence: { kind: "keystroke", key: "y" }, code: "presence_not_evidence" },
  {
    name: "accessibility automation",
    evidence: { kind: "accessibility-automation" },
    code: "presence_not_evidence",
  },
  {
    name: "an active socket",
    evidence: { kind: "active-socket", connected: true },
    code: "presence_not_evidence",
  },
  {
    name: "a peer flag",
    evidence: { kind: "peer-flag", human: true },
    code: "presence_not_evidence",
  },
  {
    name: "a cookie",
    evidence: { kind: "cookie", value: "session-fixture" },
    code: "presence_not_evidence",
  },
  { name: "a TTY named bare", evidence: "tty", code: "presence_not_evidence" },
  {
    name: "a well-formed proof from an unadmitted verifier",
    evidence: PROOF,
    code: "presence_verifier_not_admitted",
  },
];
