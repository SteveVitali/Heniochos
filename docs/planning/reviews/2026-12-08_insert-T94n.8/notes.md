# T94n.8: drafter's notes

Drafted by a fresh-context Claude Code general-purpose subagent (claude-opus-5-5, xhigh) under the coordinator's START, `docs/planning/work/_coordinator/2026-12-07-T94n.8-drafter-start.txt`, SHA256 `4ca5d26e3909146f0b48afdf77d977d2087133311342b957b4ffe14640f6f9b4`, re-hashed equal. Scoped decompose-spec mode=extend, Phase 3 only. The first draft read everything at 5fa90da2 (T94n.5a's close). This revision, under the coordinator's ruling 3 for T94n.8, read everything at b3f657e3 (T94n.7a's close), one file at a time, or from the hashed work files below.

## 0. Inputs, re-hashed equal before reading

- `BUILD/inserts/T94n-split/plan-r2.md` `3df3e0fe…7b` (§ 1, § 2, § 3 "T94n.8") and `plan.md` `daa4aeda…37` (§ 2 item 5, § 5, § 6, § 12).
- `_coordinator/2026-11-20-operator-decisions.txt` `5d44199c…97` (addenda 21 to 26, by item); `_coordinator/2026-12-07-T94n.7a-ruling-2.txt` `79fc26e1…a2`.
- The chain notes' frozen snapshot `2026-12-07-chain-notes-at-5fa90da2.md` `0e2d0a7f…` (T59, T89a, T94e, T94j/T94j.1, T94k.3, T94n.3 to T94n.5a, "Records").
- The stubs, cited by tag only, since each will be revised: T94n.5b `r1-applied/` (contract `53fa6d0f…`), T94n.6 `final/` (`edd14155…`), T94n.6a `r1-applied/` (`7ced3d8b…`), T94n.7 `r1-applied/` (`9bb0693c…`), T94n.7a `r1-applied/` (`166f50bb…`), each with its ledger lines' "For T94n.8's drafter".
- `BUILD/inserts/T94n.5a/final/ledger-lines.md` `adf0525b…`, read for its form only.
- **For this revision:** `_coordinator/2026-12-08-T94n.8-ruling-3.txt` `c7358e47…63c1`, `_coordinator/2026-12-07-T94n.8-ruling-2.txt` `8d81f5fa…e33a`, and the chain notes' frozen copy at T94n.7a's close, `2026-12-08-chain-notes-at-b3f657e3.md` `3b348a5b…6ae6` (T94n.5b to T94n.7a, FIX.0 among them). Review 1 (`review-1.md` `fe050584…`) was read for its findings. The stubs above are replaced by the landed code, ADR-354 to ADR-358 and the run ledgers at b3f657e3; no stub is cited.

## 1. The choices

1. **Split.** The unit with what was routed to it is about 981 on the earlier prices, about 2,747 at 2.8 times (§ 3). It splits into **T94n.8** (strong verification with its real case, and the mount's real case: about 485, 1,358 at 2.8 times; about 614, 1,719 at 2.8 times, at the revision, § 8) and **T94n.8a** (D-T94c-1, the credential handle, the composed REQ-SEC-521 check: about 496, 1,389 at 2.8 times).
2. **Slug.** `095n_T94n.8__strong-verification-on-the-composed-run.md`: the plan's slug, `placements-and-credentials-checked`, now names T94n.8a's scope, which keeps it.
3. **ADRs:** ADR-359 (T94n.8), ADR-360 (T94n.8a). Branch `stevenvitali/heniochos-spec1-t94n-8`.
4. **Forms proposed:** the oracle's id derived, with no request member; the view from the two `SandboxHandle.admission`s; no mint for the oracle's command (form (b)); no recovery step for a strong command; `custody` declared as `conversationScope`; exact denies over the entries, their ancestors under the root and the root (§ 4).
5. **Re-points.** DEFERRALS re-points move at this insert, since the rows' owners change here. Contract re-points to T94n.8a go with T94n.8a's own insert, as T94n.5b's insert carried T117's note for the split of unit 6 (§ 11.7).
6. **The revision at b3f657e3** (ruling 3 for T94n.8). Every anchor re-read on the landed code and every stub tag dropped; ruling 2's points 3 to 5 carried (T94o's mapping, the root's deny, findings 7 and 8's words here); two defects the re-anchor found fixed (AC3's later crash point; the held approve's path named); re-priced at about 614, 1,719 at 2.8 times (§ 8, § 9).

## 2. The obligations routed to T94n.8, and where each went

| # | obligation | source | where |
|---|---|---|---|
| a | Strong verification: the oracle's placement, the forbid, `protection`, `capture` with `custody`, an eval subject covered, the real case | `plan-r2.md` § 3 over `plan.md` § 5 item 4; T94j.1's review notes § 12; D-T89a-4's T94 half (its last note still names T94o) | **T94n.8**, deliverables 1 to 7 |
| b | T100's fixture note (D-T89a-4's T100 half stays T100's) | T94j.1's notes § 12.1, § 12.5 | **T94n.8**'s insert, ledger lines § 4.1 |
| c | The real-backend case of a skill script reading the mount and writing none of it | ruling 2 for T94n.5, point 7; T94n.5's and T94n.5a's Out of scope (T94n.5a :151); the T94n.5a chain-notes section | **T94n.8**, deliverable 8 (AC5) |
| d | The credential handle's admission with `operatorDirect`, the admitted mode recorded, a caller-given unnamed `direct` refused, the `direct` run committing `bindings: []`, the two mutants | `plan.md` § 6 item 2; T94e's deliverable 8 and deliverable 5's zero-binding composed case (:225, :255–268, AC8); D-T59-5 (notes of 2026-11-30 and 2026-12-03); T95's note :128; T104's note :86; T94n.4/.4b/.4c's and ADR-347's consumer lines; T94n.5b's contract :251 and ADR-354's consumers, "on the routes T94n.4's consult covers" | **T94n.8a** (§ 11.3) |
| e | The composed REQ-SEC-521 check over every placement (model, `exec` with T94n.5's read-only root, the oracle's, each MCP server's with T94n.5b's bound presets, the verifier's) | `plan.md` § 6 item 3; T94e's deliverable 9 (:269–279, AC9); ADR-297 decision 10; D-T59-5; T104's note :86; T94n.5's :282; T94n.5b's contract :251 and ADR-354's consumers | **T94n.8a** (§ 11.4) |
| f | D-T94c-1 with D-T89-5's takeover clause | `plan-r2.md`'s conditional cut from T94n.2, **taken** by ruling 2 for T94n.2, point 2 (D-T94c-1's note of 2026-12-04; D-T89-5's of 2026-12-04; T94n.2's contract :33, :247) | **T94n.8a** (§ 11.5) |
| g | The validator's budget admission | `plan-r2.md`'s conditional cut from T94n.3: **not taken**; it landed at T94n.3 (ADR-345 decision 7; `composed-validation-budget.test.ts` in `TESTS`) | nowhere; nothing owed |
| h | The byte scan | `plan-r2.md`'s conditional cut from T94n.6: landed at T94n.6a (ADR-356; `composed-scan.test.ts`), which AC6 may reuse | nowhere; nothing owed |
| i | A real-backend case of a networked MCP server's profile | T94n.5b's contract :123, "a candidate for T94n.8" | not taken (§ 9, point 7) |
| j | The eval path's mapping of `tests.files` into `oracleFiles` | review 1's finding 4; ruling 2 for T94n.8, point 3 | **T94o** (ledger lines § 7) |
| k | The root's exact deny, with AC4's root leg | ruling 2 for T94n.8, point 4 | **T94n.8**, deliverable 2, AC1, AC4 |

## 3. The split

**The whole, on the earlier prices** (a composed case about 46, a mutant about 15):

| item | earlier | 2.1× | 2.8× |
|---|---|---|---|
| strong verification: `src` 115, `sdk` cases 177, real case 140 | 432 | 907 | 1,210 |
| the mount's real case | 45 | 95 | 126 |
| D-T94c-1 with D-T89-5's takeover clause | 95 | 200 | 266 |
| the credential handle: `src` 78, cases 187 | 265 | 557 | 742 |
| the composed REQ-SEC-521 check (tests only) | 126 | 265 | 353 |
| shared lines (both parts) | 18 | 38 | 50 |
| **the unit** | **981** | **2,060** | **2,747** |

The plan's 740 old (430 + 180 + 130) grows by D-T94c-1 (95), the mount case (45) and the handle's added `src` and refusal case (85). It falls by the REQ-SEC-521 check's tests (126 against 130) and the real case's 40 under T94j.1's 180.

**The seams weighed** (each part ≤ about 1,500 at 2.8 times, no security check apart from the code it checks):
1. **The plan's seam, REQ-SEC-521 alone out:** T94n.8 would hold 432 + 45 + 95 + 265 + 10 = 847, about 2,372 at 2.8 times, over. The REQ-SEC-521 part alone (136, about 381) is far under. It fails.
2. **Verification (strong verification with D-T94c-1) against credentials and placements:** T94n.8 ≈ 432 + 95 + 8 = 535, about 1,498 at 2.8 times: at the line, with no margin, while drafts come in above their plans (T94n.7's 953 against 650). T94n.8a ≈ 45 + 265 + 126 + 10 = 446, about 1,249. It fits on paper only.
3. **Strong verification alone against the rest:** T94n.8 ≈ 440, about 1,232; T94n.8a ≈ 541, about 1,515 at 2.8 times: over.
4. **Chosen: the run's protected files against the run's credentials and authority placements.** T94n.8 holds strong verification and the mount's real case: 485 old, 1,019 at 2.1 times, **1,358** at 2.8 times. T94n.8a holds the handle, the REQ-SEC-521 check and D-T94c-1: 496 old, 1,042 at 2.1 times, **1,389** at 2.8 times. Both have about 110 to 140 of margin.

**At the revision** (ruling 3 for T94n.8), T94n.8 is about 614 on the earlier prices and 1,719 at 2.8 times, with review 1's additions and the root's deny (§ 8); the table above is the draft's. T94n.8a's figures are § 11.6's, unchanged.

**The seam's reason.**
- **What T94n.8 holds.** It is the sandboxed boxes' protection of files from writes: the oracle's entries, and T94n.5's mount, shown on the real backend. Its two real cases share ADR-345 decision 1's harness and world.
- **What T94n.8a holds.** It is authority's own placement and the model route's credential. Its REQ-SEC-521 check must come after the oracle's placement exists, since it re-reads every placement. That is the plan's preference that the check run last.
- **D-T94c-1** is test-only over landed bindings (ADR-301 decision 10, ADR-307 decision 11). It reads the completion gate across a takeover, touches neither the oracle's placement nor its protection, and so checks no code of T94n.8's. It moves with nothing, and takes T94n.8a's takeover support (`recovery-support.ts`).
- **The rule holds.** Every check sits with the code it checks: the oracle's protections, its no-mint and its recovery refusal are in T94n.8, with an oracle-profile `custodyDenials` assertion in AC1. The handle's refusal and mutants are in T94n.8a.
- **The ruling it departs from.** Ruling 2 for T94n.2 placed D-T94c-1 "beside strong verification's test-command work" in the unit. Moving it to the unit's second part is the coordinator's to rule (§ 9, point 1).

## 4. The design points, with evidence

1. **Strong verification's form.**
   - **The oracle's placement.** It is a second `exec` placement in `runAdmission`'s `others`, after `mcpPlacements` (`composed-run.ts:870`; `run-admission.ts:63–64`, :222). Its workspace is `oracleFiles.root`, it takes the run's forbids as an MCP server's does (`run-mcp.ts:88`), and it takes the mount root read-only, as every `exec` placement and the verifier's do (`withMount`, `run-parts.ts:442–446`; ruling 5 for T94n.5).
     - Its id is derived, so no `ComposedRunRequest` member is added (T94j.1's notes § 12.4 allow either; a member is `signature-changed`).
     - Its handle is `placementHandle` over the run's admission (`run-parts.ts:125–210`). A resume attaches no recorded session for it, so it is placed anew at the taker's generation.
     - **On a resume** (review 1's findings 1 and 2), it joins `composed-resume.ts`'s placements list (:165–168), so R21's check (:178–197) compiles the start's `egressDigest` (`compile.ts:382`), and the takeover's fence target (:272), so `fenceCompute` (`effects/src/gate.ts:1675`) stops its rows (`fence.ts:183–189`).
   - **The forbid.** One repository layer of T94i's form (`eval-path.ts:153–173`; ADR-313 decision 13) compiles into every placement of the run's set. `protects` requires every entry under `write.deny` and the root as a `write.allow` subtree in both profiles (`protect.ts:102–129`), as T89a's real case does (`verify-protected.test.mjs:1–13`). Its exact form, with the ancestors and the root, is § 4.6.
   - **The view.** A placed handle carries its `SandboxAdmission` (`sandbox.ts:116–129`, :139): its `placement`, `profile` and `probe`, the very triple `protects` checks (`probe.profile === digest(profile)`, `probe.capabilities === digest(record)`), with the record from the run's provider. Matching the authority's compiled profiles against `admission.probes()` is not taken. That list is the admission-time snapshot (`run-admission.ts:169`, :135), so after any grant change (T94n.4a's mint) the current profile would match no report and every attempt would be refused. On a resume `probesNow` reads the recorded reports (`composed-run.ts:1251`) under the same mismatch. The sandbox admissions serve both.
   - **Its seam with T94n.3's real backend (ADR-345):** AC4 and AC5 join decision 1's file and rules (no-network first, `kek-file`, `HOME` and `GIT_CONFIG_GLOBAL=/dev/null`, `afterEach` signalling only recorded groups, failing never skipping, an abort a stop, 120 s per case). That meets ADR-345's Revisit trigger ("T94n.8 lands strong verification's real case over this harness"), recorded in ADR-359, since BM-ADR-01 leaves ADR-345 unamended. The validator's budget stays decision 7's.
   - **D-T89a-4's T100 half stays T100's.** T94n.8 binds the seams for any config declaring `oracleFiles`, and declares none outside its cases. T100's note re-points the T94 half and leaves its half (ledger lines § 4.1).
2. **The oracle's command mints nothing (form (b)).**
   - **Form (a),** T94j.1's notes § 12.1 ("mints for the oracle's placement at its command, under that placement's own id"), needs:
     - `RunBroker.dispatch` per placement (today `inputs.exec` alone, `run-broker.ts:500–501`);
     - the oracle's compiled egress loaded;
     - the run's `exec` `secret.use` bindings compiled over it (`compileBindings(execGrants, …)`);
     - T94n.4's consult knowing its origin.

     That is about 35 more old, about 98 at 2.8 times, which brings T94n.8 to about 1,456.
   - **Form (b)** gives the oracle's box no credential: its broker dials are answered 407 (`egress/src/broker.ts:7–9`, as T94n.5a reads it). It narrows rather than widens, and relaxes no landed check.
   - **Neither form** keeps today's `validatorDispatch` minting the subject's credentials into another box's command (`composed-run.ts:1006–1024`, :988–997).
3. **No recovery step for a strong command.**
   - **Why.** `rebuild`'s test-command step re-executes through `testCommandAttempt` (`composed-run.ts:1695–1717`), whose deps are `exec`, `fence` and `capture` only (`test-command.ts:259–264`). So a strong command decided and never dispatched at a stop would run with no protection check.
   - **The form.** Leaving the step out for a config with `oracleFiles` makes T94n's table refuse it (ADR-335; `composed-unrebuilt.test.ts`).
   - **Not taken:**
     - a `verify` export that checks protection in the attempt: outside `sdk` and `tooling/test/`, and a `verify` move;
     - the composition calling a protection check itself: `checkProtection` is not exported (`verify/src/index.ts:70–76`), so it would duplicate `verify`'s mechanism.
   - **In doubt:** a strong command is surfaced and never run again, as any irreversible command is (T94n's contract, deliverable 2).
   - **Held at an ask** (found at the re-anchor). A test command can be left pending approval (`test-command.ts:469–471`). F7's pre-check refuses an approve only for a tool outside `REBUILT_TOOLS` (`composed-engine.ts:306–309`), which keeps `TEST_COMMAND_TOOL` (`composed-run.ts:444–449`), so a strong command's approve passes it. After the takeover, the answer path refuses an approve whose step `rebuild` cannot give (`composed-run.ts:1947–1951`): `unavailable`, `recovery_unsupported`. So it is refused, one step later than F7's, and never run unchecked. `REBUILT_TOOLS` stays a static export; making it config-aware is not taken (§ 9, point 12).
   - **A `shell` step is not rebuilt** (`REBUILT_TOOLS`; `engine-held-answer.test.ts`' F7 cases, "T94n's table cannot rebuild a `shell` step"). Review 1's applied AC3 leg crashed "at a later `shell` call's marker", which the table would refuse. The revision crashes at a later `write` call's marker instead (§ 9, point 11).
4. **Custody** is declared as `ledger`'s public `conversationScope(store scope, conversation)` (`content.ts:168–173`; index :226).
   - **Why it equals the run's scope.** That is the run's erasure scope when its created record carries no parent or source link (`ledger.ts:618–632`, :1395–1398), as every composed run at C0 is.
   - **A `runs/start` run** (T94n.7; ADR-357) has a `run-created@2` header: revision 1's members plus `submission`. The scope reads only `conversation` and the links (`ledger.ts:1395–1398`), and no reader but the receipt journal reads `submission` (ADR-357 decision 6), so its scope is the same.
   - **Why it is fixed early.** The binding's `configDigest` covers the whole config (`test-command.ts:355–358`), and the early binding and the task binding are built before the run opens (`composed-run.ts:1074–1088`, :1200–1202). So `custody` must be fixed before the header, and the reader's `erasureScope(run)` cannot serve.
   - **A caller's `custody`** is kept, and `verify` holds captures to it (`test-command.ts:419–420`).
   - **The eval subject is not yet strong:** its run is a composed run (`eval-path.ts:294–316`), but `configOf` declares no `oracleFiles` (:262–292) and `BenchmarkCase` has no field for them (`evals/src/dataset.ts:140–156`). The mapping is T94o's (ruling 2 for T94n.8, point 3); T100's fixture declares the entries.
5. **Versions** (from T94n.7a's close, each read from its `package.json` at b3f657e3: `sdk` 0.16.1 with `@heniochos/contracts` `^0.35.0`, `@heniochos/effects` `^0.6.0` and `@heniochos/ledger` `^0.18.0`; `contracts` 0.35.8, `ledger` 0.18.0, `effects` 0.6.1, `authority` 0.11.1, `kernel` 0.13.0, `model` 0.8.0, `model-aisdk` 0.2.0, `verify` 0.4.2, `sandbox` 0.8.0, `egress` 0.6.0, `tools` 0.4.2, `evals` 0.3.0; the lockfile unmoved).
   - **T94n.8:** no package moves. It adds no record kind, revision or revision source, so the registration order stands as T94n.7a's close leaves it (T94n.7a's `intendedRevisionSources` last, after T94n.7's `runCreatedRevisionSources`; ruling 3 for T94n.8). No record revision, so T94n.7a's lesson (a revision copying an enumerated member sizes `vocabulary-value-added` entries) does not meet it, and no export moves, so `pnpm api` before the suite is a hint only. All its changes are internal to `sdk/src/defaults/`; `runAdmission`, `placementHandle` and the validator are off `sdk`'s index (`src/index.ts`); `SandboxHandle.admission`, `TestCommandDeps.protection` and `conversationScope` are already public. No `contracts` change.
   - **T94n.8a:** `sdk` 0.16.1 → 0.17.0, a pre-1.0 major, the coordinator's (§ 11.6).
6. **The denies' form** (review 1's finding 3; ruling 2 for T94n.8, point 4).
   - **Exact, not subtree.** An exact rule compiles to `(literal …)` (`sandbox/src/macos/profile.ts:83–84`), and the write denies join one `deny file-write*` (:222–224). A literal deny refuses its own path's write, rename, removal or replacement, and leaves new files beside it writable. An entry may share its directory with files the agent must write, which a subtree deny over the directory would refuse; T89a's subtree deny was over a tests-only directory.
   - **The ancestors.** Each directory strictly under the root that holds an entry takes an exact deny, so it cannot be renamed and moved back around the oracle's run.
   - **The root.** The ruling allows either the root's own deny, or a showing from the landed profile that the root's rename is refused. The profile does not refuse it: every profile's `write.allow` holds the run's temporary subtree beside the workspace (`profile.ts:193–194`, :216), so the root, a `write.allow` subtree whose own path the allow covers, could be renamed into it, and another directory moved onto its path. So the root joins the exact denies. `protects` still finds it a `write.allow` subtree (`protect.ts:126–127`), since the deny is in `write.deny`.
   - **The check's case and mutant.** AC1 holds every exact deny in both compiled profiles, and the mutant whose layer holds the entries alone fails it. AC4's OS leg refuses the renames of the entry's directory and the root, and the moves onto either path, while a new file under each is written. The hard-link stop stands.
   - **The stop.** If either deny refuses a new file's write, or does not compile beside the root's writable subtree, the worker stops and returns.

## 5. The real-backend cases (marked for the coordinator)

Both sit in `tooling/test/sdk-composed-containment.test.mjs`, the one file ADR-345 decision 1 allows for real `sandbox-exec` cases (review 1's finding 7), under its rules: no-network first, `kek-file` custody, the child's own `HOME` and `GIT_CONFIG_GLOBAL=/dev/null`, `afterEach` signalling only recorded groups, failing never skipping, an abort a stop, and 120 s per case.

- **AC4, strong verification on real `/usr/bin/sandbox-exec`.** Its legs are the refused edit; the entry's directory and the root not swappable (their renames and the moves onto their paths refused, a new file under each written, the hard-link stop); the good patch; the bad patch; and the unprotected oracle (root outside the subject's workspace) starting nothing. Its world writes the root, the entries and their directories host-side before the start, through the harness's `setup` hook (:308–311).
- **AC5, a skill script on T94n.5's mount on real `/usr/bin/sandbox-exec`.** Its legs are the read at the mount; the writes into the mount and under its parent, each denied by the OS; and the bytes unchanged, with no hash refusal.

## 6. The census

- **It stays passing, with no change to `census.ts` or `census-world.ts`.** The census's test command is `configOf({ argv: [CHECK], cwd: ROOT })` with no `oracleFiles` (`census-world.ts:591`). So no census run admits the oracle's placement, adds the layer, declares custody, or reaches the no-mint dispatch or the recovery refusal; its runs and mutants are untouched.
- **Nothing is added:** no shipped component or `RunEnv` seam is new.
- **The bound** (review 1's finding 8, its words updated to the latest gate). It ran 27.3 and 26.2 s of its 180 s child bound at T94n.7a's gate (`docs/build/runs/T94n.7a.md:145`), 32.6 and 33.6 s at T94n.5a's (`docs/build/runs/T94n.5a.md:94`), and 163.5 s under load at T94n.5's. A miss under load is the coordinator's under addendum 23.
- **The intent revision.** Since T94n.7a its runs' model-proposed calls write `effect-intended@2` intents, and it passed at that gate with no entry (krn-224, 45 mutants). This ticket writes no intent of its own and changes no census run, so it stays passing with no entry.
- **T94n.8a** is the census's active unit: its handle admission binds on every run's model route through the composition's own `model` field (`census-world.ts:430–444`), each census run admitting `brokered` (§ 11.6).

## 7. The rows, row by row (each confirmed at b3f657e3 with every dated note)

| row | its latest note at b3f657e3 | notes T94n.5b to T94n.7a added | at T94n.8's insert | at T94n.8's close |
|---|---|---|---|---|
| D-T89a-4 | 2026-12-02 coordinator: T94 half → T94o (ruling 2 for T94j.1, point 4) | none | note: T94 half → T94n.8, less the eval path's mapping, T94o's | note: T94 half met less the mapping (T94o's); OPEN for that and T100 |
| D-T59-5 | 2026-12-07 T94n.3: fingerprints' sandbox use met; "Stays OPEN for T94n.8, T94n.9 and T97" | none | note: handle and REQ-SEC-521 → T94n.8a | nothing |
| D-T94c-1 | 2026-12-04 coordinator: "this row is T94n.8's" (ruling 2 for T94n.2, point 2) | none | note: → T94n.8a | nothing |
| D-T89-5 | 2026-12-04 coordinator: takeover clause with D-T94c-1 to T94n.8 | none | note: → T94n.8a | nothing |
| D-T94-1 | 2026-12-08 T94n.7a (close) | each one's insert note and close note, each naming its own part | insert note (T94n.8's part) | close note |
| D-T81-5 | DONE at T94n.5a (script clause) | — | none (the mount case is evidence only) | none |
| new | — | — | none | D-T94n.8-1 (REC.2, seven readings) |

- No row closes at T94n.8. D-T89a-4 does not flip, since the mapping and its T100 half remain.
- No other row names T94n.8, by a search of every row's text at b3f657e3: only D-T59-5, D-T89-5, D-T94-1 and D-T94c-1 do.
- **Cited, not OPEN:** D-T94n.2a-1 (the binding rule's source) is DONE at T94n.7a's close, as D-T77-4, D-T94h-1 and D-T68-5 are; none is cited as OPEN.
- **Not repeated:** D-T94n.8-1's seven readings repeat none of the open REC.2 rows' readings (D-T94n.5b-1, D-T94n.6a-1, D-T94n.7-1, D-T94n.7a-1), each read in full at b3f657e3, and change none.

## 8. T94n.8's size by file, and its checkpoint

| file | earlier | 2.1× | 2.8× |
|---|---|---|---|
| `sdk/src/defaults/composed-run.ts` (deliverables 1 to 5 with comments, less the resume's lines; the oracle's input and layer may sit in `run-parts.ts`) | 123 | 258 | 344 |
| `sdk/src/defaults/composed-resume.ts` (the resume's list and the fence target) | 11 | 23 | 31 |
| the new `sdk` cases' file and support (AC1 to AC3) | 259 | 544 | 725 |
| `tooling/test/sdk-composed-containment.test.mjs`, the one real-backend file (AC4 168, AC5 45) | 213 | 447 | 596 |
| `live-safety.test.ts` and shared lines | 8 | 17 | 22 |
| **T94n.8** | **614** | **1,289** | **1,719** |

- **From ruling 2's baseline** (about 600; 1,680 at 2.8 times): the root's deny adds about 14 (2 in `src`, 4 in AC1 with its layer mutant, 8 in AC4's root leg), about 39 at 2.8 times. The re-anchor adds nothing: no landed form of T94n.5b to T94n.7a changes a line priced here. AC3's crash point moves at the same size, and the held approve's path is named with no case of its own (§ 9, point 12).
- **What comes first:** the `src`, about 134 (281 at 2.1 times, 375 at 2.8 times).
- **The stop-past figure:** 1,750 × 134 / 614 ≈ 382.
- **The smallest move a later unit can take:** AC5 (about 45; about 126 at 2.8 times), which checks landed code and moves with nothing; T94n.8 would then be about 569, 1,593 at 2.8 times.
- **Against the cap.** The whole is about 31 under the read budget's 1,750 at 2.8 times, and passes it only past about 2.85 times; the last ten inserts landed at 1.30 to 2.35 times (middle about 1.74). There is no planned cut.

## 9. Points for the coordinator

1. **The split** at the protected-files / credentials-and-authority seam (§ 3). It moves D-T94c-1 to T94n.8a, against the letter of ruling 2 for T94n.2, point 2's "beside strong verification's test-command work".
2. **Design point 2:** form (b), no mint for the oracle's command, against T94j.1's notes § 12.1 form (a) (about +98 at 2.8 times). If (a) is ruled, T94j.1's note clause changes (ledger lines § 4.2).
3. **Design point 3:** no recovery step for a strong command, so the table refuses the resume. The alternatives are a `verify` export (a package outside the scope, and a `verify` move) or a duplicated check.
4. **Design point 4:** `custody` declared as `conversationScope` when the caller gives none.
5. **The view** from the two sandbox admissions, not the authority's compile matched to admission-time probe reports (§ 4.1).
6. **Versions:** T94n.8 moves no package (`sdk` 0.16.1, expected unmoved). T94n.8a moves `sdk` to 0.17.0, a pre-1.0 major (§ 11.6). No `contracts` change in either, so no operator stop.
7. **T94n.5b's networked-server real case:** not taken. T94n.8a would pass 1,500 with it (about 1,515). It is left as a candidate for T104's or T117's leg, or as a REC.2 reading.
8. **The general re-point clause** in the Plan extensions line ("where any other committed record names T94n.8 for the handle, the REQ-SEC-521 check or D-T94c-1, read T94n.8a"). It covers T94m's amendment, T94n.4/.4b/.4c's consumer lines and the landed ADRs' consumer lists without a note on each. T94e, T95 and T104 take notes at T94n.8a's insert.
9. **No landed assertion changes in T94n.8.** The validator, recovery and admission paths change only for a config with `oracleFiles`, which no landed case declares.
10. **The root's deny** (ruling 2, point 4): taken as the root's own exact deny, since the landed profile lets the root be renamed into the run's temporary subtree (§ 4.6). About 14 on the earlier prices.
11. **AC3's later crash point, corrected.** Review 1's applied leg crashed at a later `shell` call's marker, a step the table cannot rebuild, so that resume would be refused `recovery_unsupported` and the leg could not pass. It now crashes at a later `write` call's marker, a rebuilt step.
12. **The held approve** (§ 4.3): a strong command held at an ask passes F7's pre-check and is answered `recovery_unsupported` after the takeover. It is a reading (reading 3), with no case and no change to `REBUILT_TOOLS`. A case would add about 30 on the earlier prices (84 at 2.8 times), past the cap with the rest; refusing it at F7 would need the engine to read the run's config, which F7 does not hold.
13. **Not taken:** ADR-354's reading 3 stays D-T94n.5b-1's reading (3), passed to neither T94n.8 nor T94n.8a (T94n.7a's contract :115), and no draft here names it as theirs.

## 10. The validator dry run, and the lengths

- **The PHASE LOG line** is 1,827 bytes (UTF-8, newline excluded) with `<date>`, `<split ruling>` and `<rounds>` as written, and 1,829 with them filled (`<date>` 2026-12-08, `<split ruling>` "ruling 1 for T94n.8", `<rounds>` 2; the base `b3f657e` and the chain tip `stevenvitali/heniochos-spec1-t94n-7a` are written in). The limit is 2,048.
- **The Plan extensions line** is 4,792 bytes as written and 4,920 filled, in the range of T94n.6's (4,802) and T94n.7a's (5,387).
- **The run** (once, in the foreground, at 2026-12-08T12:52:49Z, after the last edit to the contract and the ledger lines; ruling 3 for T94n.8, point 4): `check-build-memory.sh` in tree mode over a fresh `git archive b3f657e31f8c4dc811d3fd27268af8e95c469950` copy in scratch. It used TMPDIR and a `mktemp` shim in scratch, and `--json` into scratch, each flag its own word.
  - **Placed:** no stubs; only this insert's lines: its contract, its chain row after T94n.7a's, its Plan extensions line, CURRENT STATE (`nextTicket` T94n.8, `updatedAt`), its PHASE LOG line, the T100 and T94j.1 notes and the five DEFERRALS notes, with the placeholders filled (`<date>` from `date -u`, 2026-12-08T12:52:40Z).
  - **The result:** exit 0, no violations, and 92 warnings: the 91 lines of `BUILD/tools/accepted-warnings.txt`, all seen, plus exactly this insert's own `reqindex` line, as ledger lines § 6 gives it. No `ledger` line, and no other.
  - The copy was deleted after the run.

## 11. T94n.8a, for a fresh drafter

### 11.1 Its scope and moved items

- **ID and file:** ID T94n.8a, at chain row `95n` directly after T94n.8's row and before row 96 (T95). Its file is `095n_T94n.8a__placements-and-credentials-checked.md`, its branch `stevenvitali/heniochos-spec1-t94n-8a`, and its ADR ADR-360. It depends on T94 to T94n.8 and is committed on T94n.8's close. It is the forty-third of T94's run-time inserts; then T94n.9 and T94o.
- **Packages:** `sdk` (`src` and tests); `tooling/test/` only if it takes a real leg.
- **The moved items** (each with its rows and notes, § 2 rows d, e and f):
  1. **The credential handle's admission** (REQ-SEC-440; T94e's deliverable 8 with deliverable 5's zero-binding composed case, AC8; `plan.md` § 6 item 2; D-T59-5).
  2. **The composed REQ-SEC-521 check** (T94e's deliverable 9, AC9; ADR-297 decision 10; `plan.md` § 6 item 3; D-T59-5).
  3. **D-T94c-1 with D-T89-5's takeover clause** (`plan.md` § 2 item 5; rows D-T94c-1, D-T89-5).
- **Requirement index:** form A, REQ-DX-110 as a part. Bound, not stamped: REQ-SEC-440 (T60), REQ-SEC-521 (T59), REQ-ARCH-1500 (spec :2292), REQ-KRN-616 (T89). Its accepted-warning line: `~ reqindex: ticket 095n_T94n.8a__placements-and-credentials-checked.md stamps REQ-DX-110 but the manifest index assigns it to 'T94'`.

### 11.2 Its anchors (re-read at b3f657e3; re-confirm at its start tree, T94n.8's close)

- **`sdk` `src`:**
  - `model-route.ts` (`ModelRouteRequest` :34, `credentials: PlacementCredentials` :38; `ModelRoute.credentials: BrokeredHandle` :50; `buildModelRoute` :76–; its comment "admitting a handle by the operator layer is T94e's" :6–7);
  - `live.ts:110`, :295 (`model` over `buildModelRoute(deps.fetch, …)`);
  - `run-broker.ts` (`handle` getters :321–334, `admit` :367–461 with `composition.model({ ...inputs.route, credentials: minted.value })` :455, `modelRoute()` :474–485, `dispatch` :500–);
  - `run-egress.ts` (`request()`: `const route = use.modelRoute(); if (!route) return ok(undefined)`);
  - `composed-run.ts` (`ComposedRunSeams.model` :278, the kernel's `credentials: broker.handle` :2264, `deps.authority` with the run's broker endpoint :864);
  - `placement.ts` (`AUTHORITY_PLACEMENTS`).
- **Other parts' `src`:**
  - `egress/src/secrets.ts` (`admitCredentialHandle` :446–463, `brokeredHandle` :429);
  - `authority/src/operator.ts` (`OperatorSettings.direct` :30–35, `OperatorLayer.direct` :37–42, `bindOperatorLayer` :65–125);
  - `authority/src/admit.ts` (`AuthorityConfig.operator` :90, the layer bound at :610–616 and recorded on the bound record :482, passed there at :749);
  - `contracts/src/model/seams.ts:31–51` (the `direct` handle carries no name, :46);
  - `model/src/client.ts:240–251` (a `direct` handle resolved at dispatch into the slot);
  - `model/src/records.ts` (`credentialMode` :166, :206, kept by `requestedAssemblyDraft` at revision 2 :227–231);
  - `kernel.ts:1420` (`credentialMode` from `deps.credentials?.kind`).
- **Tests:** `sdk/test/placement.test.ts` (rows, `launchFailures`, `custodyDenials`, the three mutants), `sidecar.test.ts`, `recovery-support.ts` (`crashedAt` :174–191, `settleOf` :193–199, `resumedBy` :117–152, `intentOf` :285–292), `composed-secret-use.test.ts` and `composed-request-check.test.ts` (`./loopback.js`), `census-world.ts:430–444`.
- **The completion gate:** `verify/src/gate.ts:15–28` (`history` and `clock`; the hold is an `escalate` with no drafts, :134).
- **What moved at b3f657e3** (T94n.5b to T94n.7a), where it meets what T94n.8a builds on:
  - **Lines only:** `run-broker.ts` (the handle getters :313 → :321, `admit` :359 → :367 with its `composition.model` call :449 → :455, `modelRoute()` :465 → :474), `composed-run.ts` (`ComposedRunSeams.model` :270 → :278, `deps.authority` :844 → :864, the kernel's `credentials` :2232 → :2264) and `secrets.ts` (`admitCredentialHandle` :445 → :446). The forms § 11.3 reads are unchanged at b3f657e3.
  - **The recorded request** (T94n.6; ADR-355). Every composed call records `model.call.requested` at revision 2, which keeps `credentialMode` (`model/src/records.ts:206`, :227–231). So the handle's tests read `brokered` and `direct` from revision-2 bodies.
  - **The server's presets** (T94n.5b; ADR-354). `ComposedRunRequest.mcp.presets` (`composed-run.ts:258–262`) is landed; the run's authority config carries the run's broker endpoint for the `exec` profile and a networked server's (:861–864); and a networked server's placement needs the fixture backend's `brokerHop`, or admission refuses `unenforceable_bound`. § 11.4's MCP server with a bound preset uses both.
  - **The header** (T94n.7; ADR-357). A run the engine's `runs/start` launched has a `run-created@2` header. § 11.4's and § 11.5's cases start through `startComposedRun` or `startRun` unless the drafter says otherwise, and their headers stay at revision 1.
  - **Intents** (T94n.7a; ADR-358). Every model-proposed call's intent is `effect-intended@2`, and the test command's stays at revision 1. § 11.5's crash at the test command's settle finds it by kind and tool id (`settleOf`, `intentOf`). A gate mock unwraps for `beginWithPreview` (`composed-prepare-mutant.test.ts:12–23`). ADR-358 names "T94n.8 (its placement checks read intents by kind)": a REQ-SEC-521 check that reads intents reads them by kind, either revision.
  - **The oracle's placement** (T94n.8, as revised): its profile also denies, exactly, the entries' directories under the root and the root.

### 11.3 Design point: the credential handle's admission (proposed, for the coordinator's ruling before T94n.8a's START)

- **The named handle.** `ModelRouteRequest` gains one optional member, `direct?: { name: string; baseUrl: string; handle: <contracts' direct CredentialHandle> }`. The caller builds the handle, so T94b's scan for a built `direct` handle holds (T94e :262–263). `ModelRoute.credentials` widens to `CredentialHandle`. `ComposedRunSeams.model` carries the member through its `Omit<…>`.
- **The admission.** `buildModelRoute` calls `admitCredentialHandle(handle, { adopter: "composition", operatorDirect })` once per build: at the start's `admit`, and again at a resume's rebuild.
  - `operatorDirect` is true exactly when the run's bound operator layer's `direct` names `direct.name`.
  - **Proposed:** read the names from the run's `authority.grants.bound` record (`operator.direct`, `admit.ts:482`, passed at :749) on a start and a resume alike, so a host configuration changed between them cannot widen a resumed run. T94e's text reads `AuthorityConfig.operator.direct` (:258), which is that record's source at the start.
- **One mode per route.** A `direct` handle on a run whose model placement compiles a `secret.use` binding is refused `credential_mode_refused`. So a direct run binds no model-placement credential, and `modelRoute()` answers undefined. A caller-given `direct` handle the layer does not name is refused `credential_mode_refused` before any model call, through `admit`'s refusal.
- **The relaxations a `direct` run takes, each named exactly for the coordinator:**
  1. Its model calls bypass the broker. They take no lease gate (T94m; REQ-SEC-413's lease gate on the model route), no consult before `credentialPlan` and no `checkSecretUse` (T94n.4; ADR-346, ADR-347), and no injection; REQ-SEC-418's route through the real broker does not hold for them.
  2. T94n.4c's request check decides nothing for them, by its own landed rule ("a run whose model route holds no binding decides nothing", `run-egress.ts`). No `model-request` authorization is drafted, recorded or kept.
  3. The orchestrator dials the provider's origin itself, through the composition's `fetch` (`live.ts:295`), under the client's base gate (`client.ts:217–227`).
  4. T94n.4a's mint is untouched: it serves `exec` egress asks from the unmatched default, which no model call reaches.
  5. Proposed unchanged, for the narrowest change: the model placement is still loaded and minted, its credentials unused (a REC.2 reading).
- **The tests** (T94e's deliverable 8 list, plus the one-mode refusal):
  - a brokered handle is admitted, and every `model.call.requested` records `brokered`;
  - a caller-given unnamed `direct` handle is refused before any model call;
  - a named one is admitted, each call records `direct`, the grants record carries the operator layer's digest, and the run commits `secrets.bindings.bound@2` with `bindings: []`;
  - a `direct` handle on a run with a model-placement binding is refused;
  - three mutants fail: always `operatorDirect: true`, `adopter: "standalone"`, and `bind` only when the run has a binding.

  A `direct` run's calls reach a loopback stub directly, so the file loads `./loopback.js` first.
- **T94e's "every other model client"** (:264): the ADR lists every other model client the composed run holds, or records none at C0.

### 11.4 Design point: the composed REQ-SEC-521 check (proposed)

`sdk` tests only; `sdk` gains no checking code (ADR-297 decision 10). One composed run over the real sidecar and the fixture backend, with an MCP server holding a bound preset (T94n.5b's `mcp.presets`), a skill mount, and a test command declaring `oracleFiles` (T94n.8). Plus an eval verifier's run, or its probed profile as T94n.5's case reads it.

- **The rows' processes.**
  - **The sidecar rows:** the broker's `pid` equals the sidecar child's. The child is the plain Node binary under the test process, with no sandbox launcher in its ancestry (placement.test.ts's `ps` form), and the keystore's custody report says `placement: "sidecar"`.
  - **The orchestrator rows:** the decision point, ledger writer and budget guard are in this process. No command request carries any of them.
- **Nothing a command sees carries the sidecar's channel or a keystore root.** Every command request the backend saw (each `exec` dispatch, each MCP start, the validator's on the oracle's placement, the script's) has no channel descriptor (`NODE_CHANNEL_FD`), keystore or custody root, grant token or writer in its argv, cwd, environment or credentials. Every profile the backend probed (`exec` with the mount, the oracle's, each MCP server's with its bound preset's network, the verifier's) has no `custodyDenials` missing over the sidecar's reported roots.
- **The channel-to-sandbox mutant:** a composition that hands the `exec` placement's request the sidecar's channel fails the check.
- **Optional real leg:** a command on real `sandbox-exec` listing the keystore root is denied by the OS profile (about 15 old).

### 11.5 D-T94c-1 with D-T89-5's takeover clause (proposed)

- **The case.** A composed run is crashed at the test command's settle (`crashedAt(…, settleOf(TEST_COMMAND_TOOL))`), after its dispatch recorded its probe, so the binding rule holds. A fresh composition resumes it with a later store clock (`resumedBy`). Then:
  - the resumed gate reads the attempt's round and the verification deadline back from the store under the run's clock (`foldAttempts` over `history`);
  - it holds the in-doubt attempt (`escalate`, no drafts);
  - the turn closes `awaiting_input` with nothing committed after the hold.
- **The two mutants:** the gate's `clock` the host's, failing a case that reads the attempt's instant, and `history` unbound, failing a case that reads a round back.
- **Stop clause:** if T94n's table resolves the in-doubt test command (T94n's contract, deliverable 2: "surfaced and never run again") or refuses the resume before the gate is asked, the hold's form across a takeover is the coordinator's.
- **Closes.** D-T94c-1 flips DONE under the date rule and D-T89-5 flips DONE (its takeover clause was its last), each with a dated note.

### 11.6 Versions, census, size and checkpoint

- **Versions:** `sdk` 0.16.1 → **0.17.0**, `signature-changed`: `ModelRouteRequest` gains a member and `ModelRoute.credentials` widens. That is a pre-1.0 major, the coordinator's. `egress` 0.6.0, `authority` 0.11.1 and `contracts` 0.35.8 are unmoved. No `contracts` change: the `direct` handle and `admitCredentialHandle` exist.
- **Census:** active. Every census run builds its model route through the composition's `model` field and is admitted `brokered`; no entry, and no world or expectation change, since the member is optional. If the census's `assemble` oracle reads `ModelRoute`'s type, that is the coordinator's.
- **Size:**

  | item | earlier | 2.1× | 2.8× |
  |---|---|---|---|
  | the handle's `src` (member 8, admission and direct client 25, `run-broker.ts`'s direct route, the bound record's names and the one-mode refusal 30, wiring 7, comments 8) | 78 | 164 | 218 |
  | the handle's cases (brokered leg 15, refusal 46, named direct 46, one-mode 20, three mutants 45, support 15) | 187 | 393 | 524 |
  | the REQ-SEC-521 check (rows 46, requests and profiles 55, mutant 15, support 10) | 126 | 265 | 353 |
  | D-T94c-1 (case 50, mutants 30, support 15) | 95 | 200 | 266 |
  | versions, `TESTS`, shared | 10 | 21 | 28 |
  | **T94n.8a** | **496** | **1,042** | **1,389** |

- **Checkpoint:** the handle's `src` first (78; 218 at 2.8 times); stop past 1,750 × 78 / 496 ≈ 275.
- **Smallest move:** D-T94c-1 (95; 266 at 2.8 times), test-only over landed bindings.

### 11.7 Records at T94n.8a's insert

- **Amendment notes:**
  - T94e's contract: deliverables 8 and 9, AC8, AC9, the zero-binding composed case (:225) and Notes (:361, :588), "T94n" → T94n.8a;
  - T95's: "also depends on T94n.8a"; where the note of 2026-12-03 (:128) names T94n.8 for the `direct` handle, read T94n.8a;
  - T104's: "also depends on T94n.8a"; where the note of 2026-12-03 (:86) names T94n.8 for the credential admission and REQ-SEC-521's cells, read T94n.8a.
- **DEFERRALS insert notes** on D-T59-5, D-T94c-1, D-T89-5 and D-T94-1, each repeating none of T94n.8's.
- **At its close:**
  - D-T94c-1 and D-T89-5 flip (§ 11.5);
  - D-T59-5 takes a note that its handle and REQ-SEC-521 clauses are met, staying OPEN for T94n.9 and T97;
  - one REC.2 row is opened, for the relaxations of § 11.3 and the unused mint.
- **Its ADR (ADR-360)** records that ADR-347's consumer "T94n.8" is T94n.8a.

### 11.8 Its seams with T94n.8

- The REQ-SEC-521 check re-reads T94n.8's oracle placement. It exists only when a config declares `oracleFiles`, so the case must declare it.
- The oracle's command mints nothing, so the check meets no credential in its request.
- D-T94c-1's case uses a test command without `oracleFiles`, so T94n.8's recovery refusal does not apply to it. A strong config there would be refused by the table first.
- No file both units change at once: T94n.8 changes `composed-run.ts`'s validator and admission; T94n.8a changes `model-route.ts`, `run-broker.ts` and the kernel wiring line.

## 12. Host safety of this draft

- Nothing was built, run or installed. The one exception was `check-build-memory.sh`, run once per round in tree mode on a scratch archive copy (5fa90da2 for the draft, b3f657e3 for this revision), each deleted afterwards.
- No network was used, and no file outside this directory and the scratch directory was written.
- `.env`, `local-only-docs/` and the term list were not opened.
