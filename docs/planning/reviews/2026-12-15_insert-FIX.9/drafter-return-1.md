DRAFT-BLOCKED FIX.9: addendum 1's scope item 0 (plan refs) can't be fixed inside the rules. Items 1–5 are fully drafted as FIX.9 + FIX.10.
- **Paths:** all in /Users/stevenvitali/Heniochos/docs/planning/work/BUILD/inserts/FIX.9/
  - `101g_FIX.9__operator-include-route.md` 5bf0a41b24e816b88766dc887c47d54eb49282b677e2b1db4739188e52e7f751
  - `101h_FIX.10__seeded-dry-runs-and-production-bindings.md` 268c10ccdd8d8b61aa68db4b0fc8d2e28c2126af7ef78ca797c2936369542914
  - `ledger-lines.md` 2c1a04bb0c59d2eff2e554e5a4a438972ead88c693becff594a77ef0f27165e0
  - `notes.md` 5ca3b73fa01a7c3ab0d155d82a02c6e5be0b6cd586a1cf3fe0e80cb0568f36b2
- **Why blocked (plan-ref fix):** the bound-plan record's schema (`plan-binding@1`, `contracts/schemas/compose/plan-bound.1.json`) only accepts a keyed `hmac-sha256` ref. REQ-RUN-224 (spec :1508) says plans use plain `sha256`, unencrypted. So any blob the ref names either needs a `contracts` change or breaks REQ-RUN-224. No `sdk`-only route exists: only `createRun`'s task capture commits a blob with the header (ledger.ts:1513–1517).
  - Digest must change; `PlanStore.get` needn't read back (composed runs only call `bind`); `"plans"` is no real erasure scope.
  - **Options (notes.md § 4):** (1, recommended) union schema accepting a `structural@1` ref + a ledger-local option committing the blob in the header transaction, about 140–160 raw (476–544 at 3.4), as its own insert; (2) keyed, sealed per conversation, no `contracts` change but breaks REQ-RUN-224; (3) legs accept T100e's one pinned hold, plus a REC.2 row.
  - Under 1 or 2 the case is `checkLedger` clean on a composed store, mutant = old `planStore`. `engine-disclosure.test.ts:711–718` changes, plus T100e's `OWED_TO_FIX_9` case; the claim report is regenerated. Landed list in notes § 4.
- **Split:** FIX.9 = items 1–3 at row 101g; FIX.10 = items 4–5 at row 101h, before HUMAN-H2, inserted at FIX.9's close, deadline T105. Items 1–4 together price about 1,224 at 3.4, so the expected seam didn't fit.
- **Operator binding:** read from the run's first committed `authority.grants.bound` (as ADR-362 reads `direct`), never the host's config. Passed as `admit(profile, { operator })` to exec, oracle and MCP placements. Paths stay only where already recorded; the probe record holds a digest, the copy fact counts. Empty include: no binding, landed admissions unchanged.
- **Reference-agent settings:** source `ReferenceConfig.operator.workspaceInclude` → `AuthorityConfig.operator` (fixture: config; production: T100e's config document). Non-absolute entry or unknown key refused `config_invalid` before any binding is called. No environment read, no default.
- **Seeded route:** both legs run through T100's driver, so no `EvalRequest` member is needed. Change: `Injection.workspace`, seeded `local` entries in a sibling directory under the case's temp root, covered by the narrowest include.
- **Production bindings (FIX.10):**
  - **identity:** in-process; installation = digest(layout root + `TARGET_DECLARATION_DIGEST`); operator from `operator.designation`; first four ids stable, derived from the installation.
  - **run:** from config `runs` (workspace, limits, admission mode/channel, model, tariff), no wrapper.
  - A missing member is refused `config_invalid`; an unconfigured install keeps T100e's refusal.
- **Cases and mutants:** FIX.9 AC1–AC7, with T100e's file-entry mutant committed and run mutants M1–M6; FIX.10 AC1–AC6. No real `sandbox-exec`. Only FIX.10's dry-run case and claim report change.
- **Versions:** `sdk` 0.19.1 (patch; ref-agent peer stays ^0.19.0); ref-agent 0.10.0, then 0.11.0, digest recomputed each time.
- **Size** (3.4 / 2.9 / measured):
  - FIX.9: 1,040 / 887 / 700–882; checkpoint 108 raw (367), stop past ~371, cut = AC4 to FIX.10.
  - FIX.10: 955 / 815 / 601–787; checkpoint 199 raw (677), stop past ~744, cut = process case to T105.
- **Points:**
  1. Item 0 routing.
  2. The seam and the 101h placement.
  3. Composed copy passes no `roots`, so the credential-store exclusion never applies; ~31 raw, optional finding § 6.4.
  4. The unattended floor now applies to composed runs.
  5. `direct` isn't configurable.
  6. FIX.10's open choices: workspace source, installation digest, stable ids, admission mode, absent identity reader.
  7. I used the START's scratch path, not my own session's.
- **Validator:** 0 violations, 142 warnings = the 140 accepted + my reqindex line (§ 8) + the expected `nextTicket` line. I edited one parenthetical in FIX.9's deliverable 3 after the run. Copy and scratch deleted (`test ! -e` passed).
- **PHASE LOG lines:** FIX.9 1,673 bytes, FIX.10 1,376 (placeholders unfilled), both under 2 KiB.
harness: claude-code/claude-opus-5-5/xhigh