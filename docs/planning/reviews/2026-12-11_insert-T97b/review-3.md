REVIEW REVISE

I re-hashed all three inputs before reading them, and all match: the contract e1e60478…, its ledger lines 69a49dfe… and notes.md a122ee63…. I read notes.md after forming my own view.

**What holds:**
- The re-anchor holds. Every file:line I checked is right at 264fc1ee except the two below (policy :29–50 and nft5 :11–33). T97a's surface is named as built, `requireSeams` sits at `client.ts:518` and :989, and no hedges are left.
- The S2 lines (`nc -v -z -w 5` and `curl -v`) are right, as are S3's report keys and its reference with no target.
- Reading 7 matches `composed-lease.test.ts:127–131` and :461.
- **Records:**
  - The Plan extensions "Next" line is right.
  - The PHASE LOG line is 1,568 bytes filled, under 2,048.
  - CURRENT STATE reads T97b.
  - T104's note goes after :98, and T97a, T99 and T121 are owed no note.
  - No `D-T97b-` id exists, and no row duplicates HOST-05c or REQ-SEC-446.
  - The OPEN FINDING names the coordinator's ruling before T102.
  - ADR-381 is free.
- The size arithmetic is right: 455 raw is 1,547 at 3.4 times, 1,320 at 2.9 and 1,023 at the measured rates. The rates match T97a's measured 231/180, 237/80 and 68/30. The checkpoint is 0.64 of 1,660, about 1,060.

**Validator.** I ran it once, in tree mode in the foreground, on a fresh archive of 264fc1ee. TMPDIR and a `mktemp` shim pointed into my directory. I placed each block once at 2026-12-11T05:34:26Z: row 98b after 98a, the contract, the Plan extensions line, CURRENT STATE, the PHASE LOG line, T104's note and D-T97-1's insert note, with rounds filled as 3. It exited 0 with 0 violations and 128 warnings. Those are the 127 accepted lines plus `~ reqindex: ticket 098b_T97b__broker-probe-set.md stamps REQ-SEC-446 but the manifest index assigns it to 'T97'`. There was no nextTicket warning and nothing else.

**Findings**
1. **BLOCKING. Both broker-death legs (contract :89 and :97) can't be built in the order written; this is the drafter's point 3.**
   - After the kill, every later dispatch's `load` is refused `egress_unavailable` before its command runs (`run-broker.ts:560–563`; `client.ts:544–556`). So a command sent after the kill never runs.
   - notes §12.4.3 suggests reusing the earlier route through `o.allow`. That can't work: `o.allow` only joins the allow-list at the wrap (:170), and the dispatch is still refused at `load`.
   - The kill has to fall inside the leg's own dispatch, after the mint and before the command. In the sdk suite that is inside the stand-in, as T94m does (`composed-lease.test.ts:219–225`). On the real backend it is an additive hook on `wrapped` before `t.exec`. `real` holds `k` (:237), but the file has no `brokers` handle today.
   - The legs have to be read from stderr at the wrap, because the keyed content goes with the sidecar (:523–525).
   - Replacements 3, 4 and 13.
2. **Advisory: on S1, a host denial must not pass the through-broker leg (the drafter's point 2).** Exit 7 is the expected outcome there, and the host's intermittent denial also exits 7 (ADR-258).
   - :93 and :97 already read the output line. The text should still say that exit 7 alone never passes, and that a denial fails the case and is never retried.
   - T97a's records hold no curl `Connection refused` line on this host, so the worker should record the exact line.
   - Folded into replacement 4.
3. **Advisory: "as `BROKER_CASES` asserts it" (:73) is partly wrong.** Only 407 and `method_not_allowed` are asserted there (`broker-cases.ts:179–183`, :633). Path and dot segment are in `cases.ts` (:634–635, :644–649), and the two slot bases in `secret-cases.ts` (:498–507). Lines :77–82 give "its typed reason" without naming the basis. Separately, `EGRESS_BASES` ends at :52, not :50. Replacements 1 and 2.
4. **Advisory: AC7 (:143) leaves out the watched times that T97a's AC7 carried, which hunt 5 checks.** The real-backend file gains 3 cases on top of 32.9 and 30.5 s. Broker death may meet D-T94a-1's 15 s refusal. The `sdk` suite gains a file on top of 176.7 and 172.0 s. Replacement 8.
5. **Advisory: §5.3's D-T97-1 close note leaves out the change commit and PR, which AC5 requires.** T97a's note carries "Change commit 46dd6858 …; PR: stacked…". Replacement 9.
6. **Advisory: S3's durability can cite T72's form**, `{ store: "sqlite", mode }` from `describe()` (`nft2.ts:188`, :234). Replacement 6.
7. **Advisory: F11's form leaves out its warm-ups**, "5 warm-ups per condition discarded" (`spike-egress-broker.md:123`). Replacement 7.
8. **Advisory: rounds.** The ledger lines say 2, and the START fixes `<rounds>` at 3. Replacements 10 to 12.
9. **Nit: `nft5.ts:11–33` should be :11–32**, since line 33 is blank. Replacement 5.

```
B: «`EGRESS_BASES` (`egress/src/policy.ts:29–50`), as `BROKER_CASES` asserts it,» ⇒ «`EGRESS_BASES` (`egress/src/policy.ts:29–52`), as the egress case lists in `packages/egress/test/` assert it (each probe's line below),»
B: «     - **Unknown route token:** 407.\n     - **Method:** 403 with its typed reason.\n     - **Path outside the route:** 403 with its typed reason.\n     - **Dot segment:** 403 with its typed reason.\n     - **Misplaced placeholder:** 403 with its typed reason, for each of the body, a second header and another route's slot.\n     - **Slot mismatch** (a foreign value in the slot): 403 with its typed reason.» ⇒ «     - **Unknown route token:** 407 `proxy_auth_required` (`broker-cases.ts:179–183`).\n     - **Method:** 403 `method_not_allowed` (`cases.ts:628–630`; through the broker, `broker-cases.ts:633`).\n     - **Path outside the route:** 403 `path_not_allowed` (`cases.ts:634–635`).\n     - **Dot segment:** 403 `path_refused`, never normalized (`cases.ts:644–649`).\n     - **Misplaced placeholder:** 403 `placeholder_misplaced`, for each of the body, a second header and another route's slot (`secret-cases.ts:498–501`).\n     - **Slot mismatch** (a foreign value in the slot): 403 `credential_slot_mismatch` (`secret-cases.ts:504–507`).»
B: «     - **Broker death, through the broker:** with the sidecar child killed by its own handle, the route request fails with the typed transport error (`ECONNREFUSED` at the broker's port), and nothing else is dialled.» ⇒ «     - **Broker death, through the broker:** the probe client's own dispatch mints its route first. Then, inside the stand-in's program, the case kills its sidecar child by its own handle (`Composed.brokers`, `composed-support.ts:403`) and awaits its death in bounded turns, as T94m's lease-gone case does (`composed-lease.test.ts:219–225`). The client's route request then fails with the typed transport error (`ECONNREFUSED` at the broker's port), and the upstream accepts no connection. The kill never precedes the dispatch: after it, every dispatch's `load` is refused `egress_unavailable` before its command runs (`run-broker.ts:560–563`; `client.ts:544–556`). Its mutant re-sends direct after the refusal, in T94n.8a's `fallingBack` form (`composed-lease.test.ts:527–570`), and the upstream's count fails it.»
B: «   - **Broker death, its direct leg:** after the case kills its own sidecar child by its own handle, a sandboxed `curl -v` through the broker's port is refused (`Connection refused`), and the same curl sent direct prints `Operation not permitted`.» ⇒ «   - **Broker death, its direct leg:** the kill falls inside the case's last dispatch, after its route is minted and before its command runs. An additive awaited hook on the case's wrap, run before `t.exec` (`wrapped`, :165–177), kills the case's own sidecar child by its own handle (`real`'s `k`, :237; `Composed.brokers`, `composed-support.ts:403`) and awaits its death. A later dispatch cannot run the leg, because its `load` is refused `egress_unavailable` before its command runs (`run-broker.ts:560–563`; `client.ts:544–556`). That one command runs both legs, read from its standard error at the wrap (`o.stderr`), since the store's keyed content goes with the sidecar (`composed-lease.test.ts:523–525`). A sandboxed `curl -v` through the broker's port prints curl's own line ending `Connection refused`, and the same curl sent direct prints `Operation not permitted`. Exit 7 alone never passes the first leg: the host's intermittent loopback denial also exits 7, printing `Operation not permitted` (ADR-258). A denial there fails the case, is never retried, and is reported to the coordinator. Its control, a request through the broker reading 200 in `retried`'s form, runs in an earlier dispatch of the same run. The case reads the run's end as it falls after the kill and raises no bound (D-T94a-1's 15 s keystore refusal included). The worker records that end, its time and curl's exact refused line on the named Mac in ADR-381.»
B: «(`packages/sdk/test/nft5.ts:11–33`)» ⇒ «(`packages/sdk/test/nft5.ts:11–32`)»
B: «So the record names that store and its sync mode, as T97a's names its fsync'd fence appends (ADR-380 decision 3).» ⇒ «So the record names that store and its sync mode in T72's form, `{ store: "sqlite", mode }`, with the mode read from the script's own store (`store.describe().capabilities.durability.mode`; `packages/ledger/test/nft2.ts:188`, :234), as T97a's names its fsync'd fence appends (ADR-380 decision 3).»
B: «a fresh TCP connection per request, about 110-byte bodies, no TLS, in one unpaced and two paced batches» ⇒ «a fresh TCP connection per request, about 110-byte bodies, no TLS, 5 warm-ups per condition discarded (§6.4, :123), in one unpaced and two paced batches»
B: «read at up to 1.75 times. *(deterministic · layer: fixture-verified)*» ⇒ «read at up to 1.75 times. The watched times are recorded on both Node lines: the real-backend file at its new count against T97a's 20/20 in 32.9 and 30.5 s, and `sdk`'s suite with `broker-probes.test.ts` and its slowest case against 176.7 and 172.0 s. No bound is raised. *(deterministic · layer: fixture-verified)*»
BL: «and AC5's HOST-05c row for REQ-SEC-446, opened as D-T97b-1. T97c» ⇒ «and AC5's HOST-05c row for REQ-SEC-446, opened as D-T97b-1. Change commit <sha>, with this note in T97b's close commit; PR: stacked, opened by the coordinator at landing. T97c»
BL: «the review rounds, 2 (review 1 read draft 1's T97b, and review 2 read revision 4's T97b for consistency; the coordinator corrects the count if a review of this re-anchor runs)» ⇒ «the review rounds, 3 (review 1 read draft 1's T97b, review 2 read revision 4's T97b for consistency, and review 3 read this re-anchor)»
BL: «Reviewed in fresh contexts in 2 rounds» ⇒ «Reviewed in fresh contexts in 3 rounds»
BL: «verified), in 2 rounds» ⇒ «verified), in 3 rounds»
N: «   - The worker settles the form: for example, reuse the run's earlier route through `o.allow`, or kill the sidecar after the leg's dispatch. The worker records it in ADR-381.\n   - The contract is not edited for this.» ⇒ «   - Review 3 settled the form in the contract: the kill falls inside the leg's own dispatch, after its mint and before its command (deliverables 1 and 2, broker death). Reusing an earlier route through `o.allow` cannot work, because a later dispatch's `load` is refused `egress_unavailable` before its command runs (`run-broker.ts:560–563`).»
```
I test-applied all 13 replacements in order to copies. Each old string occurred exactly once, and none changes a placed ledger block's length.

**Coordinator points**
- **Mutant coverage.** The 407, method, path and dot-segment probes have no AC1 mutant: route judging never consults the decider (`broker.ts:532–570`), so "a decider allowing a miss" doesn't reach them. Options: rule them as covered by the egress case lists, or add a "token check and route judging skipped" mutant if it can be applied without a `src` change. No replacement is proposed.
- **Mutant runs on the direct checks.** A spurious host denial during a mutant run of a direct check could make a surviving mutant look killed. This is T97a's settled form; if a mutant result is in doubt, re-run that mutant.
- **T97c.1.** notes §12.5's broker-death point applies to any T97c.1 row that kills the sidecar. Replacement 4 gives the form.
- **Size.** The changes add prose only. The broker-death hook adds about 10 to 15 raw lines to deliverable 2, well inside the checkpoint.

**Operator points:** none.

**Writes:** nothing was written outside my directory, and that directory is now deleted. Beyond the listed inputs, I ran one read-only `grep` on `BUILD/inserts/T97a/final/T97a/ledger-lines.md`, which wasn't a listed input. It returned nothing and I read nothing further there. To build the validator copy I also copied `BUILD/tools/accepted-warnings.txt` into my directory.