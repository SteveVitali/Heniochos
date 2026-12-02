# Run-time insert T94m: fresh-context review record

Recorded 2026-12-02 by the coordinator.

**Mode:** frozen once committed. Corrections are dated addenda at the end.

The insert `docs/tickets/095m_T94m__lease-gate.md` is the broker's lease gate on a fresh composed run. It is the nineteenth of T94's run-time inserts. Its chain row reads 95m and sits directly after T94l.1's 95l row. T94m.1 and T94m.2 follow it.

Its scope:
- **The lease log in the sidecar child,** over `budget`'s `LeaseBroker`. Each grant is reserved on the run's meter in the orchestrator through the entry's frames.
- **`estimate`:** one additive `model` export and one additive `budget` export, with the child's inputs handed over at admission.
- **`renew` and the close:** one additive `budget` renewal export by S4:471's rule, running in the guard's serial order; the leases closed and settled as the run ends, an `exec` lease's reconciled on the account.
- **The lease gate on the composed run's model route,** with its fail-closed refusals (REQ-SEC-413's lease gate).

A resumed run's lease gate is T94n's. The turn, the turn interrupt and the in-flight stop, with the `kernel` change, are T94m.2's.

## How it came to be

- **The first draft** held the lease gate, the turn interrupt and the custody facts. The custody facts and D-T84-5's ports were cut to T94m.1 (ruling 2).
- **Ruling 4** applied round 2 (a blocking finding on the interrupt under an enforced `cost_usd`).
- **Ruling 5** moved the reading point to T94l.1's close (179c4f0), and took the resumed run's lease gate to T94n (conditional cut 1, by the T94n split's plan).
- **Ruling 6,** before this review, cut the turn and the interrupt (deliverables 4 and 5, with the `kernel` change) to T94m.2 on the size risk shown at T94l.1, and moved the test-only policy seam to the internal `BuildOptions`. T94m's deliverables were renumbered (6 to 9 became 4 to 7).
- **Ruling 7** applied round 3, the final round.

## How the contract was written and reviewed

A drafter wrote it in a fresh context, as a scoped decompose-spec mode=extend (Phase 3), and revised it under each ruling. Three read-only reviewers then reviewed it, each in a fresh context, for Phase 4. Every context was a Claude Code general-purpose subagent on Claude Opus 5.5 at xhigh, verified from its own transcript and meta record.

| round | file | read at | verdict | contract reviewed (SHA256 prefix) |
|---|---|---|---|---|
| 1 | `review-1.md` | 7e1c450 (an earlier shape) | REVISE (2 blocking, 7 advisory) | (an earlier shape) |
| 2 | `review-2.md` | 5643d99a (an earlier shape) | REVISE (1 blocking, 9 advisory) | (an earlier shape) |
| 3 | `review-3.md` | 179c4f0 | REVISE (4 blocking, 5 advisory), all exact text | `ad8b6449` |

- **Round 3's blocking findings** (each touches the spending limits):
  - **The `exec` spend bypass.** An `exec` call is charged by no one, and settling its lease released the remainder. Its lease is now held and reconciled on the account, so its settled amounts are consumed.
  - **The renewal race.** A grant committed beside the guard's own step ended the run. The renewal runs in the guard's serial order, under one lease id, with a mutant outside that order failing.
  - **The close's order.** The close now flushes the broker, refuses renewals, settles ahead of the drive's terminal group, writes nothing after a suspension's lease release, and settles a gone child's reservations without the close. The last call's decided record is committed.
  - **The superseded leases.** Each grant first closes and settles the placement's earlier leases with no live attempt, so a run is not stopped near a quarter of its ceiling.
- **Round 3's advisory findings:**
  - the child's inputs are handed over at admission;
  - S4:471's edges (rounding, the remaining-budget keys, the 10% term) are stated, the last for REC.2;
  - the landed `placement.test.ts` assertion the entry's imports change is named;
  - the size gains about 110;
  - the records follow the new close and T94n's share.
- **The coordinator checked** round 3's finding 1 against the code at 179c4f0 (`meter.ts`, `guard.ts`) before applying it.
- **The coordinator applied round 3's 20 replacements word for word.** Each old string occurred exactly once. Reversing every replacement, at its recorded position, gave back the pre-round-3 files byte for byte.
- **The committed contract** is the reviewed text with round 3 applied. It has no placeholder to fill.
- **Round 3's validator dry run:** 0 violations and 68 warnings. They are the 67 accepted lines and the insert's `reqindex` line for REQ-DX-110 (form A).

## The files

- `review-1.md`, `review-2.md` and `review-3.md` are the reviewers' reports, byte-exact from their transcripts. The first two read an earlier shape of this ticket (the lease gate and the turn interrupt, before the custody cut and T94m.2), and are kept as the record of that shape's findings.
- `notes.md` is the drafter's reasoning through ruling 6, with its § 15, "For T94m.2", which holds deliverables 4 and 5 verbatim. Round 3 changed no line of it.

## Disclosures

- **Temp files.** The drafter and the reviewer put a `mktemp` shim first on PATH in their own scratch directories, so every validator temp file stayed there.
- **The drafter's earlier rule breach** (revision 3): a redirect to, and an `rm -f` of, `/tmp/x`, an existing directory. Both failed, and nothing was written or removed.
- **The drafter's earlier reading claims** were overstated (some rulings hashed but not opened); it opened them in ruling 6's revision and corrected its earlier figures.
- **Reading limits stated by the reviewer:** ADR-324 and ADR-325 were read with lines cut at 900 characters, ADR-326 at 3,000 and ADR-327 at 2,500, and the rest at the cited decisions and sections.
- **Writes.** Every context otherwise wrote only its allowed directories, and deleted its scratch.
