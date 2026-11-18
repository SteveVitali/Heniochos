FX3-REVIEW
Tally: 12 of 12 items RESOLVED. 6 of 6 extra edits confirmed (3 named edits, 3 manifest consistency edits). Coordinator's T25 edit confirmed. Scope clean. 0 regressions, 0 defects, 3 non-blocking observations. Started 2026-11-12T03:36:01Z, ended 2026-11-12T03:49:00Z.

**Pins and provenance**
- **Pins.** The prompt's SHA256 and all seven START pins match on disk, and so does the leg table `ea53258f…`.
- **Changed files.** 71 of 151 files in `docs/tickets/` changed: 70 contracts and the manifest.
  - Each changed file's before-hash equals its `FX3/orig/` copy.
  - Each current file equals FX3's after-hash, except T25.
  - T25 equals the coordinator's `repin-hashes.txt` last line (15355c75 → 460495d3).
- **The other 80 files** in `docs/tickets/` are byte-identical to `orig/`.
- **Outside `docs/tickets/`.** Since FX3 started, only `coord/fix-t25.py`, `coord/repin-hashes.txt`, `FX3-return.md` and this prompt changed.
  - LEDGER is unchanged (875024b4).
  - FX2's `gen_manifest.py` (666e51c7) and `manifest.src.md` (fae82093) are unchanged.
  - T71 is unchanged.

**Per-item verdicts**

| # | Verdict | Where |
|---|---|---|
| 1 | RESOLVED | T10 new AC2a: the clause is tested by T34 (AC2), and a `DEFERRALS.md` row is owed to T34. T34 AC2 names and links REQ-ARCH-212's exact-arithmetic clause and closes that row. REQ-ARCH-212 stays stamped only by T10. |
| 2 | RESOLVED | T27: deliverable 3, AC5, owned line and both Notes bullets. T60: deliverable 2, AC2 (a spy plus a census), consumed line and Notes. Both match SD-201's revision-5 text (owner T27, consumer T60). T60 has T27 in its dependency closure. |
| 3 | RESOLVED | T22 deliverable 3 and AC6: the exception is SD-201, built by T27, and T22 does not test the refusal. Apart from these, T22 only gained its item 10 and 11 edits. T22 does not consume SD-201, matching the CSV. |
| 4 | RESOLVED | T37 Load and Out of scope: the derivation goes to T9 (SD-032), the input and exclusion rule to T28 (SD-067). T39 and T54 Load: the same split. T41 Load: SD-067 re-described only, with no SD-032 added. No stale "class and mode vocabulary" or "key derivation: T28" text remains in any contract. |
| 5 | RESOLVED | T25 Out of scope: the local process-group `ComputeFence` is T61's (SD-097), and T46 keeps only the seam or fake. |
| 6 | RESOLVED | T30 AC6 uses T24's `verify` over the chain (SD-059). See observation O2. |
| 7 | RESOLVED | T83 deliverable 2, AC2 (the call-order spy includes the parked-run cancel), the owned line (matches the SD-124 CSV text) and a new Notes bullet. All agree with spec lines 1215, 1625 and 2564 as I read them. T71 is untouched. |
| 8 | RESOLVED | T37 AC5a adds the not-stricter-on-a-safety-point clause and cites REQ-POS-505, REQ-RUN-315 and R3:631 without restating them. R3:631 is the `surface` line, and its claim holds. |
| 9 | RESOLVED | T46 AC7 now reads "LV-14's (T120, a round-1b skeleton), recorded in this contract's AC10". AC10 does record LV-14 for the Windows refusal under T120. |
| 10 | RESOLVED | 45 ACs in 43 contracts (T1–T99), found independently by script, each with exactly the ruling's sentence and the `fixture-verified` tag kept. Removing the sentence restores each AC byte for byte. I derived each condition's leg tickets from its gates in the leg table, and all 45 named sets match; the only extra is T51's T116 (O1). The T100–T107 leg tickets are unchanged. The five "Amendment 1 (A-xx)" content ACs (T15 AC5, T42 AC3, T47 AC4, T64 AC9 and AC11) are correctly excluded. |
| 11 | RESOLVED | 44 contracts: 15 of the first form and 29 of the second. No old label remains on the 134431b2 pin; the 66 unlabelled pins and the package-graph labels are untouched. |
| 12 | RESOLVED | The generator copy is re-pinned to revision 5, and FX2's original is untouched. The revision-5 bullet sits inside "Contract-review dispositions (2026-11-12)", with the three confirmation-report hashes verified. The manifest diff equals the source diff plus real file hashes. I read FX3's `check_manifest.py` in full (reads only), ran it: 45/45 PASS. |

**Edits FX3 asked to confirm: all confirmed**
- **SD-201 in T27's AC12 ADR list.** Required, because each owned decision is recorded in an ADR.
- **T27 (SD-201) in T60's Load.** Required, because Load names the earlier tickets whose decisions a ticket consumes.
- **REQ-PLAT-532 in T84 AC6.**
  - T84 stamps it in its own list, and `req-index.csv` gives it to T84 (`impl`).
  - Its leg is LV-06 HOST-06c at GATE-LIVE-1 only (leg table line 67; spec line 2567), which is T116, as AC6 now records.
- **The three manifest consistency edits.**
  - "201 decisions", and the CSV has 201 rows.
  - The freeze bullet says the How-to-build hashes are revision 5's. Line 29 carries the revision-5 hashes, and the `checks.txt` hash db37555c matches the file.
  - The chain-table sentence moved into the revision-5 bullet, and no "revision 4's" claim remains.

**Coordinator's T25 edit: confirmed.** Out of scope now reads "Delivery primitives: T28. The idempotency-key derivation: T9 (SD-032)." The script asserts a single match and changed only that sentence.

**Scope.** For every file changed only by items 10 and 11, removing the sentence and reverting the label gives back its `orig/` copy exactly. I read the diffs of the 14 other files line by line (T10, T22, T25, T27, T30, T34, T37, T39, T41, T46, T54, T60, T83, T84). Every hunk is one of the items, the three named edits or the coordinator's T25 sentence.

**Regression checks over the 70 changed contracts and the manifest**
- **Headers.** Sequence, phase, kind, `Depends on`, live stage, size, `Run:` line and the fixed bullets equal revision 5's `tickets.csv` in 70 of 70. T1's "nothing" is its original form for no dependencies.
- **Stamps.** Equal to `req-index.csv` in 70 of 70.
- **Decisions.** Owned and consumed lines equal `shared-decisions.csv` in 70 of 70.
- **AC form.** Every AC has a class and a layer, and the universal phase-gate AC is last.
- **Links.** All 1,262 relative links and anchors in the changed files resolve at 134431b2.
- **Shingles.** 0 twelve-word hits against spec rows in the 127 added lines.
- **Secrets.** 0 secret-shaped tokens. The only long hex strings are SHA256 hashes, each checked against its named file.
- **Manifest.** The chain table equals `tickets.csv` (148 rows), and the index equals `req-index.csv` (2,333 rows in order).

**Observations (not FX3 defects; none blocks)**
- **O1 — T51 AC10 names T116, which T51's leg-closure AC9 does not.**
  - T116 is right as the GATE-LIVE-1 evidence leg for REQ-KRN-133's binding (leg table line 113).
  - AC9 records REQ-KRN-133 on LV-01 (T101; T121). Other binding rows follow the same pattern, for example T41's REQ-RUN-318 naming T103.
  - FX3 disclosed this.
  - Optional fix: add to AC9's REQ-KRN-133 entry "(evidenced by LV-10's INJ-10m, T105, at GATE-LIVE-0 and LV-06's compactions, T116, at GATE-LIVE-1)".
- **O2 — Plan level, pre-existing: T30 uses SD-059 without being listed as its consumer.**
  - T30 AC6 now calls T24's `verify` (SD-059), and its Load has named T24 since FX1a.
  - But revision 5 lists SD-059's consumers as T25, T71, T72 and T100, and T24 is not in T30's dependency closure (T30 depends on T26 and T29).
  - The linear chain puts T24 (seq 25) before T30 (seq 31), so nothing breaks. In a later revision, add T30 to SD-059's consumers and T24 to T30's dependencies.
- **O3 — Optional: some newly linked rows are not in Load lists.**
  - T34 links REQ-ARCH-212 only inside AC2.
  - T83 links REQ-ARCH-929 and REQ-RUN-406 only in Notes.
  - Both could be added to each contract's spec-row Load list.

**Conduct**
- **Read-only.** No files written. All computation was in memory with `python3 -I -S -B`.
- **Scripts.** I ran only FX3's `check_manifest.py`, after reading it in full. I did not run `check-build-memory.sh`, because it writes temporary files and a JSON report. I rely on FX3's recorded result for it: exit 0, with 1 warning from the coordinator's confirmation row. I ran no generator and no other check script.
- **Git.** `log`, `status --short` and `diff --stat`. The last two may refresh git's stat cache in `.git/index`; no content or refs changed.
- **Off limits.** I opened no `.env`, `local-only-docs/`, term list or transcript, and used no network, agents or web tools.

**Acceptable: YES**