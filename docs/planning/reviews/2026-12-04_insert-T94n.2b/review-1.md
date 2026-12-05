REVIEW REVISE

Findings (on the round-2 contract `96dbf70a…563a`; code read at 9ea2faa0; every input re-hashed and matched):
1. **Blocking: deliverable 2, "nothing before the takeover" (:164–168).** The check looks in the wrong place.
   - `ledger.acquire` commits the takeover group itself, before it returns the writer (`ledger/src/ledger.ts:1584–1620`). `writersWith` wraps only that returned writer (`recovery-support.ts:244–262`), so its `before` never sees `ledger.run.resumed`. The draft's checks would therefore run on a later group, after the takeover, where a legitimate mint, placement resume or probe could fail them.
   - "No `create`" can never fail: a recorded placement opens through `provider.resume`, not `create` (`sandbox/src/sandbox.ts:392–393`). And the design itself builds the sandbox at the build, so the mutant as written can't be told apart from correct code.
   - Fix: check at the `acquire` call, then read the first record from the store. Replacements 1–3.
2. **Blocking: deliverable 2, the two reopens' revocations (:170–174, :180, :402).** As written, the revocation check can't be observed, and its fallback is a security check stated wrongly.
   - The parity case resumes on the engine (:479), and a test's watched egress never sees an engine run's broker (Notes, "Settled from the code" 7, :463).
   - The watched egress wraps only `mint` (`composed-support.ts:646–655`).
   - `engineWorld` passes no `env` (`engine-support.ts:121–130`), so no second secret is imported (`composed-support.ts:441`).
   - The fallback, "the model's key alone", can never fail the revocation mutant.
   - Fix: move the check to deliverable 4's composed `resumedBy` case, where `depsOf`'s watched egress is the resumed broker (`recovery-support.ts:119`), and stop instead of falling back. Replacements 4–10.
3. **Advisory: deliverable 3 (:185).** `heldAnswer` never calls `gate.answer`; it commits through `a.mediator.answer` (`composed-run.ts:1836`). Only `answerResolved` calls it (:1863), and that call dispatches both the answer committed before the stop and F7's held approve. Replacements 11–12.
4. **Advisory: deliverable 5 (:208), hunt item 4.** The draft doesn't state what happens to a held approve whose read is impossible (a throw, or an aborted signal) once the pre-check's check is removed.
   - It now passes the pre-check and commits after a takeover.
   - It then throws in `answerResolved`, the resume ends `suspended` `crashed` (`kernel.ts:3027–3028`), and the resume counts toward the crash-loop park (`effects/src/resume.ts:653–683`).
   - ADR-339's Alternatives give the same reading. Fix: state and bound it, and add it to the REC.2 row. Replacements 13–14.
5. **Advisory: deliverable 8 (:236).** Nothing says that no resumed case forwards a test-only `modelPolicy` (D-T94n-1 reading (10)), as T94n.2's contract said. Replacement 15.
6. **Advisory: the retry's reach (:200).** The fixture already records each profile it probes (`probed`, `composed-support.ts:183`, :219, :288), so the "listener support 15" is mostly priced already. Replacement 16.
7. **Advisory: anchors.** `EffectGateDeps` is :169–187, `prepare`'s check :647–657, `reattempt` :1157–1255. Replacements 17–19; N adds a dated correction to notes § 11.2.
```
C: «every writer the resume opens is wrapped with `writersWith` (`recovery-support.ts:207–268`), whose `before` sees the first group after the stop. That group holds `ledger.run.resumed` first, as `composed-mcp-reconnect.test.ts:191` asserts of its first record;» ⇒ «the store's `acquire` is wrapped in the case, as `writersWith` wraps it (`recovery-support.ts:244–262`), and checked at its call before it delegates, since `acquire` commits the takeover group itself before it returns the writer `writersWith` wraps (`ledger/src/ledger.ts:1584–1620`). After the resume, the run's first record after the stop, read from the store, is `ledger.run.resumed`, as `composed-mcp-reconnect.test.ts:191` reads its first record;»
C: «when that group is seen, the fixture backend has logged no `create` (`composed-support.ts:186–320`, its `calls`, :296) and no command (`seen`, :255) since the stop, and the watched broker has minted nothing (`minted`, :640–657).» ⇒ «at that `acquire` call, nothing follows the stop on the run's stream; since the stop the fixture backend's `calls` (`composed-support.ts:217`) has gained no entry (no `probe`, `resume`, `create`, `setup` or `exec`; a recorded placement opens through `provider.resume`, never `create`, `sandbox/src/sandbox.ts:387–396`), `seen` (:255) no command, and the watched broker's `minted` (:640–657) nothing. The restarted broker's connect, landed before the takeover (`composed-resume.ts:201–216`), is not a child this check counts.»
C: «Its mutant places the run's sandbox at the build (its first `create`) before the takeover, and fails.» ⇒ «Its mutant opens or probes the run's placement at the build, before the takeover (a `resume` or `probe` in `calls` at the `acquire`), and fails.»
C: «The parity case below shows it:» ⇒ «Deliverable 4's converted answered-resume case shows it, on a composed resume (`resumedBy`), since a test's watched egress never sees an engine run's broker (Notes, "Settled from the code" 7):»
C: «its runs carry a second `secret.use` grant» ⇒ «its run imports a second secret through `composed()`'s `env` option (`composed-support.ts:411–412`, :441) and carries its `secret.use` grant»
C: «seen through a watched egress)» ⇒ «seen through `depsOf`'s watched egress, which gains a `fingerprints` wrap beside `mint`'s, `composed-support.ts:646–655`)»
C: «If the fixture keystore cannot hold a second secret, the worker asserts the equality over the model's key alone and records it.» ⇒ «If the second secret cannot be imported, granted and revoked so, the worker stops and returns: an equality over the model's key alone cannot fail the revocation mutant.»
C: « The case also carries the revoked secret above, with its own mutant.» ⇒ «»
C: «the parity case with its unprobed-backend and revoked-secret mutants» ⇒ «the parity case with its unprobed-backend mutant, and deliverable 4's answered-resume case with its revoked-secret mutant»
C: «deliverable 2's first two constraints, nothing before the takeover and one sandbox, with their mutants» ⇒ «deliverable 2's first three constraints, nothing before the takeover, one sandbox and the two reopens' one read of the revocations, with their mutants»
C: «It is also set while the binding's `heldAnswer` and `answerResolved` call `gate.answer` (:1817–1872)» ⇒ «It is also set while the binding's `answerResolved` calls `gate.answer` (:1863), which dispatches both an answer committed before the stop and F7's held approve that `heldAnswer` commits through the run's mediator (:1836)»
C: «`heldAnswer` and `answerResolved` (the window);» ⇒ «`answerResolved` (the window);»
C: «The kept-check mutant above fails the dispatch case.» ⇒ «The kept-check mutant above fails the dispatch case. A held approve whose read is impossible at the resume (the reader throws, or the run's signal is aborted) now passes the pre-check: it commits after a new `ledger.run.resumed`, then `answerResolved`'s `gate.answer` (`composed-run.ts:1863`) is refused `precondition_required` and throws, so the resume ends `suspended` `crashed` (`kernel.ts:3020–3029`) and counts toward the crash-loop park (`effects/src/resume.ts:653–683`), which T94n.2's parked `runs/cancel` closes. The ADR records this as ADR-339's Alternatives' reading, for REC.2; no case drives it.»
C: «     - the pre-check's precondition check removed;» ⇒ «     - the pre-check's precondition check removed, so a held approve with no read possible commits after a takeover and ends the resume `suspended` `crashed`, toward the park;»
C: «so its placement's probe is recorded, and the run ledger names it.» ⇒ «so its placement's probe is recorded, and the run ledger names it. None forwards a test-only `modelPolicy` (D-T94n-1 reading (10), T94n.9's), as at T94n.2.»
C: «So the case's fixture backend captures the last profile it probed, and `CALLER` connects to its last endpoint.» ⇒ «So the case reads the last profile the fixture backend probed (its existing `probed`, `composed-support.ts:183`, :219, :288), and `CALLER` connects to its last endpoint.»
C: «`EffectGateDeps` (:169–190); `prepare`'s precondition check (:646–655); `reattempt` (:1157–1258)» ⇒ «`EffectGateDeps` (:169–187); `prepare`'s precondition check (:647–657); `reattempt` (:1157–1255)»
C: «(`gate.ts:646–655`, `EffectPreparation» ⇒ «(`gate.ts:647–657`, `EffectPreparation»
C: «`gate.ts:169–190`) gains» ⇒ «`gate.ts:169–187`) gains»
N: «so the reopen at the build starts no child before the takeover.» ⇒ «so the reopen at the build starts no child before the takeover.\n\n> Corrected <stamp> (review 1): the first-group check is made at the store's `acquire` call, and the revocation check rides on deliverable 4's composed resume, with a stop in place of the model-key fallback (contract, deliverable 2).»
```
**Checked and sound:**
- **The gate reader:**
  - The three tagged answers and the read point are as stated.
  - The lease is asserted before the read.
  - `settle` admits `abandoned` only with no marker (:849–852), and nothing settles twice through `answer` or `resume`.
  - `admitAttempt` only reads.
  - The own check is the fresh path's own test (`run-tools.ts:498–507`). F7's own-check reply is `success`, and the next request carrying no result is a stop.
- **The reopen:**
  - The three member mutants give the stated codes.
  - The reopen runs no check (`grants.ts:340–343`).
  - R21 holds: `egressDigest` excludes the endpoint (`compile.ts:343`).
- **The cases:**
  - The retry's reach is right, and the ordinal case matches T94n.2's deliverable 4.
  - The landed-case search holds.
  - The kernel window and probe anchors are right, every resumed case dispatches before its stop, and each asking step makes one call.
- **The seam with T94n.2a:**
  - There is no collision with T94n.2a's `kernel` 0.13.0, its member beside `usage` or its `run-takeover.ts` helper, and ADR-341 is the right number.
  - `effects`' only dependant is `sdk`, whose lockfile importer links it as `workspace:*`.
- **The records:**
  - The anchors in the four amendment notes match their contracts.
  - D-T94j-1 and D-T78-4 take no insert notes, and D-T94n.2b-1 (kind D) opens at close.
- **Host safety and the census** are as drafted.

**Size:**
- About 1,550 at 1.7 times is credible: the earlier prices sum to 912, which is 1,551 at 1.7 times.
- The checkpoint is right: 283 + 20 + 45 + 164 = 512, which is 870 at 1.7 times, and 1,750 × 512 / 912 gives a stop past about 982. Findings 2 and 6 net about zero.
- The smallest move beyond deliverable 6 is about 20 lines (34 at 1.7 times):
  - delete the parked cancel's approve assertion rather than convert it to `shell` (the held-deny case already asserts that refusal, `engine-held-answer.test.ts:176–178`);
  - drop deliverable 5's no-lease mutant, which deliverable 1's read-before-lease mutant already covers.

**PHASE LOG line:** 1,825 bytes filled (2026-12-04, base 9ea2faa, `stevenvitali/heniochos-spec1-t94n-2a`, 2 rounds). The replacements don't change it.

**Validator:**
- One tree-mode run on a fresh 9ea2faa0 archive with no stub. Each block was placed exactly once:
  - the contract;
  - the chain row after T94n.2a's row, and the Plan extensions line;
  - the CURRENT STATE edit (`nextTicket` T94n.2b, `updatedAt` 2026-12-04T17:38:30Z) and the PHASE LOG line;
  - the four amendment notes and D-T94-1's note.
- Exit 0, no violations, 79 warnings, exactly as expected:
  - the 77 accepted lines;
  - the `095n_T94n.2b` reqindex line, identical to ledger-lines § 6;
  - the `nextTicket` line against the unlanded T94n.2a.
- No other warning.

**Operator points:** none.

**Writes:** nothing in the repo or the drafts. The only writes were in the START's scratch directory (the archive copy, the `mktemp` shim and the report), and it was deleted after the run.