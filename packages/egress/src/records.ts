/**
 * The broker's four C0 kinds (SD-100; ADR-210; REQ-SEC-423; S4 §4.7), each over its bounded
 * `contracts` body with audit retention and no content slot: `egress.request.decided` per handled
 * request, `egress.policy.loaded` per policy version, `egress.broker.lifecycle` per state, and
 * `egress.journal.gap` for a counter range never appended. `egress.participant.refusal_loop` is C1
 * (S4:779) and not stated: at C0 the third same-reason refusal's own decided record carries its count
 * and the turn's interruption, and the host's interrupt is the kernel's record.
 */
import type {
  EgressBrokerLifecycleBody,
  EgressJournalGapBody,
  EgressPolicyLoadedBody,
  EgressRequestDecidedBody,
  SecretsBindingsBoundBody,
  SecretsBindingsBoundBodyV2,
  SecretsPlacementMintedBody,
  SecretsPlacementRevokedBody,
  SecretsReflectionScrubbedBody,
} from "@heniochos/contracts/compute";
import type { EventDraft } from "@heniochos/contracts/run";

/** The committed body schemas, by id and the digest of the committed file as canonical JSON; a test holds each equal to `packages/contracts/schemas/`. */
export const EGRESS_EVENT_SCHEMAS = Object.freeze({
  "egress.request.decided": {
    id: "heniochos/egress-request-decided@1",
    digest: "sha256:bd47e46e4f02fce2966c4873a011e8afdd6fdee239adecd6eb5e46835552e1db",
  },
  "egress.policy.loaded": {
    id: "heniochos/egress-policy-loaded@1",
    digest: "sha256:7e069d9506b4856ebc36b88cf688fd06c146babdbbe7f8dce9e7e6104f94013f",
  },
  "egress.broker.lifecycle": {
    id: "heniochos/egress-broker-lifecycle@1",
    digest: "sha256:2dc774516ca0aa220e29c4f481f28cf981763cbc6564176dcf8e8d577f1e748b",
  },
  "egress.journal.gap": {
    id: "heniochos/egress-journal-gap@1",
    digest: "sha256:670e3acb970b51bd1b443b2324f74d71d1345768ff0b6a833f0d49672b22bf91",
  },
} as const);
export type EgressKind = keyof typeof EGRESS_EVENT_SCHEMAS;
/** The secret broker's committed body schemas, held equal to `packages/contracts/schemas/` as above. */
export const SECRET_EVENT_SCHEMAS = Object.freeze({
  "secrets.bindings.bound": {
    id: "heniochos/secrets-bindings-bound@1",
    digest: "sha256:81f3ebcfc66d1d710d6041b72f058b60e35abd69482c98fffc7089d9c5fba8be",
  },
  "secrets.placement.minted": {
    id: "heniochos/secrets-placement-minted@1",
    digest: "sha256:888eb6382fad88b14e1b01512736010775039045c56b2c3eaa27ab2352e0344d",
  },
  "secrets.placement.revoked": {
    id: "heniochos/secrets-placement-revoked@1",
    digest: "sha256:52265cd5d4a6697ffedc1783a934547cecf02cdfceedcf9c2ab3e0dc29784b4a",
  },
  "secrets.reflection.scrubbed": {
    id: "heniochos/secrets-reflection-scrubbed@1",
    digest: "sha256:e2e58023df0882af24913c8dc973099d0dd1929c992e9ab4f144fea07d7b3bc2",
  },
} as const);
export type SecretKind = keyof typeof SECRET_EVENT_SCHEMAS;

const SCHEMAS: Readonly<
  Record<EgressKind | SecretKind, { readonly id: string; readonly digest: string }>
> = { ...EGRESS_EVENT_SCHEMAS, ...SECRET_EVENT_SCHEMAS };
const draft = (kind: EgressKind | SecretKind, payload: unknown, effect?: number): EventDraft =>
  ({
    kind,
    schema: { ...SCHEMAS[kind] },
    ...(effect === undefined ? {} : { scope: { effect } }),
    payload,
  }) as unknown as EventDraft;
/** A decided request, scoped to its origin effect when it has one. */
export const requestDecidedDraft = (body: EgressRequestDecidedBody): EventDraft =>
  draft("egress.request.decided", body, body.origin);
export const policyLoadedDraft = (body: EgressPolicyLoadedBody): EventDraft =>
  draft("egress.policy.loaded", body);
export const brokerLifecycleDraft = (body: EgressBrokerLifecycleBody): EventDraft =>
  draft("egress.broker.lifecycle", body);
export const journalGapDraft = (body: EgressJournalGapBody): EventDraft =>
  draft("egress.journal.gap", body);
export const bindingsBoundDraft = (body: SecretsBindingsBoundBody): EventDraft =>
  draft("secrets.bindings.bound", body);
/**
 * `secrets.bindings.bound` revision 2 (D-T32-5; ADR-304): the bindings, none or more, with the run's
 * custody report. The table above keeps revision 1, which a client given no report still records; a
 * test holds this equal to its committed file.
 */
export const SECRET_BINDINGS_REVISION = Object.freeze({
  id: "heniochos/secrets-bindings-bound@2",
  digest: "sha256:5a419427045ca1efd4dcdc4a6fdd191dac81503b5c90d0e5c9b68f8343783caa",
} as const);
export const custodyBoundDraft = (body: SecretsBindingsBoundBodyV2): EventDraft =>
  ({
    ...draft("secrets.bindings.bound", body),
    schema: { ...SECRET_BINDINGS_REVISION },
  }) as EventDraft;
/** A placement's credentials, with its origin effect's group when it has one; its revocation likewise. */
export const placementMintedDraft = (body: SecretsPlacementMintedBody): EventDraft =>
  draft("secrets.placement.minted", body, body.origin);
export const placementRevokedDraft = (
  body: SecretsPlacementRevokedBody,
  effect?: number,
): EventDraft => draft("secrets.placement.revoked", body, effect);
export const reflectionScrubbedDraft = (
  body: SecretsReflectionScrubbedBody,
  effect?: number,
): EventDraft => draft("secrets.reflection.scrubbed", body, effect);
