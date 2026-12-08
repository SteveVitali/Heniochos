REVIEW REVISE

The START hash matched. Code was read at 68f48f9a, one file at a time, and the drafts from the frozen `round-2/`. There is one blocking finding; the rest are advisory.

1. **BLOCKING: AC4 cannot be built from either route it names** (the contract's AC4 line; notes § 6.2).
   - **First route:** `resumeComposedRun` takes only `unpark` in its options (`composed-resume.ts:52–56`). The `:282` it cites belongs to the internal `resumedBuild`, which gets sessions only from the engine.
   - **Second route:** T94n.5's resumed case (`composed-mount.test.ts:247–257`) is direct and passes no sessions (`recovery-support.ts:117`). A run without sessions activates nothing (`run-skills.ts:96`), so neither the activation before the stop nor the re-invocation after it can happen.
   - **The working form:** start with `runs/start`, stop with the engine's drain (`composed-engine.ts:893–899`), then let a fresh engine over the same world resume it through `resumed` (:548–573, the sweep at :638). That build carries the engine's sessions (:620).
   - **Size:** it fits inside the 241 lines of headroom; no reprice is needed. Fixed by replacements 1 and 8.
2. **Advisory: AC4's "still on disk" check must be read before the resumed run's terminal.**
   - The re-invocation's copy begins (`run-parts.ts:481–482`), so the close after an `ended` exit empties the mount (`composed-run.ts:605–608`). Read after the terminal, the check fails.
   - The draft reads the close correctly otherwise. The landed ADR-352 and D-T94n.5-1 say "began a copy", which is right; only T94n.5's return and the chain notes say "made".
   - Fixed by replacement 2.
3. **Advisory: the other-skill mutant must move `ScriptRun.mount` alone.** If it also moves the hashed mount, the per-call hash refuses it `precondition_failed` before the exact-call check. AC1's `script_invalid` would then fail for a reason other than the mutation. Fixed by replacement 3.
4. **Advisory: the nested path decides with no command fact.**
   - `nested` passes `decide: inputs.decide` straight through (`run-tools.ts:849–874`), for `shell` and `skill.script` alike, and no landed source calls it.
   - The two tools stay at parity, but REC.2 should record it: a reading 7 in the contract, in the D-T94n.5a-1 row and in the notes' binding table. Fixed by replacements 4, 6 and 9.
5. **Advisory: the calibration list is stale.** At 68f48f9a the last eight code inserts end with T94n.4c at 1.93 (`pr/T94n.4c.md:146`) and T94n.5 at 2.17 (`pr/T94n.5.md:150`). The figures are unchanged: 539 / 1,132 / 1,509, 241 under the budget, and past it only above about 3.2 times. Fixed by replacement 5.
6. **Advisory: the D-T94-1 insert note repeats a landed note.** T94n.5's insert note already says the credentialed MCP egress is T94n.5b's, before T94n.6. Fixed by replacement 7.

**Checked and correct:**
- **The resumed run's floor check** holds against a skill first activated after the resume, a second skill with the same tree, re-delivery (the lineage is full) and a nested call (`requires` runs in `intakeNested`).
- **The clamped timeout:** `requires` runs before the clamp (`intake.ts:320`, :348), and the requirement carries no timeout. Only the request gets the maximum, and the kernel's bound stays `toolCallMs`, as the draft states.
- **The grants over the mounts' parent:** the `create` grant serves only the host's materialisation. The box's `write.allow` drops every rule at or inside the parent, at the start, the resume and the verifier.
- **Also correct:** the mint exclusion (`shell` still minted), the guard's `tool` directive, the census, the `TESTS` order, the versions, and the PHASE LOG line at 1,783 bytes filled.

```
C: «resumed after a takeover through `resumeComposedRun` with the sender's session (`composed-resume.ts:282`), as `composed-skills-direct.test.ts:132–170` resumes, or through the engine's eviction and resume, as T94n.5's resumed case runs (`composed-mount.test.ts:247–257`).» ⇒ «started by the engine's `runs/start` on a skill engine (`skill-support.ts:109`, its `host` carrying the grants), stopped by the engine's drain (`composed-engine.ts:893–899`) and resumed by a fresh engine over the same world (`engineWorld`'s `w`, `engine-support.ts:72–75`), at its start-up sweep or through `runs/resume`, both through `resumed` (`composed-engine.ts:548–573`, :638), whose build carries that engine's sessions (:620); the sender's session for the re-invocation is opened there. Neither `resumeComposedRun`, whose options carry only `unpark` (`composed-resume.ts:52–56`), nor T94n.5's resumed case (`composed-mount.test.ts:247–257`, through `recovery-support.ts:117`) passes sessions, and a run without them activates nothing (`run-skills.ts:96`).»
C: «and the fixture backend sees no second command, while the mount is still on disk.» ⇒ «and the fixture backend sees no second command, while the mount is still on disk, read before the resumed run's terminal: that process began a copy (`run-parts.ts:481–482`), so its close after an `ended` exit empties the mount (`composed-run.ts:605–608`).»
C: «The mutant whose `ScriptRun.mount` is the other skill's is refused `script_invalid` by the exact-call check, with nothing run.» ⇒ «The mutant whose `ScriptRun.mount` alone is the other skill's, with the per-call hash and `requires` still on the named skill's mount, is refused `script_invalid` by the exact-call check, with nothing run (a mutant that also moves the hashed mount is refused first by the hash, `precondition_failed`).»
C: «  6. **`skill.script` joins the surface at the first activation of any skill,** with or without a script. A call naming a skill with no script is refused before any effect.» ⇒ «  6. **`skill.script` joins the surface at the first activation of any skill,** with or without a script. A call naming a skill with no script is refused before any effect.\n  7. **A nested call is decided with no command fact.** The plane's `nested` decides through `inputs.decide`, never `propose` (`run-tools.ts:849–874`), so the floor reads a nested script's words only as literal patterns, as it reads a nested `shell` call's. No landed source calls `nested`.»
C: «The last eight inserts landed at about 1.13, 1.75, 1.41, 1.38, 1.13, 2.1, 1.54 and 2.85 times their earlier prices.» ⇒ «The last eight code inserts landed at about 1.41, 1.38, 1.13, 2.1, 1.54, 2.85, 1.93 and 2.17 times their earlier prices (T94n.4c and T94n.5 last: `docs/build/pr/T94n.4c.md:146`, `pr/T94n.5.md:150`).»
L: «(6) `skill.script` joining the surface at the first activation of any skill, with or without a script |» ⇒ «(6) `skill.script` joining the surface at the first activation of any skill, with or without a script; (7) a nested call decided with no command fact, for `skill.script` as for `shell` |»
L: «the per-call hash and the refusals before any effect. The credentialed MCP egress is T94n.5b's, a later insert before T94n.6. The closes stay T94o's.» ⇒ «the per-call hash and the refusals before any effect. The closes stay T94o's.»
N: «AC4, over a takeover and resume as `composed-skills-direct.test.ts:132–170` uses, with the sender's session at the resume (`composed-resume.ts:282`), or over the engine's eviction and resume as `composed-mount.test.ts:247–257` uses.» ⇒ «AC4, over an engine-started run stopped by the engine's drain and resumed by a fresh engine over the same world through `resumed` (`composed-engine.ts:548–573`), whose build carries the engine's sessions (:620). `resumeComposedRun` (`composed-resume.ts:52–56`) and T94n.5's resumed case pass none, so no skill activates there.»
N: «opened, kind D, readings 1 to 6 for REC.2» ⇒ «opened, kind D, readings 1 to 7 for REC.2»
```

**Replacements tested:** I applied all nine, in order, to copies inside my directory. Each old string occurred exactly once, and the D-T94n.5a-1 row keeps its 7 cells.

**Validator:** run once, in the foreground, in tree mode with `--json` to a path in my directory, TMPDIR inside it and a `mktemp` shim first on PATH.
- **The copy:** a fresh 68f48f9a archive, with the drafts' insert-time blocks placed once each:
  - the chain row directly after T94n.5's `95n` row, and the contract;
  - the Plan extensions line;
  - CURRENT STATE: `nextTicket` T94n.5a, `updatedAt` 2026-12-07T23:49:51Z;
  - the PHASE LOG line;
  - the T117 note, and the D-T94-1 and D-T81-5 notes.
- **Result:** exit 0, 0 violations and 85 warnings. Those are the 84 accepted lines, all present, plus exactly one new `reqindex` line for `095n_T94n.5a`, which matches the line in ledger-lines § 6. There is no `ledger` line.

**Operator points:** none.

**Writes:** nothing was written outside `/private/tmp/claude-501/s/415467495153/scratchpad/T94n.5a-review-2/`, and that directory has been deleted. I ran no test, build, install or network call, and no git command other than the permitted `show`, `grep` and the one `archive`.

harness: claude-code/claude-opus-5-5/xhigh