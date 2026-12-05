REVIEW REVISE. All findings are advisory; none blocks. I reviewed the round-4 contract b185471b…, with ledger lines 70f3b4c1… and notes fdec235f…, against code at a0dca9ed. Every input re-hashed and matched.

1. **Advisory: the binding's own mappings have no case** (D1, draft :128–133). The gate's no-read and throw cases are at gate level. In `sdk`, nothing fails if the binding reads an aborted signal (`run-tools.ts:499`, `!signal?.aborted`) or a tool outside `REEXECUTED` as "own check failed". The effect would then be settled `abandoned` without any check. Fix: add a direct case for the binding (sdk tests reach `src/defaults/`, as `composed-admission.test.ts:28` does) with its mutant, and re-price the size to about 942 / 1,601, checkpoint about 542 / 921, stop past about 1,007. Replacements 3–10.
2. **Advisory: the recorder claim** (:170, "so the one count shows both"). `admission.resumed` calls `inputs.record` before `inputs.sandbox` (`run-admission.ts:137–139`). So a sandbox passed through `buildRun`'s `sandbox` input (`composed-run.ts:820`) leaves `admission.recorder()` (:1563) a second recorder, and the count cannot show it. There is no security effect: that recorder files only `materialized`, `run-records.ts:80–85`. Replacement 11.
3. **Advisory: the second secret needs a support change** (:172). The pin builds its world with `approvalWorld` (`composed-answered-resume.test.ts:39`), which passes no `env` (`approval-support.ts:48–50`). Say so, or the worker's stop may fire for no reason. Replacement 12.
4. **Advisory: the retry's profile** (:200). Stage B probes every compiled placement in order (`admit.ts:642–644`), and a placement with no networked rule compiles `net: none` (`compile.ts:187–190`). So "the last profile" may not carry the endpoint, and the stop would fire for no reason. Read the last profile whose `net` is `broker`. Replacement 13.
5. **Advisory: ruling 2 residues (9a).** The size row at :489 still reads "first-group" (replacement 14). AC10's "signature-changed on `EffectGateDeps` only" could stop on an exported answer type (replacement 15).
6. **Advisory: `prepare` gives nothing on any failed read** (`tools/src/files.ts:290–298`). A read the resumed placement refuses therefore settles the approved call `abandoned`, as on the fresh path. That is fail-closed, but it should be recorded for REC.2. Replacement 16.
7. **Advisory: facts and anchors.** Draft :32 omits files T94n.2a changed that this contract cites: `sdk/package.json:44` moved from `^0.12.0`, plus `kernel`'s `package.json`, API reports, README and `test/resume-support.ts`. The crash-loop guard is at :653–683. Replacements 1–2.
```
C: «`kernel`'s `resume.ts` and `kernel.ts`, and `sdk`'s `composed-run.ts`» ⇒ «`kernel`'s `resume.ts`, `kernel.ts`, `package.json`, API reports, README and `test/resume-support.ts`, and `sdk`'s `package.json` (its `kernel` range, :44), `composed-run.ts`»
C: «`fold.ts` and `resume.ts` (`read`; the crash-loop guard, :653–682);» ⇒ «`fold.ts` and `resume.ts` (`read`; the crash-loop guard, :653–683);»
C: «     - no read possible, for a tool outside `REEXECUTED`, an aborted signal, or a throw.» ⇒ «     - no read possible, for a tool outside `REEXECUTED`, an aborted signal, or a throw.\n\n     A direct case of the binding (reached from `src/defaults/`, as `composed-admission.test.ts:28` reaches `run-parts.ts`) gives each answer, with an aborted signal and a tool outside `REEXECUTED` each read as no read possible; its mutant, the own-check test without `!signal?.aborted`, fails it.»
C: «`sdk`'s reader and its binding 28; the versions 2 | about 283 | about 481 |» ⇒ «`sdk`'s reader and its binding 28, its direct case 15 and its mutant 15; the versions 2 | about 313 | about 532 |»
C: «| **T94n.2b** | **about 912** | **about 1,550** |» ⇒ «| **T94n.2b** | **about 942** | **about 1,601** |»
C: «`sdk`'s cases: 522 and 887;» ⇒ «`sdk`'s cases: 552 and 938;»
C: «T94n.2b lands near 939 to 1,687, as before T94n.2a's close. The middle, at 1.7 times, is about 1,550, about 200 under» ⇒ «T94n.2b lands near 970 to 1,743. The middle, at 1.7 times, is about 1,601, about 149 under»
C: «That is about 512 at the earlier prices, about 870 at 1.7 times.» ⇒ «That is about 542 at the earlier prices, about 921 at 1.7 times.»
C: «If the count is above about 982,» ⇒ «If the count is above about 1,007,»
C: «Here 982 is 1,750 × 512 / 912.» ⇒ «Here 1,007 is 1,750 × 542 / 942.»
C: «The recorder is the one that sandbox was made with (its `record`, :664), so the one count shows both.» ⇒ «`admission.resumed` takes the recorder that sandbox was made with (its `record`, :664) and makes none, though today it calls `inputs.record` before `inputs.sandbox` (`run-admission.ts:137–139`), so `admission.recorder()` (`composed-run.ts:1563`) is that one. The count shows the sandbox; the PR names the line that shows the recorder.»
C: «its run imports a second secret through `composed()`'s `env` option (`composed-support.ts:411–412`, :441)» ⇒ «its run imports a second secret through `composed()`'s `env` option (`composed-support.ts:411–412`, :441), which `approvalWorld` gains as a test-support option (`approval-support.ts:48–50` passes none)»
C: «So the case reads the last profile the fixture backend probed» ⇒ «Stage B's check probes every compiled placement in turn (`authority/src/admit.ts:642–644`), and one with no networked rule compiles `net: { mode: "none" }` (`compile.ts:187–190`). So the case reads the last profile the fixture backend probed whose `net` is `broker`»
C: «the first-group and sandbox-count assertions in that case 15» ⇒ «the `acquire`-call and sandbox-count assertions in that case 15»
C: «`effects` 0.6.0, `signature-changed` on `EffectGateDeps` only,» ⇒ «`effects` 0.6.0, `signature-changed` on `EffectGateDeps` only (the reader's answer union written on the member, no type added),»
C: «as D-T94n.2a-2 reading (2) reads a closed turn's `cancelled` calls;» ⇒ «as D-T94n.2a-2 reading (2) reads a closed turn's `cancelled` calls. `prepare` answers nothing for any failed read (`tools/src/files.ts:290–298`), so a read the resumed placement refuses settles the call so too, as on the fresh path;»
```
All 16 old strings occur exactly once, applied in order.

**Checked and sound:**
- **The reader:**
  - A marked effect never reads.
  - The lease is asserted before the read, and a lease not held writes nothing.
  - There is no double settle (`settle` :849–852; B1b `resume`).
  - The own check and its outcome are the fresh path's (`run-tools.ts:498–507`).
  - The `Ip` deviation is unchanged.
  - `effects` 0.6.0 is right.
- **The reopen:**
  - Its three members mirror `run-admission.ts:175–216`.
  - The reopen does not probe.
  - R21's digest excludes the endpoint.
  - The window covers only approved `pending_approval` answers (:1856–1864).
- **The cases:** the kill points, the probe and the window match `kernel.ts` as cited, and the ordinal case matches T94n.2's deliverable 4.
- **The records:**
  - The landed-case search holds.
  - The seam with T94n.2a is clean.
  - The rows, notes, chain row and Plan extensions line (twenty-ninth, next T94n.3) are right.
  - CURRENT STATE is right.
- **Host safety and the census** are as drafted.

**Size:** 912 / 1,550 adds up and is credible, since 1.7 is above most of the landed ratios. The parity case (55) is tight, though: `backend()` fixes its probe `level` once (`composed-support.ts:220`), so the case needs its own probe wrap. With finding 1 the totals become about 942 / 1,601, still under 1,750. Beyond deliverable 6, the smallest move is review 1's: delete the parked cancel's approve assertion and drop deliverable 5's no-lease mutant, about 21 lines (36 at 1.7).

**PHASE LOG line:** 1,825 bytes filled (2026-12-04, base a0dca9e, 2 rounds). My replacements don't change it.

**Validator:**
- Run once in tree mode on a fresh a0dca9ed archive, with no stub and every block placed once.
- Exit 0, no violations, 78 warnings: all 77 accepted lines, plus the new `reqindex` line for 095n_T94n.2b.
- No `nextTicket` line and no other warning.

**Operator points:** none.

**Writes:** nothing in the repo or the drafts; their hashes are unchanged after the run. The only writes were in my START scratch directory (the archive copy, the shim, the scripts and the report), and it is deleted.