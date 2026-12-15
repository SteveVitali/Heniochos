DRAFT-READY FIX.12

Rev-2 is in `/Users/stevenvitali/Heniochos/docs/planning/work/BUILD/inserts/FIX.12-rev-2/`. The frozen originals in `FIX.12/` still match their first-draft hashes.
- `101f_FIX.12__holder-start-time-probe.md`: 41f74685c56f04ac7a1f8e19789a738602f7429098dc8353545f58587ee3cc43
- `ledger-lines.md`: 001686628ba03ca27c1b9d0047c1911d3b915b08830bd95a07892096564a1fb9
- `notes.md`: 53639ed406936c4fade0cc5f2d4eacd5d246fa8505573f61cd95ae959a74323f

**Replacements:** all 59 from review 1 applied in order (1–38 contract, 39–56 ledger lines, 57–59 notes). Each old string occurred exactly once; none failed. Both coordinator files' hashes matched (ruling 1 f9e36e16…, review 1 704b5937…).

**Point 3 edits (the Linux reader dropped):**
- **Contract:**
  - **Goal and fix-in-one-line:** only macOS reads another process's start; every other platform answers as today; this process's own start comes from `performance.timeOrigin`, with today's formula only when that is not finite.
  - **Deliverables 1–3:** with no reader the probe is today's probe; the darwin reader is the only one; one `lstart` parser; no `/proc` read anywhere; README wording now names macOS.
  - **Out of scope:** "every platform but macOS", left to REC.2.
  - **Test cases:** AC1 row o removed. AC2's start leg now tests the time origin (reader never called). AC3 is the `lstart` parser alone. AC4 now covers `linux`, `win32` and `freebsd` answering as today. AC5 runs on darwin only, skipped elsewhere with the reason in the skip; AC5 e stays.
  - **Mutants:** M9 (the whole-second rule) removed and old M10 became M9; "M1 to M9" and the invariants follow.
  - **ADR-405 decisions:** 1, 2, 3 (residual restated for macOS and the formula fallback), 4, 6, 7, and 9 (now names pid reuse on every platform but macOS, left to REC.2, and why).
  - **Elsewhere:** design points 2–4 (plus one sentence on worker threads, which I added), REQ-RUN-331 and REQ-RUN-330 wording, AC9 and the records note (the D-T25-1 note is now ruled in), ADR consumers, review points shown as ruled, Load lists review 1 and ruling 1, size and checkpoint.
- **Ledger lines:** the §1 row (nine mutants, macOS only), the §2 Plan line (also cites ruling 1), §3 PHASE LOG, §5.1 CLOSED line, §6 (D-T25-1 note in the "OPEN — <day> FIX.12 (ADR-405):" form) and §7 (T103 and T106 now name macOS). The new REC.2 note for `145_REC.2__spec-reconciliation.md` names decision 7's unbounded reads and pid reuse off macOS (point 4).
- **Notes:** header; §2.2, 2.3 (`pid_max` removed), 2.4 (no-reader row added), 2.5, 2.7, 2.8, 2.9; §3; §5; §6 recomputed; §7 rev-2 run; §8 as ruled. Text that described the dropped reader's workings is gone.

**New size:** 271 raw (source 114, cases 157): about 921 at 3.4 times and 786 at 2.9. The measured rates give 488 to 813.
- **Checkpoint:** 178 raw, about 605 at 3.4.
- **Stop past:** about 690 (1,050 × 605 / 921), which catches a rate above about 3.9.
- **Named cut:** AC5 e plus AC3's edge rows, about 13 raw (about 44 at 3.4).

**Checks (point 7):** no text still describes a Linux reader, `/proc`, `btime`, the whole-second rule, row o or the old M9. Every reference to AC1–AC9, AC1 a–n, AC5 a–e, M1–M9, decisions, design points, notes sections and ledger-lines sections resolves.

**Validator:** ran once on a fresh 837a7dd8 archive copy, row directly after FIX.8's `101f`, `<base>` 837a7dd8, `<chainTip>` stevenvitali/heniochos-spec1-t100e, `<date>` 2026-12-15T17:17:33Z, "1 round".
- Exit 0, no violations, 143 warnings.
- All 141 accepted lines are present. The two new lines are the expected ones: FIX.12's reqindex (REQ-RUN-331 → 'T25') and nextTicket 'FIX.12' not the lowest ('FIX.8').
- The copy and the scratch directory were deleted (`test ! -e` passed).

**PHASE LOG line:** 1,763 bytes raw, 1,793 filled (1,794 with "2 rounds"), under 2 KiB.

**Left as is:** the Goal's "directly after FIX.8 and before FIX.9" reads correctly as landing order, so I did not change it.

harness: claude-code/claude-opus-5-5/xhigh