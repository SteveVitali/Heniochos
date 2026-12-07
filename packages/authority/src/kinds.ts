/**
 * The authority event kinds (REQ-SEC-223; SD-109; S3 §3.9; ADR-134): the six kinds REQ-SEC-223 lists,
 * every one durable with audit retention, and the body convention they share. A body carries
 * structural fields, digests and the closed `authority.basis@1` vocabulary; argument-derived scopes
 * and previews are captured content, held in the kind's declared content slots by reference only, so
 * erasure removes them and the chain still verifies.
 *
 * Two kinds have no `approval-continuation@4` overlay and take `authority`'s own bounded bodies:
 * `authority.approval.requested` and `authority.grant.revoked`. `authority.decision.recorded` takes
 * `authority`'s own C0 body too (T55; ADR-203): the v4 body names its intent by a `RecordRef`, and the
 * decision commits in the intent's own group, where no producer can know one (ADR-153).
 * `authority.grants.bound` takes the adopted v4 body, bounded in place (ADR-204).
 * `authority.approval.resolved` takes `authority`'s own C0 body (T57; ADR-208): every branch of the v4
 * `ResolutionBody` names a record of its own group. `authority.grant.issued` takes `authority`'s own C0
 * body too (T58; ADR-209), as do the issuance and use kinds stages B and C record on the run's authority
 * journal: each v4 body names records of its own commit group.
 */
import { type Refusal, refusal } from "@heniochos/contracts";
import {
  APPROVAL_EVENT_BODIES,
  type ApprovalRequested,
  type ApprovalResolved,
  DECISION_BASES,
  type GrantIssued,
  type GrantIssuedV2,
  type GrantRevoked,
  type IssuanceIssued,
  type IssuancePending,
  type IssuanceRefused,
  type UseRefused,
} from "@heniochos/contracts/authority";
import type { EventDraft } from "@heniochos/contracts/run";

/** The committed body schemas of `authority`'s own kinds, by id and the digest of the committed file as canonical JSON; a test holds each equal to `packages/contracts/schemas/authority/`. */
export const AUTHORITY_EVENT_SCHEMAS = Object.freeze({
  "authority.approval.requested": {
    id: "heniochos/authority/approval-requested@1",
    digest: "sha256:0e0975e2056214ccef2fc6b4a3052db1aef48c8516bdb08bb9f52ee309fcb297",
  },
  "authority.grant.revoked": {
    id: "heniochos/authority/grant-revoked@1",
    digest: "sha256:b77fda5f5047dc6147e6320fab279bf125dde488fbc90aeff0fa951d06564cb7",
  },
  "authority.decision.recorded": {
    id: "heniochos/authority/decision-recorded@1",
    digest: "sha256:e106849e657bd6eb8479ca28e78d73376e57cd9307aa145a31fbf2484f22ee11",
  },
  "authority.approval.resolved": {
    id: "heniochos/authority/approval-resolved@1",
    digest: "sha256:f05551e7e954afb1df7f5ccad0dd05335099b65c9897361b99c94420efdd6dc9",
  },
  "authority.grant.issued": {
    id: "heniochos/authority/grant-issued@1",
    digest: "sha256:ed8ec6c30b0ffe4cfa377aaa3a8b45a8bab802530907cd3c067fc2e388d0c7ae",
  },
  "authority.issuance.pending": {
    id: "heniochos/authority/issuance-pending@1",
    digest: "sha256:610ffc87fdbcb5053b83d0464650a323c6ffdc5bddd1acb9222aacd23be61753",
  },
  "authority.issuance.issued": {
    id: "heniochos/authority/issuance-issued@1",
    digest: "sha256:18117c0c91c65c116d6a68d7116889407248b8edee60c19bf6aa473a74f4de0a",
  },
  "authority.issuance.refused": {
    id: "heniochos/authority/issuance-refused@1",
    digest: "sha256:8c12b5c8ee9ad6304d4d45dcb2b595c5b06d3fb2df3dc2a4eaddb8221a0b222a",
  },
  "authority.authorization.use_refused": {
    id: "heniochos/authority/use-refused@1",
    digest: "sha256:e61b741540731309fbdc4e259fbecd36201447fba9e1cba1d4740b25628ddd37",
  },
  // T70's flow-fact and content-disclosure kinds (ADR-240): X1 names their owners flow-facts and content/disclosure, and their C0 slice is authority's.
  "flow.label.bound": {
    id: "heniochos/authority/flow-label-bound@1",
    digest: "sha256:80ac283b475b3b52bae77cdb04cee88597a076a1b5785a31a781ab3e8edaf014",
  },
  "flow.derivation.recorded": {
    id: "heniochos/authority/flow-derivation-recorded@1",
    digest: "sha256:3cf4e282d8dcb2492de2ca2ef01c18df6802cd6582c60cabaa5c156bdfd4fdaf",
  },
  "flow.context.bound": {
    id: "heniochos/authority/flow-context-bound@1",
    digest: "sha256:01ba8e9b0ac8ed9d6bb7586058e2d61390f5a29d49c848f583e5586af325a55e",
  },
  "content.disclosure.authorized": {
    id: "heniochos/authority/disclosure-authorized@1",
    digest: "sha256:29299d9cdddc252eff491f0b48bd6a3a5dd40a3a0aa86f3caa5ba97a78b99b5e",
  },
} as const);

/**
 * The committed body schema of `authority.grant.issued`'s revision 2 (T94n.4a; ADR-348; the operator's
 * addendum 24): the grant an approval of an egress ask from the unmatched default mints, which only
 * stage B writes. Every other record of the kind keeps revision 1. A test holds the digest equal to
 * `packages/contracts/schemas/authority/grant-issued.2.json`, through `currentRevision`.
 */
export const GRANT_ISSUED_V2 = Object.freeze({
  id: "heniochos/authority/grant-issued@2",
  digest: "sha256:ca638605d73ecd25764e6f7b2dcc1214499cf1fc7e7d201a366a6c9e95842e95",
} as const);
/**
 * The committed body schema of `authority.decision.recorded`'s revision 2 (T94n.4b; ADR-349; the
 * operator's addendum 25): revision 1's two members and a model request's decision, which only the
 * request decision writes. Every other decision keeps revision 1. A test holds the digest equal to
 * `packages/contracts/schemas/authority/decision-recorded.2.json`, through `currentRevision`.
 */
export const DECISION_RECORDED_V2 = Object.freeze({
  id: "heniochos/authority/decision-recorded@2",
  digest: "sha256:3ab3af667964d84d448446212e97d1d586b7162edcc65c325701f5f8cbccdb1c",
} as const);
/** The later revisions current beside a kind's `AUTHORITY_EVENT_SCHEMAS` entry, internal to the package. */
const REVISIONS: Readonly<Record<string, { readonly id: string; readonly digest: string }>> =
  Object.freeze({
    "authority.grant.issued": GRANT_ISSUED_V2,
    "authority.decision.recorded": DECISION_RECORDED_V2,
  });

/**
 * REQ-ARCH-815 (T62; X2:438's g6; approval-contract.md:345): whether a committed record of one of
 * `authority`'s own kinds is at the current contract revision, its envelope naming that kind's committed
 * body schema exactly. A record at any other revision is never folded into current authority, and the
 * stages answer every call on it with the typed `unsupported-revision` outcome. Other kinds are not judged here.
 */
export function currentRevision(e: {
  readonly kind: string;
  readonly schema?: { readonly id?: unknown; readonly digest?: unknown };
}): boolean {
  if (!Object.hasOwn(AUTHORITY_EVENT_SCHEMAS, e.kind)) {
    return true;
  }
  const s = AUTHORITY_EVENT_SCHEMAS[e.kind as keyof typeof AUTHORITY_EVENT_SCHEMAS];
  // A kind's later revision in `REVISIONS` is current beside its committed one (T94n.4a; ADR-348).
  const r = Object.hasOwn(REVISIONS, e.kind) ? REVISIONS[e.kind] : undefined;
  return (
    (e.schema?.id === s.id && e.schema?.digest === s.digest) ||
    (r !== undefined && e.schema?.id === r.id && e.schema?.digest === r.digest)
  );
}

/**
 * The committed schemas admission names (T49; ADR-186): the adopted v4 body `authority.grants.bound`
 * carries, the probe report its `enforcement.probe` reference is to, and the egress preset and grant
 * preset documents its `presets` references (T56); a test holds each equal to the committed file.
 */
export const ADMISSION_SCHEMAS = Object.freeze({
  // Revision 2 holds the run's grant set inline (T94f; ADR-306); revision 1's runs are refused at a reopen.
  "authority.grants.bound": {
    id: "heniochos/approval-continuation/grants-bound-body-v4@2",
    digest: "sha256:2c0c979179bd61d6afa6b00257a291739e16373ba6c158ba253d934382427599",
  },
  probe: {
    id: "heniochos/probe-report@1",
    digest: "sha256:4cc68c093adbb60b9bad9289577366aad71e2c14201fd06f5111250a6deb8a11",
  },
  preset: {
    id: "heniochos/egress-preset@1",
    digest: "sha256:57427367c690b07ff89727811fb54b8dda413724444691c0f33c7408d1a0f136",
  },
  grantPreset: {
    id: "heniochos/grant-preset@1",
    digest: "sha256:41fa83a3a650dace638cd0f52c86517c6df63f32ab30f48928347e72bd211b7d",
  },
} as const);

/** REQ-SEC-223's six kinds: each durable with audit retention, its body's schema id, and the content slots its argument-derived fields use. */
export const AUTHORITY_KINDS = Object.freeze({
  "authority.grants.bound": {
    body: APPROVAL_EVENT_BODIES["authority.grants.bound"],
    retention: "audit",
    slots: [],
  },
  "authority.decision.recorded": {
    body: AUTHORITY_EVENT_SCHEMAS["authority.decision.recorded"].id,
    retention: "audit",
    slots: [],
  },
  "authority.approval.requested": {
    body: AUTHORITY_EVENT_SCHEMAS["authority.approval.requested"].id,
    retention: "audit",
    slots: ["preview", "requirements"],
  },
  "authority.approval.resolved": {
    body: AUTHORITY_EVENT_SCHEMAS["authority.approval.resolved"].id,
    retention: "audit",
    slots: [],
  },
  "authority.grant.issued": {
    body: AUTHORITY_EVENT_SCHEMAS["authority.grant.issued"].id,
    retention: "audit",
    slots: ["selected", "pattern"],
  },
  "authority.grant.revoked": {
    body: AUTHORITY_EVENT_SCHEMAS["authority.grant.revoked"].id,
    retention: "audit",
    slots: [],
  },
} as const);
export type AuthorityKind = keyof typeof AUTHORITY_KINDS;

const isObject = (v: unknown): v is Readonly<Record<string, unknown>> =>
  typeof v === "object" && v !== null && !Array.isArray(v);
const isContentRef = (v: unknown): boolean =>
  isObject(v) &&
  v.digestDomain === "keyed-content@1" &&
  typeof v.digest === "string" &&
  /^hmac-sha256:[0-9a-f]{64}$/u.test(v.digest);

/**
 * The convention findings for an authority body, empty when it holds: an unknown kind
 * (`body_kind_unknown`), a `basis` anywhere that is not an `authority.basis@1` value
 * (`body_basis_free_text`), and a declared content slot holding anything but a content reference
 * (`body_content_inline`). The ledger's append check refuses inline content in a slot as well.
 */
export function checkAuthorityBody(kind: string, body: unknown): readonly Refusal[] {
  const spec = (
    AUTHORITY_KINDS as Readonly<Record<string, (typeof AUTHORITY_KINDS)[AuthorityKind]>>
  )[kind];
  if (!spec) {
    return [
      refusal("body_kind_unknown", "the kind is not one of the six authority kinds", ["kind"]),
    ];
  }
  const out: Refusal[] = [];
  const seen = new WeakSet<object>();
  const visit = (v: unknown, path: (string | number)[]): void => {
    if (typeof v !== "object" || v === null || seen.has(v)) {
      return;
    }
    seen.add(v);
    for (const [k, x] of Object.entries(v)) {
      const at = [...path, Array.isArray(v) ? Number(k) : k];
      if (
        k === "basis" &&
        !Array.isArray(v) &&
        !(DECISION_BASES as readonly unknown[]).includes(x)
      ) {
        out.push(
          refusal(
            "body_basis_free_text",
            "a basis is a closed authority.basis@1 value, never free text",
            at,
          ),
        );
      }
      if (
        path.length === 0 &&
        Array.isArray(spec.slots) &&
        (spec.slots as readonly string[]).includes(k) &&
        !isContentRef(x)
      ) {
        out.push(
          refusal(
            "body_content_inline",
            "an argument-derived scope or preview is captured content, held by reference",
            at,
          ),
        );
      }
      visit(x, at);
    }
  };
  visit(body, []);
  return out;
}

/** `authority.approval.resolved`'s draft over its body, in the effect's scope. */
export const approvalResolvedDraft = (body: ApprovalResolved): EventDraft =>
  ({
    kind: "authority.approval.resolved",
    schema: AUTHORITY_EVENT_SCHEMAS["authority.approval.resolved"],
    scope: { effect: body.effect },
    payload: body,
  }) as unknown as EventDraft;
/** `authority.approval.requested`'s draft over its body. */
export const approvalRequestedDraft = (body: ApprovalRequested, effect: number): EventDraft =>
  ({
    kind: "authority.approval.requested",
    schema: AUTHORITY_EVENT_SCHEMAS["authority.approval.requested"],
    scope: { effect },
    payload: body,
  }) as unknown as EventDraft;
/** The drafts stages B and C commit on the run's authority journal (T58; ADR-209), each in its effect's scope but `authority.grant.issued`. */
const journalDraft = (
  kind: keyof typeof AUTHORITY_EVENT_SCHEMAS,
  payload: unknown,
  effect?: number,
): EventDraft =>
  ({
    kind,
    schema: { ...AUTHORITY_EVENT_SCHEMAS[kind] },
    ...(effect === undefined ? {} : { scope: { effect } }),
    payload,
  }) as unknown as EventDraft;
export const issuancePendingDraft = (body: IssuancePending): EventDraft =>
  journalDraft("authority.issuance.pending", body, body.effect);
export const issuanceIssuedDraft = (body: IssuanceIssued): EventDraft =>
  journalDraft("authority.issuance.issued", body, body.effect);
export const issuanceRefusedDraft = (body: IssuanceRefused): EventDraft =>
  journalDraft("authority.issuance.refused", body, body.effect);
export const grantIssuedDraft = (body: GrantIssued): EventDraft =>
  journalDraft("authority.grant.issued", body);
/** Revision 2's draft (T94n.4a; ADR-348): decision 1's mint, on the run's authority journal as revision 1 is. */
export const grantIssuedV2Draft = (body: GrantIssuedV2): EventDraft =>
  ({
    kind: "authority.grant.issued",
    schema: { ...GRANT_ISSUED_V2 },
    payload: body,
  }) as unknown as EventDraft;
export const useRefusedDraft = (body: UseRefused): EventDraft =>
  journalDraft("authority.authorization.use_refused", body, body.effect);
/** `authority.grant.revoked`'s draft over its body (the grant table's `revoked` change). */
export const grantRevokedDraft = (body: GrantRevoked): EventDraft =>
  ({
    kind: "authority.grant.revoked",
    schema: AUTHORITY_EVENT_SCHEMAS["authority.grant.revoked"],
    payload: body,
  }) as unknown as EventDraft;
