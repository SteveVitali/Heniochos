# ADR-209: SD-118 and SD-078 — approval stages B and C, the scope journal, and standing grants in their run (OQ-09)

- **Status:** Accepted
- **Date:** 2026-11-16
- **Ticket:** T58
- **Requirement ids:** REQ-ARCH-1008, REQ-HST-219, REQ-POS-519, REQ-RUN-623, REQ-SEC-220, REQ-SEC-613, REQ-SEC-618, REQ-SEC-714 (shared decisions SD-118 and SD-078; hand-offs D-T11-5, D-T30-4, D-T30-5, D-T37-6)
- **Spec:** §8.1 (approvals A/B/C; C commits in the marker's transaction); §2.6 (D1: one transactional store per scope, the `authority` control stream; Q22-5 A); §2.10 ADR-06; §3.4.2 (Amendment 1: INJ-04m, HOST-04n, INJ-04r; REQ-SEC-714 decided at round-1 exit); approval-contract.md:98–170 (B), :171–322 (C, J2–J4), :351–447 (bodies, producers and streams); approval-event-overlays.csv:2–11; canonical-event-registry.csv:4878–4881; S3 §4.7 rules 3–4 (S3:896–898), S3:1484; S7:671, :676; S5:463; H2:556; R5:790; P5:722; X3r1:1229; ADR-133, ADR-153, ADR-154, ADR-186, ADR-203, ADR-204, ADR-207, ADR-208

## Context

Stage B turns an approved answer into an authorization, and stage C uses it at dispatch. Building them over the landed seams forces these choices:

- **Every v4 B and C body names a record of its own commit group.** `Issued.resultRef` names the issued record itself. Its `issuanceDecision` and the carve's `issuanceEvent` name records of the same group. `GrantIssuedBody.issued` carries that result. ADR-153 shows that no producer can name a record of its own group under this build's hash-bearing `RecordRef`, and ADR-203 and ADR-208 took `authority`'s own C0 bodies for the same reason.
- **The streams.** The registry puts `authority.issuance.pending`, `.issued` and `.refused` and `authority.authorization.use_refused` on `control` only (X1r1 canonical-event-registry.csv:4878–4881); `authority.grant.issued` and `authority.decision.recorded` allow `run|control`. No `contracts` seam committed to a control stream (D-T36-6, D-T37-6): only `ledger`'s `transact` does, and `authority` has no `ledger` edge.
- **The hook.** T37's SD-196 hook returns drafts that the gate appends in the marker's group on its one `RunWriter` stream. The gate's existing behaviour is T37's.
- **The decision point** mints an `Authorization` only for a `permit` outcome, and its `revalidate` re-requires a permit. A `once` approval has no grant, so `decide` still answers `ask` for its effect, and nothing could mint or re-check its authorization (S3 §4.7 rule 3).
- **The grant table** records one change per mint through its single recorder, and T49's `check` refused every `issued` change `feature_unavailable` until the approval stages built its record (D-T30-5).
- **Stage A** commits the approved resolution on the run stream with no `authority.issuance.pending` (ADR-208: the approved resolution is the A→B hand-off).
- **AC1** asks that the `Selection` and the `Issued` result commit in one transaction.

## Decision

1. **A scope transaction seam in `contracts/run`: `ScopeJournal`** (additive), with `ScopeGroup`, `ScopeRefusal` and `StreamAt`. `commit(groups)` commits groups to the streams of one store scope, all or nothing; `head(stream)` and `read(stream, { after })` read any stream of the scope. `ledger`'s `scopeJournal(ledger, context)` implements it over `transact`, so each kind still commits only on a stream its entry allows (`stream_not_allowed`), under its kind owner's producer. `authority` takes it injected. This is the C0 route for both control-stream needs below; no graph edge is added and T37's gate is unchanged.
2. **Stage B on the run's authority journal.** The journal is the `authority` control stream of the run's scope, partitioned by the run's principal, its stream id the run id (`authorityJournal`). `continue(key)` starts only from a committed approved resolution whose answer id and approval match the key, so a wake signal or an inbox message with no answer issues nothing (REQ-RUN-623). A terminal result is returned as committed, before any current check. Otherwise it checks, in order:
   - the answering principal's current eligibility, through the mediator's `approver(operation)` and T57's `eligibleAnswer` (`ineligible_principal`);
   - the original deadline (`approval_expired`);
   - a standing selection's tool identity (`standing_scope_unbound`);
   - the arguments presented now against the request's (`binding_changed`);
   - the floor digest against the ask decision's (`floor_changed`);
   - the enforcement generations against the answer's (`enforcement_changed`);
   - then the decision point's `approved` decision (grants, forbids, budget, fidelity: `decide`'s own codes).

   A refusal commits the selection and `authority.issuance.refused` with its code and, where the decision was evaluated, the current facts. An issue commits the selection (`authority.issuance.pending`) and `authority.issuance.issued` in one group, so a kill between them leaves neither (AC1). The pending record commits in B's transaction, not A's: A has committed without it, and the approved resolution, named by record from an earlier group, is the durable obligation (ADR-208).
3. **The mint and its carve (REQ-SEC-220, -618; S3 §4.7 rule 4).** A `run` or `standing` answer mints through the grant table's `mint`, now taking the mint's own recorder (`ApprovalMint.commit`) and an expiry. The recorder commits pending, issued and `authority.grant.issued` in the one B transaction, and the table applies the grant only after it returns. T49's `check` now judges an approval's mint and refuses only other `issued` changes `feature_unavailable`.
   - **The scope.** It is the requirement's own normalized scope, the only pattern C0 offers (T57). `mint` refuses one its `ask` grant does not contain, and the table's carve then masks the ask grant for that scope only. So the grant lies between the request and the ask grant, and it is never wider than the selection.
   - **The cap.** At C0 an issuance mints one grant (`ISSUANCE_GRANT_LIMIT` = 1), because the table records one mint per change. An effect whose ask spans several requirements can be approved `once`. A batch mint reopens the cap.
   - **Standing grants.** A standing grant binds the intent's tool identity with its version, the argument pattern and a finite expiry (`standingTtlMs`), and is refused with a bare tool name (REQ-POS-519).
   - **Once.** A `once` answer mints no grant: its issued body carries only a single-use authorization's id and expiry.
4. **OQ-09: standing grants stay in their run.** A standing grant is recorded in the minting run's authority journal, and `standingGrants` reads it there. `admit` takes a `standing` input, the grants a new run would reload, and refuses any with `standing_import_unavailable`, its v4 value `standing-import-unavailable` in `AdmissionRefusal.standing`. That happens before anything is recorded, because this backend cannot authenticate another run's digests (REQ-ARCH-1008). `GRANTS_BOUND_LIMITS.standingImports` stays 0. Cross-run import is round 2's.
5. **SD-078: stage C in the marker's group.** `hook(command)` is the SD-196 `MarkerHook`.
   - **What it checks.** Before it gives drafts, it checks:
     - the command against its issuance and marker slot (J2; for `once` J3: the exact origin target at attempt 1, once);
     - REQ-ARCH-1008: the run's one `authority.grants.bound`, which must be the record the authority recorded, by sequence and hash, and must precede the first intent;
     - the permit's seal (below);
     - the floor, enforcement and fidelity the issuance recorded;
     - the current `approved` decision, which mints the fresh per-use authorization.
   - **Its drafts.** They are that decision's `authority.decision.recorded`: a permit, basis `revalidated`, naming the approval. The gate commits it with the marker in one group, so both commit or neither does (AC4).
   - **No control-stream record joins the marker.** The v4 contract records the once consumption and the per-use authorization as members of C's decision and marker, with "no separate lossy consumption event" (approval-contract.md:313, :441). `authority.decision.recorded` allows the run stream. So every stage-C record in the marker's transaction is a run-stream record and goes through the hook, which closes D-T37-6.
   - **The once consumption** is that committed C permit. The store's unique marker slot for the origin target's attempt means it can commit at most once.
6. **`authority.authorization.use_refused` is recorded by `consume`, never in the marker group.** Its overlay is "pre-use bounded failure audit, or C refusal … no dispatch marker", on the surviving control journal (approval-event-overlays.csv:6).
   - **What it records.** A pre-use refusal (`issuance-not-found`, `-pending`, `-refused`, `binding-mismatch`) or a refused use at C. Either is committed alone on the authority journal through `ScopeJournal`.
   - **What `consume` returns.** It answers a retry from the record and refuses a changed request `operation_conflict`. It dispatches a valid use through the injected `dispatch` (the gate's `dispatch` with the effect's ticket and re-check) with the hook.
   - **The hook path writes nothing.** The gate's contract is that a refusal writes neither record.
7. **SD-118: the revalidation set and the seal (REQ-SEC-613, -714).**
   - **The set.** It is checked after approval (B) and at dispatch (C):
     - the grants, the forbids and the budget, through `decide` (the floor's rules too);
     - the floor's digest;
     - the arguments;
     - the fidelity, as the effect's mediation evidence, and `decide`'s `reported` deny;
     - the enforcement, as the context's placement and freeze generations, which the composition advances when a placement's enforcement changes.
   - **The seal.** A prepared permit is sealed at issuance to the normalized arguments' digest, the source selection (the approval's selection digest with the captured content the arguments are read from), the destination (the normalized requirements' digest) and the policy generation (the policy reference and the principal-policy generation). A change to any of them is `permit_invalidated`. A later, different effect under a `run` or `standing` grant is checked on the selection and the policy generation only, since its own arguments may differ within the grant.
8. **The decision point's `approved`** (additive on `AuthorityDecisions`). It re-runs `decideEffect` through the point's own `outcomeOf` and never re-implements it.
   - **`once`.** It is covered by the same ask (the same derived approval id, at no higher class) or a permit.
   - **`run` and `standing`.** They need a permit resting on every minted grant, so a revoked minted grant denies even while the carved ask still matches.
   - **A covered outcome.** It is a `revalidated` permit, single-use for `once`, whose record names the approval. An authorization minted this way is re-validated by the same coverage in `revalidate`, so the gate's REQ-POS-806 re-check holds for an approved effect.
9. **Bodies** (`packages/contracts/src/sources/authority.ts`; stated in `tooling/registry/kind-fields.json`, retention `audit`, tier C0, `maxBodyBytes` derived). They name the issuance by its key ids and the approved resolution by its record, an earlier group:

   | kind | body | streams | derived bytes | slots | arrays |
   |---|---|---|---|---|---|
   | `authority.issuance.pending` | `heniochos/authority/issuance-pending@1` | control | 4,882 | `selected`, `pattern` | none |
   | `authority.issuance.issued` | `heniochos/authority/issuance-issued@1` | control | 1,689 | none | `grants` ≤ `ISSUANCE_GRANT_LIMIT` (1) |
   | `authority.issuance.refused` | `heniochos/authority/issuance-refused@1` | control | 1,291 | none | none |
   | `authority.grant.issued` | `heniochos/authority/grant-issued@1` | run, control | 3,726 | `selected`, `pattern` | none |
   | `authority.authorization.use_refused` | `heniochos/authority/use-refused@1` | control | 2,136 | none | none |

   - **Slots.** The selected scope and the standing pattern are argument-derived, so they are content by reference (REQ-SEC-223; T56a). The slot is named `selected`, not `scope`, because the resolution's `RecordRef` carries a `scope` member that a slot of that name would refuse.
   - **No structural position** is declared: no body holds a policy-derived scope member inline.

## Consequences

- **Deviations for REC.2.**
  - The five kinds take `authority`'s own C0 bodies, not the v4 `PendingIssuance`, `Issued`, `IssuanceRefusal`, `GrantIssuedBody` and `UseRefusalBody`, which approval-event-overlays.csv makes their sole full bodies. The v4 views `lookup`, `continue` and `consume` return are rebuilt from the records alone. `Issued.resultRef` and `issuanceDecision` name the issued record, which carries the issuance decision's facts. A refusal's decision is `not-evaluated`, its facts in the refused record's `current`.
  - `authority.issuance.pending` commits in B's transaction with the result, not in A's.
  - B's issuance decision is folded into the issued record, not a separate `authority.decision.recorded` in B's group.
  - C0 records no use command beside a dispatched marker, so after a process loss `lookupUseOperation` answers only for recorded refusals (D-T58-6).
  - An issuance mints at most one grant.
  - The enforcement element is the placement and freeze generations.
- **Versions.** `contracts` 0.27.2 is additive, as `pnpm semver` sizes it, so the peer range stays `^0.27.0`. `ledger` 0.9.1 is additive (`scopeJournal`). `authority` 0.6.0 is breaking-sized (`AuthorityDecisions.approved`, `AUTHORITY_KINDS`' literals, `AdmissionRefusal.standing`) and has no dependent with a version range. `testkit` (0.6.0) and `effects` (0.5.1) are unchanged. No graph edge is added.
- **Hand-offs.** D-T37-6 and D-T30-5 close. D-T30-4 has all four kinds stated, and the coordinator flips it on a later date. D-T11-5 keeps only `approval.presence.consumed`, which no round-1 ticket produces (C0 admits no presence verifier). D-T36-6 stays T94's: `ScopeJournal` is the seam it can bind.
- **Wiring is T64's and T94's** (D-T58-5). That covers the stage's deps, the journal over the run store, the gate's `dispatch` with the effect's ticket and the re-check authorization from `approved`, and the hook in `EffectPreparation`.

## Alternatives considered

- **The v4 bodies, bounded.** Each would name a record of its own group, which ADR-153 shows is impossible; a placeholder reference would be a fabricated fact.
- **Stage B's records on the run stream.** The issuance kinds are control-only in the registry, and the store refuses them there (`stream_not_allowed`). Putting a control-only kind on the run stream is forbidden.
- **A new `contracts` seam per need** (a control-stream sink for B, another for refusals), or a `testkit` journal fake. One scope-transaction seam serves both, and D-T36-6's later binding, at one admission.
- **Committing the selection alone first, then the result.** That is the durable-continuation alternative REQ-HST-219 does not select, and it breaks AC1.
- **Minting a `once` grant with one use.** A `once` answer mints no grant (AC2), and the v4 contract never represents the once entitlement as a fabricated grant.
- **Recording `use_refused` in the hook before refusing.** The gate's contract says a refusal writes nothing, and the overlay says such a record has no marker. `consume` records it on its own group instead.

## Revisit trigger

- A batch grant-table change lands, which reopens `ISSUANCE_GRANT_LIMIT`.
- A store that can name a record of its own group lands, or REC.2 rules on the v4 bodies.
- Cross-run standing import (round 2), or a presence verifier (C1) that produces `approval.presence.consumed`.
- T63's rehydration needs a durable use command beside a dispatched marker.
- A composition binds a live enforcement probe in place of the placement generation.
