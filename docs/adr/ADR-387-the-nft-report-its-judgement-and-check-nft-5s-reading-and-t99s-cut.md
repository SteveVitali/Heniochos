# ADR-387: The NFT report, its judgement and check, NFT-5's reading, and T99's cut (REQ-ARCH-909, REQ-ARCH-910, REQ-ARCH-911)

- **Status:** Accepted
- **Date:** 2026-12-12
- **Ticket:** T99
- **Requirement ids:** REQ-ARCH-909 (spec :1205; X3:1655), REQ-ARCH-910 (:1206; X3:1656) and REQ-ARCH-911 (:1207; X3:1657), each at the report's layer, fixture-verified. Each is owed its leg by D-T99-1 to D-T99-3.
- **Spec:** §14.2 (the NFT targets, :4865 to :4874: planning targets, and a miss holds its claim); §4.1 (no public performance claim before a release gate); X3 §9 (the statistics: N, warm-ups discarded and counted, per-run p50 and p99), re-confirmed at build time.
- **Builds on:**
  - ADR-095 (SD-043, the evidence vocabulary: cells, attempts and T17's not-run classes);
  - ADR-102 (SD-049, the timing record, `checkTimingClaim`, `TIMING_MIN_SAMPLES`);
  - ADR-246 (T72's NFT-2 record and its held claim);
  - ADR-380 (T97a's NFT-5 record, committed with no verdict).
- **Consumers:**
  - T99a (chain row 100b): NFT-1's per-step lines and NFT-6's past-cap lines, in a new dated report through `checkNftReport`;
  - T99b (100c): NFT-3's and NFT-4's per-role lines, likewise;
  - T100: the leg harness, which carries the report's lines into the legs' evidence;
  - T101 (LV-01, REQ-ARCH-910), T102 (LV-03, REQ-ARCH-911, SR-03) and T106 (LV-11, REQ-ARCH-909) at GATE-LIVE-0, and T121 at GATE-LIVE-1;
  - REC.2: NFT-5's held p50 on the composed handle path (D-T99-4).
- **Evidence:**
  - `packages/testkit/test/nft.test.ts` (12 cases);
  - `test/docs.test.ts`' T99 block (3 cases);
  - `docs/build/reports/T99-nft-macos.json`, written by `test/nft-report.ts`;
  - mutants M1 to M6, each killed by its named case (the run ledger's test matrix).

## Context

Spec §14.2 sets six nonfunctional targets as planning targets. A missed one holds its performance claim and never relaxes correctness. The three rows ask for these measurements:
- REQ-ARCH-909: NFT-1 and NFT-2, by a regression benchmark;
- REQ-ARCH-910: NFT-3 and NFT-4, on the C0 composition;
- REQ-ARCH-911: NFT-5 per platform, and NFT-6's caps refusing or recording loss.

Two of the figures are already committed, each with its own record:
- **NFT-2:** T72's record of R2's seeded 200-step run through the real ledger (ADR-246), held by T72.
- **NFT-5:** T97a's record of `/usr/bin/true` through the composition's per-run macOS sandbox handle against a plain `execFile`, N = 20 after 3 warm-ups, committed with no verdict for this ticket to judge (ADR-380).

`testkit` already has T17's evidence vocabulary and T20's timing record. `testkit` may depend only on `contracts`.

The plan check priced the whole contract at about 890 raw lines, about 3,030 at 3.4 times, against a read budget of about 1,225.

## Decision

1. **The cut and its accounting (ruling 1 for T99, points 1, 7 and 8).** T99 keeps:
   - deliverable 4: the report, its judgement and check, the report script and the docs section;
   - the NFT-2, NFT-5 and seeded-regression lines;
   - AC1's seeded regression, AC3's NFT-5 carriage, AC4 and AC5.

   The rest moves to two run-time inserts after FIX.5 (100a). It is recorded as moved, never as missed:

   | item | owner | row |
   |---|---|---|
   | deliverable 1's measurement: NFT-1's per-step driver over the reference agent's composed world on the named Mac, N ≥ 5 per declared envelope with warm-ups discarded (AC1's per-envelope runs) | T99a, 100b | D-T99-5 |
   | deliverable 3's NFT-6 half: a past-cap case per bounded queue or page with its S4 stage result, and the report lines, including the missing case on the `runs/list`, `runs/events` and `runs/receipts` pages (AC3's past-cap cases) | T99a, 100b | D-T99-5 |
   | deliverable 2: NFT-3 cold start and NFT-4 resident memory per role on the packed box (AC2) | T99b, 100c | D-T99-5 |

   Each insert commits a new dated report through `checkNftReport`. T99's report stays as committed. The checkpoint measured 883 lines and projected about 1,053, under about 1,225.

2. **The targets (`NFT_TARGETS`).** Each line of §14.2 becomes one or more `NftTarget`s. A target carries:
   - its NFT, a name, and a statistic: nearest-rank p50, p99, maximum, or `rate`, samples per second of their summed time;
   - a direction (at most, or at least for a rate);
   - a limit and a unit;
   - a platform: `darwin-arm64`, `linux-x64`, `remote` or `any`;
   - a tier.

   Specific targets:
   - NFT-1 to NFT-4 are set on both declared hosts.
   - NFT-5's Linux limit is `null` until LV-12, and nothing meets an unset target.
   - Postgres, remote sandboxes and NFT-6's notification, SSE, export and fleet caps are C1.
   - NFT-6's operations page is C0, at 100.

   NFT-4's idle figure is a p50 of samples. Its run and custody figures are maxima.

3. **The judgement (`judgeNft`).** It sets one condition of a timing record against a target, less another condition's median where `minus` is given.

   The line keeps:
   - the condition's sample count and its warm-ups, discarded and counted;
   - the record's host as its platform;
   - its qualification.

   It is **met** only if all of these hold:
   - `checkTimingClaim` accepts the record;
   - the record's host is the target's platform (or the target's platform is `any`);
   - the record has the condition;
   - the figure is within a non-null limit.

   Every other line is **held**, and the reason is added to its qualification. Nothing is ever "passed". A line that did not run is **not-run**, with T17's class and a reason code, no figure, and no samples.

4. **The report (`nftReport`).** An `NftReport` holds:
   - `testkit.nft-report`, schema version 1, and its instant;
   - `NFT_STATEMENT`: no figure is a public performance claim before a release gate (AC2's statement, §4.1);
   - its lines;
   - one `NftClaim` per NFT and platform over the C0 lines: held on any held line, met only when every line is met, otherwise not-run;
   - a T17 evidence report with one cell per line.

   Each cell:
   - names its requirement and part;
   - is in mode `real-local` and layer `fixture-verified`;
   - has its definition, runtime, fixture and oracle digests over the target, the platform, the source with its qualification, and the judgement's identity.

   Its single attempt is:
   - `passed` for met;
   - `failed` with the reason `claim-held` for held;
   - `not-run` with the line's class and reason otherwise.

   A measured attempt's artifact is the digest of its source and figure.

5. **The check (`checkNftReport`, AC4).** It first validates the evidence with `validateReport`, then refuses:
   - a line without its sample size, warm-ups, platform or verdict (`nft_samples_missing`, `nft_warmups_missing`, `nft_platform_missing`, `nft_verdict_missing`);
   - a measured line under `TIMING_MIN_SAMPLES` (`nft_samples_insufficient`);
   - a met line past its limit, a measured line with no figure, or a not-run line with a figure or without a valid class and reason (`nft_verdict_inconsistent`);
   - a line whose target is not §14.2's where it names one, or whose direction is not its statistic's (`nft_target_altered`), so that a limit is never widened to turn a hold into a meet;
   - a cell whose outcome, class or reason is not its line's, or evidence with other than one cell per line (`nft_cell_mismatch`);
   - an NFT left uncovered (`nft_uncovered`);
   - claims that are not what the lines give, compared by digest (`nft_claim_inconsistent`);
   - a missing statement (`nft_statement_missing`).

   Issues name rules and paths, never values. A target outside the list, such as a later NFT-6 cap of T99a's, is accepted if it is well formed.

6. **The verdicts in T99's report, on the named Mac** (darwin 23.4.0 arm64, Apple M3 Pro, Node 24.22.2). The lines are held as T72 recorded them, under D-T72-2. No new row is opened for them.

   **NFT-2 (T72's record; held):**
   - commit group p50 6.945 ms against 1;
   - p99 25.309 ms against 5;
   - 200-step replay p50 76.732 ms against 50;
   - groups per second 125.99 against at least 1,000.

   Qualified by:
   - SQLite WAL with `synchronous=FULL` and fullfsync;
   - one warm-up replicate and five sampled, pooled by nearest rank (4,485 samples, 897 warm-ups);
   - macOS being provisional for NFT-2, whose measured basis is a Linux VM;
   - the rate being derived from one sequential writer's summed time.

   **NFT-5 (T97a's record; the claim held):**
   - p50 **held** at 22.478 ms against 15;
   - p99 **met** at 24.459 ms against 40 (the sandboxed nearest-rank p99, less the plain median);
   - N = 20 after 3 warm-ups.

7. **NFT-5's reading, and why (ruling 1, point 3).** NFT-5 is judged on the composed handle path, not on bare `sandbox-exec`, because:
   - Appendix A binds REQ-ARCH-911 to the composed run's build and stores (SR-03);
   - §14.2's target is the per-command start-up overhead;
   - X3's reason for the target is the cost the product pays.

   The verdict states three qualifications:
   - each exec on the handle appends three fence-registry rows, each fsynced (ADR-380);
   - the two conditions were sampled one after the other, not round-robin as S1 sampled them;
   - the command form: `/usr/bin/true` through the handle with its checks against a plain `execFile`, where S1 timed bare `sandbox-exec` of `/bin/sh -c true` against `/bin/sh -c true`.

   It is never read as passed. D-T99-4 (kind F) carries the held p50 to REC.2, which rules a fix (for example, the fence appends' cost per exec) or a reading. No round-1 claim depends on it.

8. **The not-run lines (ruling 1, point 2).** Only T17's classes are used:
   - `blocked` with the insert that measures the line: `measured-by-t99a` for NFT-1 and NFT-6's operations page, `measured-by-t99b` for NFT-3 and NFT-4;
   - `unavailable` for Linux, which has no host in round 1 until LV-12 (`no-linux-host-until-lv-12`);
   - `skipped` for C1 lines (`later-slice-c1`).

   The claims read held for NFT-2 and NFT-5 on the Mac, and not-run for every other NFT and platform. No claim reads met.

9. **The ids stay testkit-local.** `testkit.nft-report` v1 is testkit's own record, as `testkit.evidence-report` is. `registry:check` and `schemas:check` asked for no registration. `testkit` moves 0.11.0 to 0.12.0 with `KIT_VERSION`. Nothing else moves.

10. **The report script and the docs.**
    - `test/nft-report.ts` reads the two committed records by path, runs no measurement, and writes the report with `--out`.
    - The README gains "The NFT report (T99)". Its snippet is `test/nft-example.ts` as it is: a seeded record judged met at 4 and 5 ms per step and held past 5 ms. The docs test holds the snippet byte-equal and runs it.

## Consequences

- Every later NFT figure goes through one judgement and one check:
  - a miss cannot be rounded into a pass, a limit cannot be widened, and a line cannot drop its sample size, warm-ups, platform or verdict;
  - each of these has a mutant killed by its case.
- T99a and T99b add lines, not code paths. Their reports are new dated files, and T99's stays as committed.
- The report's lines are as good as their records. NFT-2's and NFT-5's records are single-host and single-run, and the qualifications say so.
- NFT-5's held p50 is an open question for REC.2 (D-T99-4), not a silent hold.
- A cell's digests bind the target and the judgement's identity. A changed target is therefore a different cell definition, and a later report cannot quietly reinterpret an old line.

## Alternatives considered

- **Judging NFT-5 on S1's bare `sandbox-exec` figures (+8.7 to 12.9 ms, met).** Rejected: the row binds the composed build, and the product pays the handle's cost (point 7).
- **A new schema-registered record id.** Rejected: the record is testkit's own, as the evidence report is (ruling 1, point 2).
- **Recomputing NFT-2 from the ledger's live code in this ticket.** Rejected: T72's record is the measurement, and re-running it would make a second, unbound figure.
- **A boolean pass and fail per line.** Rejected: it cannot keep "held" apart from "not run", and T17's vocabulary already has the outcome and the classes.
- **The whole contract in one ticket.** Rejected at the plan check (about 3,030 at 3.4 times).

## Revisit trigger

Reopen if any of these happens:
- §14.2's targets or their statistics change by amendment;
- LV-12 supplies a Linux host, so that NFT-5's Linux limit is set;
- REC.2 rules on D-T99-4, by a fix to the handle's per-exec cost or by a reading;
- T99a or T99b needs a target or a check this record does not have;
- a release gate is proposed that would make any NFT figure a public performance claim.
