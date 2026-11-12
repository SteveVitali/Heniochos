CONTRACT-REVIEW B
Tally (36 contracts × 10 checks = 360 cells): 316 PASS / 42 PARTIAL / 2 FAIL. Segment acceptable: **NO**. The fixes are small and targeted (see the defects below).

Start 2026-11-12T00:52:56Z · end 2026-11-12T01:13:33Z. I verified the binding prompt at SHA256 8fcbb997…a381 and the spec at 0ed63488…cc98 (it matches HEAD 52426f1).

## Contract × check

Checks: 1 header · 2 REQ coverage · 3 fidelity · 4 layers/legs · 5 cite-don't-copy · 6 shared decisions · 7 out of scope · 8 executability · 9 size · 10 invariants/confidentiality

| Contract | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 |
|---|---|---|---|---|---|---|---|---|---|---|
| T37 | P | P | **FAIL** | PART | P | P | P | P | P | P |
| T38 | P | P | P | P | P | P | P | P | P | P |
| T39 | P | P | P | P | PART | P | PART | P | P | P |
| T40 | P | P | P | P | PART | P | P | P | P | P |
| T41 | P | P | PART | P | P | P | P | P | P | P |
| T42 | P | P | PART | PART | P | PART | P | PART | P | P |
| T43 | P | P | P | P | PART | P | P | P | PART | P |
| T44 | P | P | P | P | P | PART | P | P | P | P |
| T45 | P | P | P | P | P | P | P | P | P | P |
| T46 | P | P | P | PART | P | PART | P | PART | P | P |
| T47 | P | P | PART | P | P | P | PART | P | P | P |
| T48 | P | P | P | P | PART | P | P | PART | P | P |
| T49 | P | P | P | P | P | P | P | P | P | P |
| T50 | P | P | PART | PART | P | P | P | P | PART | P |
| T51 | P | P | P | P | P | P | P | P | P | P |
| T52 | P | P | P | PART | P | P | P | P | P | P |
| T53 | P | P | P | P | P | PART | P | P | P | P |
| T54 | P | P | P | P | PART | P | P | P | P | P |
| T55 | P | P | PART | PART | PART | P | P | P | P | P |
| T56 | P | P | P | P | P | PART | P | P | P | P |
| T57 | P | P | P | PART | P | P | P | P | PART | P |
| T58 | P | P | P | PART | PART | P | P | P | P | P |
| T59 | P | P | PART | P | P | PART | P | P | P | P |
| T60 | P | P | P | P | P | P | P | P | P | P |
| T61 | P | P | PART | P | P | PART | P | P | P | P |
| T62 | P | P | PART | P | P | P | P | P | P | P |
| T63 | P | P | P | P | PART | P | P | P | P | P |
| T64 | P | P | **FAIL** | **FAIL** | P | P | P | PART | PART | P |
| T65 | P | P | P | P | PART | P | P | P | P | P |
| T66 | P | P | P | P | P | P | P | P | P | P |
| T67 | P | P | P | P | P | PART | P | PART | P | P |
| T68 | P | P | P | P | PART | P | P | P | P | P |
| T69 | P | P | P | P | P | P | P | P | PART | P |
| T70 | P | P | PART | P | P | P | P | P | PART | P |
| T71 | P | P | P | P | P | P | P | P | P | P |
| T72 | P | P | P | P | P | P | P | P | P | P |

T64 is FAIL on two checks (3 and 4), so the table holds three FAIL cells: one on T37 and two on T64.

## Defects

**Safety and fidelity: the worker would build the wrong thing**

1. **T64, AC8 and deliverable 7.** These say "an unsandboxed command runs only under a recorded per-call grant". That is REQ-POS-323's superseded clause. REQ-ARCH-1500 and §3.4.1 (INJ-04f) refuse running outside the sandbox at C0 in both branches, and hand-off §4.2 says no acknowledgement bypasses that. As written, the AC asks for a test in which an unsandboxed command runs. **Fix:** assert a typed refusal recorded on the run, with and without a grant, and keep the SR-11 record.

2. **T64, AC6 and deliverable 5.** They build "consecutive invalid-argument failures end the step `malformed-tool-calls`". That is REQ-POS-702's "a step ends" clause, which the manifest's SR-11 record marks superseded by REQ-KRN-116 (the run ends `failed`, as INJ-10k expects). The same AC also records it as superseded. **Fix:** drop the step-exit clause.

3. **T37, deliverable 1 and AC2.** They build the per-tool journal opt-out ("an opt-out appears as a ledger record before the tool runs"). That is the clause the SR-11 record says REQ-RUN-300 supersedes, and no leg expects an opt-out. It is a path around complete mediation. **Fix:** assert that every call passing intake is journaled and that no opt-out path exists; record the superseded clause.

4. **T64, AC12: extra unscorable rows.** AC12 makes the at-each-spawn clauses of REQ-KRN-112 and REQ-POS-1115 "unscorable … the same way", meaning decided at exit. Neither row is among §3.4.2's nine. The only authority cited is gap MAP-HAR G-CHILD, which predates Amendment 1 and sits in a gitignored path. **Fix:** treat these clauses as having no C0 observation because there are no spawns (KRN-112 has a C1 slice) and keep them out of the exit-decided set, or get a coordinator ruling and carry the result into GATE-G2.

5. **T64, AC13.** It lists REQ-POS-102, one of the nine (code d), as closing on LV-10 at T105 and T121, while AC12 treats only its "child clauses" as unscorable. §3.4.2 makes the whole row unscorable and never passed. **Fix:** take it out of the closure list and record it unscorable at row level.

6. **T52 AC8, T57 AC7 and T58 AC6.** Each lists a nine-row (REQ-KRN-553, REQ-SEC-218, REQ-SEC-714) in its "Leg closures" AC while another AC of the same contract says the row is never passed. T40 handles this correctly by leaving REQ-ARCH-802 out of AC7. **Fix:** remove these ids from the closure lists.

**GATE-LIVE-0 misclaims**

7. **T37, AC10.** It groups REQ-RUN-334 with "(T103; T121)". The row's path is "G1 only (new cell) · CELL-02d", and the contract's own AC11 says GATE-LIVE-1 only. **Fix:** "REQ-RUN-334 on LV-02, T121 only".

8. **T55, AC8.** It names REQ-SEC-620 on LV-05 "(T104; T121)". The row's only evidence is the GATE-LIVE-1 binding to LV-04's INJ-04t. A mechanical scan of the segment found this is the only row whose condition gate is narrower than its path gate. **Fix:** say it is evidenced by T115 at GATE-LIVE-1 and not claimed at GATE-LIVE-0.

**Later-slice leakage**

9. **T55, AC6.** It requires building a durable single-use retry binding and refusing its second use. INJ-04t states round 1 has no such binding and expects `once` to be withheld. **Fix:** test only the C0 branch: no binding, `once` withheld, no run grant.

10. **T61, AC4 and deliverable 3.** They test the branch "unless a `process-env` exposure grant covers it". `process-env` is C1, and REQ-SEC-412 allows no exception at C0. **Fix:** at C0 the placement is always refused; state that the exception is unreachable.

**Duplicate definitions (check 6)**

11. **T46 and T61: local `ComputeFence`.** T46 (deliverable 8, AC9) builds the local process-group `ComputeFence`, which SD-097 assigns to T61 alone. T39's out-of-scope line also says "ComputeFence implementations: T46". **Fix:** T46 keeps only the fake or seam, and T39's pointer is changed to T61.

12. **T44 and T59: provider-error injection for INJ-10f.** T44's SD-188 (AC8: "a provider error (including a 529 with retry-after)") and T59's SD-190 (AC9: "a 529 with retry-after") both claim it. The plan's own SD rows both list INJ-10f, and the leg rows use the SD-190 hop. **Fix:** one owner, or a recorded split (SD-188 in-process scripting, SD-190 network faults).

13. **T53 and T67: the static-prefix × iterations check.** T53 AC5 says it supplies the check and "T67's REQ-KRN-509 calls" it. T67 deliverable 2 and AC2 implement the refusal and test that "the rule agrees with T53's … check", which implies two implementations. **Fix:** name the one helper and have the other ticket call it.

14. **T42 and T56: the long-HITL refusal.** Both define a long-HITL typed refusal and each writes the OQ-12 ADR (the manifest sanctions both ADRs). **Fix:** T42 owns the refusal value and T56 consumes it.

**Clause gaps (check 3)**

15. These row clauses are not reached by any AC:
    - **T37:** REQ-POS-505's "default resume refuses to cross unresolved effects". Add an AC, or record an SR-11 entry against REQ-RUN-315's `surface` default.
    - **T50:** REQ-SEC-435's "Rotating a master revokes everything derived from it".
    - **T59:** REQ-SEC-413's "Overshoot is bounded by one lease and recorded".
    - **T47:** REQ-SEC-417's CGNAT, ULA and own-host resolved-address classes. T59's AC3 tests only REQ-SEC-105's ranges.
    - **T64:** REQ-POS-702's compaction-cap clause. It is evidenced only by T75 (REQ-KRN-520/-521) and nothing records that split.
    - **T42:** REQ-ARCH-220's "sweep skips … live/engine-bound".
    - **T62:** REQ-SEC-626's "reauthenticate".
    - **T70:** REQ-SEC-704's media, caches and retained sessions.

**SR-11 records that Amendment 1 contradicts (coordinator ruling needed)**

16. Two contracts build a clause and record it superseded in the same AC, because Amendment 1's leg conditions observe exactly that clause:
    - **T41 AC4 and deliverable 3:** the "stable name" record (REQ-POS-800 → REQ-RUN-114/-200) against HOST-01v, which tests a reused name.
    - **T64 AC10:** the "allow-by-default as recorded configuration" record (REQ-POS-1303 → REQ-SEC-210) against HOST-09f, which expects allow-by-default to be recorded configuration.

**Records, pointers and Load lists**

17. **T50, AC9.** It records REQ-SEC-435's LV-04 cell unscorable. This is backed by the verbatim OQ-10 answer ("that one approvals cell is recorded unscorable"), so the contract is right. But it is a tenth exit-decided cell, and the manifest says "T115 carries it" while T115, T121 and GATE-G2 do not mention REQ-SEC-435. **Fix:** carry it there and qualify "only nine".

18. **T47, Notes.** "REQ-SEC-442's hosted-writes clause is C1" is wrong: the hosted-writes clause belongs to REQ-DX-332 (A-19). **Fix:** delete it.

19. **T48, Load.** The C0 entry-kind slice (directory, file and local; git, worktree and archive refused) comes from S2:769, which the Load list omits. **Fix:** add it.

20. **Layer reach.**
    - **T42 AC8:** "passes kit stage S2 on LV-11's CI-11a" asserts a leg-layer result inside a part ticket.
    - **T46 AC7:** "an engine start failure on the Windows runner is recorded" belongs to LV-14 (T120).

    **Fix:** reword both to the fixture or typing assertion each contract can actually check.

**Cite-don't-copy**

21. With a plain alphanumeric tokenizer, 12 lines in 10 contracts share a 12-token run with a requirement row: T39 L39, T40 L31 and L33, T43 L38, T48 L30, T54 L39, T55 L36, T58 L36, T63 L14, T65 L34, T68 L39 and L61. Under the writers' tokenizer these are 11-word runs, so their check passed them. All but T68 L61 are deliverables or Goal lines. **Fix:** cite the row instead of restating it.

**Systemic, all 36 contracts**

22. Every "Leg closures … met only in the leg tickets' evidence" AC carries `deterministic · layer: fixture-verified` and a checkbox, but cannot be checked inside the part ticket. **Fix:** reword these as records of owed legs (PR and `BUILD_INDEX.md` or `DEFERRALS.md` rows) at layer `engineered`.

**Plan note (low)**

23. T64 uses T61's read-only-workspace profile and T54's filter, but T61 is not in T64's dependency closure in `tickets.csv`. This is harmless in the linear stacked chain and matters only if the build is dispatched by DAG.

**Size (check 9)**

24. Contracts at risk:
    - **T57** at 1290 lines, the largest.
    - **T50** at 1250: ratchet, kit and docs page.
    - **T70** at 1250: 13 IFC rows.
    - **T69** at 1240: seven built-ins, kit and docs page.
    - **T43** at 1210: guard, lease, envelope, kit and docs page.
    - **T64**: 21 rows and 8 deliverables on a 900-line budget, which looks under-estimated.

    T58, T51, T61 and T55 are near the ceiling but likely fit.

## Re-derived counts

- **Contracts:** 36 files, T37–T72, each matching its writer's recorded SHA256 (W2 19, W4 9, W3 7, W5 1).
  - Headers, `Run:` lines, live stage (all `offline-only`), size budgets and `Depends on` (backward) equal `tickets.csv`: 36/36.
  - The universal phase-gate AC is last and verbatim: 36/36, out of 383 ACs. Every other AC carries a class and a layer.
- **REQ ids:** 373 stamped, equal to `req-index.csv` (295 impl, 69 a-ac, 6 later-slice, 3 property). Every id appears in a deliverable and in an AC.
  - Paths: 301 COMPOSED, 46 HOST, 15 CI, 11 NONE. 246 rows have a GATE-LIVE-0 cell; 68 are tagged spine.
  - All 373 body rows were read in full, including the 12 Amendment 1 revised: ARCH-220, ARCH-815, KRN-111, KRN-123, KRN-333, KRN-509, POS-300, POS-408, POS-1303, POS-1306, SEC-623, SEC-716. Each is handled at its amended slice and path.
- **Amendment 1 conditions:** 78 segment rows are served by a `leg-amendments-r1.csv` condition or binding, and all 78 are named with their condition id (or as a binding) in an AC.
- **The nine:** 5 fall in this segment (ARCH-802 c, SEC-714 c, POS-102 d, SEC-218 d, KRN-553 d), each with an unscorable AC citing its code. Rows made unscorable beyond the nine: SEC-435 (T50, sanctioned by OQ-10) and KRN-112 and POS-1115 (T64, not sanctioned).
- **Shared decisions:** owned and consumed lines equal `shared-decisions.csv` 36/36. Invariant names all resolve to the manifest's 12 items.
- **Confidentiality and secrets:** no secret-shaped token; no naming of the prior project. 8 contracts cite the tracked note `docs/research/A4_prior_program_lessons.md` as a design anchor, which is allowed in internal contracts.

## Conduct

- I read everything listed in Inputs, every contract in the segment in full, the boundary contracts T33–T36 and T73–T76 (Goal, deliverables, owned SDs), the manifest's SR-11 and OQ records, and the OQ-10 answer.
- All computation ran in memory (`python3 -I -S -B -c`). I read W5's `check.py`, confirmed it writes nothing, did not run it, and re-derived its checks myself.
- Git commands were `log`, `show 213f6c5:…` (to diff the pre-Amendment spec), `diff --quiet`, `status` and `check-ignore`. `status` and `diff` can refresh git's stat cache in `.git/index`; no content or refs changed.
- One command contained an empty here-doc redirected to `/dev/null`.
- No file was created or edited. I did not open `.env`, `local-only-docs/` or a term list, and ran no sweep, network call, agent or web tool.

**Overall: segment acceptable NO.** Defects 1–10 must be fixed, and a coordinator ruling is needed on 4, 16 and 17.