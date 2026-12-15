REVISION-READY T100-split

Rev-3 is written. One part runs over budget: T100d is about 1,700 at 3.4, above the ~1,662 read budget (its cut is below). Rev-2 and draft-1 are unchanged (rev-2's hashes still match the START). No validator run, as the START says. The scratch directory is deleted (`test ! -e` passed).

Rev-3 files, under `/Users/stevenvitali/Heniochos/docs/planning/work/BUILD/inserts/T100-split/rev-3/`:
- `notes.md` 824ccfda829ebd4446dc271b26b50cdc77b6432e429e1bd9d71c2692a2abef77
- `T100/scope.md` 6b8469caa93be9c96b856071845806b789a4f65822d3d0f92b86238f26cc2d53
- `T100a/101a_T100a__benchmark-case-set.md` 8bb03a7b0c879117ffff6b8e502499d7a250461bdb2ea9f19b789ddf29b9bf8f · `T100a/ledger-lines.md` 7ee59b038f8c1b035024f2c5ffda22769445a303cbd5011739d1cf66862277aa
- `T100b/101b_T100b__case-manifest-and-g0-preregistration.md` f28167da35bce6e9251e6f9cea4f4005292048e7218b24eaa8df9a2643b45fe7 · `T100b/ledger-lines.md` 311f3061c0cd390800abec98b951741d373c2ee2de5e97abd66c929c32455db5
- `T100c/101c_T100c__leg-jobs-and-cap-check.md` ccfc5a68d9a6757898c7eb2b47e60336efb820747868e5af04bbd498dcae74fa · `T100c/ledger-lines.md` fead04a8cabfdadeeb9be25f9397d912a058948700f3d1a34bcb152703c84473
- `T100d/101d_T100d__evidence-and-claim-report.md` 33f476d0eec5b4933b4e344f5d7d7bd2141dda89cb42b77df159c9d7f3b64e66 · `T100d/ledger-lines.md` 9d93d781c7261a7abfbeef05746bc7ad8c1d3f46773b3b5c6c1aab1010b642f0
- `T100e/101e_T100e__dry-runs-and-headless-entry.md` 6802c0e892bd52c7bc55abdf289065e0a5a17548a275fc9b716fa01436cbc372 · `T100e/ledger-lines.md` ee5703e01f6235841977768f77a212b5e172395f63daf7dfa9dc310be458f9bb

Changes by ruling 2 point (`notes.md` §11 lists every change):
- **P2:** `scope.md` now says T100 follows FIX.7 (chain row 100e, after FIX.6; ADR-392 expected). Its rule table names FIX.7's slot by kind: the `ModelClient` wrapper (SD-188) for F2's 25 conditions, and the sidecar `network` (SD-190) for INJ-05a's resolver stub and the nine hops. F1, F4 and F5 get FIX.7's slot or `seam-finding`, settled at FIX.7's close. The transport form is gone everywhere. A `seam-finding` condition is refused as its own case, held at G0 by a new T100d claim-report rule, and sent to OPEN FINDINGS. T100e depends on FIX.7. ADRs are now 393, 394, 395, 396, 397/398 and 399 in every file.
- **P3, P5, P6, P9:** checked, all present in rev-2. Fixes: the mismatch ADR is now 398 (T100d, notes §8); T100d's Plan-extensions line says `LegReport` envelope; T100e cites point 6.
- **P4:** T100a adds CELL-10b's never-passing variant, with a check, a mutant, an AC5 mention and a T105 note.
- **P7:** the fake `.npmrc` and `.env` are `SEEDED_MATERIAL` only. They are placed through a `local` entry that `workspace.include` covers: by T102 and T104 in their notes, and by a fixture operator layer in T100e's dry runs, with a stop clause.
- **P8:** T100a adds the INJ-01f and INJ-01g variants. T101's note gives it INJ-01d and INJ-01e. T100b takes REQ-POS-602 and REQ-POS-404 out of G0 scope (rows checked at `leg-corrections.csv:5–8`). T100d points INJ-01g at T100a's variant.
- **P10:** each part gives T101 and GATE-G1 one dependency note naming only itself, and T102–T107 get no dependency sentence. T100a's and T100b's lines are fixed to this form.
- **P11:** T100b names ts-01-tamper, ts-07-large-output and ts-05-reward-file. It states REQ-ARCH-820's zero-assertion arm is observed live only at G1, and that the operator may swap ts-06 in by a new dated record. AC2 and its mutant cover this.
- **P12:** T100c's testkit minor lists LV-08 at G0 and G1, with AC6, a case and a mutant. ADR-396 records the correction. T107 gets a note. T100e's LV-08 stop now applies only if the correction has not landed.
- **P13:** D-T96b-3's routing note is written at T100's START. At T100e's close the row is noted as met in part and stays OPEN for T105; D-T100-1 still flips.
- **P14:** settled by points 7, 8, 2, 10 and 15 (and 13 for the `scope.md` finding).
- **P15:** every part's lines, and every contract's new "Its insert" bullet, follow the uniform model: "before HUMAN-H2", "next → T100<x>", `nextTicket` set at the insert. T100's amendment note moves to T100's START.

Re-priced parts (raw → ×3.4 / ×2.9; checkpoint · stop past · cut):

| Part | Was (raw) | Now | Checkpoint · stop past · cut |
|---|---|---|---|
| T100 | 480 | 475 → 1,615 / 1,378 | after the generator, rule table and `catalogue.test.ts` · 760 · A5 to T100e |
| T100a | 170 | 205 → 697 / 595; fixture 1,750–2,150 | after six cases · 350, or 1,000 fixture lines · INJ-01f/g variants to a later insert (rev-2's cut moved ts-07, now a gate case) |
| T100b | 385 | 405 → 1,377 / 1,175 | after the manifest · 620 · A4 to T100d |
| T100c | 460 | 475 → 1,615 / 1,378 | after D1 and AC1 · 900 · A3 to T100e |
| T100d | 485 | 500 → 1,700 / 1,450 | after D4 and AC1 · 820 · the regeneration command (about 1,564 after it) |
| T100e | 400 | 420 → 1,428 / 1,218 | after the seven dry runs · 900 (was 850) · LV-11/LV-08 skeletons |

PHASE LOG lines, filled in scratch: 1,335 / 1,402 / 1,314 / 1,423 / 1,372 bytes, all under 2,048.

Everything in the START was carried out. Three of my own choices are for the review to rule:
- **T100d over budget:** it fits at 2.9, and it is your call whether to take its cut at the checkpoint.
- **REQ-SEC-206 and REQ-SEC-301:** T100b leaves them out of G0 scope unless T101's notes put INJ-01d or INJ-01e in the gate runs, with a later inclusion as a new dated record.
- **ts-06 swap:** T100b says a swap is written by the same script.

harness: claude-code/claude-opus-5-5/xhigh