# O4r1 — independent acceptance of the readiness repair; readiness READY

Recorded: 2026-11-11T09:59:21Z. The coordinator accepts **O4r1**, the repair unit added after O4's NOT READY verdict. Its acceptance review re-ran checklist items 4, 5, 8 and 9 on the repaired state, and all four now pass. With O4's other seven items already passing, **the readiness verdict is READY** for O5.

**Review chain** (same fresh read-only reviewer, `a57430f11c31a06a1`; explicit opus/xhigh; held and verified; all 230 assistant entries `claude-opus-5-5` at `xhigh`; Bash and Read only; it wrote nothing):
- **First review: 3 PASS / 0 PARTIAL / 3 FAIL — accept NO, READY NO.** All three fails came from one glossary-lint edit, R072. A negative snippet offset gave it an empty replacement, which deleted the §3.4.1 LV-04 item and garbled the sentence before it. Everything else passed on independent re-derivation.
- **Coordinator ruling.** The unit was not yet accepted and no research claim was contradicted, so the same worker corrected the edit before acceptance and added an independent per-entry scope diff. This follows the earlier pre-acceptance correction precedent.
- **Confirmation: 5 PASS / 0 PARTIAL / 0 FAIL — accept YES, READY YES.**

Both reports are saved byte-exact and reproduced below:
- `O4r1-acceptance-review-verbatim-2026-11-11.md`, SHA256 `7cc8b8978e8360fbf21119588a1b75e4f473fd225d2e7b7f1a37e6291840c8af`;
- `O4r1-confirmation-review-verbatim-2026-11-11.md`, SHA256 `ee6287dbf23e41f8587e77cf55a7e03b6fc905f55da19eb444febc2aeaab58ae`.

**The worker.** `ac7a74fe500d43405`: 382 model entries, all `claude-opus-5-5` at `xhigh`. One harness-inserted usage-limit error entry is not a model turn. The account's weekly limit interrupted the worker mid-Phase A, before any spec write, and the same context was resumed from its recorded state.

**Target.**
- Spec `0bc8bee0e99b66b96c7e74c163a41f8ec77222a7cb03102b2239118aed071f7b`.
- `package-graph.csv` `3af339234c371a57baf2c8fed6082bbaaccfa72234240f58355317864383fdab`.
- Manifest `1133777985ea27529791c41cd5a92b040d2ee480b0809f551318262edd769f49` (88 files).
- 89 recorded revisions. Ids stay at 2,333 and C0 at 953; 29 rows are revised.

**Results.**
- **The package graph.** scheduler, fleet and shared-state move to C1, and the trace-otel and engine-client satellites are added. The graph has 57 packages, is acyclic and has 0 upward edges. The tier DAG is acyclic over every edge set.
- **The register-closure sweep.** It covers 188 stale rows and 10 routed rows. Findings: accept 179, adapt 6, defer 3 (O5 2, O6 1). Obligations: 9 open with real owners, 1 satisfied. The simulated merge leaves only OBS-007, the recorded digest-prefix exception, routed to O5.
- **The contradiction-ruling sweep.** All 70 rulings (48 CR, 22 SR) in 85 checks: 80 hold and 5 residues are fixed as text.
- **Other fixes.**
  - Counts, the glossary lint (0 open, 10 baselined with reasons), the anchor lists, the pi row and two unresolved citations are all fixed.
  - LV-11 now checks prefixes of the term-list digest only.
  - The B.4 purge item lists the three pre-Q-60 locations.

**Merged exactly once** (after csvcheck 0 and landcheck 0):
- findings +188, obligations +10, resource-log +1;
- requirement-map +25 (4 proposal rows were identical to their register rows and were skipped as no-ops);
- OUTLINE_TRACE: the units column was refreshed for 15 OLs, adding units only, with no status or anchor change.

**Carried to O5:**
- OBS-007, the local-input check (FND-O4-014; report item 9);
- the publication-time purge decision;
- O1-Q1 and O2-Q4;
- FND-A2-002 (a landscape addendum choice);
- the B.4 rows and Q-23.

## First acceptance review (verbatim)

O4r1-ACCEPTANCE-REVIEW
PASS 3 / PARTIAL 0 / FAIL 3 (checks 1–6). All three FAILs come from one defective edit, R072. Overall: accept NO, READY NO.

**Stamps.** Start 2026-11-11T09:28:30Z, end 2026-11-11T09:43:10Z. HEAD is 4358c4a. The binding prompt, dispatch prompt, both bases, the frozen spec, the graph and the manifest all match the prompt's SHA256 values. The tree is unchanged.

## Verdicts

**1. Scope and replay: FAIL.**
- **Replay.** I parsed the record myself: 89 entries (83 spec, 6 graph). Each old text occurs once in its base and once when applied, with 0 overlaps. Replaying onto 62ba6ef gives the frozen spec and graph byte for byte.
- **Ids.** Body, Appendix A and the map each hold 2,333 ids. Tiers are C0 953, C1 1,043, C2 270, C3 27 and spec 40, as before.
- **Revised marks.** 29 rows changed, and all 29 are marked revised in the body and in Appendix A. The 29 map proposals keep the header and every field except disposition, or acceptance_layer for REQ-DX-204. After a simulated merge the map agrees with Appendix A on tier, layer and disposition (0 mismatches).
- **The defect: R072 (L-line-911, FND-O4-005) deletes normative text.**
  - Its old text runs across a line break: `g.` + newline + `- **LV-04 OBS-S3-003 arms (FND-O2-066).** The arms use the 12 LV-01 cases × K = 3 × 2 arm`. Its new text is **empty**.
  - Frozen spec line 912 now reads "…each names its findins (72 runs), not 20 tasks × K3. That meets the obligation's minimum of 5 tasks…".
  - So the §3.4.1 LV-04 item is gone (it overrides `live-legs.csv`), and the intro sentence is corrupted ("finding." became "findins"). This is more than the banned form and breaks the dispatch rule "Do not touch contract text beyond the banned form".
  - **Cause.** In `work/O4r1/gen/edits.mjs` (LINT_LINES), `snip()` grows the snippet left past the line start, so `off = sn.s - st` goes negative and `nl.slice(off, …)` returns an empty string. The replay check cannot catch this, because it replays the record itself. The lint's "OPEN 0" hides it, because the hit text was deleted.
  - Every other entry's word diff shows only its stated change.

**2. Item 4 re-run: PASS.**
- **Parts.** 40 of 40 part sections have a "Standalone adoption" paragraph, a contract-anchor list and requirement rows.
- **New anchor lists.** The lists in §4.3, §8.2 and §9.5 hold 23 anchors. Each note line carries its id, and each row cites that line. They cover all 2, 13 and 6 rows, and add no requirement.
- **Graph.** 57 packages (C0 25, C1 27, C2 5) and 111 edges, with 0 unknown dependencies and 0 dependencies on a later tier (`@Cn` honoured). A Kahn order covers 57 of 57.
- **Tiers.** Every core tier agrees with §2.2's first slice. The one difference, identity, is the one §8.5 already declares. scheduler, fleet and shared-state are C1, matching CR-34 ("C1 local, C2 remote") and §3.9 round 2a.
- **Satellites.** No core part imports a satellite. `trace-otel` and `engine-client` agree with invariant 4 and X1:640. The 13 standalone-required core rows equal §2.3's set.

**3. Item 5 re-run: PASS.** I rebuilt the DAG with my own code: 95 nodes in every case, Kahn 95 of 95, 0 edges to a later tier and 0 inadmissible dependencies. So every extension depends only on C0 or earlier tiers.

| Edge set | Frozen edges | Base edges |
|---|---|---|
| Hand-kept list | 207 | 207 |
| Package graph, package-tier floor | 195 | 188 |
| Package graph, full edge set | 196 | 194 |
| Union, full edge set | 265 | 263 |
| Union, package-tier floor | 265 (mine) / 264 (worker) | 258 (mine) / 257 (O4) |

The union-floor difference is definitional: I take an edge's earliest tier across both sets, while O4 took the package-graph tier. Both readings are acyclic.

**4. Item 8 re-run: FAIL.** Sub-items (a) to (g) each pass, but item 8 ("no unresolved accept/adapt finding") fails on R072. FND-O2-066 is an `accept` whose landing (Appendix E: "§3.4.1 LV-04 item") no longer exists.
- **(a) Stale rows.** I re-implemented the strict rule from report §8, with O4 done and later owners O5, O6, a build round or the operator.
  - Before the merge: 190 rows, which are the 188 rows of `stale-register-rows.csv` plus FND-A1-008 and OBS-007.
  - After the simulated merge: 1 row, OBS-007, the recorded exception. The result is the same if O4r1 is also counted as done.
- **(b) Prefixes.** All 198 superseding rows pass: claim and question are verbatim, and every other field is an exact prefix, with 0 violations.
  - Disposition changes: open→accept 178, open→adapt 5, open→defer 3, defer→adapt 1, defer→accept 1.
  - Status changes: OBS-A2-005 carried→satisfied; OBS-P2-001 and OBS-P10-004 carried→open. The revision record states the carried→open change, but not by id.
- **(c) Closures.**
  - Accept: I sampled 36 of the 179 (every fifth row) plus the six O4r1-routed rows. I read each anchor, and every one carries its row's content.
  - Adapt: all 6 hold (FND-A4-003, P3-012, P4-011, H1-010, K2-013, E2-015), checked against Q-28, Appendix H.1, CR-24, CR-48 and the cited requirement rows.
- **(d) Deferrals.** All 3 deferrals (FND-A2-002 and FND-O4-014 to O5, FND-O4-005 to O6) and all 9 open obligations (to O6 or build rounds 1–3) name a real later owner and a time. The done-unit tokens in their active clauses are references, not assignments.
- **(e) Satisfied obligation.** OBS-A2-005's required evidence is met: the front matter records a delta-check run from 14:48:47Z to 14:52:19Z with all 205 rows dispositioned (191 + 4 + 10).
- **(f) Ruling sweep.** 85 rows cover 70 rulings (48 CR, 22 SR), with 80 holds and 5 residues.
  - All 5 residue fixes are confirmed: CR-34, CR-46, CR-48, SR-19 and SR-22. I also re-checked SR-22 across all C0 and spec rows.
  - I checked 16 holds at their locators: CR-03, -07, -10, -13, -16, -22, -24, -25, -27, -33, -36, -42, -44, SR-04, -14 and -18.
- **(g) Links and citations.** My own resolver finds 4,372 relative links with 0 broken, and 6,520 REQ citations with 0 unresolved. REQ-KRN-559 and -599 are gone, and K2:1375 supports the new wording.

**5. Item 9 re-run: PASS.**
- **Digest prefixes.** I probed 81 digests from the A1 record's local-only sections (first 8 hex, held in memory) against 61 files O4r1 wrote: 10 outputs, 48 WIP files, 2 dry copies and the manifest. There are 0 hits.
- **Term-list prefix in tracked files.** By location only, it appears exactly at DECISIONS.md:199, observation-obligations.csv:25, the A1 note:81 and the A1 hash record:41. These are B.4's three locations plus line 41.
- **REQ-ARCH-1504 and LV-11.** Both now check 8+ hex prefixes of the term-list digest only.
- **Local-only support.** The spec cites no `local-only-docs/` source, and O4r1 adds no such citation.

**6. Other routed fixes: FAIL (FND-O4-005 only).**
- **FND-O4-005.** The lint is "clean" only because R072 deleted the line-911 text. The 10 baseline entries are present verbatim, and their reasons hold (CR-13 and S2 senses, vendor and citing uses, the I1 heading quote).
- **The rest pass:**
  - FND-O4-003, -007, -010 and -014 are fixed as above.
  - FND-O4-004: §0.2's 87 reserved-id blocks and 46 section counts both show 0 mismatches. R-01 now reads 953, §3.9 1,043 and 270, and nine repair notes.
  - FND-O4-009: only additions, each backed by units.json, with no status or anchor change, and every repair unit's OLs are covered.
- **csvcheck** exits 0 (188 / 10 / 1 rows). **landcheck** reports 0 hits, but this is vacuous because O4r1 adds no new ids.

**7. Overall.** Accept NO, READY NO.
- Items 4, 5 and 9 pass. Item 8 fails on R072 alone.
- **Repair.** Replace R072 with an in-line edit that keeps base line 910 intact, or revert it and baseline the line. Then re-run the replay, lint and counts.
- **Statements to correct with it:**
  - R002's delta note says "six lines" were fixed;
  - FND-O4-005's superseding landing says "26 rows and six lines";
  - the frozen return says "6 lines fixed".
- With that one fix, everything else I checked passes, and READY would follow.
- **Minor (not blocking):**
  - The return's "links 4,391" disagrees with its own checks file (4,372).
  - The record says the register allows only open or satisfied, but the registers README also allows carried and moot. It is csvcheck that limits proposals to open or satisfied.
  - FND-O4-009 is accepted, though its claim also covers over-listed units. That matches the dispatch's scope.

## Conduct
- **Writes.** None. I computed everything in memory with `node -e`, used no heredocs and no write tools, and ran no state-changing git.
  - One dry run piped its output to `/dev/null`, which creates no file.
  - Two `echo` commands failed under zsh, with no effect.
- **Scripts read, not run.** O4's `m8-registers.mjs`, `m5-dag.mjs` and `lib.mjs` (to learn the rule), and parts of O4r1's `edits.mjs` and `lint.mjs` (to diagnose R072).
- **Scripts run.** Only csvcheck and landcheck, each read first along with its helper `csv.mjs`. I ran no sweeps, term grep, hash tool, plan.mjs, check-citations, generator or merge.mjs.
- **Off-limits material.**
  - I never opened `.env` or `local-only-docs/`.
  - I read the A1 hash record with hex and digits masked, and printed no local-only digest, prefix or byte length.
  - One tool output showed two tracked A1 §1.3 lines that carry 7-character git pins of prior-program checkouts. These are already tracked, below the 8-hex threshold, and not reproduced here.
- **Tools.** No network, agents, web tools or transcripts.

## Confirmation review (verbatim)

O4r1-CONFIRMATION-REVIEW
PASS 5 / PARTIAL 0 / FAIL 0 (items 1–5). Overall: accept YES, READY YES.

**Stamps.** Start 2026-11-11T09:55:13Z, end 2026-11-11T09:57:52Z. HEAD is 3d1503d. The binding prompt still matches its hash (16d2f85c…). The new spec (0bc8bee0…), the unchanged graph (3af33923…) and the manifest (11337779…) match your values. All 88 manifest entries re-hash equal on both digest and size. The tree holds only the expected 11 changes.

## Verdicts

**1. Replay: PASS.**
- I parsed the new record in memory: 89 entries (83 spec, 6 graph), each with a Scope line.
- Every old text occurs once in its base and once when applied. There are 0 overlaps and no empty replacement.
- Replaying onto the 62ba6ef bases reproduces the new spec and the graph byte for byte.

**2. Scope: PASS.**
- My own word diffs show every entry changing only what its Scope line allows.
  - The 26 row edits change only the banned form plus their revised marks.
  - The other entries are insertions, or remove only the named tokens or CSV cells.
- **R072** now lies wholly inside base line 911 and contains no line break. It changes only "arms" to "cells", three times.
- Applying the glossary mapping to its old text gives its new text exactly, and the same holds for the other five non-row lines.
- Base line 910 is intact, and line 911 equals the base with only those three words changed.

**3. Restoration: PASS.**
- The new spec's line 912 again ends "…each names its finding." Line 913 is the item "**LV-04 OBS-S3-003 cells (FND-O2-066).** The cells use the 12 LV-01 cases × K = 3 × 2 cells (72 runs), …", under the §3.4.1 heading.
- Appendix E's FND-O2-066 row lands at "§3.4.1 LV-04 item", which now resolves.

**4. Nothing else changed: PASS.** I diffed the new spec against the first freeze, using `work/O4r1/first-freeze-spec.md` after confirming it hashes to the first-freeze value (9da7682d…).
- **Spec.** Only two places differ:
  - Line 6, the delta note: "six lines" became "in six non-row lines, each edited in place within its line (one each in §3.4, §3.4.1, §8.1, §9.1, §11.2 and §13.5)". I confirmed those six sections from the edited lines.
  - Lines 912–913, the restored item.
- **Register proposals.**
  - All 198 rows still keep every field as an exact prefix, with 0 violations.
  - Value changes are identical to my first review: 178 open→accept, 5 open→adapt, 3 open→defer, 1 defer→adapt, 1 defer→accept, 1 carried→satisfied, 2 carried→open.
  - FND-O4-005's appended landing text now states the six in-place lines and records the corrected first-freeze edit.
  - The resource row now reads 43.42 minutes.
- **Record.**
  - It gains the correction paragraphs (lines 16 and 1864).
  - Its closing now names OBS-P2-001 and OBS-P10-004 as the carried→open rows, and says the README allows open, satisfied, carried and moot while csvcheck accepts only open or satisfied in proposals.
  - This resolves my earlier minor notes.

**5. Items 4, 5, 8 and 9 and the register tools: PASS.**
- **Item 4.** 40 of 40 parts have an adoption paragraph and an anchor list. The graph has 57 packages and 111 edges, with 0 problems, and is acyclic. Tiers are unchanged from my first review, which confirmed them against §2.2, CR-34 and §3.9.
- **Item 5.** Re-run from scratch: 95 nodes in every case, all acyclic, with 0 upward and 0 inadmissible edges.

| Edge set | Edges |
|---|---|
| Hand-kept list | 207 |
| Package graph, package-tier floor | 195 |
| Package graph, full edge set | 196 |
| Union, full edge set | 265 |
| Union, package-tier floor | 265 by my reading (the worker's 264 is O4's reading; both acyclic) |

- **Item 8.**
  - Ids are 2,333 in both body and Appendix A; tiers are 953 / 1,043 / 270 / 27 / 40.
  - 4,372 relative links with 0 broken, and 6,520 REQ citations with 0 unresolved.
  - The FND-O2-066 fold is restored.
  - The only "arm" or "artefact" left before Appendix A is the baselined I1-B heading quote.
  - My strict-rule merge simulation gives 190 rows before and 1 after, OBS-007. The result is the same with O4r1 also counted as done.
  - My first review's other item 8 checks (closures, deferrals, OBS-A2-005, ruling sweep) cover content that is unchanged here.
- **Item 9.** 81 local-only digest prefixes scanned over all 71 files O4r1 wrote: 0 hits. The term-list prefix appears only at DECISIONS.md:199, observation-obligations.csv:25, the A1 hash record:41 and the A1 note:81. These are B.4's three locations plus the exempt line.
- **Tools.** csvcheck exits 0 (188 / 10 / 1 rows). landcheck reports 0 hits, which is vacuous because O4r1 adds no new ids.

## Conduct
- **Writes.** None. I computed everything in memory with `node -e`: no redirects, heredocs or write tools, and no state-changing git.
- **Commands.** Only read-only `git -c gc.auto=0`, csvcheck and landcheck. I ran none of the worker's scripts, no sweeps, no term grep and no hash tool.
- **Files read.** I read `first-freeze-spec.md` only after verifying its hash.
- **Off-limits material.** I never opened `.env` or `local-only-docs/`, and printed no digest, prefix or byte length of a local-only file.
- **Tools.** No network, agents, web tools or transcripts.

## Overall
- **Accept YES.** The R072 defect is corrected in place, and the only other changes are the corrected statements.
- **READY YES.** Checklist items 4, 5, 8 and 9 now pass. The qualifications carried to O5 are unchanged: OBS-007 (FND-O4-014 and report item 9), the purge decision, O1-Q1 and O2-Q4.
