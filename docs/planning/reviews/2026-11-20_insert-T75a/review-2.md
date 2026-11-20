REVIEW REVISE: 2 blocking and 2 advisory findings. Each fix is a one-line text edit. All four SHA256s matched, and so did the START's.

**Applied as ruling 1 says.** All 11 review-1 findings and the S4 answer are in: Load :29; :86; stop rule :109; :143 and :209; S4 :90; S7 :91; AC1 :176; AC2 :182; :133; AC5 :205; D-T75a-1's `why` :225; D-T75a-2 :231–238 with the ruling's cell; carrier :292; budget 750 at :10 and :300; SD-179 :285; and every edit in ledger-lines §2 to §5. Ruling 2 needs no further port wording, and the stop rule still makes sense.

**Blocking**
1. **D-T75a-1's trigger still sends S4 to T87** (draft :226). This contradicts the S4 routing to REC.2. Change "(re-confirm from the registry which ticket states the verdict kind, and S4's source if it is another part's)" to "(re-confirm from the registry which ticket states the verdict kind)".
2. **D-T75a-2's proxy says S4 is empty, but AC1 lists it** (draft :237 against :90 and :176). Change "proxy now: AC1's empty S4 record" to "proxy now: AC1's S4 record, each settled effect by tool and effect class, with no path and no exit code".
   - Optionally, at :236, change "a settled write and a shell exec fill the `modified:` and `ran:` lines" to "a settled write, a settled read and a shell exec fill the `modified:`, `read:` and `ran:` lines (K2:910)".

**Advisory**
3. **Amendment-note dates.** The ledger-lines header (:3) stamps both `<date>`s in §4 and §5 as `%F`. Precedent stamps "line of …" with the Plan extensions line's own time, e.g. `066_T65__kernel-loop-control.md:95` and `058_T57__approval-stage-a.md:93`, "line of 2026-11-18T23:27:36Z". Change the header to read: "`date -u +%F` in the PHASE LOG line and in each note's `Amended <date>`; each note's 'line of <date>' takes the Plan extensions line's `%FT%TZ` stamp".
4. **"Another package" is ambiguous** (AC5 :205; deliverable 4 :133). S1 ignores non-`@heniochos` imports (`standalone.mjs:132–135`), and test code already imports `node:` built-ins (`support.ts:8–10`). After "fixtures inside `test/`" at :133, add ", and `node:` built-ins". At :205, change "or another package" to "or a package other than those three (`node:` built-ins allowed)".

**Checked and holding**
- **Split.** Nothing is orphaned or claimed by both. T75 AC9's export goes to AC5, and deliverable 6 is narrowed by the T75 note.
- **K2 lines and fact kinds.** §5.2 at :903–919 and §5.4 at :933–976 (C1 to C8, R1, F1, F2, X at :957–968) are correct.
  - The registry and sources agree: `ledger.input.*` is `[1]`, `verify.*` is "unknown", intended carries `tool` and `delivery`, and both events carry `correlationId`.
  - The `pin` purpose is in `sources/context.ts:71`, and T52's fold reads it (`transcript.ts:208`).
- **Exports for T76 and T116.** `foldLineage`, `checkPrefixStability`, `readRequest`, `assemble` and `HANDLE_TABLE` are in `api/index.api.json`. S1's directory is the kit's own (`standalone.mjs:275`), so a cases module in `test/` is allowed. The T76 note's K2-C sentence settles T76's Load-and-AC conflict.
- **Size.** About 720 to 800 raw, about 1,010 to 1,120 with the margin, against 750 × 1.75 ≈ 1,312: credible. At 65% over plan the top end reaches about 1,320, so it is tight. The START's 650 and 1,140 predate ruling 1.
- **Form.** Every AC is tagged with its layer, and the phase-gate AC is at :254.
- **Records.** The chain row matches T64a's form. The PHASE LOG line is 1,185 B when filled; the checker reads only its head token.
- **check-build-memory.** On the 119bab7 archive: 0 violations, 13 warnings. With the contract added: 1 violation, "076a_T75a… has no row in the manifest chain table" (expected until the row lands), and the same 13 warnings.

**For the operator only:** none.

**Writes:** one scratch copy (scratchpad `cbm.Otr89W`, with TMPDIR and `--json` pointed inside it), deleted afterwards. The harness also saved one long Read output under this session's `tool-results` directory.