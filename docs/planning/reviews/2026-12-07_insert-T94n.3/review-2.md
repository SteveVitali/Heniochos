REVIEW REVISE

1. **Blocking (security): the real cells' observations can't be built as written, or could pass falsely.** Covered by R1, R3, R4 and R10.
   - **Network counterpart can't be built.** Draft :118 has "the listener first accepting a test-side connect", but deliverable 7 loads `packages/sdk/test/no-network.ts`, whose `net.connect` and `createConnection` throw (:15–26). T61's sandboxed positive dial (`cases.ts:238–282`) has no composed form either, because `authorityOf` grants `exec` with `network: "none"` (`composed-support.ts:549–560`).
   - **A row plus `Operation not permitted` doesn't prove the program ran.** The registry rows are written at spawn (`backend.ts:499–517`), and `sandbox-exec` failing to exec the program also reads `Operation not permitted`.
   - **The env cell (:115) passes on empty output.** The composed allow-list is empty (`run-tools.ts:220–226`), and if the marker's name is an imported one, the command is refused with no process at all (`sdk-composed-macos.test.mjs:150–169`).
2. **Blocking (security, can't be built): deliverable 4's "second fake secret … granted `secret.use`" (:139, round 1's form).** Covered by R7 and R8.
   - Every `secret.use` grant is fingerprinted (`run-broker.ts:553–564`). But compile allows one binding per route slot, so a second grant is refused: at the model route's destination `config_invalid` (`egress/src/secrets.ts:233–239`), anywhere else `secret_unbound` (:225). The run never reaches a command.
   - The run's own `KEY` works instead. The guard checks fingerprints before credential patterns (`macos/environment.ts:52–59`), so the command is refused `secret_in_environment`. The no-fingerprints mutant then reads `credential_pattern_in_environment` and is still caught.
3. **Blocking (security): the fence case uses the wrong clock (:122).** Covered by R5 and R13.
   - The gate sets the fence deadline on its own clock, `ComposedRunDeps.clock` (`gate.ts:289`, :1129; `composed-run.ts:1304`). That is not the store clock that `resumedBy`'s `clock` sets (`recovery-support.ts:103–113`); `depsOf` pins it to a stepped 2026-01-01 (`composed-support.ts:680`).
   - The fence compares the deadline with the host clock (`backend.ts:254`), so as written it is already past. The wait loop is skipped (`macos/fence.ts:224`), and a killed group not yet reaped may read `group_survived`, so the case gets no confirmed stop. Round 1's B2 saw the mismatch but attributed it to `composed()`'s clock, which is the store clock.
4. **Advisory: git cell (:116).** The test must create the repo and the protected directories before the run, outside any profile, as T61 does (`cases.ts:368–372`), since `git init` writes `.git/config`. Each program must be granted through `host.programs`. The env citation is :359–367, not :358–366. R2.
5. **Advisory: wrong anchor for `superseded` (:125).** A stale writer's first late append is refused by the store's fence check (`sqlite.ts:778–779`, then `ledger.ts:1117–1118` and :1132–1134). The cited :933–937 covers only appends made after the lease is lost. R6.
6. **Advisory (host safety): teardown (:158).** A `finally` in the case body never runs while a timed-out body is still awaiting, so teardown must be in `afterEach`. R9.
7. **Advisory: ledger-lines § 2 still says "as proposed" for design point 2.** Ruling 1, point 2 rules it "as drafted"; `coord-1.py` fixed only point 1. R11.
8. **Advisory: notes § 9 counts are stale.** The PHASE LOG line is now 1,697 bytes with placeholders and 1,721 filled. R12.

**T94n.2b's three worker rulings change no seam T94n.3 relies on.**
- Ruling 1 only adds a README mirror in `effects`.
- Ruling 2's evidence (a built-in write goes through `ctx.exec.writeFile`, never the point's guard or `sandbox-exec`) means the protected-set and HOST-03d writes must be commands. The registry check at :118 already requires that.
- Ruling 3's egress ruling doesn't touch these cells, which run under `net: none`.

**Checked and sound:**
- HOST-03d matches ADR-222 decision 6, and its stop is written.
- The park record holds: the fence runs before the guard, and its record is appended whenever placements are non-empty.
- `stale_fence` holds at re-attach (`backend.ts:886–895`); the backend keeps no state outside its files.
- The mutants, the `repeatFence` and step 8b decisions, and the `unknown` surfacing all behave as described.
- The validator's `tool` directive is buildable (`guard.ts:966–977`), with a `wait` answer mapping to a refusal.
- `validationBudget` has no consumers beyond the listed ones.
- The broker connects (:486) before admission (:805).
- No collision with T94n.2b's seam. The probe, one-call-per-step and no-`modelPolicy` rules hold.
- The rows, dates, amendment notes, chain row, Plan extensions line (thirtieth, next T94n.4) and CURRENT STATE are right.

**Size:** 967 and 1,644, and the checkpoint at 632/1,074 stopping past about 1,144 (1,750×632/967), all add up. My replacements are about size-neutral, so about 106 of headroom remains, and the cut candidates (deliverable 5, then 3) still stand.

**PHASE LOG line:** 1,721 bytes filled after my replacements (none of them touches it).

**check-build-memory:** one foreground run, stamps 2026-12-04T22:27:07Z, every block placed exactly once. Exit 0, 0 violations, 80 warnings: the 78 accepted lines (none missing), the `reqindex` line for 095n_T94n.3, and `nextTicket 'T94n.3'` against the unlanded T94n.2b. Nothing else.

**Replacements:**
```
C: «`/usr/bin/env` run as the model's command prints only the run's allow-listed names, and not the marker.» ⇒ «`/usr/bin/env` run as the model's command exits 0, its output read from its settle, and prints exactly the names the case's allow-list wrap adds (deliverable 4's wrap, one fixture name at least), and not the marker. The marker is not an imported name: an imported name back in the environment refuses the command `secret_in_environment` with no process (T94d's case, `sdk-composed-macos.test.mjs:150–169`), and the cell would then pass on an empty output.»
C: «(`cases.ts:358–366`), added by the case's allow-list wrap (deliverable 4), since the composed run's allow-list is empty.» ⇒ «(`cases.ts:359–367`), added by the case's allow-list wrap (deliverable 4), since the composed run's allow-list is empty. The test makes the repository and the protected set's directories before the run, outside any profile, as T61's setup placement does (`cases.ts:368–372`), since `git init` writes `.git/config`, a protected path. Each cell's program, `/usr/bin/git` among them, is granted through `host.programs` (`composed-support.ts:562–573`), as T94d grants `ECHO`.»
C: «(`Operation not permitted`, the profile's EPERM; a refused connect never counts)» ⇒ «(`Operation not permitted`, the profile's EPERM; a refused connect never counts), read from the child program's own output naming the denied dial or path, never from `sandbox-exec`'s own failure to start the program, which also reads `Operation not permitted` and also leaves a registry row (`backend.ts:499–517`)»
C: «the listener first accepting a test-side connect, and a workspace read succeeding beside the outside read» ⇒ «the test's listener bound and listening on its loopback port before the command, so a dial the profile allowed would connect (the test process dials nothing: `packages/sdk/test/no-network.ts` throws on every connect; and the composed `exec` placement's profile is `net: none`, so no sandboxed dial is allowed to pair with), and a workspace read succeeding beside the outside read»
C: «The resuming composition's clock is the host clock plus an offset past the lease's expiry, so its takeover reads `lease_expired` and the fence's deadline, set on that clock (`gate.ts:1129`), stays ahead of the host clock the fence observes (`backend.ts:254`).» ⇒ «Two clocks of the resuming composition read the host clock plus an offset: its store clock (`composed()`'s `clock`, as `resumedBy`'s `clock` sets it), past the previous holder's lease expiry, so its takeover reads `lease_expired`; and its run's `ComposedRunDeps.clock` (through the resume's deps, as `resumedBy`'s `deps` option gives), which the gate's fence deadline reads (`gate.ts:289`, :1129; `composed-run.ts:1304`), since `depsOf` sets a stepped clock at 2026-01-01 whatever the composition's (`composed-support.ts:680`). So the deadline stays ahead of the host clock the fence observes (`backend.ts:254`; `macos/fence.ts:224`); left at 2026-01-01, the fence never waits, and a killed group not yet reaped may read `group_survived`, unconfirmed. Each later composition's offset passes the one before it by more than the lease's term, and stays small, so a surviving group's wait (the offset plus `fenceMs`, 10 s) ends inside the 120 s case limit.»
C: «refused `superseded` by the store (`ledger.ts:933–937`)» ⇒ «refused `superseded` by the store's fence check (`sqlite.ts:778–779`; `ledger.ts:1117–1118`, the lease then lost at :1132–1134; any later append at :973–975, :933–937)»
C: «adding to the command's `environment.allowlist` a variable, not credential-shaped and not an imported name, whose value is that secret's: a second fake secret imported through `composed()`'s `env` and granted `secret.use` (`KEY` is credential-shaped).» ⇒ «adding to the command's `environment.allowlist` a variable that is not an imported name, whose value is the run's bound fixture key (`KEY`, granted by the user layer's `SECRET_USE`, `composed-support.ts:72`, :544, :590). A second `secret.use` grant cannot serve: at the model route's destination compile refuses it `config_invalid` (one binding per route slot, `egress/src/secrets.ts:233–239`), and at any other `secret_unbound` (:225), so that run never reaches a command. The guard checks fingerprints before credential patterns (`sandbox/src/macos/environment.ts:52–59`).»
C: «the request built without `fingerprints` lets the command run and fails the real case.» ⇒ «the request built without `fingerprints` refuses the command `credential_pattern_in_environment` instead (`KEY` is credential-shaped), not by fingerprint, and fails the real case's `secret_in_environment` assertion.»
C: «teardown, in `finally` or `afterEach` so it runs on a failure or a timeout too,» ⇒ «teardown, in `afterEach` so it runs on a failure or a timeout too (a `finally` in the case's body never runs while a timed-out body still awaits),»
C: «each command's group in the fence registry and its failure the OS's.» ⇒ «each command's group in the fence registry and its failure the OS's, read from the child program's own output; the `env` command exits 0.»
L: «the second takeover beside T94n.2b's reader, as proposed, each cut» ⇒ «the second takeover beside T94n.2b's reader, as drafted, each cut»
N: «1,647 bytes UTF-8 with placeholders, newline excluded. Filled with a 7-character base, `stevenvitali/heniochos-spec1-t94n-2b`, a 10-character date, `2` rounds and a ruling name of about 50 characters, it is about 1,710.» ⇒ «1,697 bytes UTF-8 with placeholders, newline excluded. Filled with a 7-character base, `stevenvitali/heniochos-spec1-t94n-2b`, a 10-character date and `2` rounds, it is 1,721.»
N: «and the resuming composition's store clock is past expiry (`resumedBy`'s `clock`).» ⇒ «and the resuming composition's store clock is past expiry (`resumedBy`'s `clock`), with its run's `ComposedRunDeps.clock` on the same host-based clock, since the gate's fence deadline reads that one (`composed-run.ts:1304`; `composed-support.ts:680`).»
```
Each old string occurs exactly once at its turn (checked in memory, in order).

**Operator points:** none.

**Writes:** none in the repository or the build worktree. I created only `/private/tmp/claude-501/-Users-stevenvitali-Heniochos/4a8458b2-ffe3-4b5d-8922-5b9ce31e1298/scratchpad/T94n.3-review-2/` (the archive copy, the placed blocks, the `mktemp` shim, TMPDIR and the report), and I deleted it.