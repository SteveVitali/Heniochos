# ADR-343: A thrown kit scenario names its cause

- **Status:** Accepted
- **Date:** 2026-12-04
- **Ticket:** T94n.2b (commit 0, a separate `test(testkit,effects)` commit routed by the coordinator, outside T94n.2b's budget)
- **Requirement ids:** REQ-KRN-221, REQ-KRN-222 (the kit runner's own reporting; no requirement's behaviour changes)
- **Spec:** CI-11a's conformance-kits check (T19, ADR-101). Amends ADR-263, whose revisit trigger is this case, and follows ADR-266's form: a cause named with no output text. Routed by the coordinator's START for T94n.2b (`docs/planning/work/_coordinator/2026-12-04-T94n.2b-worker-start.txt`, SHA256 `e3dd1c22634ee336d0f43b250ca50cf3fe79d7bff77a9b84ee36a62ad31b7b18`), on the coordinator-launched diagnosis (`docs/planning/work/BUILD/returns/effects-s3-diagnosis.md`, SHA256 `2de0755054c7df96eea155ac64b98286a88f6aaf65a8071c156bb549ebe52745`), and by worker ruling 1 for T94n.2b (`docs/planning/work/_coordinator/2026-12-04-T94n.2b-worker-ruling-1.txt`, SHA256 `764904bebe3a977db1097a3359c03b603322b091ffc76ffcebd86908b344d247`).

## Context

The `effects` kit's S3 crash-matrix scenario, `the-crash-matrix-holds-under-sigkill-on-memory-sqlite-and-the-hand-rolled-adoption`, has failed twice in a gate, each time on Node v26.13.0 only:
- T79's gate run 1 (2026-11-25), the watched finding ADR-263 was written for;
- T94n.2a's gate run 2 (2026-12-04), where ADR-263's names first reached the record: S3, the scenario's id, and the reason `scenario-threw`.

The kit runner (`packages/testkit/src/kit.ts`, `scenario`) answers any throw from a scenario with the bare reason `scenario-threw` and drops the thrown value. So neither failure says what threw.

The diagnosis did not reproduce it:
- **The runs.** 355 runs between 20:10 and 20:43Z on 2026-12-04, 136 on v24.22.2 and 219 on v26.13.0, gave no throw and no failed check. They ran at a 1-minute load of 3.6 to 27.6, with 11.8 to 14.9 GB of swap used and 30 to 370 MiB of free memory. 159 of them took 769 SIGSTOP/SIGCONT stalls of up to 15 s on the diagnosis's own probes and crash children. 41 of them went through the kit's whole scenario order in one process. The crash children's stderr was empty.
- **The system log.** For gate run 2's window (18:26 to 18:42Z on 2026-12-04), it holds 500 `memorystatus` idle-process kills, none naming node, and no node crash report. The log for T79's window is no longer kept.
- **The ways the scenario can throw** rather than return a failed check:
  - a synchronous `spawn` failure such as ENOMEM;
  - a crash child that exits before it reports, killed by the OS or aborted;
  - a lease check that a stall of more than 20 s could trip, in theory only;
  - the harness's own takeover, recovery, capture and run refusals.

**The cause is undetermined.** The evidence fits an environmental child death or spawn failure under memory pressure on v26, but no record confirms one.

## Decision

1. **The kit runner names a throw's cause** (`testkit`, `threwReason`). A thrown scenario's reason is `scenario-threw`, then the thrown value's constructor name (its `typeof` for a primitive, `null` for null), then its `code` when that is a string or a number. Each part is folded to kebab-case `[a-z0-9-]` and cut to 48 characters, joined by `.`, so the reason still matches `REASON_CODE` and stays within ADR-263's 200-character cut.
   - It never carries the message, stack or cause, which may hold a path or a value.
   - A value that cannot be read leaves the reason `scenario-threw`.
2. **The `effects` crash harness's throws carry a content-free `code`.** Each message is unchanged, so `String(e)` and every assertion over it hold. The codes are:
   - `harness.ts`: `crash_child_<stage>_exited_<signal or status_N>`, `crash_child_<stage>_not_sigkilled_<…>` and `no_run_seeded`;
   - `rig.ts` and `test/hand-rolled.ts`: `capture_refused_<code>`, `takeover_refused_<code>`, `recovery_refused_<code>`, `effect_refused_<code>` and `run_refused_<code>`, each with the refusal's own code.

   After this commit, the watched scenario reads `scenario-threw.<constructor>[.<code>]`.
3. **The applied diffs,** each applied verbatim with `patch -p1` at the T94n.2b base (54cf09b4):
   - (a) `docs/planning/work/BUILD/diagnoses/effects-s3/a-companion-harness-throw-codes.diff`, SHA256 `4575d9848784bdd43bdfbfcc5bcedb2f989d575626a54c127477bee05e0332e1`: `effects/test/crash/harness.ts`, `rig.ts` and `test/hand-rolled.ts`;
   - (b) `docs/planning/work/BUILD/diagnoses/effects-s3/b-testkit-scenario-threw-names-its-cause.diff`, SHA256 `3b0863a41379f30498fbcaa15c9642ca5752e28365bfd703f163b6685320329d`: `testkit/src/kit.ts`; `test/shards.test.ts:118`, whose expected reason becomes `scenario-threw.error`; and one new `test/conformance.test.ts` case;
   - (c) the README mirror, SHA256 `45e3fe956990a3c1892a5edbcc81ef0fd731e48fa66a943623f491a1108d6bc9`: diff (a)'s four `test/hand-rolled.ts` hunks applied to the `ts` block under `packages/effects/README.md`'s `## Adopting \`ledger\` and \`effects\` by hand`.
4. **Why the mirror.** The diagnosis checked `tsc` and the scenario on diff (a), but not `effects`' docs test. `test/docs.test.ts` ("shows the hand-rolled adoption as it is") requires that README block to equal `test/hand-rolled.ts`, so diff (a) alone failed it. Worker ruling 1 for T94n.2b added the mirror; `docs.test.ts` is unchanged.
5. **The new case** ("names a thrown scenario's constructor and code in its reason, never its message") throws seven values through `boundedPartKit`: a plain `Error`, a `TypeError`, an `Error` with a system code, one with a Node code, a `RefusedError`, a string and `null`. It holds each reason, and holds that the report never contains the message's path text. It fails without decision 1's `src` change: all seven reasons read `scenario-threw`.
6. **Versions.** `pnpm semver` reads 0 changes, and no API report moves. So `testkit` stays 0.10.0 and `effects` stays at its version.

## Consequences

- **A recurrence names its cause in krn-221's details and message.** A harness throw also names how its child ended, or which refusal stopped it. If the watched scenario fails again, START's stop applies: the worker returns the reason, the load and the swap, and the coordinator routes a fix. Neither the kit nor the scenario is edited to pass it.
- **ADR-263's reading is narrowed.** Its Consequences list `scenario-threw` among the runner's reasons. That reason is now a prefix, with up to two parts after it. `scenario-assertion-failed` and the others are unchanged.
- **Readers.** A reader that matched `scenario-threw` exactly reads the prefix now. The only one was `shards.test.ts:118`, and no tooling test asserts the reason.

## Alternatives considered

- **Carrying the message, or its first line.** It could hold a path or a value. ADR-266's rule forbids output text.
- **Naming only the constructor.** The harness's own throws are all plain `Error`s, so the reason would read `scenario-threw.error` for every one of them. Diff (a)'s codes tell them apart.
- **Dropping diff (a)'s `hand-rolled.ts` hunks** to keep the README unchanged. A throw from the hand-rolled part of the scenario would then name no refusal. Worker ruling 1 chose the mirror.

## Revisit trigger

Reopen when a thrown scenario's constructor and `code` do not route its cause, or when a reason part's 48-character cut loses a code the coordinator needs.
