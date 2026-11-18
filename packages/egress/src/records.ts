/**
 * The broker's four C0 kinds (SD-100; ADR-210; REQ-SEC-423; S4 §4.7), each over its bounded
 * `contracts` body with audit retention and no content slot: `egress.request.decided` per handled
 * request, `egress.policy.loaded` per policy version, `egress.broker.lifecycle` per state, and
 * `egress.journal.gap` for a counter range never appended. `egress.participant.refusal_loop` is C1
 * (S4:779) and not stated: at C0 the third same-reason refusal's own decided record carries its count
 * and the turn's interruption, and the host's interrupt is the kernel's record.
 */
import type { EgressBrokerLifecycleBody, EgressJournalGapBody, EgressPolicyLoadedBody, EgressRequestDecidedBody } from "@heniochos/contracts/compute";
import type { EventDraft } from "@heniochos/contracts/run";

/** The committed body schemas, by id and the digest of the committed file as canonical JSON; a test holds each equal to `packages/contracts/schemas/`. */
export const EGRESS_EVENT_SCHEMAS = Object.freeze({
  "egress.request.decided": { id: "heniochos/egress-request-decided@1", digest: "sha256:bd47e46e4f02fce2966c4873a011e8afdd6fdee239adecd6eb5e46835552e1db" },
  "egress.policy.loaded": { id: "heniochos/egress-policy-loaded@1", digest: "sha256:7e069d9506b4856ebc36b88cf688fd06c146babdbbe7f8dce9e7e6104f94013f" },
  "egress.broker.lifecycle": { id: "heniochos/egress-broker-lifecycle@1", digest: "sha256:2dc774516ca0aa220e29c4f481f28cf981763cbc6564176dcf8e8d577f1e748b" },
  "egress.journal.gap": { id: "heniochos/egress-journal-gap@1", digest: "sha256:670e3acb970b51bd1b443b2324f74d71d1345768ff0b6a833f0d49672b22bf91" },
} as const);
export type EgressKind = keyof typeof EGRESS_EVENT_SCHEMAS;

const draft = (kind: EgressKind, payload: unknown, effect?: number): EventDraft => ({ kind, schema: { ...EGRESS_EVENT_SCHEMAS[kind] }, ...(effect === undefined ? {} : { scope: { effect } }), payload }) as unknown as EventDraft;
/** A decided request, scoped to its origin effect when it has one. */
export const requestDecidedDraft = (body: EgressRequestDecidedBody): EventDraft => draft("egress.request.decided", body, body.origin);
export const policyLoadedDraft = (body: EgressPolicyLoadedBody): EventDraft => draft("egress.policy.loaded", body);
export const brokerLifecycleDraft = (body: EgressBrokerLifecycleBody): EventDraft => draft("egress.broker.lifecycle", body);
export const journalGapDraft = (body: EgressJournalGapBody): EventDraft => draft("egress.journal.gap", body);
