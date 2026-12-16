DRAFT-READY FIX.13

**Files** (in docs/planning/work/BUILD/inserts/FIX.13/):
- `101k_FIX.13__net-grant-run-end.md`, SHA256 eac96e971234cb3bc874fadc90c71b936de3b784c9b9d0c6ead1f037f8cf3325
- `ledger-lines.md`, SHA256 8d4d10c316e545813d1d2095f6dd6791130850f3c032737a8bf7a003551c5618
- `notes.md`, SHA256 2a02e040b04796495ffb008727cafe3b5f9ed3c647c71b595ecd8ded7c6b13a3

**The hung await: the probe's own wait, not a package.** Confidence is high, by reading only (nothing was run).
- T100's fixture backend uses testkit's record, which says the network is all-or-nothing (`brokerHop: "none"`, fakes.ts:468; driver.ts:110, :120).
- Authority's enforceability check refuses any `net.fetch` or `net.connect` grant on such a backend, `unenforceable_bound` (enforce.ts:188–198), giving `enforcement_unavailable`. This happens at admission, before the header (admit.ts:687–697).
- The kernel turns that into `sandbox.probe_none` (kernel.ts:803, table.ts:99) and records `ledger.run.refused` before the header (:1062, :1098–1101). `runs/start` answers success at that record (methods.ts:40).
- The probe waited only for completed or failed, the same check as dry-run.ts:258–260 (through `until`, composed-world.ts:465–474). So it waited until the test's time limit.
- This is not ADR-401 decision 7's silence. That refusal comes after the header and is never recorded; this one is recorded.

**The three questions:**
- **User layer:** not needed. The check covers grants from every layer (enforce.ts:95).
- **Network `none`:** not the trigger. That grant is checked against `denyAll`, which the record has (:178–187).
- **A bound preset:** takes a different, worse path. Authority admits it. The sandbox then refuses it `grant_unenforceable` when the placement is admitted, after the header (provider.ts:163–175). With a declared workspace the run suspends with no recorded reason. No shipped backend reaches this, since macOS has a loopback hop.

**The fix (test code in `reference-agent` only):**
- dry-run.ts: a `RUN_ENDS` list built from `contracts.RUN_OUTCOMES`, so the wait accepts all five end kinds.
- dry-run.ts: the `egress_rule` refusal (:275–292) is removed, and `ran` and `Step` are exported.
- driver.ts: `Injection` gains `grants?`. Without it the policy file is byte-identical to today's.

**Cases and mutants:**
- AC1 reproduces T100e's probe through `ran` and reads the typed refusal within the test's time limit. At FIX.11a's close it fails: `ran` is not exported (a case-only base), `ran` answers `egress_rule` (with only the export and `grants` added), or the run never ends (M1).
- AC2 is the control (no grant, ends completed) plus a `net.connect` row. AC3 and AC4 cover the landed dry runs and refusals, unchanged.
- Mutants: M1 is the old end check, M2 the refusal restored, M3 the grants dropped. M4 skips authority's check in its built output. M5 is T100e's mutant 2 redone through `Injection.grants`.
- Landed assertions on the changed paths: dry-run.test, dry-run-scan.test (census at :119), driver.test, public-import.test and sandbox-refusal.test. Also authority's cases.ts:1452 and admit.test.ts:226, and sandbox's admission.test.ts:141.

**What the dry runs and T104 gain:**
- The seven G0 dry runs run unchanged, and a step with a grant now gets read to its typed end.
- T104: REQ-SEC-416's all-or-nothing clause and HOST-05j's refusals can now be covered.
- T102: REQ-POS-811 can now be covered.
- Cells that need broker mode (the egress cells, both presets, INJ-05a, INJ-05b) still cannot pass over this backend.

**Versions:** none move. At FIX.11a's close the contracts expect contracts 0.36.0, compose 0.5.0, ledger 0.19.0, sdk 0.20.0, and reference-agent 0.12.0 with peer `^0.20.0`.

**Size:** 135 raw lines: about 459 at 3.4 times, 392 at 2.9, and 289–378 at the measured rates. The checkpoint comes after the test support and AC1: 119 raw, 405 at 3.4 times, with a stop past 926. The named cut is AC2's `net.connect` row.

**Points for you:**
1. The registry preset's GET in LV-05's dry run: I recommend leaving it out. The reference agent's tests block every connection, the fake exec runs no process, and the census must read 0. The preset's outcomes are already covered by egress cases.ts:654–717 and FIX.5's real cases.
2. The preset path: I recommend an OPEN FINDINGS line routed to REC.2. Its text is in ledger lines § 6.1.
3. A backend with a broker hop for the dry runs: leave it to the legs, through `Injection.sandbox`.
4. The refusal record names only the cause, not which grant. This is landed behaviour and is noted, not changed.
5. Please confirm that no requirement is stamped.

**Records:**
- A CLOSED line at close is in § 6.2. Notes for T104 and T102 are in § 10.
- There are no DEFERRALS rows and no accepted-warning lines.

**Validator:** 0 violations and 149 warnings: the 146 accepted, the expected `nextTicket` line, and two reqindex lines (REQ-POS-811, REQ-SEC-216). Those two came from the contract's requirement section naming both ids in prose. I removed them from that section; it was not re-run, since the START allows one run. The PHASE LOG line is 1,571 bytes. The scratch copy is deleted (`test ! -e` passed).

harness: claude-code/claude-opus-5-5/xhigh