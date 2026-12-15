DRAFT-READY FIX.9-FIX.11
Files (all in docs/planning/work/BUILD/inserts/FIX.9/):
- `101g_FIX.9__operator-include-route.md`: a395304b90aad0dacec018f4a1e2f1b37239f756c3170ccb3b357c750d1e46dd
- `101h_FIX.10__plan-artifact-and-store-roots.md`: 8668b7292060bd8d2c589dcb3d5bc40063d4ab33835e9fcdaa87de6f49fcb479
- `101i_FIX.11__seeded-dry-runs-and-production-bindings.md`: 6d4ab579c7489332a5f00a978a7a4d8b0e308b49d2ae04d0ca661dda9846d04d
- `ledger-lines.md`: cd4dee02e681d38276fc1ff8baa30e5a41d968706b6dcc1c89f8a53eb347db65
- `notes.md`: f30a768b80b66802d87b3114c229ad51552d618ab91c38f9f2fd1ef9aa6a7e90 (§ 4 unchanged; dated addendum added)
- The old `101h_FIX.10__seeded-dry-runs-and-production-bindings.md` is deleted.
Placement, all before HUMAN-H2:
- FIX.9: row 101g, ADR-401, inserted at FIX.8's close. Covers items 1 to 3. Its cut (AC4) goes to FIX.11.
- FIX.10: row 101h, ADR-402, inserted at FIX.9's close. Covers item 0 and the store roots.
- FIX.11: row 101i, ADR-403, inserted at FIX.10's close. Clean-pass dry runs and the `bin` bindings; deadline T105; cut goes to T105.
- T100e's names follow worker ruling 4.
§0.1 check: no adopted file makes the plan ref keyed.
- R2:434 types it `ArtifactRef` (sha256 or hmac, :640–645). X1's `event-registry.csv:29` fixes no kind. X1:62/705/710 use `ImmutableRef` for structural plans.
- Flagged as review point 6: X1r1 `canonical-event-registry.csv:167` and :172 carry "encrypted content references only". The same overlay is on 301 of 545 rows, `authority.grants.bound` included, so I read it as a rule for captured content only. If you read it otherwise, FIX.10 is blocked on that line.
FIX.10 design: a replacement, edited in place under the `@1` ids, with no union.
- Why not a union: REQ-RUN-224 bars keyed plans, and the slot rule can't accept both branches (a declared slot refuses structural `slot_inline`, append.ts:260; an undeclared one refuses keyed `slot_undeclared`, :227/:250). No conforming record holds the old form.
- Why in place, not `@2`: ADR-026/034 extend shapes in place before release, and ADR-295 decision 1 did the same. `@2` would cascade into five schemas plus two kinds' payload v2, and ADR-043 would keep the keyed form registered forever.
- Sizing (ADR-040, as ADR-295 decisions 3–4): `contracts` 0.36.0 breaking, with 23 peers, `CONTRACTS_MAJOR` and the reference-part literal. The pinned digests move (ADR-204/220): `compose` 0.5.0, `ledger` 0.19.0. `sdk` 0.19.2 (patch).
- Parts:
  - Six schema files regenerate; both compose kinds drop the `plan` slot.
  - `ledger`'s `CreateRunOptions.plan` stages a structural blob in the header transaction; a bad plan is refused `envelope_invalid`/`plan_artifact_mismatch`.
  - `sdk`'s `planStore` returns `bytesDigest(utf8)`, and the wrapper passes `plan` in the fifth argument.
  - `MaterializeInputs.roots` comes from `compositionRoots` (`composed-run.ts:837`); skill mounts share it.
- Evidence: AC1 runs `checkLedger` clean, structural in both events, blob read ok (mutant M1 is the pre-fix `planStore`). AC4 names each landed assertion and its change, including `engine-disclosure.test.ts:701–718`. AC5 removes `OWED_TO_FIX_10`, makes the case clean and regenerates the claim report. Mutants M1–M6.
- ADR-402 amends ADR-069's and ADR-120's plan clauses in its own text and settles ADR-142's open consequence.
Floor (point 4): both INJ-03g and INJ-05l run the coding definition (`{tag:"coding"}`).
- `CODING_MODE.mediation` is "attended" (coding.ts:56); `mediationContext` gives residency `attached` (presets.ts:428–429).
- So the floor (materialize.ts:170–179) admits both includes. It is never weakened.
Store roots (point 3): in FIX.10. About 31 raw would take FIX.9 to about 1,145, or about 1,057 even with AC4 cut, so it does not fit. Its OPEN FINDINGS line is added at FIX.9's insert (owner FIX.10) and CLOSED at FIX.10's close (§ 9.6).
Sizes (raw / at 3.4 / at 2.9 / measured):
- FIX.9: 306 / 1,040 / 887 / 700–882. Checkpoint 108 raw (367); stop past about 371.
- FIX.10: 295 / 1,003 / 856 / 646–834. Checkpoint 121 raw (411, after contracts, compose, kinds, ledger and AC2); stop past about 430. Cut: AC2 (d) and AC3 (c), about 68, to T101 (§ 9.7).
- FIX.11: 281 / 955 / 815 / 601–787. Checkpoint 199 raw (677); stop past about 744. About 1,044 if FIX.9's AC4 comes here.
Ledger lines:
- Rows, Plan extensions, PHASE LOG lines (1,695, 1,603 and 1,434 bytes), CURRENT STATE edits (FIX.9, then FIX.10, then FIX.11).
- OPEN FINDINGS §§ 6.1/6.4 and CLOSED §§ 6.2/9.5/9.6; DEFERRALS notes for D-T96b-3 and D-T96b-1 at FIX.11's close.
- Notes for T101, T102, T104, T105, T121 and REC.2, plus four accepted-warning lines (§ 8).
Points for the reviewers:
- FIX.10: (1) the in-place form (ADR-295's was an operator answer); (2) `content-resolves` reads keyed refs only; (3) no blob check without the option; (4) mounts take the roots; (5) reused code `plan_artifact_mismatch`; (6) the §0.1 overlay reading.
- FIX.9 and FIX.11: points 5–7 and the open choices stand.
Validator: one tree-mode run in the START's form, on a fresh archive of 944c5674, with all three rows directly after 101e.
- Exit 0, no violations, 145 warnings: all 140 accepted, plus the nextTicket artefact ('FIX.9' vs 'T100e') and the four reqindex lines: FIX.9 REQ-SEC-518 (T48); FIX.10 REQ-KRN-207 (T26), REQ-RUN-224 (T33), REQ-SEC-518 (T48). No other line.
- Copy and scratch deleted; `test ! -e` confirms. No home or tmp paths in the outputs.
harness: claude-code/claude-opus-5-5/xhigh