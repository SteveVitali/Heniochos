REVIEW REVISE — FIX.15, round 1. Two findings are blocking (1 and 2); the other six are advisory. Every input hash matched, and every repository read was at 2f4057c0.

**Findings**
1. **BLOCKING: the REQ-PLAT-416 reading.** The draft says each attempt is "printed and kept". That is false in two places:
   - LV-11's plat-100 ignores standard output (`tooling/matrix/node-lines.mjs:87`; the LEDGER's 2026-12-14 OPEN FINDINGS line says it discards each line's test output).
   - A kit child ignores standard error and reads standard output only for its report marker (`tooling/graph/example-run.mjs:211`). krn-221 runs `sandbox`'s kit that way, and its S2, S3 and S6 go through `support.ts`' `backend()`.

   REQ-PLAT-416 names "LV-11 CI" as its place (`docs/2_canonical_spec.md:1417`). Today an abort there fails the Node line or the kit, so it is seen. After FIX.15 a classified first abort there leaves no trace, and an "attempt 2 of 2" line in a passing case cannot be read. No containment check gets weaker, but design points 7 and 8, the CLOSED line and the T102 and T106 notes all claim the attempt is kept there. Fix: replacements 1 to 6; see operator point A.
2. **BLOCKING: AC1 cannot be built as written.** The fake is a `Spawner`, whose third argument is the signal, not the options (`test/fakes.ts:174–178`); `fakeProvider` passes `o?.signal` (:239–242). So "the same `c`, `r` and `o` (by identity)" cannot be observed, and deliverable 4's "keeps … `options`" is wrong. Fix: replacements 7 and 8.
3. **ADVISORY, worth taking: the time window `abortedRows` matches on.**
   - The window is closed at `endedAt`, and the retry starts at once. Its `starting` row is stamped `Date.now()` (`backend.ts:684–690`), so it can land in the same millisecond as `endedAt`. Two finished runs then match, `abortedRows` names none, and every exact count fails: safe, but the retry then saves no case with an exact count.
   - AC5's synthetic rows do not catch this, and it never hides a row that should count.
   - Optional: the record could carry the run, which `setup` and `resume` receive. No covered case runs the same placement in two runs at once.
   - Fix: replacements 9 to 12.
4. **ADVISORY: the evidence is overstated.**
   - The containment records keep only the first standard error line (`sdk-composed-containment.test.mjs:197`). T94a's `last stderr` keeps up to 300 characters (`test/macos/cases.ts:62`) and does show that its whole standard error was that one line. No record keeps standard output.
   - The classification can see what the draft says: both streams arrive whole (`spawn.ts:137–159`, `backend.ts:718–719`).
   - A sandboxed program's own standard error does share the pipe, because `sandbox-exec` becomes the program in the same process (`spawn.ts:69–74`). A program that printed exactly that line and then aborted would look the same; design point 3 says so, and no fixture does it.
   - Fix: replacements 13 to 15.
5. **ADVISORY: landed consumers misread or uncounted.**
   - `probe.test.ts` runs real placement commands (:168–279, one of them `writeSet: "diff"`), so "its probe only" is wrong.
   - `fence.test.ts`' `runningGroup` (:79) takes the first recorded group. A retried abort there still fails that case, as it does today; notes § 3.5 says this but the contract does not.
   - The containment fence case's `lapseAt` (:612) reads the rows before the abort is recorded. It can pick the aborting attempt's group, but `stopped: 1`, the SIGKILL-only deaths check and the teardown still judge the retried command.
   - Exact counts: containment 27 cases; `sandbox` 20/6/2/5/9/11/9, and `kit.test.ts` 2, which also runs S3's `LOCAL_CASES`. The draft's counts for the other four tooling files are confirmed: 3, 5, 2 and 3.
   - Fix: replacements 16, 17 and 25 to 27.
6. **ADVISORY: D-T94n.3-1.** Its reading (3), "never a pass by rerun", goes stale after FIX.15. A note with no status change is the usual form for such a row (FIX.12's note is an example). Fix: replacements 18 to 22, which put the PHASE LOG line at 1,710 bytes filled.
7. **ADVISORY: FIX.14 also adds a pre-registration record**, so "test code only" is not quite right. Fix: replacement 23.
8. **ADVISORY: ADR-258's decision 2** keeps negative checks to one strict try. FIX.15 retries every command, negative checks included. That is safe only because an attempt that answered is never repeated, and ADR-408 should say so. Fix: replacement 24.

**Replacements**
```
1 C: «The first attempt's facts are kept: the printed line, and `seen` with the program, signal, line and instants.» ⇒ «The first attempt's facts are kept where the run keeps the test process's output (`pnpm test:matrix`, a package's `pnpm test`, a direct vitest run): the printed line, and `seen` for the case. LV-11's plat-100 discards each Node line's test output (`tooling/matrix/node-lines.mjs:87`; the LEDGER's 2026-12-14 OPEN FINDINGS line, owner REC.2), and a kit child's standard error is ignored and its standard output read only for its report (`tooling/graph/example-run.mjs:211`; krn-221's runs of `sandbox`'s kit, whose S2, S3 and S6 reach `support.ts`' `backend()`). There a retried attempt keeps no line, as ADR-258's attempt lines keep none today; ADR-408 records the gap beside that finding, for REC.2.»
2 C: «       For each, the whole gate reruns once from its start, the rerun is evidence only, and a second failure is a stop.» ⇒ «       For each, the whole gate reruns once from its start, the rerun is evidence only, and a second failure is a stop.\n     - **In a whole-gate rerun** the same reading holds: a classified first abort whose retry answers is not the rerun's failure; an "attempt 2 of 2" line, or any other signal death, is its second failure, a stop.\n     - **Where no line is kept** (design point 7: LV-11's plat-100 and the kit children), an "attempt 2 of 2" line cannot be read, so a second abort there fails only where its case's own check fails, as any abort does today.»
3 C: «     - REQ-PLAT-416's reading (design point 7);» ⇒ «     - REQ-PLAT-416's reading, and the runs that keep no attempt line (design point 7);»
4 L: «line in a matrix log is a retained attempt» ⇒ «line in a kept matrix log is a retained attempt (plat-100's own check discards each line's test output, `tooling/matrix/node-lines.mjs:87` and the LEDGER's 2026-12-14 OPEN FINDINGS line, so a retried attempt there is retained only if this pipeline keeps the log)»
5 L: «In this leg's runs each such line is a retained first attempt» ⇒ «In this leg's runs each such line, where the run keeps the test process's output (a kit child's standard error is not kept, `tooling/graph/example-run.mjs:211`), is a retained first attempt»
6 L: «failing its case as before.» ⇒ «failing its case as before; LV-11's plat-100 and the kit children keep no such line (the 2026-12-14 plat-100 output line above, REC.2).»
7 C: «It keeps each call's `command`, `request` and `options`.» ⇒ «It keeps each call's `command`, `request` and `signal` (a `Spawner`'s third argument, which `fakeProvider` passes as `o?.signal`, `test/fakes.ts:239–242`).»
8 C: «the child was called twice, each time with the same `c`, `r` and `o` (by identity);» ⇒ «the child was called twice, each time with the same `c` and `r` (by identity) and `o.signal`;»
9 C: «The two instants are `Date.now()` before and after the attempt.» ⇒ «The two instants are `Date.now()` before the attempt and as its answer arrives, before its streams are read.»
10 C: «whose `at` lies in `[startedAt, endedAt]` and that has `exited`» ⇒ «whose `at` lies in `[startedAt, endedAt)` and that has `exited` (half-open: the immediate retry's own `starting` row can share `endedAt`'s millisecond, `backend.ts:684–690`)»
11 C: «  - an attempt-2 record: none.» ⇒ «  - an attempt-2 record: none;\n  - the record's own execution beside the retry's exited one whose `at` equals the record's `endedAt`: it names the record's own.»
12 C: «  - **M9:** `abortedRows` names every match in the window: AC5's two-execution row fails.» ⇒ «  - **M9:** `abortedRows` names every match in the window, or closes it at `endedAt`: AC5's two-execution row, or its boundary row, fails.»
13 C: «and its only output is one line on standard error:» ⇒ «and its standard error is one line (in full at T94a, whose `last stderr` keeps 300 characters, `test/macos/cases.ts:62`; as the first line in the containment file's records, `sdk-composed-containment.test.mjs:197`; no record keeps standard output):»
14 C: «None printed anything of its own, and the commands range» ⇒ «No record shows output of the command's own (none keeps standard output, and the containment file's keep only the first standard error line), and the commands range»
15 C: «Every record fits it: no command printed anything of its own.» ⇒ «Every record fits it as far as it goes (the first standard error line only). A real abort with more output is a miss that fails as today (Stop clauses).»
16 C: «`probe` (its probe only)» ⇒ «`probe` (its placement commands, `probe.test.ts:168–279`; the probe itself stays out)»
17 C: «or the last row (`generation.test.ts:81`).» ⇒ «or the last row (`generation.test.ts:81`). `fence.test.ts`' `runningGroup` (:79) takes the first recorded group, so a classified abort before its `sleep` still fails that case, as it does today. The containment fence case's `lapseAt` (:612) reads the rows before the record exists and may take an aborting attempt's live group; the fence's `stopped: 1`, its `SIGKILL`-only deaths and the teardown still judge the retried command.»
18 C: «  - **no `DEFERRALS.md` row** opens, flips or takes a note;» ⇒ «  - **`DEFERRALS.md`:** no row opens or flips; D-T94n.3-1 takes the note in ledger lines § 8, no flip;»
19 C: «  - **`DEFERRALS.md`:** no row opens, flips or takes a note. ADR-408 refines D-T94n.3-1's reading 3 in its own text, and REC.2 rules it with the row (review point 5).» ⇒ «  - **`DEFERRALS.md`:** no row opens or flips. ADR-408 refines D-T94n.3-1's reading 3 in its own text, D-T94n.3-1 takes a note at the close (ledger lines § 8), and REC.2 rules it with the row (review point 5).»
20 L: «No `DEFERRALS.md` row changes.» ⇒ «D-T94n.3-1 takes a note at the close, no flip.»
21 L: «**Deferrals:** none; the 2026-11-29» ⇒ «**Deferrals:** none opened or flipped, D-T94n.3-1 noted at close; the 2026-11-29»
22 L: «gave no warning that names FIX.15 (notes.md § 7).» ⇒ «gave no warning that names FIX.15 (notes.md § 7).\n\n## 8. The note on D-T94n.3-1 (`docs/tickets/DEFERRALS.md`, at the close, appended to its status cell)\n\n — <day> FIX.15 (ADR-408): reading (3) is refined in the covered real-backend harnesses: a command that dies by SIGABRT with exactly the runtime's `intern.c:63` line on standard error, no standard output and no write runs once more at once beneath the sandbox core's guard, each attempt printed where the run keeps its output; a second abort, any other signal death and a path left out stay a stop with their facts, never a pass by rerun. A note, no flip; REC.2 rules the reading.»
23 C: «Both change `reference-agent`'s test code only, and neither touches a file below.» ⇒ «Both change `reference-agent`'s test code (FIX.14 also adds a pre-registration record), and neither touches a file below.»
24 C: «in ADR-258's form (immediate attempts, each logged, a fixed count).» ⇒ «in ADR-258's form (immediate attempts, each logged, a fixed count), and keeps its decision 2's rule that a denial is never retried into a pass: negative checks' commands are covered too, because only an attempt that gave no answer is repeated.»
25 C: «all of its cases, including:» ⇒ «all 27 of its cases, including:»
26 C: «    - `test/macos/cases.test.ts` (`LOCAL_CASES`), `environment.test.ts`, `generation.test.ts` (`rows()` at :68–81), `fence.test.ts` (`runningGroup` :69–80), `probe.test.ts`, `case-variants.test.ts` and `handle-opens.test.ts`;» ⇒ «    - `test/macos/cases.test.ts` (20: `LOCAL_CASES`' 19 and its names case), `environment.test.ts` (6), `generation.test.ts` (2; `rows()` at :68–81), `fence.test.ts` (5; `runningGroup` :69–80), `probe.test.ts` (9), `case-variants.test.ts` (11) and `handle-opens.test.ts` (9);»
27 C: «    - `test/kit.test.ts` (S2 through `adopt`, S6 through `live.ts`).» ⇒ «    - `test/kit.test.ts` (2: S2 through `adopt`, S3's `LOCAL_CASES`, S6 through `live.ts`).»
```
All 27 replacements applied in order to copies, each old string matching exactly once.

**The hunt list**
- **A check made weaker: none found.**
  - A refusal, the backend's own kills, the fence's SIGKILL and a shell's exit 134 can never match the classification.
  - A stop is already reported as `killed` (`spawn.ts:125–126`).
  - The write check never fires in practice, since every product request asks for no write list (including `evals/src/verifier.ts:575`), but it is correct.
  - Any effect of the first attempt stays visible to the case's own assertions.
- **The guard and the patch:**
  - The retry runs after the guard (`sandbox.ts:440–517`).
  - The provider is a plain, unfrozen object (`backend.ts:939`); `run-sandbox.ts:108` freezes only the wrapper around it. The handle is a plain object too (`backend.ts:813`), so the Proxy is safe.
  - Single-use refusals, handle counts, probe records, ledger records and the teardown are unchanged. The stale re-attach (:741–744) still returns its refusal untouched.
- **Scope:** `support.ts` is test code; the package ships only dist, api, LICENSE and NOTICE. The patch changes only per-run objects created in the test process, so no shipped path is reached.
- **Collisions:** no shared files with FIX.13 or FIX.14. At FIX.14's close the coordinator re-anchors the row after 101l, FIX.14's `<base>` and `<chainTip>`, `lastCompleted`, and the resource cap. It adds a "re-anchored" clause to the Plan extensions line if it re-reads anchors.
- **Records:**
  - The row, "101m of 148", the CURRENT STATE edit, the CLOSED line's form and the free ADR-408 are all correct.
  - PHASE LOG line: 1,633 bytes raw, 1,664 filled with "1 round", 1,665 with "2 rounds" (so the drafter's 1,665 is confirmed), 1,710 after replacement 21.
  - Every placeholder belongs to the coordinator.
- **Host safety:** correct as drafted.
- **Code paths:** every cited file:line is accurate, in places to within the range's doc comment.
- **Size:** credible. My replacements add about 4 raw lines. The arithmetic holds (1,050 × 663 / 819 = 850, a rate of 4.36 times on 195), and AC4 is the right cut.

**Validator:** one run in tree mode: exit 0, no violations, 147 warnings. These are the 146 accepted lines, all of them seen, plus the expected `nextTicket` line ("'FIX.15' is not the lowest chain row that has not landed ('FIX.13'…)"). There is no other warning, and none names FIX.15. I placed the row after 101k, the contract, the Plan extensions line, the PHASE LOG line, the CURRENT STATE edit and the two § 6 notes. I placed no close lines.

**The nine review points**
1. **`support.ts` in scope:** agree; T94a's abort fell there. Its kit-child runs keep no line (finding 1).
2. **The in-place patch:** agree, it is test-only. It must happen before the core's first `open`, which is memoized (`sandbox.ts:387–410`), and every covered harness does patch before then.
3. **The scripted fake:** agree, with AC1 fixed (finding 2). The crash-reporter reason is by reading only; I did not verify it either.
4. **The exact line:** agree. T94a's `last stderr` shows the whole standard error was that line.
5. **The CLOSED line:** acceptable, together with the D-T94n.3-1 note (finding 6).
6. **A second abort on a denial check:** not weaker than today. The "attempt 2 of 2" rule cannot be read where no line is kept (replacement 2).
7. **The 2026-12-14 and 2026-12-12 FIX.4 lines:** agree; they are answered commands, never classified.
8. **The T102 and T106 notes:** take them, with replacements 4 and 5.
9. **Versions and records:** agree; `sandbox` stays 0.8.0 and nothing is stamped. ADR-345's "Consequences item 3" is precisely item 3 of its "Marked for REC.2" list.

**Operator points**
- **A.** REQ-PLAT-416 binds LV-11 CI. Should the retry stay active where no attempt line is kept (LV-11's plat-100 and the krn-221 kit children), with the gap recorded beside the 2026-12-14 plat-100 line? The alternative is to keep those runs strict, which needs a change outside FIX.15's test-only scope.
- **B.** How a classified, retried abort reads in a whole-gate rerun. The draft was silent; replacement 2 is my proposed reading.

**Writes:** none outside my own directory. The directory is deleted, confirmed with `test ! -e`.