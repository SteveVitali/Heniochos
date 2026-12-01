# ADR-306: The grant set on the record and the resumed run's authority

- **Status:** Accepted
- **Date:** 2026-12-01
- **Ticket:** T94f
- **Requirement ids:** REQ-DX-110, as a part (the composed run's resume, as `sdk` assembly code adding no mechanism). Bound here, not stamped: REQ-RUN-400 and REQ-RUN-401 (T41's), REQ-SEC-200 and REQ-SEC-201 (T30's).
- **Spec:** §12.6 (REQ-DX-110); REQ-RUN-400 (spec:1620), REQ-RUN-401 (spec:1621), REQ-SEC-200 and REQ-SEC-201 (spec:2248–2249); S3 §3.9. Amends ADR-133 (the grant table "rebuilt from its ledger records after a crash"), ADR-186 (`admit`'s bound record) and ADR-204 (`authority.grants.bound`'s body), and ADR-207 (structural positions: every committed version). Builds on ADR-153, ADR-302 decision 4, ADR-304 decisions 2, 3, 6 and 9.

## Context

A resumed composed run needs its `RunAuthority`: `runDecisions`, the revalidator, the placement handle and the broker's admission all read it. `RunAuthority` was built only inside `admit` (`admit.ts`), and the kernel calls the admission seam only on a fresh start. The bound record held digests only, so nothing on the ledger rebuilt the grant table, while REQ-RUN-400 rebuilds a run "only from the ledger". The coordinator's ruling 1 for T94f, point 2, took the strict reading: a reopen that re-reads policy files rebuilds from outside the ledger, and its refusal has no REQ-RUN-401 code. These items land here by the coordinator's ruling 1 for T94 and its rulings 0 to 4 for T94f, and worker rulings 1 and 2 for T94f.

## Decision

1. **The measurement first** (ruling 2 for T94f, point 2; d31a266, red first in its own commit). A scratch probe started the reference coding definition through `startComposedRun` and captured the admitted view: 21 grants, 6 forbids (the floor's six rules; no policy forbid), a floor with 3 protected entries, and the operator layer. Canonical-encoded: grants 12,916 B, forbids 469 B, floor 6,993 B, operator 292 B, the set 20,731 B, and the revision-1 body plus the set 22,122 B, against one 65,536-byte store record (`memory.ts:63`, `sqlite.ts:95`): about 43 KiB of headroom. So the inline form is taken.
2. **The record: revision 2 of `authority.grants.bound`** (`heniochos/approval-continuation/grants-bound-body-v4@2`, `GrantsBoundBodyV4R2`, `contracts` 0.35.3, additive). Revision 1's members, unchanged, and `set`:
   - `grants`: each grant in the `byKind` form, with bounded scopes (`SCOPE_BOUNDS`), and its `mode`, `approvalClass`, `issuer`, `origin`, `uses`, `expiresAt`, `holder`, `id`, `parent` and `provenance` beside its capability. This is exactly the table's `Grant`, so the reopened set is the admitted one, value for value.
   - `forbids`: the policy layers' forbids, each `{ id, layer, capability }` with the table's own id (`ruleId`, or `<layer>/forbid/<i>`). The floor's forbids are its rules and are read back from `floor.rules`.
   - `floor`: the bound floor (`BoundFloor`: schema, rules, lifted, context, protected, digest), whose protected roots come from the host's configuration.
   - `unmatched`, and `operator`: the operator layer bound at admission.
   The schema bounds (128 grants, 256 forbids, 16 rules, 64 roots, 64 protected entries, 256 operator entries) only bound the schema; the effective bound is decision 3's cap. The source is registered after every other source (`grantsBoundRevisionSources`, after T94e's `settleRevisionSources`), so no earlier type's printed form changes; the @1 constant and its printed type are as they were. `kind-fields.json` states the kind at versions `[1, 2]`.
3. **The C0 cap.** `admit` refuses an encoded body past `GRANTS_BOUND_MAX_BYTES` (49,152, three quarters of one store record) `bounds_exceeded`, path `["set"]`, in its `check` of the bound version, before anything is recorded. The kind's derived `maxBodyBytes` was already 6,756,277,874,677,127 at @1, so no member cap brings it under one record; the cap on the encoded body is the bound, as the stores' record limit is the effective one.
4. **The structural positions** (T56a's form; worker ruling 2 for T94f, point 3). The set's grant and forbid scope path sets and the floor's protected paths are policy-, preset- or host-derived, so structural: `/set/grants/*/scope/paths`, `/set/grants/*/scope/cwd`, `/set/forbids/*/capability/scope/paths`, `/set/forbids/*/capability/scope/cwd` and `/set/floor/protected/*/scope/paths`, beside revision 1's two. The SQLite store accepts the @2 header with no `content_field_inline` refusal (the measuring test).
5. **The positions rule, amending ADR-207** (worker ruling 2 for T94f, point 2). `tooling/registry/positions.mjs` now requires a declared position to resolve in **at least one** of the kind's committed body versions, where it required every version; wherever it resolves it must still land on a scope path set inside a `byKind` scope. Why: an additive revision's new member cannot exist in the frozen earlier body. `kindOf`'s `byKind`-only acceptance and every other check are unchanged. The one existing case that asserted the every-version rule now asserts the new one, and three new cases hold it: a later-only member passes, a pointer that resolves nowhere fails (`structural-position-unresolved`, naming every version), and one that lands outside a `byKind` scope fails (`structural-position-not-scope`).
6. **The header's move.** Every composed run's header is revision 2. `ADMISSION_SCHEMAS["authority.grants.bound"]` names @2 (`sha256:2c0c9791…7599`), and `AuthorityDeps.header`'s payload is `GrantsBoundBodyV4R2`; both size `authority` breaking, so `authority` is 0.9.0 and `sdk`'s `authority` peer range is `^0.9.0`. `currentRevision` does not judge this kind (`AUTHORITY_EVENT_SCHEMAS` omits it), so it reads @1 and @2 alike; a pre-revision run is refused at resume by the reopen's own version check (decision 8).
7. **The reopen: `reopenAuthority(authority, recorded)`** (one narrow additive `authority` export; form (a) of ruling 0 for T94f, point 1). Given an `Authority` that `createAuthority` made and the run's records — its `authority.grants.bound` record (reference, schema, body), its later `authority.grant.revoked` bodies in commit order, its placements and backend — it rebuilds the run's `RunAuthority` through `admit`'s own path (`admitWith`), with the recorded resolution, operator layer and set in place of a policy resolution:
   - it keeps the recorded grant ids, and resolves no policy (the host's `config.policies` are not read);
   - it holds the reopened set's digest equal to the record's `grantSetDigest`, and each revocation's version and digest equal to its record's (a revocation's chunks share one version, so each version is checked once applied), or refuses `digest_mismatch`;
   - it appends nothing, and registers its table where `tableOf` finds it, for T94j's stages;
   - `authority.grant.issued` (an approval's mint, on the control journal) is T94j's case.
   Its refusals: `schema_version_unsupported` (a run recorded before revision 2), `body_invalid`, `digest_mismatch`, and `config_invalid` for an authority `createAuthority` did not make. The reopen is kept off `Authority`'s interface (a module `WeakMap`), since a member there sizes `signature-changed`.
8. **A run recorded before the revision** is refused `schema_version_unsupported` (REQ-RUN-401), appending nothing. The composition reads the bound record and reopens the authority before it calls `Kernel.resume` or `Kernel.unpark`, beside T84's gate, so that refusal comes before any takeover. A grant record committed between that read and the takeover would be a second writer's; the takeover's fence refuses such a writer from then on, and the reopened view is the record's as read (a reading for REC.2).
9. **REQ-RUN-400's "admit" and its re-validation.** "Admit" is T41's read-and-admit step, which appends nothing (`effects/src/resume.ts:4–6`); the reopen's version check joins it. "Re-validate approvals and permits" re-decides through the run's revalidator against the reopened set, never against policy files read again (ADR-307 decision 6).

## Consequences

- A composed run's `RunAuthority` is reopened from its store alone, and the broker's granted secrets on a resume are the reopened set's `secret.use` grants, not the policy files'.
- Every composed run's header is about 22 KB at the reference agent's set; a set past 49,152 encoded bytes is refused at admission.
- T94j's approval stages find the reopened table through `tableOf`; its `authority.grant.issued` fold extends the reopen.

## Alternatives considered

- **The content form** (the set captured by reference in the run's store): blocked at the header, which captures only the run's task (`header.ts:89–130`); it needs a `ledger` change and a `RunContent` member, which sizes `signature-changed`.
- **Form (b), re-admission:** mints fresh grant ids (`grants.ts:216`) and appends, and reads policy files again (ruling 0 for T94f, point 1).
- **A reopen that re-reads policy files and refuses on a change:** rebuilds from outside the ledger, and its refusal has no REQ-RUN-401 code (ruling 1 for T94f, point 2).
- **Keeping `ADMISSION_SCHEMAS` at @1** with a private @2 constant: additive, but the exported table would name a schema `admit` no longer writes.

## Revisit trigger

A set larger than the cap in practice (a policy of many path rules), the content form becoming available at the header, or T94j's mint fold needing more than the revocation fold here. For REC.2: the cap's value, the between-read-and-takeover reading (decision 8), and the reopen's `config_invalid` for a foreign authority.
