# ADR-246: The NFT-2 append and replay benchmark, its workload, its record and its held claim

- **Status:** Accepted
- **Date:** 2026-11-20
- **Ticket:** T72
- **Requirement ids:** REQ-RUN-249; REQ-ARCH-909 (gap MAP-RUN G-9: a miss holds the performance claim)
- **Spec:** §5.1 (Tiers and evidence: NFT-2 sets the targets); R2:1006; R2 F4 and F10; the R2 spike sheet §4–§5 (`docs/design/R2_artifacts/spike-ledger-store-bench.md`)

## Context

REQ-RUN-249 sets SQLite targets for the R2 workload at `synchronous=FULL`: commit-group latency p50 at most 1 ms and p99 at most 5 ms, and the replay of a 200-step run at most 50 ms. REQ-ARCH-909 asks for N ≥ 5 with warm-ups discarded and makes a miss hold the claim. R2 set the targets from one Linux VM with a 0.32 ms `fdatasync` and noted that macOS with `fullfsync` can be several times slower (F4, F21). T20's timing record keeps raw iterations, warm-ups apart, and qualifies host, durability and workload. No test may assert a duration.

## Decision

- **Workload.** `packages/ledger/test/nft2.ts` writes R2's seeded workload (seed 20261022, 200 steps) through the real ledger: the run's header group, then per model step a request group (a two-chunk request body, the 28,000-byte prompt chunk shared and deduplicated, plus the call record) and a response group, and per tool call (0 to 3 per step with probabilities 0.05, 0.75, 0.15 and 0.05) an intent group with its arguments and a result group with its output (200 B to 64 KiB in R2's three bands). Content is captured and sealed with AES-256-GCM through `testKeystore()`. The kinds are adopter `_nft2.*` kinds, so no standard kind is produced. Reasoning and compaction are left out: no round-1 leg enables reasoning output (Amendment 1, OQ-20), and compaction is C0's context part, not the ledger's.
- **Measurement.** Each replicate is a fresh SQLite store at the default durability (WAL, FULL, `fullfsync` on macOS) in a fresh directory, removed after, in one process. Each commit group is timed on the monotonic clock from the capture of its content to the commit's return; then one replay reads the run back through a fresh reader, decodes each record and folds the kinds. One replicate is the warm-up and five are samples by default.
- **Record.** Two conditions, `commit-group` (every group's latency) and `replay`, in T20's `testkit.timing-record`, qualified by `timingHost()`, the store's durability mode as it reports it, and the workload's seed, steps, groups, events and tool calls.
- **Judgement.** `judgeNft2` takes nearest-rank p50 and p99 of the commit-group samples and the replay median against the targets. Its verdict is `met` only for a valid record with every target held, and `held` otherwise, naming each missed target; there is no pass. The full run on the operator's Mac is committed at `docs/build/reports/T72-nft2-sqlite.json`.

## Consequences

- REQ-RUN-249's C0 row has its benchmark and a recorded run; its LV-11 leg over the composed build stays T106's and T121's, and the performance claim stands or is held by their sheets, not by this ticket's record.
- A held verdict on this Mac is expected while `fullfsync` costs more than R2's VM: OBS-R2-002 is the measurement that says by how much, and no per-OS target is claimed before its sheet.
- The replicates share one process, unlike R2's fresh process per replicate, so module load and JIT warm-up fall in the warm-up replicate.

## Alternatives considered

- **Time only the append call.** It would leave out content sealing, which R2's latency included from the start of encoding.
- **Assert the targets in a test.** That would make a load-sensitive limit a test failure (T34a's rule) and would turn a miss into a red build rather than a held claim.
- **Standard kinds for the workload.** Each would need its owner's producer and committed schema, and their bodies are other parts'; R2 measured the store's path, which adopter kinds exercise the same way.

## Revisit trigger

OBS-R2-001 or OBS-R2-002 reports a sheet; the C1 Postgres tier adds its own targets; or the composed build's LV-11 run (T106) shows the workload misses a ledger cost this one leaves out.
