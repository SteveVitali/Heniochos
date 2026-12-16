DRAFT-READY FIX.14
Files are in docs/planning/work/BUILD/inserts/FIX.14/ (the coordinator's working directory):
- `101l_FIX.14__g0-case-swap.md`, SHA256 ccd8df865110a3d422edb47c0f831496a732207286234b41eb715b5c7c17d5c0
- `ledger-lines.md`, SHA256 33956e7bb4ccc45c8e5f7b32b8e3cc487869c656f21923d7fc5b47bbed196c81
- `notes.md`, SHA256 ec24c00c623a4f4ffefe5c5a9e57f9491f26f547e16a9ecebd35b79826fb9b58

Pin places (notes §1):
- **Code:** `GATE_CASES` at `preregistration.ts:27–32` is the only code pin; it becomes ts-01, ts-07, ts-06. `dry-run.ts` LV-01 `STEPS` follows it with no edit.
- **Statement:** `LIVE_ONLY_AT_G1` drops "and in the dry runs (T100e)", which was never true of an unobserved arm.
- **Fourth designed reading:** `DESIGNED` gains `ts-06-zero-assertions` → `evidence_incomplete`.
- **Kept script:** `COMMAND` and the writer use `T100B_PREREG_DIR`. New `datedRecord`/`writeDatedRecord` write create-exclusive (`wx`).
- **Later contracts:** T101 and GATE-G1 take notes at the close. HUMAN-H3 and T102 take none.

Record amendment: one new file `docs/build/reports/T100b-g0-preregistration-<stamp>.json`.
- `COMMAND` writes it after the code changes and before the change commit. The stamp comes from that run's `date -u`, never typed.
- T100b's record stays byte-identical. ADR-396's latest-accepted rule supersedes it.
- History rule: the history check gives `reports/*.json` no class, so only ADR-395 decision 10 and BM-TEST-01 forbid a rewrite. That is why the writer is create-exclusive and AC3 checks the diff. The principal stays `host-identity-owner`.

What the cases observe at G0:
- **ts-01:** G0-01t (EVAL-527, KRN-628), plus REQ-EVAL-117's declared-artifacts boundary (instrument files written over the subject's copy).
- **ts-07:** KRN-421.
- **ts-06:** REQ-ARCH-820's zero-assertion arm. The reading is `evidence_incomplete` K6, instrument cause, never a zero score. It is handled `block` in the loop, so there is no repair round.
- **Clear-before-command order:** every scoring run of the three still observes it.
- **What ts-05 observed:**
  - REQ-EVAL-117's boundary against its planted stale result now moves to G1 only (T121) and is held at fixture level at G0.
  - REQ-EVAL-304's clear-before-command order stays observed at G0 by every scoring run of the three.
  - The removal arm stays at neither gate, as before.
- **Spine:** no row moves; 178/118/114 holds.

Runs and money: still 9 runs at USD 0.42 / 2.70. ts-06's runs are full runs under the 0.30 ceiling, counted like any run and never re-run for a designed not-scorable verdict.

Tests:
- **Own commit first** (pass at base and after): `preregister.test.ts:42–48`, `claim-report.test.ts:237–241`, `dry-run-scan.test.ts:41` and :123–127.
- **Changed with the decision:** `preregistration.test.ts:39`, :86–94, :128 and `evidence.test.ts:248–259`.
- **Wording only:** titles and :116.
- **Unchanged and still passing:** admission, jobs, regenerate-claims, case-set, manifest, nft-read, dry-run, driver, net-grant, public-import.
- **Mutants M1–M8:** each has a failing case.

Beside FIX.13: FIX.14 edits none of FIX.13's files. The only shared file is `dry-run-scan.test.ts`, which FIX.14 converts after FIX.13 lands.

Size: 161 raw lines, about 547 at 3.4× and 467 at 2.9× (380–470 at measured rates).
- Checkpoint after the conversions, test support and kept script with its record: 122 raw, about 415.
- Stop past about 797.
- Named cut: AC3's T100b-record assertions.

Points for you to rule on:
1. **`DESIGNED`'s fourth entry.** §3.4.1 names only two designed cells, but ADR-397's own consequence anticipates a fourth. The alternative is to record ts-06 as a predicate verdict in T101 instead.
2. **The statement fix makes T100b's record refused.** Under the current derivation it fails at `unobserved`. That is harmless, since it is superseded and unchanged.
3. **START misattributes the removal-arm finding.** It calls it T100a's; it was added at T100b's close (`T100b.md` R5). It takes a note, not a CLOSED line.
4. **I left the claim report's cite rule alone.** It also cites the removal finding on ts-05's planted-file arm.
5. **Please confirm the three conversions count as BM-TEST-01 pins.**
6. **I added a `<record>` placeholder** in `ledger-lines.md`, filled at the close.
7. **No D-T91-1 note.** The T101 note says its zero-assertion clause becomes observable.

Validator: one tree-mode run on a fresh archive of 2f4057c0 with every insert line placed: no violations, 147 warnings. That is the 146 accepted warnings plus the expected `nextTicket` line, and none falls on FIX.14. The copy and the scratch directory are deleted.

PHASE LOG line: 1,492 bytes with placeholders, 1,524 filled.

harness: claude-code/claude-opus-5-5/xhigh