REVIEW REVISE

**Findings**
1. **Blocking: the batch's remaining calls must end `cancelled`.** Contract :78 sends a permitted call that never ran to the plane's `refused` and says the kernel's outcome for it "is `cancelled`". The composed plane's `refused` answers `tool_error` `sandbox_refused` (`run-tools.ts:815–820`), and both landed kernel callers adopt the plane's answer (`kernel.ts:1854–1865`, `:1892–1904`). `tool_error` counts toward both tool-error guards (`vocabulary.ts:50`). Three such calls to one tool would reach `default@1`'s `maxIdenticalToolErrors` (3) and end the run, against AC1's "leaves the run open". The kernel case (:92) does not pin the outcome kind, and the rig's plane answers `refused` with a tool error (`kernel/test/support.ts:718`), so that mutant passes today. The `cancelled` member requires `stop` (`types.ts:7813–7818`). Fix: C1 and C2.
2. **Advisory: wrong cite and missing price for D-T94m.2-1.** Row 6.4's owner cell routes D-T94m.2-1 "by the T94n split's ruling 2". That ruling (c0dbbf83…) never names it. The routing is ruling 2 for T94m.2, point 3, as contract :195 already says. `plan-r2.md` row 2 prices T94n.1 at `sdk` only (885 / 1,505), without D-T94m.2-1's four paths, two of which are `kernel` alone. Fix: L1, L2 and C3.
3. **Advisory: the fail-closed case does not show the push's await.** The interim at :348 says it does, but that case (:120) does not delay turn 1's `turn` answer. A push that is never awaited passes whenever it wins the race. Fix: C4.
4. **Advisory: note 5.2 misquotes T94m :139.** That line reads `interrupted, per turn and the `exec` placement's turn: "Moved to T94m.2"`, and only the last item moves. Fix: L3.
5. **Advisory: the summariser's drain conflicts with landed code.** :76 says a `finish` in a summariser's drain is its completion. The landed `summaryCall` answers `refused` for any `fired`, and for `fired === "cancelled"` it records the stop and throws `CANCEL` (:1521–1525). An interrupt that joins the attempt's signal sets that same `fired` (:1411, :1439). Fix: C5.
6. **Advisory: line cite.** D-T94m.2-1's `kernel.ts:1487` points where the record is formed; the commit is at :1491. Fix: L4.

**No finding** on the five settled points, each stated and carried out, nor on the rest of hunt items 1 to 12:
- the fail-closed mechanics and mutants; the binding and inertness to stale events; the broker's count and reset;
- "counted afresh" and its `total_tokens` sizing (`renewal.ts:83–104`, `guard.ts:768–800`);
- the bound; the cut's completeness; and the reading point, the versions and every cite I spot-checked;
- the changed landed assertions; ADR-330 and ADR-331 (ADR-329 is the highest at 41e535a4);
- the seam with T94m.3: it excludes `kernel` and T94m.2's code, and acknowledges `lateHandle`'s moved lines and that its ADR becomes ADR-332;
- host safety; the size arithmetic; notes 5.1 and 6.1 to 6.3 (no repeats); the re-lettered rows (T94n.8; T94n.2, T94n.3 and T94n.7); the PHASE LOG and CURRENT STATE forms.

**Validator:** I ran it once on a fresh `git archive 41e535a4` copy, with no stub row, the drafts and notes placed, and fills stamped 2026-12-03T04:55:00Z. Exit 0, 0 violations, 70 warnings: all 69 accepted lines byte-equal, plus one `reqindex` line for 095m_T94m.2, byte-equal to ledger § 7. No `nextTicket` line, no other warning. The PHASE LOG line is 1,619 bytes filled. The contract in the copy is byte-equal to the draft.

```
C1 «under the landed `cancelled` refusal code, and the kernel's outcome for it is `cancelled`, which counts toward no guard (`vocabulary.ts:52`).» ⇒ «under the landed `cancelled` refusal code. The kernel's outcome for it is its own `cancelled` (`stop: "cooperative"`), never the plane's answer, which for the composed plane is `tool_error` `sandbox_refused` (`run-tools.ts:815–820`) and counts toward `maxConsecutiveToolErrors` and `maxIdenticalToolErrors` (`vocabulary.ts:50`), so three such calls to one tool would end the run under `default@1`; `cancelled` counts toward no guard (`vocabulary.ts:52`).»
C2 «each remaining call of the batch is never dispatched and has its one outcome, and the turn closes after the batch;» ⇒ «each remaining call of the batch, three of them to one tool, is never dispatched and has its one outcome, `cancelled`, so the run stays open (the rig's plane answers `refused` with a tool error, `kernel/test/support.ts:718`, and a mutant that adopts it ends the run at `default@1`'s `maxIdenticalToolErrors`), and the turn closes after the batch;»
C3 «(T94n.1 would then hold about 1,660 at 1.7 times, against `plan-r2.md`'s 1,505)» ⇒ «(T94n.1 would then hold about 1,660 at 1.7 times, against `plan-r2.md`'s 1,505, before D-T94m.2-1, which that price does not hold)»
C4 «Its interim: the push at the first opening and its await stay shown by the fail-closed case, whose event names turn 1;» ⇒ «Its interim: the fail-closed case then also delays turn 1's `turn` answer, so the push at the first opening and its await stay shown there, its event naming turn 1;»
C5 «A `finish` that arrives in its drain is its completion, with nothing recorded as stopped.» ⇒ «A `finish` that arrives in its drain is its completion, with nothing recorded as stopped. So `summaryCall` tells the interrupt's cut from a cancel's: the landed check answers `refused` for any `fired`, and for `fired === "cancelled"` records the stop and throws `CANCEL` (:1521–1525), which a cancel keeps.»
L1 «T94n.1 (the hand-over and its rebuilds, by the T94n split's ruling 2; its `kernel` form is the coordinator's to rule)» ⇒ «T94n.1 (the hand-over and its rebuilds, by the coordinator's ruling 2 for T94m.2, point 3, `docs/planning/work/_coordinator/2026-12-03-T94m.2-ruling-2.txt`, SHA256 2f0d2e45831dcfb03904587fe2f025b20a96f6fe83fe3a9b7f8b2bf30244d6d6; `plan-r2.md` does not price it, and its `kernel` form and size are the coordinator's to rule)»
L2 «with the `exec` push, 885 old, 1,505 new):» ⇒ «with the `exec` push, 885 old, 1,505 new, which does not hold D-T94m.2-1):»
L3 «deliverable 4's "the `exec` placement's turn: Moved to T94m.2" (its tests' list) reads "Moved to T94n.1".» ⇒ «deliverable 4's "interrupted, per turn and the `exec` placement's turn: "Moved to T94m.2"" (its tests' list) stands for the interrupted and per-turn cases, and for the `exec` placement's turn reads "Moved to T94n.1".»
L4 «(`kernel/src/kernel.ts:1487`)» ⇒ «(`kernel/src/kernel.ts:1487–1491`)»
```
There are no `N:` replacements. Each old string occurs exactly once in its file (checked with `grep -cF`).

**Operator points**
- T94n.1 now holds D-T94m.2-1, which no plan prices: 1,505 at 1.7 times with the `exec` push, about 1,660 if the conditional cut is taken, and more with D-T94m.2-1's `kernel` paths. Rule its form and home before T94n.1 is drafted.
- C1 takes the unrun call's stop as `cooperative`; it is a choice, and the ADR should record it.
- Optional: the Plan extensions line says "before T95". T94m.1's line named the next planned insert instead ("before T94m.2"). If T94m.3 is inserted in the same commit, «and before T95,» ⇒ «and before T94m.3,» (it occurs once in `ledger-lines.md`).

**Writes:** none in the repository or the work files. My only writes were my own directory, `/private/tmp/claude-501/-Users-stevenvitali-Heniochos/4a8458b2-ffe3-4b5d-8922-5b9ce31e1298/scratchpad/T94m.2-review-2`. It held the archive copy, `apply.py`, the `mktemp` shim, `report.json` and `tmp/`, and is now deleted.