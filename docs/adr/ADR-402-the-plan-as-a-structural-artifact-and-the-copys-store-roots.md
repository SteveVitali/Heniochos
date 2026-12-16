# ADR-402: The composed run's plan as a structural artifact, and its copy's credential-store roots

- **Status:** Accepted
- **Date:** 2026-12-15
- **Ticket:** FIX.10
- **Requirement ids:** REQ-RUN-224 (a plan is a structural artifact, never keyed content), REQ-KRN-207 (the plan is stored and retrievable by digest before the first model call) and REQ-SEC-518 (the credential-store list applies to every workspace copy), each stamped as a part. They stay indexed at their owners. Bound, not stamped: REQ-RUN-202 and REQ-RUN-203 (T23's header group and its one transaction), REQ-RUN-219 (T33's `content-resolves`, the new check's model) and REQ-RUN-208 (keyed digests for captured content only).
- **Spec:** no spec text changes. Six committed schemas are regenerated in place under their `@1` ids (`plan-binding`, `compose/plan-bound`, `compose/plan-resolved`, `run-header`, `run-spec`, `spawn-request`), and the kind table's two compose entries narrow their content slots to none. It builds on ADR-026 and ADR-034 (ids extended in place while unreleased), ADR-040 (the version classifier), ADR-043 (schema-id versioning), ADR-142 (the content model), ADR-184 and ADR-185 (the workspace manifest and its materialiser), ADR-204 (a body with no keyed ref has no slot), ADR-220 (a pinned digest moves with its file), ADR-244 (the invariant checker), ADR-295 (a disjoint change made in place), ADR-357 (`createRun`'s fifth argument) and ADR-401 (the operator's include on the composed run). In its own text it amends ADR-069 and ADR-120, as decision 7 says.
- **Consumers:** T101 and every later leg (a composed run's store now checks clean, so a leg report no longer holds on the plan); REC.2 (the in-place reading in decision 1, beside D-T93b-1's first); T100d's report and T100e's dry-run case (the clean pass).
- **Evidence:** `packages/ledger/test/plan-artifact.test.ts` (AC2 (a) to (d)); `packages/ledger/test/invariants.test.ts` and T20's kit over `test/fixtures/checker.fixture.ts` (AC2 (e)); `packages/sdk/test/composed-integrity.test.ts` (AC1, AC3); `packages/reference-agent/test/dry-run-scan.test.ts` (AC5); mutants M1 to M7, named in the run ledger and the PR body and never committed.

## Context

T100e's dry runs found that every composed run's store failed T72's checker. `sdk`'s `planStore` returned a keyed `ContentRef` whose origin was the run's own store, in an unowned `plans` erasure scope, its digest the plan digest relabelled `hmac-sha256:`. No blob was ever committed under it, so `content-resolves` reported `blob_missing` at each `compose.plan.bound`, and T100e held its seven dry-run reports on that one violation (`OWED_TO_FIX_10`). The plan was neither stored nor retrievable by digest (REQ-KRN-207), and a keyed plan is what REQ-RUN-224 bars. ADR-142 had seen the mismatch ("`compose`'s `PlanStore` returns a keyed `ContentRef`, while R2 makes a plan structural") and left the retyping to a later ticket.

FIX.9's insert found a second gap in the same copy. The composed run's workspace copy reached `sandbox` without the composition's credential-store roots, so `heniochos/credential-stores@1` matched nothing there and a store file such as `~/.aws/credentials` was copied.

## Decision

1. **The plan ref is structural, in place under `@1`.** `PlanBinding.plan` and `PlanResolved.plan` take `StructuralRef`'s object form, `{ digest: sha256:…, digestDomain: "structural@1", byteLength }`, with no keyed branch.
   - A union could not be written: with `plan` a declared slot the ledger refuses a structural ref `slot_inline`, and without it a keyed ref `slot_undeclared`.
   - The ids do not move (the coordinator's ruling under the operator's delegation, FIX.9 drafter ruling 3, point 6). ADR-026's rule, applied by ADR-034, extends a shape under its id while its package is unreleased, and ADR-295 decision 1 is the build's precedent for a disjoint change made in place. A new id would cascade into five `@2` schemas and two kinds' payload version 2, and under ADR-043 it would leave the keyed revision registered and readable forever, the branch REQ-RUN-224 bars. No conforming record holds the old form: every keyed plan ref a landed writer committed named no blob, and no production store exists.
   - The members move to an internal `structuralRef()` builder in `contracts`' `src/sources/identity.ts`, beside `contentRef()`, because `compose.ts` cannot import `content.ts` without a cycle. `StructuralRefSchema` and `ArtifactRefSchema` are built from it, their ids, registration order and generated files unchanged.
   - **For REC.2, beside D-T93b-1's first reading (ADR-295's):** this is a second in-place reading under U1 V5. A member's form was replaced at `@1`, disjointly, by the only form a record the ledger accepts and the checker passes could hold, with no `@2`. No `DEFERRALS.md` row opens for it; REC.2 reads it here.
2. **The two compose kinds hold no content slot.** `compose.plan.bound` and `compose.plan.resolved` drop `plan` from `contentSlots`, as ADR-204 decision 2 reads a body with no top-level keyed ref. Their versions stay `[1]` and `pnpm registry` re-derives both caps. A structural blob is never erased and no governance path gates it (`governance.ts` reads keyed refs only), so a plan outlives its conversation, as REQ-RUN-224 has it.
3. **`ledger` stages the plan in the header's transaction.** `CreateRunOptions.plan?: Uint8Array` is the plan's canonical text as UTF-8. Given it, `createRun` captures it as a structural blob (`application/json`, class `structural`) in the run's own staging, so it commits with the header group or not at all (REQ-RUN-203).
   - `createRun` is the only path that commits blobs with a header, and its staging is not exported, so an `sdk`-side capture would be a second transaction. The fifth argument already carries `submission` past the `Ledger` seam (ADR-357), so no `contracts` seam changes.
   - Bytes whose structural ref differs from `header.plan.plan` in digest or size, and `plan` given with no header plan, are refused `envelope_invalid` with detail `plan_artifact_mismatch` at `["plan"]` before anything is written. The detail reuses compose's code for the same fact (ADR-120), by the coordinator's ruling under the operator's delegation (FIX.9 drafter ruling 3, point 6).
   - Without the option `createRun` is as landed, and a header naming a structural plan appends with no blob check: the blob is content-addressed and shared in its store, and a hand-rolled loop's header is its host's own. The checker reads it instead (decision 4).
   - A plan already in the store is confirmed, not resent, and both stores write a repeated blob idempotently, so a second run of the same plan commits.
4. **The tenth invariant, `plan-resolves` (REQ-KRN-207).** This is a new row of ADR-244's table, written here as ADR-244 asks ("a new invariant is a new row in this table, in a new ADR"), and ADR-244's revisit trigger is met: once the ref is structural, `content-resolves` reads it no more.

   | invariant | row | holds |
   |---|---|---|
   | `plan-resolves` | REQ-KRN-207 | a run's `compose.plan.bound` names its plan as a structural artifact this store holds, whose bytes hash to the reference |

   `checkLedger` reads each `compose.plan.bound`'s `binding.plan` with `readContent(store, undefined, ref)` and reports `blob_missing` when it is `missing`, and `blob_corrupt` when it is otherwise not `ok`. The checker fixture's open run carries a plan, so its clean counts move from 11 records to 12, and its seeded corruption hides that blob.
5. **`sdk` hands the text over.** `planStore()` keeps each plan's canonical text by plan digest and returns `{ digest: bytesDigest(utf8(text)), digestDomain: "structural@1", byteLength }`. Its `scope` parameter is dropped: no member reads it. The composed run's `createRun` wrapper passes `plan`, the text its store holds for `header.plan.planDigest`, in `ledger`'s fifth argument, merged into any fifth argument the caller gave and beside `submission`. A header without a plan passes as landed. By ADR-142's decision, the digest is `sha256:` over the plan's JCS text, T3's `digest(plan)`; it is not `planDigest`, which is over the plan's behaviour projection, and nothing compares the two.
6. **The copy takes the composition's credential-store roots.** `MaterializeInputs.roots?: CredentialRoots` is added and `materialization` hands it to `sandbox` as `MaterializeDeps.roots`. The composed run passes `compositionRoots(...).sandbox`, its home and its three Heniochos stores, which already give it its admission store and protected roots. The skill mounts and recovery's `rematerializeWith` go through the same `materialization`, so their copies take them too. A `local` entry at a store path is refused `credential_path_forbidden`; a store path inside a directory entry is excluded and counted; the operator layer's include (ADR-401) still lets one in, and the floor still forbids that in an unattended run (ADR-184, ADR-185).
7. **What this amends, in its own text.** ADR-069's `PlanBinding` held "the stored plan as content"; it holds the stored plan as a structural artifact. ADR-120's first decision had `put` return "the artifact's `ContentRef`"; `PlanStore.put` returns the artifact's `StructuralRef`. ADR-142's consequence that left the retyping to a later ticket is settled here. No landed ADR takes a line (BM-ADR-01).
8. **The versions** (ADR-040; ADR-295 decision 4; ADR-340 decision 11).
   - `contracts` 0.35.8 → 0.36.0, breaking: the reprinted `PlanBinding`, `PlanResolved`, `RunHeader`, `RunSpec` and `SpawnRequest` are signature changes. `CONTRACTS_MAJOR` and the reference-part literal read `"0.36"`, and all 23 peer ranges move to `^0.36.0`.
   - `compose` 0.4.1 → 0.5.0 and `ledger` 0.18.1 → 0.19.0, each breaking-sized: `PlanStore.put`'s type, `CreateRunOptions.plan`, `LEDGER_INVARIANTS`' tenth row, and the moved digest literals in `COMPOSE_EVENT_SCHEMAS` and `HEADER_SCHEMAS`, which move with their files as ADR-220 has it.
   - `sdk` 0.19.1 → 0.19.2, a patch, with its peers at `^0.5.0` and `^0.19.0`: `planStore`, the wrapper and `MaterializeInputs` are internal, so only its package report's version line moves.
   - Every other package changes only its `contracts` peer range. `reference-agent` stays 0.10.0, and the lockfile does not change.
9. **Two of the contract's readings, shown another way** (worker ruling 1 for FIX.10, points 4 and 5).
   - A composed run commits no `compose.plan.resolved`. It assembles with no sinks (`packages/sdk/src/defaults/composed-run.ts:1312`, `assemble(bound.value, { components: components.value, seams: {} })`), so AC1's run reads the structural ref from `compose.plan.bound` alone. The resolved half is shown in `compose`: the assembly case in `test/assemble.test.ts`, whose sinks receive `compose.plan.resolved`, holds its `plan` and `planBoundDraft`'s `binding.plan` to one `structural@1` ref, compared canonically, with the digest `sha256:` over the canonical text's UTF-8 bytes and the byte length their count.
   - AC1 runs on the composition's own SQLite store, since no composed-run seam takes a memory store. `ledger`'s AC2 (d) covers the memory and the SQLite store both.

## Consequences

- A composed run's store checks clean: its plan is committed with its header and reads back by its ref. T100e's dry-run reports hold nothing, and each cell reads its own status.
- Governance's content-bearing export still refuses at the run's first keyed item. The committed mutant over T70's landed covers now passes, since the plan names no captured content.
- Writers emit only the structural form: the ledger refuses a keyed plan ref `slot_undeclared`.
- A header given without `options.plan` carries no blob check at append; `plan-resolves` reports it.
- A skill whose source lies under a credential store is now refused, as REQ-SEC-518 covers every copy. No landed case places one.
- Every `contracts` dependent's peer range moved once more. The two compose kinds' caps fell by 643 bytes each.
- The kernel's recorded C0 transcript was re-recorded from the conformant engine: its `compose.plan.bound` payload and the hashes chained from it changed, and nothing else.

## Alternatives considered

- **A union of the keyed and structural forms:** refused. The ledger's slot rule cannot write both branches under one kind entry, and REQ-RUN-224 bars the keyed one.
- **New `@2` ids:** refused (decision 1). They would cascade into five schemas and two payload versions and keep the barred form readable forever.
- **Capturing the plan in `sdk` through the run's content writer:** refused. It is a second transaction, so a header could commit without its plan (REQ-RUN-203).
- **Widening `content-resolves` to every structural ref:** not taken. It would change a landed invariant's meaning; the new row names the one structural ref REQ-KRN-207 requires.
- **Checking the blob at append whenever a header names a plan:** refused. A content-addressed blob may be another host's, and a hand-rolled loop's header is its own; the checker reads it.

## Revisit trigger

A production store holds records before release, so an in-place change is no longer available. A second structural ref enters a record body and needs a checker row. REC.2 rules the in-place reading. A store gains a blob check at append, or `content-resolves` is widened.
