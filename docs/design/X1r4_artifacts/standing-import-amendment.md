# Canonical v4 amendment — standing policy provenance and receiving-run holder

**Schema:** `heniochos/approval-continuation@4`. **Feature:** `approvals/continuation@4`. Authorized bounded scope: `docs/planning/work/X1r4/coordinator-scope-amendment.md`. This is an inert proposed design amendment. It does not implement a grant importer or authorize execution.

## Exact precedence

The exact inherited type body is frozen `docs/design/X1r3_artifacts/approval-contract.md` at SHA-256 `bd8af3422fc8ed60430a1385ed1accfb4c2d6adac5075fc49b38b06ae2818284`. This file changes only the revision constant, the standing ApprovalUse branch and its J4 grant-reference rule, an explicit `authority.grants.bound` admission-body extension, and the corresponding public/migration unsupported-version rules. All other v3 fields, closed branches, J1/J2/J3, same-run run grants, A/B/C groups, caller/enforced separation, current authority, original caps, aliases and recovery limits carry forward unchanged with Revision=@4. An unmentioned field does not change. V3 is preserved history, not edited. The generated approval-contract.md is the sole complete effective v4 body, with exact provenance in canonical-provenance.json; this file is its delta/rationale, not a competing body.

V4 is necessary because v3's direct identity equality across every persistent use cannot express a distinct source-conforming receiving-run holder. S3:601 requires `holder:RunId`; S3:217/1074 gives it actual holder semantics. S3:898/1484 explicitly reloads standing policy as user-layer grants at a later admission. S7:350–357 supplies principal/tool/pattern/finite-expiry policy outside the workspace. Calling holder the issuer run would silently remove this constraint. The correction instead retains original issuance identity and represents the actual receiving-run grant separately.

## Exact amended bodies (pseudo-signatures, not implementation)

```ts
type Revision = 'heniochos/approval-continuation@4';
// Two explicit new v4 reason refinements; inherited reasons retain their source domains.
type V4UseRefusal = TypedUseRefusal | 'standing-import-invalid' | 'standing-import-unavailable';
interface StandingCurrentGuard {
 originPolicy:{originGrant:QualifiedGrantRef; policy:Immutable<Policy>;
   status:'active'; expiresAt:Instant; revocationGeneration:Generation; checkedAt:Instant};
 heldGrant:{grant:QualifiedGrantRef; holder:QualifiedRun;
   grantSet:Immutable<GrantSetRevision>; status:'active'; expiresAt:Instant; checkedAt:Instant};
 serialization:{commitGroup:CommitGroupRef<'C'>; generations:GenerationTuple};
}
// EnforcedDecisionBody approval-use/permit/standing requires standingCurrent.
// Run remains its separate inherited variant; no other phase gets this field.
// Qualification is explicit and reversible; SourceGrant itself remains S3's bare-id body.
type QualifiedSourceGrant = Omit<SourceGrant,'id'|'parent'|'scope'|'provenance'> & {
 id:QualifiedGrantRef; parent?:QualifiedGrantRef;
 scope:SourceGrant['scope'] | EncryptedContentRef;
 provenance:{policyDigest?:Digest;ruleId?:string;
   approvalId?:QualifiedApprovalRef;decision?:EventRef};
};
interface StandingImportBinding {
 originKey: IssuanceKey;
 originResult: EventRef<'authority.issuance.issued'>;
 originGrant: QualifiedGrantRef;
 receivingRun: QualifiedRun;
 importedGrant: Immutable<QualifiedSourceGrant>;
 principal: QualifiedPrincipalRef;
 toolIdentity: Immutable<ToolIdentityWithVersionOrDigest>;
 pattern: Immutable<NormalizedArgumentPattern>;
 scope: Immutable<NormalizedScope>;
 originalExpiresAt: Instant;
 admittedAt: Instant;
 policy: Immutable<Policy>; // actual authenticated user-layer policy derived from origin
 grantSet: Immutable<GrantSetRevision>;
}
type StandingGrantBinding =
 {kind:'origin-held'; grant:QualifiedGrantRef}
 | {kind:'receiving-run'; originGrant:QualifiedGrantRef;
    grant:QualifiedGrantRef;
    admission:EventRef<'authority.grants.bound'>;
    binding:Immutable<StandingImportBinding>};
// Replaces ONLY the approval-standing member of ApprovalUse.
type StandingApprovalUse = {
 kind:'approval-standing'; use:UseKey;
 issued:Immutable<Issued & {scopeKind:'standing'}>;
 grant:QualifiedGrantRef;
 grantBinding:StandingGrantBinding;
 authorization:CurrentDispatchAuthorization;
 currentDecision:EventRef<EnforcedDecisionBody &
   {phase:'approval-use'; verdict:'permit'; scopeKind:'standing'}>;
};
interface GrantAdmissionOutcome {
 request:GrantRequest; // S3:642: kind/scope/required; weaker optional
 outcome:'granted-permit'|'granted-ask'|'dropped'|'refused';
 grant?:QualifiedGrantRef; // required exactly for granted-*; absent otherwise
}
interface GrantsBoundBodyV4 {
 grantSetDigest:Digest; version:1;
 vocabularies:{capability:'heniochos/capability@2';
   policy:'heniochos/policy@1';floor:'heniochos/floor@1'};
 floorDigest:Digest; policyDigests:Digest[]; presets:PresetRef[];
 admissionOutcomes:GrantAdmissionOutcome[];
 enforcement:{probe:Immutable<EnforcementProbe>;
   profileDigest:Digest;egressDigest:Digest};
 mode:'interactive'|'unattended';
 standingImports:Immutable<StandingImportBinding>[];
}
```

`GrantsBoundBodyV4` retains every source payload obligation at S3:684, gives the source's per-request admission outcome a concrete `admissionOutcomes` field, and adds `standingImports`. It is the **tenth existing event identity** with a v4 body reference; nine are the inherited approval overlays. There are two new qualified reason-value overlays, bringing the effective qualified-value census from1554to1556; there are zero new event identities; the550identity census stays unchanged. This new exact body applies to v4 profiles, including an empty import list. Source-only historical header records retain their original schema/bytes. This does not repurpose `authority.grant.issued` or claim that importing policy creates a new B answer/issuance.

`QualifiedSourceGrant` explicitly lifts bare ids into qualified references and the source event captured-scope convention; projection recovers the complete S3 body under immutable StoreScope. `SourceGrant` itself retains S3:594–603 `id/kind/scope/mode/issuer/origin/holder/provenance` and actual conditional fields. A receiving grant has a **new qualified id**, `holder=receivingRun.run`, `issuer:'user'`, `origin:'user-policy'`, `mode:'permit'`, finite `expiresAt`, original bounded scope and policy provenance; it is not the immutable approval-origin grant with a changed holder. Its scope uses the source encrypted-reference convention when argument-derived. No parent/child derivation or approval issuance is fabricated. The durable import relation lives in StandingImportBinding, not an invented optional source Grant field.

## Exact identity, admission and current-use rules

1. **Origin remains immutable.** J1 still equates the original winning answer, B result, original grant event, carve, original grant authorization and origin grant. Original grant.holder remains its actual issuance run. B is not rewritten on reimport, expiry, revocation, terminality or C use. Original once consumption cannot be imported or replenished.
2. **Origin-held standing use:** current effect run equals original grant.holder and origin run; `grantBinding.grant = ApprovalUse.grant = issued.grant.id`. Existing J4 identity equality and current checks apply. A run grant always remains same-run and has no receiving-run branch.
3. **Receiving-run standing use:** current effect run differs from original holder. `grantBinding.originGrant = binding.originGrant = issued.grant.id`; `binding.originResult = issued.resultRef`, `binding.originKey = issued.key`. `ApprovalUse.grant = grantBinding.grant = binding.importedGrant.id`, and that qualified id differs from originGrant. `binding.receivingRun = currentTarget.effect.run`; importedGrant.holder equals that run's RunId. Current decision grantIds and the actual current grant-set entry select the imported grant, never the old holder's grant. Current dispatch authorization remains new and purpose:dispatch.
4. **Durable admission before visibility/use:** the exact binding appears once in the referenced v4 authority.grants.bound body. Its receiving-run stream, version1 grant-set digest, granted-permit outcome and authenticated user-policy digest agree with the binding and imported grant. The immutable admission grantSet is version1; current C may use a later revision of that same receiving-run table, whose selected current grant entry must still resolve the exact imported grant and no wider scope. Admission and current revision are never equated. The header group commits before this run's first effect intent and before C. The sample wrapper represents this ordering; actual authenticated/atomic header storage remains X3/X4. Mere equal labels, a read projection, copied B or synthetic current oracle is not production admission evidence.
5. **No widening or revival:** imported scope and current normalized requirements are subsets of the original fixed selection, original finite grant scope, authenticated persisted standing policy and current admitted floor/forbids. The fixture chooses equal scopes; narrowing is permitted only under those same checked bounds. Principal, exact tool version/digest and normalized pattern equal the original standing binding. `admittedAt < importedGrant.expiresAt <= originalExpiresAt = issued.grant.expiresAt`; expiry never rolls forward. The imported policy remains subordinate to original standing revocation and current user/operator policy: original revocation, imported revocation or either expiry refuses a **new** C. Reimport does not resurrect a terminal origin run; no new event is appended there. Receiving-run state/writer/session/custody/disclosure/budget and enforcement checks remain independently current.
6. **Serialized current standing guards:** every standing approval-use permit decision has StandingCurrentGuard. Origin policy, revocation generation/status and expiry are authenticated at checkedAt; held grant/status/expiry and actual current grantSet are authenticated at that same authoritative time. Both active predicates and both unexpired predicates serialize with C, its exact commit group and generations. Historical admission facts do not replace current checks. The original-run terminal state is irrelevant to policy persistence but forbids further subject events there.
7. **No count renewal:** this profile admits receiving-run import only when the original standing grant has no finite `uses` counter. A finite-use origin has no specified transferable counter authority here and therefore refuses import. No default omission or per-run counter can replenish it. Run/once and explicit child-derivation contracts remain unchanged.
8. **Failure:** missing/unsupported/inconsistent admission, foreign holder/principal/tool/pattern, widened scope/expiry, revoked origin/import, expired grant or terminal receiving run yields C V4UseRefusal: the two explicitly new v4 refinements `standing-import-invalid` (inconsistent or forbidden mapping) and `standing-import-unavailable` (missing/unsupported mapping), or the applicable inherited current-guard reason, or not-evaluated unavailable when trustworthy guard facts cannot be obtained. No marker or successful use receipt is manufactured. A source-version-aware historical read may show old bytes; an unsupported v3 import cannot be silently cast. Authorized historical receipt lookup still precedes mutable execution checks and cannot authorize another send.

## Public and standalone consequences

Public `consume` still receives only key/use/target/operation/request; clients cannot submit a trusted import body. The admitted authority gate loads exact origin and current admission evidence. Only returned/persisted `ApprovalUse` has the added closed standing discriminator. `lookup`/`continue` return original B history under v4; current C returns the actual held grant and mapping. An effects-only adopter uses the unchanged caller branch without authority/admission services. A same-run mediated adopter needs no import. Cross-run standing adoption requires the separate user-policy/admission service, and unsupported import is visible refusal.

Original A/B/C and all other producers remain. `authority.grants.bound` is produced by authority at the receiving run's header admission; consumers are current authority, effect gate and authorized projections. No new public method or privileged importer handle is exposed. The unchanged v3 caller/enforced, mode, receipt recovery, slot and current-generation contracts remain mandatory. Additional metadata is bounded by admitted per-run grants; limits and crypto/storage performance remain unmeasured.

This amendment is engineered source derivation. X3 retains schema/codec/header integration; X4 retains independent import, cross-run isolation, revocation/expiry/concurrency/crash and public-adopter evidence. C1 standing scope retains its original tier/readout; no runtime/public gate closes. No new requirement id is necessary: this clarifies existing scope/holder and current admission duties.
