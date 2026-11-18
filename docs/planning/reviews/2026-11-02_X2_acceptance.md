# Cross-system scenario walks — independent acceptance review

Recorded: 2026-11-02T19:01:17Z. The frozen recovery return was reviewed by a fresh, read-only Devin `subagent_general` context, agent `675341d0`. The launcher's own session record shows all 103 of its assistant nodes on `claude-opus-5-5-xhigh`, from 2026-11-02T18:44:32Z to 18:59:46Z.

**Result: 13 PASS / 3 PARTIAL / 0 FAIL — accept with recorded qualifications; no repair unit.** The coordinator accepts the frozen return on the exact target below. Shared-state merge and closure are recorded in the ledger and registers.

**Reviewed target**
- Primary `docs/design/X2_scenario_walks.md`: SHA256 `d641c8b869e0ce438509008ab572a23ae9aa93710ece47addea95c136cd901c0` (1038 lines).
- Final manifest `docs/design/X2_artifacts/final-manifest.json`: SHA256 `8942d924f96096e8f8fffc2b36f51e942eb4e919c86f4629e285e28def7bc8c3`.
- The manifest lists 35 own files. The coordinator checked all 35 against the bytes on disk and found them exact, with no unlisted own file. A gitignored coordinator snapshot of the 36 frozen files is kept outside Git.
- Allocation REQ-ARCH-800–899; REQ-ARCH-800–824 emitted.

**Provenance**
- **Abandoned first attempt.** It stopped on a model-capacity error. Its draft and WIP are archived byte-exact and were not used as evidence.
- **Recovery worker.** Fresh Devin `subagent_general` context `52814803`; 198 assistant nodes, all on `claude-opus-5-5-xhigh`, from 17:34:22Z to 18:43:24Z. It froze at 18:43:08Z.
- **Internal peer.** A separate read-only context, `2d793e77` (110 nodes, `claude-opus-5-5-xhigh`), requested by the worker and launched by the coordinator, because Devin subagents cannot nest. It tallied 0 blocker / 4 major / 16 minor / 5 suggestions. The worker's dispositions are in note §18. The peer pass is critique only and confers no acceptance.
- **Launcher probe.** A read-only probe (`12369970`) verified the launcher before the first launch.

**Coordinator checks on the frozen bytes**
- check-citations: 7 unique, 0 FAIL.
- csvcheck: exit 0. 40 sources; 48 findings (13 new, 35 superseding); 2 observations (OBS-X2-001 new and open; OBS-S7-004 superseding and still open); 4 resource rows.
- landcheck: 0. Merge was a verbatim append.
- Term grep over note, artifacts and WIP: clean. Staged full-surface confidentiality sweep and credential sweep: at commit.
- Both audit clones remain at their pins with clean working trees. The peer and the reviewer each disclosed one read-only `git status` on the Langfuse clone.

**Recorded qualifications** (register rows FND-X2-014 and the superseding FND-X2-013; the frozen note is not edited):
1. **Allowed-egress residual missing from F14(3).** F14(3) and FND-X2-013 scope plaintext release to non-run recipients, but they omit the C0 semantic-leakage residual of ordinary admitted tool egress (accepted injection-defense note, line 232). This is qualified on FND-X2-013 and routed to X3.
2. **S-h resource envelope.** The S-h walk names no budget or resource envelope. Routed to X3 with G-h.
3. **Illustrative alias gaps.** `store.restored` is reused for the S-g and S-h restores, and `sl.scoring.B` has no expansion. Routed to O1 errata.
4. **Minor wording items.** Listed in FND-X2-014 for synthesis.

**Scope of acceptance.** It confirms the bounded design-walk contract only. Nothing here establishes runtime, fixture, live or public behaviour. These remain open:
- all 37 historical crash expectations;
- generated-schema, journal, custody, concurrency, target and public gates;
- OBS-X2-001 (X4) and OBS-S7-004;
- the Q-22 copy and journal/engine choices and Q-50.

**Accounting.** Unit paid execution was 0. Worker, peer and reviewer inference is unmeasured and recorded once each; this is not zero. The recorded program subtotal is unchanged at USD 0.6984160222 of 150, and the reserve at USD 58.9920819778 above the 40 floor. STOP-PAID is retained. The Linux workflow approval, Q-22 and Q-23 remain pending.

## Independent review (verbatim final report)

# X2 acceptance review: frozen recovery return

**Recommendation: accept with recorded qualifications. No repair unit is required.** Tally: 13 PASS, 3 PARTIAL, 0 FAIL. There is no blocking result.

**Identity checks.** The binding prompt's SHA-256 is `240a4dac…20f2a`, which matches. The primary is `d641c8b8…01c0`: 1038 lines, 383,747 bytes, matching. The manifest is `8942d924…c7c3`, matching. I recomputed all 35 manifest entries against both the live paths and the snapshot `X2-frozen-20261102T184345Z`: 0 differences. I could not check my own runtime model; the coordinator verifies that from the launcher record.

## 1. Verdicts

### The nine groups

**G1 PASS — the twelve scenarios exist with initial state, actors and outcomes.** I parsed all twelve sections (§§3–14) mechanically.
- Each has an "Initial immutable state" block and 7-column walk tables: 13 tables, 111 rows, no empty cells. Row counts are a10, b8, c10, d7, e6+5, f7, g11, h9, i8, j10, k11, l9.
- Every scenario ends terminal, held, refused or with a routed gap (G-a … G-l).
- Minor: many intermediate rows record only a state ("registered", "pinned exact closure") and do not name the next authorized operation the column header promises.

**G2 PASS — S-a and S-b.**
- **S-a** (lines 114–123) matches the sources:
  - `R3:375–381` and `:605–637`: own marker after every wait; on doubt, probe if declared, otherwise surface; no exactly-once claim.
  - `R3:708,721`: fence takeover; the ledger fence stops appends, not in-flight calls.
  - `X1:254,282,284,306`.
  - The v4 contract at `:313–319,458–469`.
- In S-a, a spent once is never replenished, there is no retry from absence (a8 cites `R3:631` correctly), and a10 routes reconciliation to the recovery stream and any new probe to `sa.recoveryWork`.
- **S-b** (167–174) matches `R4:490–539` (FB1–FB5, SD1, IE1–IE4, WB1–WB6, FA1–FA3) and `R4:868–872` (CF1–CF5).

**G3 PASS — S-c and S-f.**
- **S-c** keeps the black-box caveats: reads are approved before the host sees them (`H1:578`); internal helper calls are excluded and `total_cost_usd` is a list-price estimate (`H1:579`); foreign effects are reported only (`H3:329`).
- It also carries the provider payload caveat (`H3:249`), the stop/reconcile rules (`H3:330–333`), whole-request bounds (`H3:462`) and the matched-budget rule (`H3:464`).
- c7b matches `X1:389–391,414`. c9 matches `approval-contract.md:333–342`.
- **S-f** is covered under focus item A below. Finite capacity is routed through G-f and `X1:422`.

**G4 PASS — S-d and S-k.**
- **S-d** matches `E2:533–551,703–721,883–894` and `K2:699–704,744,751–756`. Its counter-evidence honestly flags E2's one-call overshoot against `X1:418`.
- **S-k** matches the I2 qualification items 1–5, `I1:335–340,364–366,739–760`, `E5:282–284,300` and `I2:340–354,439`. The fixed horizon comes through the cited `I2:354` and the I1 eligibility floor.

**G5 PASS — S-e and S-j.**
- **S-e**:
  - e3/e4 match `S5:230,236–240` and `L6:350–366`.
  - e2/e6 match `X1:534–549`: `observe`≠`extract`, `browser/action_unmapped`, and the separately gated selector fill.
  - e9 matches `S6:585–604` and `X1r1:208–243`.
- **S-j**: j1–j10 match `E4:369–399,406–433,459–463`, `K6:118–145,169–176,265,323–334`, `E3:463,467,528` and `S5:228`.
- Minor wording issues:
  - e9 (line 330) says the Q-47 exception fails because it "requires unchanged provenance expectations". The precise reason is that it needs a *passed* provenance check against unchanged expectations, and v2 has none (`X1r1:243`). The conclusion stands.
  - The fact that `navigate`/`act` are separately classified world-changing effects (`X1:536`) is not walked.
  - REQ-ARCH-820 (line 912) drops E4:461's "by default" on zero executed assertions.

**G6 PASS — S-g and S-h.** I read every cited anchor (focus item C has the S-g details).
- S-h matches:
  - mirror, offer and push: `U4:692`, `R2:712`, `L5:250–256`;
  - the copy-contract alternatives (A)/(B): `L5:254`, `X1:454`;
  - the copy/freeze race: `X1:456`, `L6:516`;
  - restore: `X1:94,458`, `L5:252`;
  - the administrator content exclusions: `L6:212–214`.
- Minor: g1 cites `L6:215–217`, but the tenant-administrator row it relies on is `L6:214`.

**G7 PASS — S-i and S-l.** I re-read the pinned code myself.
- **Langfuse** at `6343bd819089…` (HEAD matches the pin, working tree clean):
  - `OtelIngestionProcessor.ts` lines 346–352 (batch upload) and 2986–2995 (`invoke_agent` usage skipped);
  - the TODO comment at `otelIngestionQueue.ts` lines 501–503;
  - `[traceId].ts` lines 209–235 (delete route);
  - `ObservationTypeMapper.ts` lines 250–268;
  - a grep for `gen_ai.evaluation` returns 0 matches.
- **Harbor**, read with `git show` one file at a time:
  - At `b53b8134…`: `task.toml` lines 1–40, both Dockerfiles (`FROM ubuntu:24.04`), `test.sh` (the /tmp/agent-only.txt check at lines 25–27) and `solve.sh`. The six task files match. v0.24.0's `verifier.py` has no `_remove_reward_files`/`rm -f`/`unlink`.
  - At `fdba28fc…`: `verifier.py` defines `_remove_reward_files` at line 167 and calls it at line 207.
  - The E3 spike lines 103–121 and 213–225 confirm six `verifier_infrastructure` rows.
- Minor:
  - The v0.25.0 → `fdba28fc` tag mapping is inherited from the accepted source row `SRC-E3-002`; the tag ref is not in the local clone.
  - F9 does not cite `T1:728`, which says raw batches remain unless the file log or lifecycle rules are configured. X2's TODO-based reading is more conservative, so this is not a contradiction.

**G8 PARTIAL — part seams, resources and gaps.**
- Supported:
  - All twelve gap records have a trigger, missing contract, consequence, recommendation and unaccepted owners (X3/X4, plus X5 for G-i and G-l).
  - No walk turns a timeout or an unproven stop into success (a7, c8, f5–f6, j7, j9, l6/l7).
- Missing: S-h names no budget or resource bounds, although the binding contract (`dispatch-prompt.md:33`) requires them for every walk. Its initial state (line 479) and rows h3–h9 give no push/batch limits, mirror storage, erasure fan-out pages or reconciliation reserve (compare `L5:258`).
- Fix: record it as a coordinator qualification and route the S-h resource envelope to X3 together with G-h.

**G9 PASS — coverage, routing and honesty.**
- Every F-block labels itself a design derivation, with runtime evidence marked unverified.
- Inherited evidence keeps its narrow scope, and OBS-X2-001 carries the execution duties.
- "What I did not examine" discloses the sources that were not reread.
- Every cited file is in the index of reads made in this context; the abandoned draft is not used as evidence.

### Additional focus items

**A PASS — S-f balance trace.** I recomputed it with `available = A − C − R` and A = 100:

| State | C | R | available | Matches note |
|---|---|---|---|---|
| s0 | 0 | 10 | 90 | yes |
| s1 | 0 | 80 | 20 | yes |
| s2 | 45 | 35 (c2 = κ2 residual 5 + κ3 15) | 20 | yes |
| s3 | 45 | 30 | 25 | yes |
| Case 1 | 75 (20 from R + 10 uncovered) | 10 | 15 | yes |
| Case 2a | 55 | 10 (10 released once) | 35 | yes |
| Case 2b | 55 | 25 (κ3 hold 15 kept) | 20 | yes |

- Case 1: carve overrun 10, κ3 over its own bound by 15, no account deficit.
- Case 2b: only κ2's 5u residual absorbs the +10, so the carve is over-committed by 5.
- f5's reservable amount is 0.
- The fair-share carves are 90/3 = 30 and 60/3 = 20, per `W1:802,881`.
- This is consistent with `T3:253–271,293,297` (min(d, remainingReserved); "unknown components retain their own reservation"; positive adjustments use active R once; replacement delta) and `X1:412–418` ("Unknown outstanding exposure holds its declared reservation"; all-in-flight exposure ΣE_i). The peer-driven correction (κ2's 25u bound) is arithmetically and normatively sound.

**B PARTIAL — scope of F14(3) and FND-X2-013 (line 781; findings.csv FND-X2-013).**
- Correctly scoped now:
  - The plaintext:true path is limited to non-run recipients.
  - Admitted model-route sends (`S5:230`, `H3:249`) and Q-22 cross-custody copies (`X1:454`) are named as separately governed paths with residuals.
  - Including "judge" is supported by `E4:218` ("includes judge/critic calls") and `S5:230`, though `E4:218` is not cited.
- Still missing: "happens **only** through" leaves out the C0 bounded-impact residual for ordinary admitted tool egress carrying model-derived private context. `S5:232` says "C0's destination checks alone do not prevent hiding private context in an allowed request", and the note's own e3 row (line 317) and FND-S3-016 record it. The peer's major issue 2 cited this e3 residual, but the fix did not add it.
- Fix: before merge, append that residual to F14(3) and the FND-X2-013 claim. REQ-ARCH-809 is correctly limited to export and can stay.

**C PASS — S-g additions (g1, g11).**
- Machine-operator authority for deployment configuration matches `L6:215`.
- Maintenance limits match `L5:258`.
- No decrypt or rekey, with keyed digests unchanged, is consistent with `L5:81`.
- Forward-only migrations with hashes over the spec-version field set match `R2:791–794`.
- Restore minting a new StoreId under a lost-history hold, with a separate keystore, matches `X1:94`, `L5:70,252` and `R2:586`.
- g3's order (admit and code check before the fence takeover) matches `R4:263–272,286–289`. g6 matches the migration overlays.

**D PASS — superseding rows.** I checked all 35 findings plus OBS-S7-004 mechanically against the current last register rows:
- claim text verbatim; unit and severity equal;
- rationale, landing and evidence are exact prefixes;
- dispositions unchanged (open/defer only);
- the at-dispatch JSON equals the current rows;
- appended owners are only X3/X4/X5/O1/O4/O5 (plus X2's own name in the contribution text), all unaccepted;
- OBS-S7-004 changes only by an appended landing; status stays open and owners stay X3; X4.

Counts recomputed: 48 findings (13 new + 35 superseding), 2 observations, 40 sources (every local SHA-256 pin rehashed and matching), 4 resources.

I checked the meaning of 14 rows: S3-006, S3-015, R3-020, E2-006, U4-016, S4-018, R6-017, E3-001, I1-011, S5r1-001, X1r2-002, X1-003, X1-004 and OBS-S7-004. All are acceptable. Minor notes:
- FND-S3-015 says S-k exercises "path 11"; S-k walks no `state.write` tool requirement (`S3:819`).
- FND-S4-018 says X2 "restates the 28-path inventory" without repeating the note's own "not reread" caveat (line 322).
- The new rows' rationales say "G-001…" while the note names the gaps "G-a…".

**E PASS — the three pending root-feedback items.**
- Presence is consumed only when required: §2.2 (line 34), a2, c4 and REQ-ARCH-806, matching `approval-contract.md:36–41,96`.
- S-f late-charge semantics: case 1 versus case 2a/2b, as recomputed in item A.
- The Q-48 recorded plaintext:true opt-in, with an exact recipient/route binding, appears in §2.3, e3/e4, h4/h5 and i3/i4 (`L6:350–366`, `L6:212`, `T1:617,690,749`).

### Other qualification checks

**15 PARTIAL — X1r5 identifier and approval qualifications.**
- Supported:
  - All 64 aliases in `scenario-identities.json` (34 RunId, 26 OperationId, 4 StoreId) are unique, valid lowercase UUIDv7 values.
  - c9 has the receiving-run held grant, the durable `authority.grants.bound` mapping, both current guards and refusal of finite-use origins (`:337–342`).
  - Once is consumed exactly in a4/c6 (`:313–315`).
  - The caller mode is fixed by the enforcing host (§2.4; `:349,429`).
  - g6 returns unsupported-revision for old records (`:345`; MR26r4).
- Defects:
  - `store.restored` is one StoreId that is reused for two different restores: S-g g11 restores `store.local` (line 443) and S-h h9 restores `store.team` (line 491). The identity file labels it S-h only.
  - `sl.scoring.B` (l7, line 684) has no expansion.
- These are illustration-level gaps against §2.1's claim that every alias expands. The authority semantics are unaffected.
- Fix: add distinct expansions for the S-g restored store and `sl.scoring.B`, or record that §2.1's alias claim has two known gaps.

**16 PASS — other required precision checks.**
- Context edits (b6–b8, matching `X1:495–526,551`): C0 replace/refresh; C1 rewind/omit only if advertised. Only rewind carries the full settled-suffix receipt and later-input removal. Omit keeps call/result pairs together and preserves fact-derived state. `proc` handles are conservatively ended after resume.
- Provider compaction continues the same step, and a disabled provider compaction maps to `unknown` (`K2:751–756`).
- Accounting keeps attempt, aggregate and fee records non-overlapping, and unknown amounts are never zero.
- C1 local versus C2 remote parentage matches `X1:592`. The Q-35 OSI wording is correct. Promotion tiers match FND-L7-008 and `I1:459,660`.
- Inherited counts are not converted into evidence, and the 314/294 historical mirror exception is preserved (§1).

## 2. Read scope

- **Binding inputs:** the binding prompt; AGENTS.md; CONVENTIONS in full; the brief (identical to its snapshot); `dispatch-prompt.md` in full; the X1r5 acceptance review in full, including the historical-mirror exception; `addressed-open-questions.md`; the routed ID list; selected parts of the peer report (issues 1–3; not relied on).
- **v4 approval material:** `approval-contract.md` lines 1–486 and the first ~60 lines of the standing-import amendment. The worker's index shows it did not reread the amendment in this context; this is harmless, since the contract body is the sole effective v4 text.
- **The note:** all 1038 lines, in bounded ranges.
- **Artifacts:** sources, findings and observations CSVs; preservation report; routed inventory; source-read index; scenario identities.
- **Underlying sources (read for every sampled claim):**
  - R2:374, 577–586, 712, 728–739, 791–794
  - R3:373–381, 605–637, 708–728
  - R4:261–290, 490–539, 868–872
  - T3:178–193, 245–299
  - X1:26, 94–100, 125–150, 254–306, 370–460, 495–557, 576, 592
  - W1:563, 745–764, 784–815, 831–845, 878–882
  - L5:67–73, 81, 250–258
  - L6:23–29, 205–218, 350–370, 516, 522
  - U4:692
  - H1:573–584
  - H3:221–232, 249, 327–333, 456–464
  - E2:533–551, 703–721, 743–746, 883–894, 949
  - K2:699–704, 744, 751–756
  - S5:226–242
  - S6:376–399, 585–604
  - X1r1:208–252
  - S3:805–822
  - E4:17, 369–433, 455–463, plus grep hits
  - K6:118–176, 265, 323–334
  - E3:324–381, 426–528
  - E3 spike lines 103–225
  - I1:335–366, 459, 660, 739–760
  - E5:276–300, 509–513
  - I2:340–354, 439
  - T1:252–290, 582–585, 617–620, 687–749
  - X1r5:13–17, 51
  - both migration overlays; DECISIONS Q-48, Q-35 and the Q-52/53 addendum; the I2 and W3 qualifications; U6r2 lines 10, 15, 25; current register last rows
- **External code:** the Langfuse and Harbor files listed under G7.
- **Not compared:** there is no pair-partner note (X3 depends on X2), and I did not read the abandoned draft, which is not evidence.

**Commands that may have touched state (disclosure).** The coordinator should know about these:
- One `git status --porcelain` on the Langfuse clone (output clean). It can refresh git's index stat data; the working tree and HEAD were untouched.
- `git tag -l`, `rev-parse`, `cat-file`, `for-each-ref`, `ls-tree` on one subtree, and one-file `git show` reads on the Harbor clone, with HEAD unmoved.
- One `plan.mjs ready` query.
- In-memory Python checks only.

I edited no files and ran no credential scan.

## 3. Tally

13 PASS / 3 PARTIAL / 0 FAIL. PASS items: G1–G7, G9, A, C, D, E, 16. PARTIAL items: G8, B, 15.

## 4. Overall recommendation

**Accept with recorded qualifications.** No acceptance blocker was found. Record these qualifications:
1. **F14(3) and FND-X2-013:** append the ordinary allowed-egress semantic-leakage residual (`S5:232`, FND-S3-016). This is a new row, so the coordinator can request the wording change before merging.
2. **S-h resources:** the walk lacks a budget and resource envelope; route it to X3 with G-h.
3. **Alias expansions:** `store.restored` is reused for two different restored stores, and `sl.scoring.B` has no expansion.
4. **Recordable minor items (no repair needed):**
   - FND-S3-015's "path 11 (S-k)" is loose.
   - "G-001"-style labels in the new rows' rationales should read "G-a…".
   - The e9 floor-exception wording should cite the missing *passed* provenance check.
   - REQ-ARCH-820 should keep E4's "by default".
   - F9 should cite `T1:728`, and `E4:218` should be cited for the judge case.

All X3, X4, X5 and O1 duties, OBS-S7-004 and the proposed OBS-X2-001 stay open. Nothing in this design-only return shows runtime or public behaviour.
