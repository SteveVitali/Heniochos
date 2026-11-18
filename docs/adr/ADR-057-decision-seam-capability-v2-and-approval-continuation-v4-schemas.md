# ADR-057: The decision seam, the `capability@2` vocabulary and the `approval-continuation@4` schemas

- **Status:** Accepted
- **Date:** 2026-11-12
- **Ticket:** T11
- **Requirement ids:** REQ-ARCH-203, REQ-ARCH-205, REQ-ARCH-206 (shared decision SD-035; hand-offs D-T5-5, D-T10-4)
- **Spec:** §4.1, §0.1 items 1 and 2, §2.5 invariant 2, §2.8, Appendix D.2; X1 §4 (X1:171–223), X1:76–93, XR-04, XR-06, XR-07; S3 §3.3 (S3:474–527), S3:596–602; U1:349, :746; the adopted `approval-contract.md` (SHA256 8c6688bc…1edb) and its two overlay CSVs

## Context

Every compute and authority consumer (T29, T37, T46–T49, T55–T64) needs the Authority plane's seam types before it can be built. The approval contract is adopted by reference as normative: its effective body is a TypeScript-like file, not a schema. X1 gives `DecisionPoint`, its context and the decision union, and `Mediation` as a product type. T10 already registered `Mediation` as the three-value origin set (ADR-053) and left the envelope's `evidence` (D-T5-5) and `ExecRequest.authorization` (D-T10-4) to this ticket.

## Decision

- **Home.** Everything is in `contracts/authority` (`src/authority/`), the subpath ADR-022 names. The records have one TypeBox source each in `src/sources/authority.ts`, `approval.ts`, `custody.ts` and `evidence.ts`. The seams are TypeScript over them (ADR-050's reading): `DecisionPoint`, `ApprovalContinuation`, `TrustEvaluator`, `TrustWrapper` and `Keystore`.
- **The decision seam.** It follows X1 §4: `decide`, `revalidate` (dispatch, resume, redispatch, compensation) and the pure `verify`. `ProposedEffect`, `Decision` (permit with an `Authorization`, deny, or ask), `DecisionContext` (residency and approver eligibility are separate closed members) and `GenerationTuple`. X1's `AuthorizationRef` takes U1's name, `Authorization`.
- **`capability@2`.** `CapabilityRequirement` is a union with one member per registered kind, in registry order, each with its S3 scope. A test holds the kinds equal to the generated registry. Unsandboxed execution is `UnsandboxedExecution`: `exec` together with `sandbox.weaken{mode:'none', placement:'exec'}` (S3 rule 2). `net.listen` and selector-fill are `CandidateCapability` under their own revision, `heniochos/capability-candidate@1`. No `capability@2` member admits a listen or selector field.
- **`approval-continuation@4`.** Every type the adopted body declares has a source, member for member. The body's own leaves are opaque there (owner-named), and each maps to one existing shape:
  - `Qualified*Ref` to a store-scoped id, `QualifiedEffectRef` to `EffectRef` and `QualifiedRun` to `RunRef`;
  - `EventRef<…>` to the named event kind plus T3's `RecordRef`;
  - captured content (`Encrypted*Ref`, scopes, patterns, destinations) to the keyed `ContentRef`;
  - other owner-named records (policy, fidelity, grants, revisions) to an `ImmutableRef`;
  - typed reasons to `Reason`, and `Immutable<T>` to an embedded read-only `T`.
  - S3's `Grant` keeps its members inside `QualifiedSourceGrant`, since the body spreads it.
- **The private answer port.** It is not declared in `contracts`. Clients call `ApprovalContinuation.answer(operation, AuthenticatedSubmission)`, a typed submission with no principal member: the principal is the authenticated session's.
- **Schema ids.** These are `contracts`' own ids, each at its first major (ADR-043's predecessor rule): `heniochos/approval-continuation/<name>@1`, `heniochos/capability-requirement@1`, `heniochos/capability-kind@1` and `heniochos/capability/unsandboxed-execution@1`. The reserved strings stay exact as values:
  - `APPROVAL_REVISION` is `heniochos/approval-continuation@4`, also the receipts' `schema` value;
  - `APPROVAL_FEATURE` is `approvals/continuation@4`;
  - `GRANT_SET_VOCABULARIES.capability` is `heniochos/capability@2`.
  - `APPROVAL_EVENT_BODIES` maps each overlay's event identity to its body's schema id.
- **Mediation evidence (REQ-ARCH-203; D-T5-5).** `MediationEvidence` is X1's product type: T10's origin, `detectedBy`, placement, and per-rule `via`, placement, grade, layer, evidence and caveats. It has no scalar member. The envelope takes it as `evidence` under `heniochos/event-envelope@1`, and `ProposedEffect.mediation` is the same record.
- **`ExecRequest.authorization` (D-T10-4).** It is optional and typed `Authorization`, under `heniochos/exec-request@1` (U1 §5.7: a handle built with a decision point refuses without it).
- **Schema size.** The approval bodies nest deeply, and inline they reached 5.5 MB per file. `src/sources/shared.ts` makes shared instances (`part`) and emits each registered approval source in TypeBox's `Cyclic` form, with its parts as local `$defs` (`factored`, ADR-053's form). The static type stays the inline schema's, which admits the same values. The largest file is now 147 KB. In the sources, interfaces name the heavy builders, so the declaration emit stays under the compiler's limit.
- **The version.** Adding `evidence` and `authorization` changes existing exports, so `contracts` goes 0.2.0 → 0.3.0 (ADR-052).

## Consequences

- A generated-versus-adopted test reads the body's TypeScript blocks with the checker. It compares every declared type with the generated type of the same name: branches, members, optionality and literal values. It fails on a changed member.
- The kind-table fields of the ten approval event kinds stay `unknown`: the body bounds none of its arrays, and the generator input is T21's (D-T5-4; D-T11-5).
- `EventDraft` carries no `evidence`. How a writer receives a fact's evidence at append is T21's envelope work (ADR-034).
- The ten bodies' producers (`authority` and `effects`) implement the A, B and C stages against these types (T55, T57, T58).

## Alternatives considered

- **The reserved strings as schema ids** (`capability@2`, `approval-continuation@4`). ADR-043 refuses a major without its predecessor, and no `@1` or `@3` schema exists.
- **`Immutable<T>` as a digest reference.** It would make the types shallow, but it loses the in-record joins the body states (J1–J4), and the source inventory expands nested declared types.
- **Declaring the privileged answer port as an unexported type.** Dead code in `contracts`, and a later export would make it public.

## Revisit trigger

T29 or T30 needs `capability@2` scope forms beyond the C0 closed forms. Other triggers: an approval stage ticket finds a leaf mapping that loses a join; the C1 once-egress, reviewer or standing-import slices land; or X3 selects a concrete form for an opaque leaf.
