# T94n.9a: the drafter's notes

Drafted 2026-12-08 (first draft from 2026-12-08T06:04:47Z, at be20d9a3) and revised 2026-12-09 (from ruling 3 for T94n.9a; these notes written 2026-12-09T02:36:54Z, stamps from `date -u`) by one fresh-context drafter on claude-code/claude-opus-5-5/xhigh, under the START `_coordinator/2026-12-08-T94n.9a-drafter-start.txt` (SHA256 `bb9995c0fae842abc0bebb96c1666ce19c66a50677a5dad1422a7981d10d9c41`). The revision read the repository at c70423f1 (T94n.8a's close) only, through `git show`, `ls-tree` and `grep` there and one `archive` for the validator. The first draft's notes are frozen in `round-1/` and `r1-applied/`.

## 0. Inputs, re-hashed equal before reading

- **At this revision:**
  - ruling 3 for T94n.9a `31de92b7…64d26568`; ruling 2 for T94n.9a `6d3d4fd8…6aa329a`; review 1 `a85b2106…24cce89a`;
  - the working files at the revision's start, review 1 applied: contract `51f8f329…6bee557`, ledger lines `ae3b8afc…1b45b03`, notes `c703aabf…6fe921f4`;
  - T94n.9's `round-2/` [T94n.9]: contract `40f26907…3e9c97a`, ledger lines `8a6d714e…c105c`, notes `2c543613…191ccd`; ruling 4 for T94n.9 `c6539261…2d1ad5e636`;
  - the chain notes, `BUILD/chain-notes.md` `60667f4b…c45fdbd283`: the sections FIX.0 to T94n.8a, and "Records";
  - `BUILD/tools/accepted-warnings.txt` `9021f80b…45fc7b3b` (105 lines).
- **At addendum 1 to ruling 3** (§ 13):
  - the addendum `534d757e…f2d18ecf`; ruling 5 for T94n.9 `0a5d6c88…02fd308f8`;
  - T94n.9's final text, `r2-applied/` [T94n.9]: contract `9ec102a5…2ba73f08`, ledger lines `19cbe57d…989152dd7`, notes `2c543613…191ccd` (unchanged);
  - review 2 of T94n.9 `af884080…dea38b5324`, finding 9 and the replacements it cites only;
  - `BUILD/tools/accepted-warnings.txt` at the rerun, `9a1748a0…e83359db2` (106 lines: T94n.9's reqindex line appended).
- **At the first draft (be20d9a3):** the START; T94n.9's `r1-applied/`; T94n.9's drafter START; rulings 1 and 2 for T94n.9; ruling 2 for the T94n split; worker ruling 1 for T94m; the chain notes at be20d9a3; `plan-r2.md`; and the then-stubs' contracts (T94n.6a to T94n.8a). Their hashes are in `r1-applied/notes.md` § 0.

## 1. The choices

1. **The restart's settlement lives in `RunLeases`** (`restart()`), not in `composed-run.ts`. `RunLeases` already holds the spend, the run, the model and `exec` placements and `settle`/`settleStep`, so the settlement reuses `settleStep`'s three paths (release, hold then reconcile) with no new mechanism.
2. **The recorded leases come from `brokerRestartOf`'s existing read** (`run-broker.ts:118–135`; called at `composed-resume.ts:229`), not from a second pass over the run stream. It already reads `egress.request.decided` (`OBSERVED`, :110). One more field on the internal `BrokerRestart` (:105–109) carries `{ lease, placement }` to `runLeases`.
3. **It is called from the hand-over's `admit`** (`composed-run.ts:1796–1807`), after `budget.open` (:1803), so the meter's committer is bound (`run-budget.ts:215–219` throws before `open`). A refusal throws `RefusedError`, so the port's catch (:1925–1942) closes, releases the run's lease and answers `resume_refused`, as T94n's admission does.
   - **Every recovery act follows it,** since the admission runs in `recover`'s guard (`admittedAt`, :1809–1834; the guard :1811–1822) and the resumer calls `recover` on every resume (`effects/src/resume.ts:684`).
   - **Every resumed grant follows it,** since `budget.renew` answers null until the kernel makes the guard (ADR-335 decision 10).
4. **The fail-closed form for an unmatched reservation is consumption, not refusal** (contract Notes, "The fail-closed form"; settled by ruling 2 for T94n.9a, point 4).
5. **`settleStep`'s model test reads `=== inputs.model`** in place of `!== exec` (:152), and releases only a reservation still `dispatched`. It is equivalent for every landed grant (`eligible`, :81–82). It makes the release path unreachable for an unmatched reservation, with placement `""`. Mutants U1 and U2 revert each half.
6. **The pin is `reservationOf` re-exported.** `lease-support.ts`' copy (:156–157) becomes a re-export of `src`'s `leaseReservation`. Four landed assertions in `composed-lease.test.ts` (:100, :107, :160, :303) already compare it with the real child's committed reservations, so they become the pin with no change. Mutant C1 fails them.
7. **AC2's stop is at the first model call,** so no committed decided record names its lease, and the outcome is deterministic: consumed whole (the unmatched path on the real child). The matched release path is AC1's internal leg (a).
8. **The held branch reuses T94n.9's registry, slot and end** [T94n.9]. It differs only in the meter: the live one, so no key copy, history read or retire. The release retries `revision_stale` under a fresh operation id per try, since the guard steps on the same book and a retried id with a new revision is refused `operation_conflict` (`meter.ts:589–606`, :620).
9. **`releases` binds at `startRun` for AC4.** With production `exports` empty, the engine's two passes have no observable effect without the test-only probe, which the engine binds nowhere (ruling 2 for T94n.9a, point 4).
10. **AC4 extends `composed-secret-use.test.ts`** rather than a new file. It reuses its `credentialed` helper (:90–151) and the export case's item (:231–252); the file already loads `./loopback.js` and is in `TESTS`.
11. **The held-orchestrator stub is a worker thread,** since `SharedArrayBuffer` wakes cross threads, not processes. It wakes the test's thread on its socket's `'end'`, the child's FIN once its client has read the response's end; the child's settlement may follow the wake (reading (7)).
12. **The resumed drive's close is not added** (contract Notes). With reading (10) ruled out, no case can fail without it.
13. **No kill anywhere.** AC2's resumed turns are text only, so no command path runs and ADR-337 decision 6 binds nothing. AC2's stop is inside the first model call, so ADR-340 decision 10's window is not met.
14. **Brokered routes only** (ruling 3, point 3): no mode test, since only the broker's lease gate makes a `lease-` reservation and a route's mode is fixed at admission (§ 4).
15. **Deliverable 5 is kept,** in T94n.9's § 11.9 form, with the order part and the slot marking added (§ 8).

## 2. The seams with T94n.9's revision [T94n.9]

- **ADR-363 and `sdk` 0.17.1** are T94n.9's. T94n.9a sizes from 0.17.1 and takes ADR-364.
- **`run-disclosure.ts`:** T94n.9a adds the held branch over the live meter and `revokeAll()` with its slot marking and latch, in the form of the registry's `erase`, which marks every slot on its scopes, opened or not, and keeps the scopes. The registry, the slot, the per-run order with `resumed` and the end stay T94n.9's. T94n.9's release op is `op-disclosure-<decision id>-release`; the held branch's retry takes `-release-<n>` per try.
- **`engine-content.ts`:** T94n.9a removes `decide`'s held-run step and `PLAINTEXT_UNAVAILABLE` with its comment, which names T94n.9a. The one-run bound stays.
- **`composed-engine.ts`:** `keep` keeps the new `StartedRun.budget` beside `fencesOf`. T94n.9's held check reads it. `drain` (:915–935) takes the revokes.
- **The accounting stream:** a restart's lease settlement leaves `disclosure-<decision>` alone (`lease.ts:495`), whether released or held under T94n.9's reading (11).
- **The per-run order:** `resumed` takes the run's slot before its `claim`, with no `await` between finding it free and taking it, after waiting out an in-flight export, and frees it at `keep` or its refusal. So the hand-over's settlement follows any export begun before the resume, held-branch exports included; one begun after `keep` may overlap it on the same live meter (contract, deliverable 1); and an export that waited on a resume meets the held check after `keep` (the live meter) or after a refusal (the unheld path). The held branch reads `keep`'s entry only after the slot is taken.
- **`engine-disclosure.test.ts`:** AC2's held-run leg changes (§ 5); AC3's retried release, AC6's drain leg over T94n.9's latched destination, and AC6's unopened-slot leg over the stubs of T94n.9's internal barrier case are added.
- **The mutant names.** T94n.9's final text uses O1, S1, P1, S2, B1, H1, R1, E1, E2, G1 and W1. This draft's colliding names are renamed: S2 → S3, R1 → R2, B1 → B2, G1 → G2. D1 came with deliverable 5 and is this ticket's; D3, D4 and D5 are new. None clashes.
- **The rows:** D-T94n.9-2 (REC.2, eleven readings) takes T94n.9a's close note: reading (6)'s `drain` met, reading (8) ended. D-T94n.9-1 (kind F, the `request_not_stored` hang) is T94o's and takes nothing.
- **`TESTS`:** T94n.8a's three files end it at c70423f1 (`live-safety.test.ts:278–280`); T94n.9's go after them, and T94n.9a's after T94n.9's.

## 3. The re-anchor at c70423f1

**What changed against the be20d9a3 anchors:**
- `run-broker.ts` (651 → 748): `brokerRestartOf` :108–125 → :118–135, `OBSERVED` :100 → :110, `close` → :641–645, `runLeases` binding :306–313, `admitNamed` (T94n.8a) :655 before `leases.admit()` :473.
- `composed-run.ts` (to 2,464): `admit` :1735–1746 → :1796–1807; the port's catch :1868–1880 → :1925–1942; the resumed writer → :1913–1923; `StartedRun` :402–411 → :412–421; `startRun`'s destructure → :545–557, return → :567–584; `runBudget` → :736; `runFlow` → :771.
- `composed-resume.ts` (335 → 347): the restart call :221 → :229; `connectRunBroker` → :215; `takenAccount` → :286; the destructure → :73–86, return → :95–101, the five forwarded options → :294–300.
- `composed-engine.ts`: `keep` :525–542 → :533–550; `drain` :893–913 → :915–935; `engineRelease` → :769–778; the launch's options → :694–703; `buildOf`'s → :623–629.
- `composed-lease.test.ts` (512 → 630): the pins :94, :101, :154, :297 → :100, :107, :160, :303; the broker-gone case :209–238 → :215–244.
- `sidecar.test.ts` :91–97 → :92–97; `credentialed` :89–151 → :90–151; the export case :231–253 → :231–252; `budget/test/lease.test.ts` :1–64 and :14–63 → :1–66 and :14–65; `lease-support.ts`' `startLeased` :119–131 → :119–130.
- Unchanged: `run-leases.ts` (227), `lease-support.ts` (186), `meter.ts` (`budget` 0.4.1), `run-flow.ts` :579 and :602, `release.ts` :498–510.

**Defects found and fixed:**
1. The contract's mutant names S2, R1, B1 and G1 collided with T94n.9's revision; renamed S3, R2, B2 and G2.
2. § 11.9's order ("a revoke queued behind a slow handoff must not hold the runs' stop") had no leg in T94n.9's form; AC6 gains "the order", with mutant D3.
3. The staleness gap cited ADR-305 decision 3 alone; it is decisions 2 (the conditioned sink) and 3 (the meter, one account per run).
4. These notes cited `eligible` at :83–84; it is :81–82.
5. AC2, AC3 and AC5 did not say why T94n.8a's held attempt is not met; each now does (§ 4).
6. AC1's reservation (g) sat only in U2's mutant text; it is now in AC1's list, with its expected step.
7. The ADR numbers: this ticket's was ADR-362 and T94n.9's ADR-361; they are ADR-364 and ADR-363. ADR-342's Revisit trigger (:155) also names T94n.9 for the resumed lease gate, so ADR-364's header records it beside ADR-362's consumer line, and the frozen-ADR lists add ADR-342.
8. The REC.2 row the close notes is D-T94n.9-2, not D-T94n.9-1 (which is T94o's hang).
9. AC9 and the close notes add D-T43-7, since `drain`'s revokes give HOST-04u a second revoke source (T94n.9's close note names it [T94n.9]).
10. The held-orchestrator Goal bullet said the child settles its attempt during the block; reading (7) does not observe that, so the bullet now says so.
11. (Coordinator, at addendum 1.) AC6 still read "D1 (T94n.9's)"; D1 is this ticket's, and AC6 now writes the drain leg and its mutants in full, not "in T94n.9's AC3 form".
12. (Addendum 1, point 2.) `revokeAll()` stopped live disclosures only, so an export decided before `drain` and opened after it would reserve and decrypt; it now marks every slot and latches the registry (§ 8).

**Where the code departs from § 11.2** (T94n.9's round-2 notes [T94n.9]): `meter.ts`' `AccountMeter` is :195–222, not :195–221; `StartedRun` is :412–421 with its doc at :411; `secret.ts`' `isCovered` is :100–102 and the check's list :104–108. The rest holds.

**Found beyond § 11.2:** `brokerRestartOf` already reads the decided records on a resume (choice 2); `settleStep`'s release test would release an unmatched reservation (choice 5); `startRun` and `resumeRun` spread the built run's rest into the public run, and `resumedBuild` forwards five options only; `startLeased` sets `host.secret` to the stub's `127.0.0.1:<port>`, so the route's destination is a valid export destination id (`engine-content.ts:55` admits `.` and `:`); `createDisclosureGate`'s reservation is `disclosure-<id>` (`lease.ts:495`) and the guard's `guard~<16 hex>~<attempt>` (`guard.ts:272–274`), neither starting `lease-`.

**Landed facts checked against the code:** the thirteen versions of ruling 3, point 3, each read from its `package.json` at c70423f1 (and `compose` 0.4.1, `verify` 0.4.2 among the rest, unmoved); `TESTS` ending `test/composed-held-attempt.test.ts` at :280; ADR-362 decisions 2(b), 3 and 5 and its consumer line; the chain notes' T94n.8a section (D-T59-5 left OPEN for T94n.9 and T97).

## 4. T94n.8a's forms (ruling 3, point 3)

- **A `direct` run.** The resumed lease gate settles `lease-` reservations, and only the broker's lease gate makes one. A `direct` run's model calls bypass the broker (ADR-362 decision 3, relaxation 1), so its account holds no model lease and its decided records name none; any `lease-` reservation on it is a brokered `exec` call's, consumed whole as the fail-closed path does. A route's mode is fixed at admission and a resume takes the start's (decision 2(b)), so the gate meets brokered routes only and needs no mode test. Recorded in deliverable 1, the Goal, reading (2), ADR-364 (AC8), and the T97, T104 and T121 notes.
- **ADR-362's consumer line** names T94n.9 for the resumed lease gate; AC8 has ADR-364's header record it as this ticket's, beside ADR-342's Revisit trigger (:155).
- **The held attempt** (decision 5) meets none of the cases. AC2's stop precedes any command, so nothing is in doubt at its takeover. AC3's and AC6's held runs are driven in an approval wait and never taken over. AC5's run starts fresh and completes. A command the worker adds before AC2's stop would need its result recorded before the stop.

## 5. The landed assertion, before and after

- **`engine-disclosure.test.ts`, AC2's held-run leg** [T94n.9].
  - **Before:** refused `plaintext_unavailable`, nothing recorded; the run completes and its next append is not stale.
  - **After:** delivered over the live meter, its reservation and release on the run's own accounting stream; the run completes and its next append is not stale.
  - Its title changes with it; T94n.9's H1 is superseded by H2.
- **`lease-support.ts`' `reservationOf`:** a support line, re-exported from `src`. No assertion changes.
- **`settleStep`'s test:** no landed case reaches a grant on a placement other than the model's or the `exec` placement's, or a held model reservation, so none changes.
- **`composed-secret-use.test.ts`:** two cases added and its helper given the `release` input. Its landed cases are unchanged: without `release` the default is the landed `() => false`.

## 6. Size by file, and the checkpoint

On the earlier prices (an `sdk` composed case about 46, a leg about 15 to 25, a source mutant 0, source counted by its lines), then 2.1 and 2.8 times:

| file | deliverable | earlier | 2.1× | 2.8× |
|---|---|---|---|---|
| `src/defaults/run-leases.ts`: `leaseReservation` 4, `restart` in the interface 3 and its body 26, the model and `dispatched` tests and the header 5 | 1 | 38 | 80 | 106 |
| `src/defaults/run-broker.ts`: `BrokerRestart.leases`, its read, the `runLeases` input | 1 | 6 | 13 | 17 |
| `src/defaults/composed-run.ts`: the hand-over's call 6; `StartedRun`/`BuiltRun.budget`, their sets and the destructure 7; `BuildOptions.release` and its pass 3 | 1, 2, 3 | 16 | 34 | 45 |
| `src/defaults/composed-resume.ts`: `budget` on `resumeRun`'s `StartedRun` and its destructure 2; `release` forwarded 1 | 2, 3 | 3 | 6 | 8 |
| `src/defaults/composed-engine.ts`: the map, `keep`'s set and drop, the held input and the refused-resume path 10; the two `release` passes 3; `drain`'s order 10 | 2, 3, 5 | 23 | 48 | 64 |
| `src/defaults/run-disclosure.ts` [T94n.9]: the held branch, the release's per-try retry and the slot 16; `revokeAll()` with the slot marking and the latch 8 | 2, 5 | 24 | 50 | 67 |
| `src/defaults/engine-content.ts`: `PLAINTEXT_UNAVAILABLE`, its comment and `decide`'s step 2 removed | 2 | 12 | 25 | 34 |
| `src/defaults/run-flow.ts`: `RunFlowInputs.releases` and its two uses | 3 | 4 | 8 | 11 |
| `test/lease-support.ts`: the re-export | 1 | 3 | 6 | 8 |
| `test/resumed-leases.test.ts` (new): the stand-in meter and frames 26, the seven-reservation case 52, the refusal leg 20 | 1 | 98 | 206 | 274 |
| `test/composed-resumed-lease.test.ts` (new): the case 46, the resume's glue 16 | 1 | 62 | 130 | 174 |
| `test/engine-disclosure.test.ts` [T94n.9]: the held export 46 and its no-stale part 15; the retried release 15; the `budget` key 4; the drain leg 22 and its order 8; the unopened slot 18 | 2, 5 | 128 | 269 | 358 |
| `test/composed-secret-use.test.ts`: two cases and the release over the store | 3 | 66 | 139 | 185 |
| `test/composed-held-orchestrator.test.ts` (new) | 4 | 52 | 109 | 146 |
| `test/fixtures/held-stub.worker.mjs` (new) | 4 | 34 | 71 | 95 |
| `test/live-safety.test.ts`: `TESTS`; `package.json` | 8 | 8 | 17 | 22 |
| **T94n.9a** | | **577** | **1,212** | **1,616** |

The by-file 2.1× and 2.8× columns round each row, so they sum to 1,211 and 1,614; the totals are the whole's (577 × 2.1 and 577 × 2.8, rounded).

- **By deliverable:** 1, 213 (447, 596); 2, 127 (267, 356); 3, 77 (162, 216); 4, 86 (181, 241); 5, 66 (139, 185); 8, 8 (17, 22).
- **Against review 1's applied text** (455): deliverable 1 +24 (the `dispatched` test 2; AC1's frames' `lease_unknown` and (g) 22); deliverable 2 +27 (the destructures, per-try ids, slot and refused-resume path 8; the retried release 15; the `budget` key 4); the forward, the raw socket and the bound +5. Review 1 put its fixes at about 40; priced by file they are 56, so 511 without deliverable 5.
- **Deliverable 5 against T94n.9's 33** (`revokeAll` 2, `drain`'s revoke and order 10, the leg 21): `src` 18 (`revokeAll` with the slot marking and the latch 8, `drain` 10), the leg 22, the order's part 8, which § 11.9 states and no leg of T94n.9's checks, and the unopened slot's internal leg 18 (addendum 1). 66 in all.
- **The size rule** (START ruling 6): without deliverable 5 it is about 1,431 at 2.8 times, under about 1,500, so the held-orchestrator case stays. With it, 1,616, under 1,750 with about 134 to spare: no stop.
- **The checkpoint:**
  - **First:** deliverable 1's `src` (`run-leases.ts` 38, `run-broker.ts` 6, the hand-over's call 6), the pin (3) and AC1's case (98). That is about 151, or about 423 at 2.8 times.
  - **The stop-past figure:** 1,750 × 151 / 577, about 458.
  - **The smallest test-only move:** the held-orchestrator case, 86 (about 241 at 2.8 times). Deliverable 3 prices lower (77) but moves `src` with its security case.

## 7. (Retired.) Point 5's priced move

The first draft priced `drain`'s move here as conditional (54 at the earlier prices). Ruling 4 for T94n.9, point 2, keeps it, so § 6 prices it as deliverable 5 and § 8 gives its form.

## 8. Deliverable 5 as kept

- **`revokeAll()`** on T94n.9's registry: every live disclosure stopped, each by the gate's `revoke` and then T70's `revoke(decision)`, as the registry's `revoke` does [T94n.9].
- **The slot marking** (addendum 1, point 2): `revokeAll()` also marks every slot, opened or not, and latches the registry, as T94n.9's `erase` marks the slots on its scopes and keeps the scopes [T94n.9]. A marked slot's `open`, and the `open` of a slot taken after it, is refused `authority_revoked` before the gate's `reserve`. The landed `drain` (:915–935) has no intake latch of its own, so without the registry's latch an export call already inside `decide` at `drain` could take a slot after `revokeAll()` and open it. Reading (12) records the latch's life: the engine's.
- **`drain`'s order** (`composed-engine.ts:915–935`): it starts `revokeAll()` without waiting, stops the runs, then awaits the revokes and each live export's answer with the runs' exits, under the one deadline.
- **AC6's drain leg** in `engine-disclosure.test.ts`, written in full (T94n.9's AC3 no longer carries it [T94n.9]): a plaintext export of an ended run's two items held at item 1's last chunk by the latched destination, while a second run is driven in an approval wait; `drain` called then. The order: the driven run's exit settles while the latch holds item 1. The revoke: `accepted`, `items: 1`, `stopped: authority_revoked`, item 2 undelivered, `drain` resolving after the answer. Mutants D1 (revokes dropped) and D3 (revokes awaited before the stop).
- **AC6's unopened-slot leg,** internal, over the registry with the stub meter and stub T70 channel of T94n.9's internal barrier case [T94n.9]: a slot taken before `revokeAll()` and opened after it, and a slot taken after it, each refused `authority_revoked` at `open`, nothing reserved and nothing decrypted. Mutants D4 (only opened disclosures stopped) and D5 (no latch).
- **Its interim until T94n.9a lands:** `drain` as landed stops the runs; an export in flight runs to its end, and `revoke`'s only caller is the call's abort [T94n.9].
- **The marks removed:** the CONDITIONAL marks, AC6's "struck unless" clause, and every "(conditional)" clause in the ledger lines. A stop clause covers AC6's order premise.

## 9. Versions and the census

- **`pnpm api`:** no `sdk` API report change. `StartedRun`, `BuildOptions`, `BuiltRun`, `RunLeases`, `RunLeasesInputs`, `BrokerRestart` and `RunFlowInputs` are internal modules' types, none an index export; `PLAINTEXT_UNAVAILABLE` is not an index export [T94n.9].
- **`pnpm semver`:** `sdk` 0.17.1 [T94n.9] → 0.17.2, a patch.
- **Unmoved:** `budget` 0.4.1, `authority` 0.13.0, `egress` 0.6.0, `kernel` 0.13.0, `ledger` 0.18.0, `model` 0.8.0, `effects` 0.6.1 and `contracts` 0.35.8, and the lockfile. The AC4 mutant in `authority` is uncommitted.
- **The census** (ADR-323 decision 8, amended by ADR-331 decision 14) stays passing with no entry. The settlement calls `AccountMeter` members `run-leases.ts` already calls; `restart()` runs only in a resume's hand-over, and the census resumes no run; the census world's broker stand-in has no frames channel (ADR-328 decision 13); T70's `covers`, `drain` and T94n.9's registry are the engine plane's, whose parts are unregistered (ADR-325 decision 8).

## 10. The validator, and the lengths

- **The validator runs,** each once at its step, in the foreground, in tree mode, on a fresh `git archive` of c70423f1 under the scratch directory, with TMPDIR and a `mktemp` shim there and `--json` into scratch. The second, at addendum 1, is the one that counts.
  - **Placed, in order:** T94n.9's row (`round-2/` at ruling 3; `r2-applied/` at addendum 1) directly after T94n.8a's, its contract, its Plan extensions line, its CURRENT STATE edit (`nextTicket` T94n.9, `updatedAt`), its PHASE LOG line (`<base>` c70423f, `<chainTip>` `stevenvitali/heniochos-spec1-t94n-8a`), its T95 note, its five DEFERRALS notes and its D-T94n.9-1 row; then this insert's row after T94n.9's, its contract, its Plan extensions line, its PHASE LOG line (`<chainTip>` `stevenvitali/heniochos-spec1-t94n-9`, `<base>` a seven-hex stand-in), its seven contract notes and its D-T94-1 note. This insert's CURRENT STATE edit was not applied.
  - **At ruling 3:** exit 0, no violations, 107 warnings. Against the 105-line `BUILD/tools/accepted-warnings.txt`, all 105 appeared, and the two new lines were the expected reqindex lines for `095n_T94n.9__disclosure-gate-and-plaintext-export.md` and `095n_T94n.9a__resumed-lease-gate-and-held-runs.md`. Nothing else.
  - **At addendum 1, with T94n.9's `r2-applied/`:** exit 0, no violations, 107 warnings. The list now has 106 lines, T94n.9's reqindex line appended; all 106 appear, and the one new line is this insert's reqindex line. So the result is the 105 lines plus the two reqindex lines, and nothing else.
- **The lengths** (UTF-8, newline excluded, placeholders as written):
  - the PHASE LOG `inserted` line is 1,710 bytes, under 2 KiB, and 1,733 filled as the validator copy filled it (1,693 and 1,716 at ruling 3);
  - the Plan extensions line is 5,281 bytes (5,028 at ruling 3);
  - the chain row is 1,182 bytes (1,158 at ruling 3).

## 11. Points for the coordinator

1. **AC2's precondition** depends on the child leaving the cut attempt live when the drive's close runs (ADR-331 decision 13's state). If it fails, the worker stops and returns; the fallback is AC1's internal legs alone, with the composed host-stop case a REC.2 reading.
2. **AC6's order premise** (the driven run's exit settling while the latch holds item 1) is a stop clause if it does not hold under the unmutated order.
3. **ADR-342's Revisit trigger** (:155) names T94n.9 for the resumed lease gate, as ADR-362's consumer line does. T94n.9's AC9 already gives both to T94n.9a [T94n.9]; this draft's AC8 and Plan extensions clause now read both too.
4. **The T94o relief:** with about 134 of headroom at 2.8 times, T94n.9a can take neither `plan-r2.md`'s notice (about 252) nor its trust binding (about 350).

## 12. Host safety of this revision

- **Commands:** `git show`, `ls-tree` and `grep` at c70423f1, one file at a time, and one `git archive` of it per validator run; `python3 -I -B` for the asserted text replacements and the validator's placement; `check-build-memory.sh` once at ruling 3 and once at addendum 1, each in the foreground. No build, test, install or network.
- **Writes:** only this output directory and the START's scratch directory, deleted after each step, recreated for addendum 1 and deleted again at its end.
- **Not opened:** `.env`, `local-only-docs/` and the term list. No `tasks` directory. The chain notes' long section print was read from the harness's persisted tool result, not a task output.

## 13. Addendum 1 to ruling 3: what changed since the last return

- **Deliverable 5:** `revokeAll()` also marks every slot, opened or not, and latches the registry, so a marked slot's `open` and a later slot's `open` are refused `authority_revoked` before `reserve` (§ 8). AC6 now writes both legs in full: the composed drain leg (order and revoke) and a new internal unopened-slot leg. Its mutants are D1 (this ticket's), D3, and the new D4 (only opened disclosures stopped) and D5 (no latch). None clashes with T94n.9's final O1, S1, P1, S2, B1, H1, R1, E1, E2, G1 and W1.
- **`resumed`'s slot** [T94n.9]: deliverables 1 and 2 now read T94n.9's final form, where `resumed` takes the slot before `claim` with no `await` between the test and the take. Every held-run path was checked against it (§ 2); none adds a step before the take, and a held-branch export holds the slot for its life.
- **Review 2's finding 9:** its items were already carried at ruling 3 (`Depends on`, ADR numbers, CONDITIONAL, D-T94n.9-2, re-anchors, re-price) except AC6's own text (defect 11) and the slot marking (defect 12), now done. Its `drain` anchor (:915–935) holds at c70423f1.
- **Size:** 577 at the earlier prices, 1,212 at 2.1 times and 1,616 at 2.8 times (+22: `src` 4, the unopened-slot leg 18). Headroom about 134. The checkpoint stays 151 (423 at 2.8 times); its stop-past figure is now about 458.
- **Records:** the Load cites the addendum, ruling 5 for T94n.9 and T94n.9's `r2-applied/notes.md`; the ledger lines name the addendum and carry the slot marking in the chain row, the Plan extensions and PHASE LOG lines, the D-T43-7 and D-T94-1 close notes, reading (12) and the T101/T115 note.
